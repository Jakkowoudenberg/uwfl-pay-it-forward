(()=>{
'use strict';
const API='/.netlify/functions/community';
let key='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function call(action,data={}){
 const r=await fetch(API,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-Admin-Key':key},body:JSON.stringify({action,...data})});
 const out=await r.json().catch(()=>({}));
 if(!r.ok||out.ok===false)throw Error(out.error||'error');
 return out;
}
const when=iso=>{try{return new Date(iso).toLocaleString('nl-NL');}catch{return '';}};
async function load(){
 const data=await call('admin_list');
 const open=data.reports.filter(r=>!r.resolved);
 document.getElementById('summary').textContent=data.posts.length+' berichten · '+open.length+' open meldingen';
 const reportsFor=(postId,commentId)=>data.reports.filter(r=>(commentId?r.comment_id===commentId:r.post_id===postId&&!r.comment_id));
 document.getElementById('posts').innerHTML=data.posts.map(p=>{
  const reps=reportsFor(p.id);
  return '<article class="ca-post'+(p.hidden?' is-hidden':'')+'"><strong>'+esc(p.author_name)+'</strong> #'+String(p.participant_number).padStart(4,'0')+' · '+esc(when(p.created_at))+(p.kind==='question'?' · Vraag':p.kind==='intro'?' · Intro':'')+(p.hidden?' · <b>Verborgen</b>':'')+
  '<p>'+esc(p.body).replace(/\n/g,'<br>')+'</p><div class="ca-photos">'+(p.photos||[]).map(ph=>'<img src="'+esc(ph.url)+'" alt="">').join('')+'</div>'+
  reps.map(r=>'<div class="ca-report">Melding van #'+String(r.reporter_number).padStart(4,'0')+(r.resolved?' (afgehandeld)':'')+': '+esc(r.reason||'—')+'</div>').join('')+
  '<div class="ca-row"><button data-hide-post="'+esc(p.id)+'" data-hidden="'+(!p.hidden)+'">'+(p.hidden?'Weer tonen':'Verbergen')+'</button></div>'+
  p.comments.map(c=>'<div class="ca-comment"><strong>'+esc(c.author_name)+'</strong> #'+String(c.participant_number).padStart(4,'0')+(c.hidden?' · <b>Verborgen</b>':'')+'<br>'+esc(c.body)+
   reportsFor(p.id,c.id).map(r=>'<div class="ca-report">Melding van #'+String(r.reporter_number).padStart(4,'0')+(r.resolved?' (afgehandeld)':'')+': '+esc(r.reason||'—')+'</div>').join('')+
   '<div class="ca-row"><button data-hide-comment="'+esc(c.id)+'" data-hidden="'+(!c.hidden)+'">'+(c.hidden?'Reactie weer tonen':'Reactie verbergen')+'</button></div></div>').join('')+
  '</article>';
 }).join('')||'<p>Nog geen berichten.</p>';
}
document.getElementById('login-form').addEventListener('submit',async e=>{
 e.preventDefault();key=document.getElementById('key').value;document.getElementById('key').value='';
 try{await load();document.getElementById('login').hidden=true;document.getElementById('list').hidden=false;}
 catch(err){key='';document.getElementById('login-error').textContent='Inloggen lukt niet.';}
});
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
})();
