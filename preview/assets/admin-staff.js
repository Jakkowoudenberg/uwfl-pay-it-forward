(()=>{
'use strict';
const API=(window.UWFL_LIVE===true?'/.netlify/functions/':'https://app.unitedwoodfloorlayers.com/.netlify/functions/');
const main=document.getElementById('admin-main');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let role='', regs=[], panels=[], helpers=[], audit=[], note='', link='';
function session(){try{return sessionStorage.getItem('uwfl_admin_session')||'';}catch{return '';}}
function headers(){
 const h={'Content-Type':'application/json'};
 const s=session();
 if(s) h['X-Admin-Session']=s;
 else { const auth=window.UWFL_ADMIN_AUTH?.(); if(auth?.adminSession) h['X-Admin-Session']=auth.adminSession; else if(auth?.password) h['X-Admin-Key']=auth.password; }
 return h;
}
async function call(action,data={}){
 const r=await fetch(API+'admin-staff',{method:'POST',cache:'no-store',credentials:'omit',headers:headers(),body:JSON.stringify({action,...data})});
 const out=await r.json().catch(()=>({}));
 if(!r.ok||out.ok===false){const e=new Error(out.error||'error');e.status=r.status;throw e;}
 return out;
}
function fileData(input){
 const file=input?.files?.[0];
 if(!file) return Promise.resolve(null);
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve({fileData:reader.result,fileType:file.type});
  reader.onerror=()=>reject(new Error('image'));
  reader.readAsDataURL(file);
 });
}
function field(name,label,value='',type='text'){
 return '<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'"></label>';
}
function participantForm(row){
 const edit=!!row;
 return '<form class="staff-form" data-staff-form="'+(edit?'registration_edit':'registration_add')+'" data-id="'+(edit?esc(row.id):'')+'">'
  +'<h3>'+(edit?'Deelnemer bewerken':'Deelnemer toevoegen')+'</h3>'
  +'<p>Nieuwe deelnemers komen op <b>in behandeling</b>. Goedkeuren of afwijzen blijft bij de owner.</p>'
  +field('name','Naam',row?.name||'')
  +field('company','Bedrijf',row?.company||'')
  +field('email','E-mail',row?.email||'','email')
  +field('country','Land',row?.country||'')
  +field('phone','Telefoon',row?.phone||'')
  +'<label>Type<select name="type">'+['Maker','Contributor','Participant','Student'].map(t=>'<option'+(row?.type===t?' selected':'')+'>'+t+'</option>').join('')+'</select></label>'
  +field('trade','Vak',row?.trade||'')
  +'<label>Bericht<textarea name="message" rows="3">'+esc(row?.message||'')+'</textarea></label>'
  +'<label>Foto (nodig om later goed te keuren als er nog geen foto is)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label>'
  +'<button class="button" type="button" data-staff-submit>'+(edit?'Opslaan':'Toevoegen')+'</button></form>';
}
function panelForm(row){
 const edit=!!row;
 return '<form class="staff-form" data-staff-form="'+(edit?'panel_edit':'panel_add')+'" data-id="'+(edit?esc(row.id):'')+'">'
  +'<h3>'+(edit?'Paneel bewerken':'Paneel toevoegen')+'</h3>'
  +'<p>Nieuwe panelen komen op <b>in behandeling</b>. Goedkeuren of afwijzen blijft bij de owner.</p>'
  +(edit?'':'<label>Deelnemersnummer<input name="participant_number" required></label>')
  +field('artwork_name','Naam kunstwerk',row?.artwork_name||'')
  +field('first_name','Voornaam',row?.first_name||'')
  +field('last_name','Achternaam',row?.last_name||'')
  +field('company','Bedrijf',row?.company||'')
  +field('wood_species','Houtsoort',row?.wood_species||'')
  +field('pattern','Patroon',row?.pattern||'')
  +field('country_made','Land gemaakt',row?.country_made||'')
  +'<label>Verhaal<textarea name="story" rows="3">'+esc(row?.story||'')+'</textarea></label>'
  +'<label>Foto'+(edit?' (optioneel, wordt toegevoegd)':' (verplicht)')+'<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"'+(edit?'':' required')+'></label>'
  +'<button class="button" type="button" data-staff-submit>'+(edit?'Opslaan':'Toevoegen')+'</button></form>';
}
function lists(){
 return '<section class="staff-panel"><h2>Deelnemers en panelen</h2><p id="staff-note" role="status">'+esc(note)+'</p>'
  +'<div class="staff-grid">'+participantForm()+panelForm()+'</div>'
  +'<h3>Deelnemers</h3><div class="staff-list">'+regs.map(r=>'<details><summary>#'+esc(r.participant_number)+' · '+esc(r.name)+' · '+esc(r.status)+'</summary>'+participantForm(r)+'</details>').join('')+'</div>'
  +'<h3>Panelen</h3><div class="staff-list">'+panels.map(r=>'<details><summary>#'+esc(r.participant_number)+' · '+esc(r.artwork_name)+' · '+esc(r.status)+'</summary>'+panelForm(r)+'</details>').join('')+'</div>'
  +'<p><a href="community-admin.html">Naar Floorum-beheer</a></p></section>';
}
function ownerTools(){
 return '<section class="staff-panel" id="staff-owner"><h2>Helpers en logboek</h2>'
  +'<p>Maak een helper aan. Er wordt geen e-mail verstuurd. Geef de eenmalige link zelf door. De link is 7 dagen geldig en werkt één keer.</p>'
  +'<form id="helper-create" class="staff-form"><label>Naam<input name="name" required></label><label>E-mail<input name="email" type="email" required></label><button class="button" type="button" data-staff-submit>Helper aanmaken</button></form>'
  +(link?'<p class="staff-link"><b>Eenmalige link (nu kopiëren):</b><br><input readonly value="'+esc(link)+'" onclick="this.select()"></p>':'')
  +'<div class="staff-list">'+helpers.map(h=>'<article class="staff-helper"><strong>'+esc(h.name)+'</strong> · '+esc(h.email)+' · '+esc(h.role)+' · '+esc(h.status)
    +'<div class="staff-actions">'
    +(h.status==='disabled'?'<button type="button" data-helper="helper_enable" data-id="'+esc(h.id)+'">Inschakelen</button>':'<button type="button" data-helper="helper_disable" data-id="'+esc(h.id)+'">Uitschakelen</button>')
    +'<button type="button" data-helper="helper_reset" data-id="'+esc(h.id)+'">Nieuw wachtwoordlink</button>'
    +'<button type="button" data-helper="helper_remove" data-id="'+esc(h.id)+'">Verwijderen</button>'
    +'</div></article>').join('')+'</div>'
  +'<h3>Logboek</h3><div class="staff-audit">'+(audit.map(a=>'<p><small>'+esc(new Date(a.created_at).toLocaleString('nl-NL'))+'</small> · '+esc(a.actor_label)+' ('+esc(a.actor_role)+') · '+esc(a.action)+(a.target?' · '+esc(a.target):'')+'</p>').join('')||'<p>Nog geen acties.</p>')+'</div></section>';
}
async function loadLists(){
 const [a,b]=await Promise.all([call('registrations'),call('panels')]);
 regs=a.rows||[]; panels=b.rows||[];
}
async function loadOwner(){
 const [h,a]=await Promise.all([call('helpers'),call('audit')]);
 helpers=h.helpers||[]; audit=a.entries||[];
}
async function showHelper(){
 role='helper';
 try{await loadLists();}catch(e){note='Laden lukt niet.';}
 document.getElementById('staff-root').innerHTML='<div class="admin-shell"><div class="admin-top"><div><span class="admin-badge">Helper</span><h1>UWFL beheer</h1><p>Je kunt deelnemers en panelen toevoegen en bewerken, en het Floorum modereren. Goedkeuren en helpers beheren kan alleen de owner.</p></div><button type="button" class="button outline" data-admin="logout">Uitloggen</button></div>'+lists()+'</div>';
}
let ownerLoading=false;
async function showOwner(){
 role='owner';
 const host=document.getElementById('staff-root');
 if(!host||document.getElementById('staff-owner')||ownerLoading)return;
 ownerLoading=true;
 try{
 try{await Promise.all([loadLists(),loadOwner()]);}catch(e){note='Laden van helpers lukt niet.';}
 const again=document.getElementById('staff-root');
 if(again&&!document.getElementById('staff-owner')) again.insertAdjacentHTML('beforeend',lists()+ownerTools());
 } finally { ownerLoading=false; }
}
async function setupView(token){
 main.hidden=true;
 document.getElementById('staff-root').innerHTML='<div class="admin-shell"><section class="admin-login"><h1>Wachtwoord instellen</h1><p id="setup-info">Link controleren…</p><form id="setup-form" hidden><label>Nieuw wachtwoord (minimaal 10 tekens)<input id="setup-password" type="password" autocomplete="new-password" minlength="10" required></label><label>Herhaal wachtwoord<input id="setup-confirm" type="password" autocomplete="new-password" minlength="10" required></label><button class="button" type="button" data-staff-submit>Opslaan en inloggen</button></form><p id="setup-error" role="alert"></p></section></div>';
 try{
  const info=await call('setup_info',{token});
  document.getElementById('setup-info').textContent=(info.purpose==='reset'?'Nieuw wachtwoord voor ':'Welkom ')+info.name+' ('+info.email+').';
  document.getElementById('setup-form').hidden=false;
  document.getElementById('setup-form').dataset.token=token;
 }catch{document.getElementById('setup-info').textContent='Deze link is ongeldig of verlopen. Vraag de owner om een nieuwe link.';}
}
document.addEventListener('click',event=>{const b=event.target.closest('[data-staff-submit]');if(!b)return;const form=b.closest('form');if(!form)return;form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});
document.addEventListener('submit',async event=>{
 const form=event.target;
 if(form.id==='setup-form'){
  event.preventDefault();
  try{
   const out=await call('setup_password',{token:form.dataset.token,password:document.getElementById('setup-password').value,confirm:document.getElementById('setup-confirm').value});
   try{sessionStorage.setItem('uwfl_admin_session',out.token);}catch{}
   location.hash=''; location.reload();
  }catch(e){document.getElementById('setup-error').textContent=e.message==='invalid_password'?'Gebruik minimaal 10 tekens en twee dezelfde wachtwoorden.':'Opslaan lukt niet. De link kan verlopen zijn.';}
  return;
 }
 if(form.id==='helper-create'){
  event.preventDefault();
  try{
   const out=await call('helper_create',{name:form.name.value,email:form.email.value,role:'helper'});
   link=out.setup_link; note='Helper aangemaakt.';
   document.getElementById('staff-owner')?.remove();
   document.querySelector('.staff-panel')?.remove();
   await showOwner();
  }catch(e){note=e.message==='email_taken'?'Dit e-mailadres bestaat al.':'Aanmaken lukt niet.';}
  return;
 }
 if(form.matches('[data-staff-form]')){
  event.preventDefault();
  const data={action:form.dataset.staffForm};
  if(form.dataset.id) data.id=/^[0-9]+$/.test(form.dataset.id)?Number(form.dataset.id):form.dataset.id;
  for(const el of form.elements){if(el.name&&el.name!=='photo'&&el.name!=='action') data[el.name]=el.value;}
  try{
   const photo=await fileData(form.photo);
   if(photo) Object.assign(data,photo);
   await call(data.action,data);
   note='Opgeslagen.';
   link='';
   if(role==='helper') await showHelper();
   else {document.getElementById('staff-owner')?.remove();document.querySelectorAll('.staff-panel').forEach(n=>n.remove());await showOwner();}
  }catch(e){note='Opslaan lukt niet ('+(e.message||'fout')+').';const n=document.getElementById('staff-note');if(n)n.textContent=note;}
 }
});
document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-helper]'); if(!b)return;
 if(b.dataset.helper==='helper_remove'&&!confirm('Deze helper verwijderen?'))return;
 try{
  const out=await call(b.dataset.helper,{id:b.dataset.id});
  if(out.setup_link) link=out.setup_link;
  document.getElementById('staff-owner')?.remove();
  document.querySelectorAll('.staff-panel').forEach(n=>n.remove());
  await showOwner();
 }catch(e){alert('Actie lukt niet.');}
});
window.UWFL_STAFF={showHelper,showOwner};
const setup=(location.hash.match(/^#setup=([A-Za-z0-9_-]{43})$/)||[])[1];
if(setup) setupView(setup);
})();
