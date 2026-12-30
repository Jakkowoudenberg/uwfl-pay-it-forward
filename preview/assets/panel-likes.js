(()=>{
'use strict';
const KEY='uwfl_like_device';
const copy={
 nl:['Vind ik leuk','Like verwijderen','likes'],
 en:['Like this artwork','Remove like','likes'],
 de:['Gefällt mir','Gefällt mir nicht mehr','Likes'],
 fr:['J’aime cette œuvre','Ne plus aimer','j’aime'],
 es:['Me gusta esta obra','Ya no me gusta','me gusta'],
 it:['Mi piace quest’opera','Non mi piace più','mi piace'],
 pt:['Gostar desta obra','Remover gosto','gostos'],
 pl:['Polub to dzieło','Usuń polubienie','polubień']
};
const heart='<svg class="like-heart" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z"/></svg>';
let device='';
try{device=localStorage.getItem(KEY)||'';}catch{}
if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(device)){
 device=(crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16);}));
 try{localStorage.setItem(KEY,device);}catch{}
}
const counts=new Map(),liked=new Set(),busy=new Set();
let loaded=false,lang=()=>document.documentElement.lang?.slice(0,2)||'en';
const labels=()=>copy[lang()]||copy.en;
function paint(button){
 const id=button.dataset.like,on=liked.has(id),count=counts.get(id)||0,[like,unlike]=labels();
 button.setAttribute('aria-pressed',on?'true':'false');
 button.setAttribute('aria-label',(on?unlike:like)+' ('+count+')');
 button.classList.toggle('is-liked',on);
 const span=button.querySelector('.like-count');if(span&&span.textContent!==String(count))span.textContent=String(count);
}
function paintAll(id){for(const b of document.querySelectorAll('[data-like'+(id?'="'+CSS.escape(id)+'"':'')+']'))paint(b);}
function button(id){
 id=String(id);
 return '<button type="button" class="like-button" data-like="'+id.replace(/[^0-9]/g,'')+'" aria-pressed="false">'+heart+'<span class="like-count" aria-hidden="true">'+(counts.get(id)||0)+'</span></button>';
}
async function load(){
 try{
  const r=await fetch('/.netlify/functions/panel-likes',{credentials:'omit',cache:'no-store',headers:{'X-Like-Device':device},signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error();
  const data=await r.json();
  counts.clear();for(const [id,n] of Object.entries(data.counts||{}))counts.set(String(id),Number(n)||0);
  liked.clear();for(const id of data.liked||[])liked.add(String(id));
  loaded=true;
 }catch{}
 paintAll();
}
async function toggle(id){
 if(busy.has(id))return;
 busy.add(id);
 const was=liked.has(id),before=counts.get(id)||0,next=!was;
 if(next)liked.add(id);else liked.delete(id);
 counts.set(id,Math.max(0,before+(next?1:-1)));
 paintAll(id);
 for(const b of document.querySelectorAll('[data-like="'+CSS.escape(id)+'"]')){b.classList.remove('like-pop');void b.offsetWidth;if(next)b.classList.add('like-pop');}
 try{
  const r=await fetch('/.netlify/functions/panel-likes',{method:'POST',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({panel_id:id,device_id:device,liked:next}),signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error();
  const data=await r.json();
  if(typeof data.count==='number')counts.set(id,data.count);
  if(data.liked)liked.add(id);else liked.delete(id);
 }catch{
  if(was)liked.add(id);else liked.delete(id);
  counts.set(id,before);
  for(const b of document.querySelectorAll('[data-like="'+CSS.escape(id)+'"]')){b.classList.add('like-failed');setTimeout(()=>b.classList.remove('like-failed'),900);}
 }
 busy.delete(id);
 paintAll(id);
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-like]');
 if(!b)return;
 e.preventDefault();e.stopPropagation();
 toggle(String(b.dataset.like));
},true);
window.UWFL_LIKES={button,refresh(){paintAll();},reload:load,get loaded(){return loaded;}};
load();
})();
