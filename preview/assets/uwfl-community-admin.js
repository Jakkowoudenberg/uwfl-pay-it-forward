(()=>{
'use strict';
const API='/.netlify/functions/community';
let key='',adminSession='',staffRole='';
try{adminSession=sessionStorage.getItem('uwfl_admin_session')||'';}catch{}
function authHeaders(){const h={'Content-Type':'application/json'};if(adminSession)h['X-Admin-Session']=adminSession;else h['X-Admin-Key']=key;return h;}
let officialPosts=[];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function call(action,data={}){
 const r=await fetch(API,{method:'POST',cache:'no-store',headers:authHeaders(),body:JSON.stringify({action,...data})});
 const out=await r.json().catch(()=>({}));
 if(!r.ok||out.ok===false)throw Error(out.error||'error');
 return out;
}
function floorumLinkRanges(text) {
 const value=String(text??'');
 const pattern=/(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
 const out=[];
 let m;
 while((m=pattern.exec(value))!==null){
  const start=m.index;
  const prev=start>0?value[start-1]:'';
  if(prev&&/[\p{L}\p{N}_@./\\:@-]/u.test(prev))continue;
  let raw=m[0];
  while(raw){
   const last=raw[raw.length-1];
   if(/[.,;:!?…。，、！？；：”’»›*_]/u.test(last)){
    if(last==='_'&&!raw.slice(0,-1).includes('_'))break;
    raw=raw.slice(0,-1);continue;
   }
   const pairs={')':'(',']':'[','}':'{'};
   if(pairs[last]){
    const open=pairs[last];
    let opens=0,closes=0;
    for(const ch of raw){if(ch===open)opens++;else if(ch===last)closes++;}
    if(closes>opens){raw=raw.slice(0,-1);continue;}
   }
   break;
  }
  if(!raw)continue;
  const href=/^www\./i.test(raw)?'https://'+raw:raw;
  try{
   const u=new URL(href);
   if(u.protocol!=='http:'&&u.protocol!=='https:')continue;
   if(!u.hostname)continue;
   if(/^www\./i.test(raw)&&!/^www\.[^.\s/\\]+\.[^.\s/\\]+/i.test(raw))continue;
   if(/^https?:\/\/[^/\\]/i.test(href)===false)continue;
   out.push({start,end:start+raw.length,raw,href});
  }catch{}
 }
 return out;
}
const linkedBody=value=>{
 const escaped=esc(value);
 // Work on escaped text. Escaped quotes and angle brackets delimit URLs.
 const decode=v=>v.replace(/&(amp|lt|gt|quot|#39);/g,(_,e)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}[e]));
 const pattern=/(?:https?:\/\/|www\.)(?:(?!&(?:lt|gt|quot|#39);)[^\s<>"'])+/gi;
 let result='',lastIndex=0,m;
 while((m=pattern.exec(escaped))!==null){
  const start=m.index;
  const previous=decode(escaped.slice(Math.max(0,start-6),start));
  const prev=previous?previous[previous.length-1]:'';
  if(prev&&/[\p{L}\p{N}_@./\\:-]/u.test(prev))continue;
  const raw=decode(m[0]);
  const ranges=floorumLinkRanges(raw);
  if(!ranges.length||ranges[0].start!==0)continue;
  const link=ranges[0];
  result+=escaped.slice(lastIndex,start)+'<a class="uc-url" href="'+esc(link.href)+'" target="_blank" rel="nofollow noopener noreferrer ugc">'+esc(link.raw)+'</a>';
  lastIndex=start+esc(link.raw).length;
 }
 return result+escaped.slice(lastIndex);
};
const when=iso=>{try{return new Date(iso).toLocaleString('nl-NL');}catch{return '';}};
async function load(){
 const data=await call('admin_list');
 officialPosts=data.posts.filter(p=>p.official);
 const open=data.reports.filter(r=>!r.resolved);
 document.getElementById('summary').textContent=data.posts.length+' berichten · '+open.length+' open meldingen';
 const reportsFor=(postId,commentId)=>data.reports.filter(r=>(commentId?r.comment_id===commentId:r.post_id===postId&&!r.comment_id));
 document.getElementById('posts').innerHTML=data.posts.map(p=>{
  const reps=reportsFor(p.id);
  return '<article class="ca-post'+(p.hidden?' is-hidden':'')+'"><strong>'+esc(p.author_name)+'</strong> '+(p.official?'· Officieel · UWFL':'#'+String(p.participant_number).padStart(4,'0'))+(p.pinned?' · Vastgezet':'')+' · '+esc(when(p.created_at))+(p.kind==='question'?' · Vraag':p.kind==='intro'?' · Intro':'')+(p.hidden?' · <b>Verborgen</b>':'')+
  '<p>'+linkedBody(p.body).replace(/\n/g,'<br>')+'</p><div class="ca-photos">'+(p.photos||[]).map(ph=>'<img src="'+esc(ph.url)+'" alt="">').join('')+'</div>'+
  reps.map(r=>'<div class="ca-report">Melding van #'+String(r.reporter_number).padStart(4,'0')+(r.resolved?' (afgehandeld)':'')+': '+esc(r.reason||'—')+'</div>').join('')+
  '<div class="ca-row"><button data-hide-post="'+esc(p.id)+'" data-hidden="'+(!p.hidden)+'">'+(p.hidden?'Weer tonen':'Verbergen')+'</button>'+(p.official?'<button type="button" data-official-edit="'+esc(p.id)+'">Bewerken</button><button type="button" data-official-pin="'+esc(p.id)+'">'+(p.pinned?'Losmaken':'Vastzetten')+'</button><button type="button" data-official-delete="'+esc(p.id)+'">Verwijderen</button>':'')+'</div>'+
  p.comments.map(c=>'<div class="ca-comment"><strong>'+esc(c.author_name)+'</strong> #'+String(c.participant_number).padStart(4,'0')+(c.hidden?' · <b>Verborgen</b>':'')+'<br>'+linkedBody(c.body).replace(/\n/g,'<br>')+
   reportsFor(p.id,c.id).map(r=>'<div class="ca-report">Melding van #'+String(r.reporter_number).padStart(4,'0')+(r.resolved?' (afgehandeld)':'')+': '+esc(r.reason||'—')+'</div>').join('')+
   '<div class="ca-row"><button data-hide-comment="'+esc(c.id)+'" data-hidden="'+(!c.hidden)+'">'+(c.hidden?'Reactie weer tonen':'Reactie verbergen')+'</button></div></div>').join('')+
  '</article>';
 }).join('')||'<p>Nog geen berichten.</p>';
}
function applyRole(){
 const access=document.getElementById('participant-access');
 if(access) access.hidden = staffRole==='helper';
}
async function enter(){
 await load();
 document.getElementById('login').hidden=true;
 document.getElementById('list').hidden=false;
 applyRole();
}
document.getElementById('login-form').addEventListener('submit',async e=>{
 e.preventDefault();
 const email=(document.getElementById('staff-email')?.value||'').trim();
 key=document.getElementById('key').value;document.getElementById('key').value='';
 try{
  if(email){
   const r=await fetch('/.netlify/functions/admin-staff',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',email,password:key})});
   const out=await r.json().catch(()=>({}));
   if(!r.ok||!out.token) throw Error('login');
   adminSession=out.token; staffRole=out.role; key='';
   try{sessionStorage.setItem('uwfl_admin_session',adminSession);}catch{}
  } else { adminSession=''; staffRole='owner'; try{sessionStorage.removeItem('uwfl_admin_session');}catch{} }
  await enter();
 }catch(err){key='';adminSession='';document.getElementById('login-error').textContent='Inloggen lukt niet.';}
});
if(adminSession){(async()=>{try{const r=await fetch('/.netlify/functions/admin-staff',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-Admin-Session':adminSession},body:JSON.stringify({action:'me'})});const out=await r.json().catch(()=>({}));if(!r.ok)throw Error('session');staffRole=out.role;await enter();}catch{adminSession='';try{sessionStorage.removeItem('uwfl_admin_session');}catch{}}})();}
document.getElementById('reload').onclick=()=>load();
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-hide-post],[data-hide-comment]');if(!b)return;
 b.disabled=true;
 try{await call('admin_hide',b.dataset.hidePost?{post_id:b.dataset.hidePost,hidden:b.dataset.hidden==='true'}:{comment_id:b.dataset.hideComment,hidden:b.dataset.hidden==='true'});await load();}
 catch(err){alert('Opslaan mislukt');b.disabled=false;}
});
let selectedParticipant=null;
const pMessage=document.getElementById('participant-message');
function participantMessage(text,isError=false){pMessage.textContent=text;pMessage.className=isError&&text?'uc-error':'';}
function participantError(err){
 return ({
  not_found:'Geen deelnemer gevonden met dit nummer.',
  invalid_number:'Vul een geldig deelnemersnummer in.',
  invalid_email:'Vul een geldig e-mailadres in.',
  not_approved:'Deze deelnemer is nog niet goedgekeurd. Het e-mailadres is niet gewijzigd.',
  email_changed:'Het e-mailadres is intussen gewijzigd. Zoek de deelnemer opnieuw op.',
  rate_limited:'Te veel pogingen. Probeer het later opnieuw.'
 })[err.message]||'Er ging iets mis. Probeer het opnieuw.';
}
function showParticipant(p){
 selectedParticipant=p;
 const approved=p.status==='approved';
 document.getElementById('participant-result').innerHTML='<div><strong>'+esc(p.name)+'</strong> #'+esc(String(p.participant_number).padStart(4,'0'))+
 '<p>Huidig e-mailadres: '+esc(p.email||'Nog geen e-mailadres')+'</p>'+
 (approved?'<form id="participant-email-form"><label>E-mailadres voor UWFL Floorum<input id="participant-email" type="email" autocomplete="off" maxlength="254" required value="'+esc(p.email)+'"></label><button class="button" type="submit">'+(p.email?'E-mailadres wijzigen':'E-mailadres opslaan en toegang activeren')+'</button></form>':'<p>Deze deelnemer is nog niet goedgekeurd.</p>')+
 '<p>Floorum-wachtwoord: '+(p.password_set?'ingesteld':'nog niet ingesteld')+'</p>'+
 (p.password_set?'<button type="button" class="button secondary" id="participant-reset-password">Wachtwoord resetten</button>':'')+'</div>';
}
document.getElementById('participant-result').addEventListener('click',async e=>{
 const b=e.target.closest('#participant-reset-password');if(!b||!selectedParticipant)return;
 const p=selectedParticipant;
 if(!confirm('Het wachtwoord van '+p.name+' verwijderen en alle sessies beëindigen? De deelnemer moet via een nieuwe e-maillink opnieuw een wachtwoord aanmaken.'))return;
 b.disabled=true;participantMessage('');
 try{
  const out=await call('admin_reset_password',{participant_number:p.participant_number});
  showParticipant(out.participant);
  participantMessage('Wachtwoord verwijderd en sessies beëindigd. De deelnemer moet opnieuw activeren via e-mail.');
 }catch(err){participantMessage(participantError(err),true);b.disabled=false;}
});
document.getElementById('participant-search').addEventListener('submit',async e=>{
 e.preventDefault();participantMessage('');
 document.getElementById('participant-result').innerHTML='';selectedParticipant=null;
 try{const out=await call('admin_participant',{participant_number:document.getElementById('participant-number').value});showParticipant(out.participant);}
 catch(err){participantMessage(participantError(err),true);}
});
document.getElementById('participant-result').addEventListener('submit',async e=>{
 if(e.target.id!=='participant-email-form')return;
 e.preventDefault();
 const p=selectedParticipant;if(!p)return;
 const email=document.getElementById('participant-email').value.trim();
 if(p.email&&p.email.toLowerCase()!==email.toLowerCase()&&!confirm('Het bestaande e-mailadres van '+p.name+' wijzigen naar '+email+'?'))return;
 const b=e.target.querySelector('button');b.disabled=true;participantMessage('');
 try{
  const out=await call('admin_set_email',{participant_number:p.participant_number,email,previous_email:p.email});
  showParticipant(out.participant);
  participantMessage(!out.password_login
   ? (out.participant.password_set?'Opgeslagen. De deelnemer logt in met het bestaande wachtwoord.'+(p.email.toLowerCase()!==email.toLowerCase()?' Bestaande sessies zijn beëindigd.':''):'Opgeslagen. De deelnemer kan nu inloggen op UWFL Floorum met het deelnemersnummer en dit e-mailadres.')
   : (out.participant.password_set?(p.email.toLowerCase()!==email.toLowerCase()?'Opgeslagen. Het wachtwoord blijft hetzelfde; bestaande sessies zijn beëindigd.':'Opgeslagen. Het e-mailadres is ongewijzigd.'):'Opgeslagen. De deelnemer kan via dit e-mailadres een activatielink aanvragen.'));
 }catch(err){participantMessage(participantError(err),true);b.disabled=false;}
});
let officialDraft={id:null,photos:[],busy:false};
const officialForm=document.getElementById('official-form');
function officialMessage(text,error=false){const el=document.getElementById('official-message');el.textContent=text;el.className=error?'uc-error':'';}
function officialError(err){return ({
 pin_limit:'Er zijn al 3 berichten vastgezet. Maak eerst een ander bericht los.',
 too_many_photos:'Je kunt maximaal 4 foto’s toevoegen.',
 notImage:'Alleen foto’s kunnen worden toegevoegd.',
 tooLarge:'Deze foto is te groot.',
 image_too_large:'Deze foto is te groot.',
 invalid_image:'Een foto kon niet worden gelezen.',
 invalid_fields:'Schrijf een bericht of voeg een foto toe (maximaal 2000 tekens).',
 rate_limited:'Te veel pogingen. Probeer het later opnieuw.'
})[err.message]||'Opslaan mislukt. Probeer het opnieuw.';}
function renderOfficial(){
 document.getElementById('official-title').textContent=officialDraft.id?'Officieel bericht bewerken':'Post as UWFL';
 document.getElementById('official-submit').textContent=officialDraft.busy?'Bezig…':officialDraft.id?'Wijzigingen opslaan':'Plaatsen namens UWFL';
 document.getElementById('official-cancel').hidden=!officialDraft.id;
 officialForm.querySelectorAll('button,input,textarea').forEach(el=>el.disabled=officialDraft.busy);
 document.getElementById('official-previews').innerHTML=officialDraft.photos.map((p,i)=>'<div class="ca-preview"><img src="'+esc(p.preview||p.url)+'" alt="Foto '+(i+1)+'"><button type="button" data-official-remove="'+i+'"'+(officialDraft.busy?' disabled':'')+'>Foto verwijderen</button></div>').join('');
}
function resetOfficial(){
 officialDraft={id:null,photos:[],busy:false};officialForm.reset();renderOfficial();
}
document.getElementById('official-files').addEventListener('change',async e=>{
 const files=[...e.target.files];e.target.value='';
 if(officialDraft.busy)return;
 officialDraft.busy=true;officialMessage('');renderOfficial();
 try{
  for(const file of files){
   if(officialDraft.photos.length>=4)throw Error('too_many_photos');
   officialDraft.photos.push(await window.UWFL_COMPRESS_COMMUNITY_PHOTO(file));
  }
 }catch(err){officialMessage(officialError(err),true);}
 officialDraft.busy=false;renderOfficial();
});
document.getElementById('official-previews').addEventListener('click',e=>{
 const b=e.target.closest('[data-official-remove]');if(!b||officialDraft.busy)return;
 officialDraft.photos.splice(Number(b.dataset.officialRemove),1);renderOfficial();
});
document.getElementById('official-cancel').onclick=()=>{if(!officialDraft.busy){resetOfficial();officialMessage('');}};
officialForm.addEventListener('submit',async e=>{
 e.preventDefault();if(officialDraft.busy)return;
 const body=document.getElementById('official-body').value.trim();
 if(!body&&!officialDraft.photos.length){officialMessage(officialError(Error('invalid_fields')),true);return;}
 officialDraft.busy=true;officialMessage('');renderOfficial();
 try{
  const ids=[];
  for(const p of officialDraft.photos){
   if(!p.id){const out=await call('admin_official_upload',{fileData:p.data,width:p.width,height:p.height});p.id=out.photo_id;}
   ids.push(p.id);
  }
  const data={body,photo_ids:ids,pinned:document.getElementById('official-pin').checked};
  if(officialDraft.id)await call('admin_official_edit',{...data,post_id:officialDraft.id});
  else await call('admin_official_post',data);
  const edited=!!officialDraft.id;resetOfficial();
  officialMessage(edited?'Officieel bericht gewijzigd.':'Officieel bericht geplaatst.');
  try{await load();}catch{officialMessage('Opgeslagen. Vernieuw de lijst om het bericht te bekijken.');}
 }catch(err){officialMessage(officialError(err),true);}
 officialDraft.busy=false;renderOfficial();
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-official-edit],[data-official-pin],[data-official-delete]');if(!b)return;
 const id=b.dataset.officialEdit||b.dataset.officialPin||b.dataset.officialDelete;
 const p=officialPosts.find(x=>x.id===id);if(!p)return;
 if(b.dataset.officialEdit){
  if(officialDraft.busy)return;
  if((officialDraft.id||document.getElementById('official-body').value.trim()||officialDraft.photos.length)&&!confirm('Het huidige concept vervangen door dit bericht?'))return;
  officialDraft={id:p.id,photos:(p.photos||[]).map(ph=>({...ph})),busy:false};
  document.getElementById('official-body').value=p.body.trim();
  document.getElementById('official-pin').checked=!!p.pinned;
  officialMessage('');renderOfficial();
  document.getElementById('official-section').scrollIntoView({behavior:'smooth',block:'start'});
  document.getElementById('official-body').focus({preventScroll:true});return;
 }
 if(b.dataset.officialDelete&&!confirm('Dit officiële bericht en alle reacties verwijderen?'))return;
 b.disabled=true;
 try{
  if(b.dataset.officialDelete)await call('admin_official_delete',{post_id:id});
  else await call('admin_official_pin',{post_id:id,pinned:!p.pinned});
  if(officialDraft.id===id){
   if(b.dataset.officialDelete)resetOfficial();
   else document.getElementById('official-pin').checked=!p.pinned;
  }
  await load();
 }catch(err){alert(officialError(err));b.disabled=false;}
});
})();
