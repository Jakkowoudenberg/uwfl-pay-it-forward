(()=>{
'use strict';
const C=window.UWFL_CONTENT, LABELS=window.UWFL_UI, locales=window.UWFL_LOCALES;
const LIVE=window.UWFL_LIVE===true;
const API=LIVE?'/.netlify/functions/':'https://app.unitedwoodfloorlayers.com/.netlify/functions/';
let submitting=false;
const main=document.getElementById('main');
let lang='nl', route='', noticeTimer;
const publicLoads=new Map(),searchIndexes=new Map();
let directoryData=null,directoryPromise=null,statsCountry='',directoryFilters={country:'',group:'',search:''};
let joinStep=0, joinDraft={role:'maker'}, joinPhoto=null, uploadStep=0, uploadDraft={}, uploadPhotos=[], sponsorLogo=null, contactDraft={}, ideaDraft={}, formError='';
const contactDrafts={},profileLogos={sponsor:null,organisation:null,'media-partner':null};
try{const saved=localStorage.getItem('uwfl_preview_lang');const detected=(navigator.language||'en').slice(0,2);lang=locales.includes(saved)?saved:(locales.includes(detected)?detected:'en');}catch{lang='en';}
const langIndex=language=>locales.indexOf(language);
const t=k=>window.UWFL_LOCALE_OVERRIDES?.[lang]?.[k]??LABELS[k]?.[langIndex(lang)]??LABELS[k]?.[langIndex('en')]??k;
const languageName=l=>({nl:'Nederlands',en:'English',de:'Deutsch',fr:'Français',es:'Español',it:'Italiano',pt:'Português',pl:'Polski'}[l]||l.toUpperCase());
const jt=()=>({...C.join.en,...(C.join[lang]||{}),contrib_desc:t('contributorDescription')});
const q=k=>(C.languages[lang]||C.languages.en)?.ql?.[k]||C.languages.en.ql[k]||k;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name,size=20)=>{const paths={key:'<circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-4-4 3-3m-6 0 3-3"/>',arrow:'<path d="M4 12h15M13 6l6 6-6 6"/>',chevron:'<path d="m9 5 7 7-7 7"/>',back:'<path d="M20 12H5m6-6-6 6 6 6"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z"/>',panel:'<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M7 3v14h14M3 7h14v14"/>',hand:'<path d="m3 14 4-3 4 2 3-1a2 2 0 0 1 1 4l-5 2-7-1m12-5 4-5a2 2 0 0 1 3 2l-5 9-7 3-7-2"/>',people:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3m1-16a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v3"/>',book:'<path d="M12 5c-3-3-7-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',truck:'<path d="M3 5h12v12H3Zm12 5h4l3 4v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',wood:'<path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4"/>',coin:'<circle cx="12" cy="12" r="9"/><path d="M15 7h-4a3 3 0 0 0 0 6h2a2 2 0 0 1 0 4H8m4-12v14"/>',check:'<path d="m5 12 4 4L19 6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',camera:'<path d="M3 7h4l2-3h6l2 3h4v14H3Z"/><circle cx="12" cy="13" r="4"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',link:'<path d="m9 15 6-6m-6-3 2-2a5 5 0 0 1 7 7l-2 2m-1 5-2 2a5 5 0 0 1-7-7l2-2"/>'};return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.arrow}</svg>`;};
function urlSafe(value){try{const u=new URL(value);return u.protocol==='https:'?u.href:'';}catch{return '';}}
function imageUrl(value){return urlSafe(value);}
const button=(label,href,cls='')=>`<a class="button ${cls}" href="${href}">${label}${icon('arrow',18)}</a>`;
const link=(label,href)=>`<a class="text-link" href="${href}">${label}${icon('arrow',18)}</a>`;
const socialLink=(label,network,asButton=false)=>`<a class="${asButton?'button':'text-link'}" data-social="${network}" href="${window.UWFL_SOCIAL[network]}" target="_blank" rel="noopener noreferrer">${label}${icon('arrow',17)}</a>`;
const brand=()=>`<a class="brand" href="#home" aria-label="United Woodfloor Layers — Pay It Forward"><img src="assets/uwfl-logo.jpg" alt="" width="46" height="46"><span class="brand-name">United <span>Woodfloor Layers</span><small>PAY IT FORWARD</small></span></a>`;
const topicHref=topic=>({join:'#join',makers:'#makers',help:'#help',about:'#about',visitors:'#visitors',deelnemers:'#community',landen:'#community',galerij:'#gallery',upload:'#upload',sponsors:'#partners',sponsorform:'#sponsor',orgs:'#organisations',orgform:'#organisation',panelidea:'#idea',contact:'#contact',suggestions:'#contact/suggestion',specs:'#drawing'}[topic]||'#read/'+topic);
const topicLabel=topic=>({makers:t('audMakers'),help:t('audContributors'),about:t('whoBehind'),visitors:t('purposeMeaning')}[topic]||q(topic));
const audiences=()=>[
 ['audMakers','audMakersText','#makers','panel'],
 ['audContributors','audContributorsText','#help','hand'],
 ['audSponsors','audSponsorsText','#partners','hand'],
 ['audOrganisations','audOrganisationsText','#organisations','people'],
 ['audVisitors','audVisitorsText','#visitors','globe'],
 ['audMedia','audMediaText','#read/press','book']
];
const makerTopics=['paneel','specs','regels','expo','panelidea','upload'];
const infoGroups=()=>[
 ['aboutUWFL',['visitors','project','about','meedoen','filosofie','payitforward','3mensen','ketting','kunstwerk','initiator']],
 ['makingPanel',['makers','help','join','paneel','specs','regels','panelidea','upload','expo']],
 ['peoplePanels',['deelnemers','landen','galerij','sponsors','sponsorform','orgs','orgform']],
 ['newsContact',['kickoff','news','share','press','suggestions','contact','privacy']]
];
function activeAudience(){
 if(route==='join'||route.startsWith('join/'))return joinDraft.role==='maker'?'#makers':'#help';
 if(route==='help')return '#help';
 if(['makers','join','panel','upload','drawing','idea'].includes(route)||makerTopics.some(k=>route==='read/'+k))return '#makers';
 if(['organisations','organisation','partners/organisations','contact/organisation-support'].includes(route))return '#organisations';
 if(route==='partners'||route==='sponsor'||route==='contact/support')return '#partners';
 if(route==='read/press'||route==='contact/media'||route==='media-partner')return '#read/press';
 if(route!=='home')return '#visitors';
 return '';
}
function header(){
 const active=activeAudience(), nav=audiences();
 document.getElementById('preview-note').textContent=t('preview');
 document.querySelector('.skip-link').textContent=({nl:'Ga naar de inhoud',en:'Skip to content',de:'Zum Inhalt',fr:'Aller au contenu',es:'Ir al contenido',it:'Vai al contenuto'}[lang]||'Skip to content');
 const bottomLabel=k=>t('bottom'+k);
 const navItems=bottom=>{
  const items=bottom?[['Join','#join','check'],['Makers','#makers','panel'],['Helpers','#help','hand'],['Sponsors','#partners','coin'],['Organisations','#organisations','people'],['Media','#read/press','book'],['Network','#community','people'],['Panel','#panel','panel'],['Share','#read/share','link'],['Info','#resources','search']]:nav.map(([label,,href,i])=>[t(label),href,i]);
  return items.map(([label,href,i])=>`<a href="${href}"${active===href?' aria-current="page"':''}>${bottom?icon(i,21):''}<span>${bottom?bottomLabel(label):label}</span></a>`).join('');
 };
 const menuLinks=[
  [t('start'),'#home'],[t('allInfo'),'#resources'],[t('myPanel'),'#panel'],[q('specs'),'#drawing'],[t('submitPanel'),'#upload'],[q('galerij'),'#gallery'],[q('payitforward'),'#read/payitforward'],[t('socialShare'),'#read/share'],[q('contact'),'#contact']
 ];
 const names=window.UWFL_INTERFACE_COPY?.[lang]||window.UWFL_INTERFACE_COPY?.en||{home:'Home',people:'Community',panels:'Artworks',join:'Join us',my:'My artwork',more:'More information'};
 const modernNav=['home','people','panels','join'].map(k=>`<a href="/#${k}">${names[k]}</a>`).join('');
 document.getElementById('header').innerHTML=`<div class="shell header-inner">${brand().replace('href="#home"','href="/#home"')}<nav class="desktop-nav" aria-label="${t('audienceNav')}">${modernNav}</nav><div class="header-tools"><a class="panel-shortcut" href="/#upload">${names.my}</a><label class="language"><select id="language" aria-label="${t('language')}">${locales.map(l=>`<option value="${l}" ${l===lang?'selected':''}>${languageName(l)}</option>`).join('')}</select></label><details class="site-menu"><summary aria-label="${names.more}">☰</summary><div>${[[names.home,'/#home'],[names.people,'/#people'],[names.panels,'/#panels'],[names.join,'/#join'],[t('allInfo'),'#resources'],[q('specs'),'#drawing'],[names.logistics||'Logistics','/#logistics'],[t('whoBehind'),'#about'],[q('contact'),'#contact']].map(([label,href])=>`<a href="${href}">${label}</a>`).join('')}<a href="admin.html">${t('adminOpen')}</a></div></details></div></div>`;
 document.getElementById('audience-nav').innerHTML=modernNav;
 document.getElementById('audience-nav').setAttribute('aria-label',t('audienceNav'));
}

function footer(){document.getElementById('footer').innerHTML=`<div class="shell footer-app-tools">${window.UWFL_TOOLS?.buttons(lang)||''}</div><div class="shell compact-footer"><span>UWFL · Pay It Forward</span><nav aria-label="${t('moreInfo')}"><a href="#about">${t('whoBehind')}</a><a href="#resources">${t('allInfo')}</a><a href="#contact">${q('contact')}</a><a href="#read/privacy">${q('privacy')}</a><a href="#read/share">${t('socialShare')}</a><a href="${window.UWFL_SOCIAL.instagram}" data-social="instagram" target="_blank" rel="noopener noreferrer">Instagram ↗</a><a href="${window.UWFL_SOCIAL.facebook}" data-social="facebook" target="_blank" rel="noopener noreferrer">${t('socialFacebook')} ↗</a><a class="admin-entry" href="admin.html">${icon('key',18)}${t('adminOpen')}</a></nav></div>`;}
function parentRoute(){
 if(['drawing','upload','idea'].includes(route)||makerTopics.some(k=>route==='read/'+k))return [t('myPanel'),'#panel'];
 if(route.startsWith('join'))return joinDraft.role==='maker'?[t('audMakers'),'#makers']:[t('audContributors'),'#help'];
 if(route==='about')return [t('audVisitors'),'#visitors'];
 if(route==='contact/support'||route==='sponsor')return [t('audSponsors'),'#partners'];
 if(route==='organisation'||route==='contact/organisation-support')return [t('audOrganisations'),'#organisations'];
 if(route==='contact/media'||route==='media-partner')return [t('audMedia'),'#read/press'];
 return null;
}
const heading=(title,description='',eyebrow='',crumb='')=>{const parent=parentRoute();return `<section class="page-heading"><div class="shell"><nav class="breadcrumbs" aria-label="${t('location')}"><a href="#home">${t('start')}</a>${parent?`<span aria-hidden="true">/</span><a href="${parent[1]}">${parent[0]}</a>`:''}<span aria-hidden="true">/</span><span aria-current="page">${crumb||title.replace(/<[^>]*>/g,' ')}</span></nav><h1>${title}</h1>${description?`<p class="lead">${description}</p>`:''}</div></section>`;};
const taskCard=(title,text,href,i,cls='')=>`<a class="task-card ${cls}" href="${href}"><span class="task-icon">${icon(i,24)}</span><span class="task-copy"><strong>${title}</strong><small>${text}</small></span>${icon('arrow',19)}</a>`;

function contributions(){return `<div class="contributions">${[['wood','materials','materialsText'],['truck','transport','transportText'],['book','knowledge','knowledgeText'],['coin','funding','fundingText']].map(([i,h,p])=>`<div class="contribution"><span class="contribution-icon">${icon(i,25)}</span><div><h3>${t(h)}</h3><p>${t(p)}</p></div></div>`).join('')}</div>`;}
function diagram(){return `<svg viewBox="0 0 460 430" role="img" aria-label="100 × 100 cm, ${esc(t('creative'))} 90 × 90 cm, ${esc(t('frame'))} 5 cm"><defs><marker id="dim" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto-start-reverse"><path d="M6 0 0 3 6 6" fill="none" stroke="#627467" stroke-width="1"/></marker></defs><path d="M69 45H389M69 38v14M389 38v14" fill="none" stroke="#829483"/><text x="229" y="32" text-anchor="middle" fill="#485f50" font-family="DM Sans, sans-serif" font-size="14">100 cm</text><rect x="69" y="76" width="320" height="320" fill="#bd915f"/><path d="M85 76v304h304M69 92h304v304" fill="none" stroke="#6a482c" stroke-width="1.2"/><rect x="85" y="92" width="288" height="288" fill="#f8faf6"/><path d="M112 119h234v234H112Z" fill="none" stroke="#b6c1b2" stroke-dasharray="3 6"/><path d="M217 221h24m-12-12v24" stroke="#718c76" stroke-width="1"/><text x="229" y="260" text-anchor="middle" fill="#263f30" font-family="Manrope, sans-serif" font-size="21">${esc(t('yourStory'))}</text><text x="229" y="285" text-anchor="middle" fill="#697e6e" font-family="DM Sans, sans-serif" font-size="13">90 × 90 cm</text><path d="M36 76v320M29 76h14M29 396h14" fill="none" stroke="#829483"/><text x="23" y="236" text-anchor="middle" transform="rotate(-90 23 236)" fill="#485f50" font-family="DM Sans, sans-serif" font-size="13">100 cm</text><path d="M389 388h24M413 378v-37" fill="none" stroke="#829483"/><text x="413" y="329" text-anchor="middle" fill="#485f50" font-family="DM Sans, sans-serif" font-size="12">5 cm</text></svg>`;}
function purposePoints(){return `<ul class="purpose-points" aria-label="${t('missionLabel')}">${[['Make','panel'],['Learn','book'],['Help','hand'],['Travel','globe']].map(([key,i])=>`<li>${icon(i,21)}<div><strong>${t('mission'+key+'Title')}</strong><p>${t('mission'+key+'Text')}</p></div></li>`).join('')}</ul>`;}
function artworkJourney(showLink=false){return `<section class="journey-section" aria-labelledby="journey-title"><div class="journey-heading"><h2 id="journey-title">${t('journeyTitle')}</h2>${showLink?link(t('collectiveRead'),'#visitors'):''}</div><ol class="artwork-journey">${['Make','Gather','Travel','Gift'].map((key,i)=>`<li data-phase="${key.toLowerCase()}"><span class="journey-number" aria-hidden="true">0${i+1}</span><h3>${t('journey'+key+'Title')}</h3><p>${t('journey'+key+'Text')}</p></li>`).join('')}</ol><p class="journey-open-end">${t('openEnd')}</p><div class="journey-footer"><p class="gift-principle">${icon('check',17)}${t('neverSold')}</p>${link(t('regionalRead'),'#read/expo')}</div></section>`;}
function collectivePurpose(){return `<section class="collective-section" aria-labelledby="collective-title"><h2 id="collective-title">${t('collectiveTitle')}</h2><p>${t('collectiveIntro')}</p><div class="collective-benefits">${['Knowledge','Reach','Craft'].map(key=>`<div><h3>${t('collective'+key+'Title')}</h3><p>${t('collective'+key+'Text')}</p></div>`).join('')}</div></section>`;}
function learningNote(key){return `<p class="learning-note">${icon('book',22)}<span>${t(key)}${key==='makerLearningText'?`<span class="maker-group-help">${t('socialFacebookHelp')}${socialLink(t('socialFacebookCta'),'facebook')}</span>`:''}</span></p>`;}

let communityTimer,communityIndex=0,communityProfiles=[],communityPaused=false;
function communityCopy(key){
 const copy={
 title:{nl:'Ontmoet de community',en:'Meet the community',de:'Lerne die Community kennen',fr:'Découvrez la communauté',es:'Conoce a la comunidad',it:'Incontra la community',pt:'Conheça a comunidade',pl:'Poznaj społeczność'},
 previous:{nl:'Vorige deelnemer',en:'Previous participant'},next:{nl:'Volgende deelnemer',en:'Next participant'},
 pause:{nl:'Pauzeren',en:'Pause'},play:{nl:'Verder rouleren',en:'Resume rotation'}
 };
 return copy[key][lang]||copy[key].en;
}
function communitySpotlight(){
 return `<aside class="founder-card community-spotlight" id="community-spotlight" aria-label="${esc(communityCopy('title'))}"><div id="spotlight-profile"><div class="founder-story"><span class="eyebrow">${communityCopy('title')}</span><p>${t('loading')}</p></div></div><div class="spotlight-controls"><button type="button" data-spotlight="previous" aria-label="${communityCopy('previous')}">‹</button><button type="button" data-spotlight="pause">${communityCopy('pause')}</button><button type="button" data-spotlight="next" aria-label="${communityCopy('next')}">›</button></div></aside>`;
}
function showCommunityProfile(){
 const target=document.getElementById('spotlight-profile');if(!target)return;
 if(!communityProfiles.length){target.innerHTML=`<div class="founder-story"><span class="eyebrow">${communityCopy('title')}</span>${link(t('networkViewAll'),'#community')}</div>`;return;}
 const profile=communityProfiles[communityIndex],p=profile.record,person=profile.source==='participants';
 const name=person||profile.source!=='sponsors'?p.name:p.company;
 const src=imageUrl(person?p.photo_url:p.logo_url),story=String(person?p.message:(p.why||p.role||'')).trim();
 const excerpt=story.length>220?story.slice(0,217).replace(/\s+\S*$/,'')+'…':story;
 target.innerHTML=`<figure class="${person?'spotlight-person':'spotlight-logo'}">${src?`<img src="${src}" alt="${esc(name)}" referrerpolicy="no-referrer">`:icon('people',65)}</figure><div class="founder-story"><span class="eyebrow">${communityCopy('title')}</span><h2>${esc(name)}</h2><p class="spotlight-meta">${esc(directoryRole(profile))} · ${esc(countryName(profile.country)||t('networkCountryMissing'))}</p><p class="spotlight-excerpt">${esc(excerpt)}</p>${link(t('readMore'),directoryHref(profile.group,'',name))}</div>`;
}
async function loadCommunitySpotlight(){
 clearInterval(communityTimer);communityPaused=false;
 try{const data=await getDirectory();if(route!=='home'||!document.getElementById('community-spotlight'))return;
 communityProfiles=data.profiles;communityIndex=0;showCommunityProfile();
 const controls=document.querySelector('.spotlight-controls');if(controls)controls.hidden=communityProfiles.length<2;
 if(communityProfiles.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches)communityTimer=setInterval(()=>{
 const card=document.getElementById('community-spotlight');
 if(!card||route!=='home'){clearInterval(communityTimer);return;}
 if(communityPaused||document.hidden||card.matches(':hover')||card.contains(document.activeElement))return;
 communityIndex=(communityIndex+1)%communityProfiles.length;showCommunityProfile();
 },8000);
 }catch{if(route==='home'){communityProfiles=[];showCommunityProfile();}}
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-spotlight]');if(!button||!communityProfiles.length)return;
 const action=button.dataset.spotlight;
 if(action==='pause'){communityPaused=!communityPaused;button.textContent=communityCopy(communityPaused?'play':'pause');return;}
 communityIndex=(communityIndex+(action==='next'?1:-1)+communityProfiles.length)%communityProfiles.length;showCommunityProfile();
});

function home(){
 const choices=`<section class="welcome-choices" aria-labelledby="start-choices"><h2 id="start-choices">${t('chooseEntrance')}</h2><div class="audience-grid">${audiences().map(([label,description,href,i])=>taskCard(t(label),t(description),href,i)).join('')}</div><p class="choice-help">${t('choiceHelp')} <a href="#resources">${t('allInfo')}</a> · <a href="#contact">${q('contact')}</a></p></section>`;
 main.innerHTML=`<div class="shell welcome-page mission-home route-enter"><div class="welcome-grid"><section class="welcome-intro"><span class="eyebrow">United Wood Floor Layers · Pay It Forward</span><h1>${t('missionTitle').split('\n').map(line=>`<span>${esc(line)}</span>`).join(' ')}</h1><p>${t('missionLead')}</p>${purposePoints()}${window.UWFL_TOOLS?.buttons(lang)||''}</section><section class="welcome-network">${progressStrip()}</section>${communitySpotlight()}</div>${artworkJourney(true)}${choices}<section class="returning-strip"><span>${t('alreadyTakingPart')}</span><div><a href="#drawing">${q('specs')}${icon('arrow',15)}</a><a href="#upload">${t('submitPanel')}${icon('arrow',15)}</a><a href="#panel">${t('participantOverview')}${icon('arrow',15)}</a><a href="#read/share">${t('socialShare')}${icon('arrow',15)}</a></div></section></div>`;
 loadHomeStats();loadCommunitySpotlight();
}
function founderCard(){
 const template=document.createElement('template');template.innerHTML=(C.languages[lang]||C.languages.en).cards.initiator.body;
 const quote=[...template.content.querySelectorAll('p')].find(p=>p.querySelector('strong'))?.textContent||'';
 return `<aside class="founder-card" aria-labelledby="founder-name"><figure><img src="assets/jakko-woudenberg.jpg" alt="${esc(t('founderCaption'))}" width="800" height="533" fetchpriority="high"><figcaption>${t('founderCaption')}</figcaption></figure><div class="founder-story"><span class="eyebrow">${t('founderRole')}</span><h2 id="founder-name">Jakko Woudenberg</h2><blockquote>${esc(quote)}</blockquote>${link(t('founderRead'),'#read/initiator')}</div></aside>`;
}
const directoryGroups=()=>[['makers','networkMakers'],['sponsors','audSponsors'],['organisations','networkOrganisations'],['contributors','networkContributors'],['media','networkMedia']];
function directoryHref(group='',country='',search=''){const params=new URLSearchParams();if(group)params.set('group',group);if(country)params.set('country',country);if(search)params.set('q',search);return '#community'+(params.size?'?'+params:'');}
function directoryJump(compact=false){
 const links=directoryGroups().map(([group,label])=>`<a href="${directoryHref(group)}" data-directory-link="${group}">${t(label)}</a>`).join('');
 return `<nav class="directory-jump${compact?' compact':''}" aria-label="${t('browseCommunity')}"><strong>${t('browseCommunity')}</strong><div><a href="#community">${t('networkAll')}</a>${links}</div></nav>`;
}
function progressStrip(){return `<section class="network-summary" aria-labelledby="network-title"><div class="network-heading"><div><h2 id="network-title">${t('networkTitle')}</h2><p>${t('networkIntro')}</p></div><div class="field"><label for="stats-country">${jt().country}</label><select id="stats-country" disabled><option value="">${t('allCountries')}</option></select></div></div><div class="network-stats"><a href="#community" class="network-stat"><span class="network-number" data-stat="countries">—</span><strong>${t('networkCountries')}</strong><small>${t('networkWorldwide')}</small></a>${directoryGroups().map(([group,label])=>`<a class="network-stat" href="${directoryHref(group,statsCountry)}" data-directory-group="${group}"><span class="network-number" data-stat="${group}">—</span><strong>${t(label)}</strong>${group==='media'&&!LIVE?`<small>${t('networkMediaPending')}</small>`:''}</a>`).join('')}</div><div class="network-all">${link(t('networkViewAll'),directoryHref('',statsCountry))}</div><p id="stats-error" class="stats-error" role="status" hidden></p></section><a class="network-event" href="#read/expo"><div><span class="eyebrow">${t('plannedNext')}</span><strong>NWFA Expo 2027 · Texas</strong></div><span>${t('expoDate')}${icon('arrow',19)}</span></a>`;}
function moderationNote(){return `<div class="moderation-note">${icon('check',23)}<div><strong>${t('moderationTitle')}</strong><p>${t('moderationText')}</p></div></div>`;}
function numberedSteps(labels){return `<ol class="simple-steps">${labels.map((label,i)=>`<li><span>${i+1}</span><p>${label}</p></li>`).join('')}</ol>`;}
function enquiryStrip(href='#contact'){return `<div class="enquiry-strip"><div><strong>${t('helpNeed')}</strong><p>${t('privateEnquiry')}</p></div>${button(t('askContact'),href,'outline')}</div>`;}
function makers(){
 main.innerHTML=`${heading(t('audMakers'),t('freeInclusive'))}<section class="page-content"><div class="shell audience-page">${directoryJump(true)}<div class="maker-entry"><div><span class="eyebrow">${t('howLabel')}</span><h2>${t('makeTitle')}</h2><p>${t('makeText')}</p><p>${t('helpText')}</p><div class="actions">${button(t('signUp'),'#join/maker')}${link(t('expoDetails'),'#read/expo')}</div></div><div class="maker-facts"><strong>1 m²</strong><span>${t('perMaker')}</span><strong>3</strong><span>${t('helpPeople')}</span></div></div>${learningNote('makerLearningText')}<div class="task-grid">${taskCard(q('specs'),t('drawingHelp'),'#drawing','panel')}${taskCard(q('regels'),t('rulesHelp'),'#read/regels','check')}${taskCard(q('panelidea'),t('ideaHelp'),'#idea','wood')}</div><section class="explain-section"><h2>${t('makerSteps')}</h2>${numberedSteps([t('makerStep1'),t('makerStep2'),t('makerStep3')])}</section><div class="compact-faq"><h2>${t('beforeStart')}</h2><details open><summary>${t('costQuestion')}</summary><div>${t('costAnswer')}<p>${link(t('askContact'),'#contact')}</p></div></details>${[1,3,4].map(n=>`<details><summary>${t('faq'+n)}</summary><div>${t('answer'+n)}${n===4?`<p>${link(t('expoDetails'),'#read/expo')}</p>`:''}</div></details>`).join('')}</div>${enquiryStrip()}</div></section>`;
}
function visitors(){main.innerHTML=`${heading(t('purposeMeaning'),t('heroIntro'))}<section class="page-content"><div class="shell audience-page visitor-page">${collectivePurpose()}${artworkJourney()}<div class="task-grid visitor-tasks">${taskCard(t('helpWithoutPanel'),t('helpEntryText'),'#help','hand')}${taskCard(t('meetMakers'),t('peopleIntro'),'#community','people')}${taskCard(t('founderRead'),'Jakko Woudenberg · Dutch Wood Artist','#read/initiator','book')}</div><p class="visitor-original">${link(t('readProject'),'#read/project')}</p>${progressStrip()}<p class="fineprint">${t('stageNote')}</p>${enquiryStrip()}</div></section>`;loadHomeStats();}
function helpPage(){const j=jt();main.innerHTML=`${heading(t('audContributors'),t('helpIntro'))}<section class="page-content"><div class="shell audience-page contributors-page">${directoryJump(true)}<div class="task-grid help-tasks">${taskCard(t('helpContribute'),j.contrib_desc,'#join/contributor','hand')}${taskCard(t('helpRegister'),j.part_desc,'#join/participant','people')}${taskCard(t('helpStudent'),j.student_desc,'#join/student','book')}</div><div class="help-intro"><h2>${q('3mensen')}</h2><p>${t('answer3')}</p><p>${t('helpExamples')}</p>${link(q('3mensen'),'#read/3mensen')}</div><div class="preparation"><h2>${t('beforeStart')}</h2><p>${t('prepareRegistration')}</p>${moderationNote()}</div>${enquiryStrip()}</div></section>`;}
function aboutPage(){main.innerHTML=`${heading(t('whoBehind'),t('projectResponsibility'))}<section class="page-content"><div class="shell audience-page"><div class="about-grid">${founderCard()}<div class="about-content"><h2>${t('projectStage')}</h2><p>${t('heroIntro')}</p>${progressStrip()}<p class="fineprint">${t('stageNote')}</p><div class="about-principles">${regionalNotice()}<h3>${t('collectiveTitle')}</h3><p>${t('collectiveIntro')}</p>${link(t('collectiveRead'),'#visitors')}<h3>${q('kunstwerk')}</h3><p>${t('answer2')}</p><h3>${t('equal')}</h3><p>${t('equalVisibility')}</p></div>${moderationNote()}</div></div>${enquiryStrip()}</div></section>`;loadHomeStats();}
function pressPage(){main.innerHTML=`${heading(q('press'),t('heroIntro'))}<section class="page-content"><div class="shell audience-page"><div class="press-layout"><div class="press-downloads"><h2>${t('pressAvailable')}</h2><p>${t('pressNote')}</p><div class="actions"><a class="button" href="assets/press/UWFL-press-kit.zip" download>${icon('download',18)}${t('pressKit')} <small>ZIP</small></a>${button(t('pressContact'),'#contact/media','outline')}</div><div class="press-file-list"><a href="assets/press/UWFL-project-${lang}.txt" download><span>${t('pressFactSheet')} · ${lang.toUpperCase()}</span><small>TXT</small>${icon('download',18)}</a><a href="assets/jakko-woudenberg.jpg" download="Jakko-Woudenberg-Bram-Belloni.jpg"><span>${t('pressPortrait')}</span><small>JPG</small>${icon('download',18)}</a><a href="assets/uwfl-logo.jpg" download="UWFL-logo.jpg"><span>${t('pressLogo')}</span><small>JPG</small>${icon('download',18)}</a></div><p class="press-credit">${t('pressCredits')}</p></div><figure class="press-portrait"><img src="assets/jakko-woudenberg.jpg" alt="${esc(t('founderCaption'))}" width="800" height="533"><figcaption>${t('founderCaption')}</figcaption></figure></div><section class="media-contribution"><h2>${t('networkMedia')}</h2><p>${t('networkMediaHint')}</p><div class="actions">${button(t('mediaRegister'),'#media-partner')}${link(t('networkViewAll'),directoryHref('media'))}</div></section>${progressStrip()}<p class="fineprint">${t('stageNote')}</p><div class="enquiry-strip"><div><strong>${q('galerij')}</strong><p>${t('pressPanelNote')}</p></div>${button(q('galerij'),'#gallery','outline')}</div><div class="press-about"><p>${t('answer2')}</p>${link(t('whoBehind'),'#about')}</div></div></section>`;loadHomeStats();}
function panelHub(){
 main.innerHTML=`${heading(t('myPanel'),t('panelHubIntro'))}<section class="page-content"><div class="shell audience-page"><div class="task-grid panel-tasks">${taskCard(q('specs'),t('drawingHelp'),'#drawing','panel')}${taskCard(t('submitPanel'),t('uploadHelp'),'#upload','camera')}${taskCard(t('expoDetails'),t('planningHelp'),'#read/expo','truck')}${taskCard(q('regels'),t('rulesHelp'),'#read/regels','check')}${taskCard(q('panelidea'),t('ideaHelp'),'#idea','wood')}${taskCard(q('galerij'),t('galleryHelp'),'#gallery','people')}</div><div class="panel-social-links">${link(t('socialShare'),'#read/share')}${socialLink(t('socialFacebookCta'),'facebook')}</div><div class="help-strip"><span>${t('helpNeed')}</span>${link(q('contact'),'#contact')}</div></div></section>`;
}

const regionalGroups=()=>[['americas','regionAmericas'],['eu','regionEU'],['other','regionOther']];
function regionalNotice(){return `<aside class="regional-notice"><strong>${t('regionalTitle')}</strong><p>${t('regionalIntro')}</p>${link(t('regionalRead'),'#read/expo')}</aside>`;}
function shippingAdvice(){
 const value=uploadDraft['shipping-country']==='Other'?uploadDraft['shipping-country-other']:uploadDraft['shipping-country'];
 if(!value)return '';
 const region=window.UWFL_SHIPPING.regionForCountry(value),label=regionalGroups().find(([key])=>key===region)[1];
 return `<div class="shipping-advice" role="status" data-shipping-region="${region}"><strong>${t('shippingReview')}: ${t(label)}</strong><p>${t(region+'Text')}</p><p>${t('approvalSeparate')}</p></div>`;
}
function logisticsPage(){
 const selected=new URLSearchParams(location.hash.split('?')[1]||'').get('region');
 const date=new Intl.DateTimeFormat(lang,{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(window.UWFL_REGIONAL.updated+'T12:00:00Z'));
 main.innerHTML=`${heading(t('logisticsTitle'),t('logisticsLead'))}<section class="page-content"><div class="shell audience-page logistics-page">
 <section class="regional-routes" aria-labelledby="regions-title"><h2 id="regions-title">${t('regionsTitle')}</h2><div class="regional-cards">${regionalGroups().map(([key,label])=>`<details class="region-card" data-region="${key}"${selected===key?' open':''}><summary><span><strong>${t(label)}</strong><small>${t(key+'Status')}</small></span></summary><div><p>${t(key+'Text')}</p>${link(t('askContact'),'#contact')}</div></details>`).join('')}</div></section>
 <section class="private-delivery"><span class="task-icon">${icon('mail',24)}</span><div><h2>${t('privateTitle')}</h2><p>${t('privateText')}</p><p class="delivery-principle">${t('approvalSeparate')}</p></div></section>
 <section class="regional-expo"><span class="status-label">${t('confirmed')} · ${t('plannedNext')}</span><h2>${t('expoPlace')}</h2><p class="expo-date">${t('expoDate')}</p><p>${t('expoIntro')}</p><details class="expo-schedule"><summary>${t('expoSchedule')}</summary><div><p>${t('expoSelection')}</p><ul><li>${t('photoDeadline')}</li><li>${t('arrivalDeadline')}</li></ul><p class="delivery-principle">${t('expoDatesNote')}</p></div></details></section>
 <section class="regional-growth"><h2>${t('regionalTitle')}</h2><p>${t('regionalIntro')}</p><p class="delivery-principle">${t('openEnd')}</p>${artworkJourney()}</section>
 <details class="packing-note"><summary>${t('packingTitle')}</summary><div><p>${t('packingText')}</p>${link(q('paneel'),'#read/paneel')}</div></details>
 <div class="enquiry-strip"><div><strong>${t('contactTransport')}</strong><p>${t('contactTransportText')}</p></div>${button(t('askContact'),'#contact/support','outline')}</div><p class="logistics-updated">${t('updated')}: ${date}</p>
 </div></section>`;
}

async function getPublic(name){
 if(!['participants','sponsors','organisations','panels',...(LIVE?['media']:[])].includes(name))throw new Error('Unsupported read');
 if(publicLoads.has(name))return publicLoads.get(name);
 const pending=(async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);try{const r=await fetch(API+name,{method:'GET',signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('Unavailable');const data=await r.json();if(!Array.isArray(data))throw new Error('Invalid data');return shuffled(data);}finally{clearTimeout(timer);}})();
 publicLoads.set(name,pending);
 try{return await pending;}catch(error){publicLoads.delete(name);throw error;}
}
function countryName(value){return window.UWFL_COMMUNITY.countryLabel(value,lang);}
async function getDirectory(){
 if(directoryData)return directoryData;
 if(!directoryPromise)directoryPromise=(async()=>{
  const names=['participants','sponsors','organisations',...(LIVE?['media']:[])],results=await Promise.allSettled(names.map(getPublic)),sources={},failed=[];
  results.forEach((result,i)=>{if(result.status==='fulfilled')sources[names[i]]=result.value;else failed.push(names[i]);});
  return directoryData={profiles:shuffled(window.UWFL_COMMUNITY.profiles(sources)),failed};
 })().catch(error=>{directoryPromise=null;throw error;});
 return directoryPromise;
}
function directoryCountries(){return [...new Set((directoryData?.profiles||[]).map(p=>p.country).filter(Boolean))].sort((a,b)=>countryName(a).localeCompare(countryName(b),lang));}
function countryOptions(selected=''){return `<option value="">${t('allCountries')}</option>`+directoryCountries().map(code=>`<option value="${esc(code)}" ${code===selected?'selected':''}>${esc(countryName(code))}</option>`).join('');}
function sourceForGroup(group){return ['makers','contributors'].includes(group)?'participants':group;}
function renderHomeStats(){
 if(!directoryData)return;
 const profiles=directoryData.profiles.filter(p=>!statsCountry||p.country===statsCountry);
 document.querySelectorAll('[data-stat]').forEach(el=>{const group=el.dataset.stat;const available=(LIVE||group!=='media')&&(group==='countries'?!directoryData.failed.length:!directoryData.failed.includes(sourceForGroup(group)));el.textContent=available?(group==='countries'?directoryCountries().length:profiles.filter(p=>p.group===group).length):'—';if(!available)el.title=t(group==='media'?'networkMediaPending':'unavailable');else el.removeAttribute('title');});
 document.querySelectorAll('[data-directory-group]').forEach(el=>el.href=directoryHref(el.dataset.directoryGroup,statsCountry));
 const all=document.querySelector('.network-all a');if(all)all.href=directoryHref('',statsCountry);
 const error=document.getElementById('stats-error');if(error){error.hidden=!directoryData.failed.length;error.textContent=t('networkPartial');}
}
async function loadHomeStats(){const expectedRoute=route;try{await getDirectory();if(route!==expectedRoute)return;const select=document.getElementById('stats-country');if(select){select.innerHTML=countryOptions(statsCountry);select.disabled=false;}renderHomeStats();}catch{if(route!==expectedRoute)return;const el=document.getElementById('stats-error');if(el){el.hidden=false;el.textContent=t('unavailable');}}}
function cleanContent(html){const template=document.createElement('template');template.innerHTML=html;template.content.querySelectorAll('script,iframe,object,embed').forEach(e=>e.remove());template.content.querySelectorAll('*').forEach(el=>{const oldClick=el.getAttribute('onclick')||'';const match=oldClick.match(/(?:splashInfo|showCard)\(['"]([^'"]+)['"]/);if(el.tagName==='A'){let href=el.getAttribute('href')||'';if(match)href=topicHref(match[1]);else if(/openContact/.test(oldClick))href='#contact';if(href.startsWith('#')||href.startsWith('mailto:')||urlSafe(href)){el.setAttribute('href',href);if(urlSafe(href)){el.setAttribute('target','_blank');el.setAttribute('rel','noopener noreferrer');}}else el.removeAttribute('href');}for(const a of [...el.attributes])if(a.name.startsWith('on')||a.name==='style')el.removeAttribute(a.name);if(el.tagName==='BUTTON')el.remove();});return template.innerHTML;}
function sideNav(topic){
 const group=infoGroups().find(([,items])=>items.includes(topic))||infoGroups()[0];
 return `<nav class="reader-nav" aria-label="${t('moreInfo')}"><details class="topic-switcher"><summary>${t('relatedTopics')}</summary><div>${group[1].map(k=>`<a href="${topicHref(k)}" ${topic===k?'aria-current="page"':''}>${topicLabel(k)}${icon('arrow',15)}</a>`).join('')}<a class="all-topics-link" href="#resources">${t('allInfo')}${icon('search',16)}</a></div></details></nav>`;
}

function privacyContent(){
 const optional={nl:' — als je er een uploadt —',en:' — if you upload one —',de:' — falls du eines hochlädst —',fr:' — si vous en ajoutez une —',es:' — si subes una —',it:' — se ne carichi una —'};
 const oldTail={nl:'Wil je dit niet? Upload dan geen foto’s, of neem contact met ons op.',en:'Don’t want this? Then don’t upload photos, or get in touch with us.',de:'Möchtest du das nicht? Dann lade keine Fotos hoch oder kontaktiere uns.',fr:'Tu ne le souhaites pas ? Alors n’envoie pas de photos, ou contacte-nous.',es:'¿No lo deseas? Entonces no subas fotos, o contáctanos.',it:'Non lo vuoi? Allora non caricare foto, o contattaci.'};
 const contentLanguage=C.languages[lang]||C.languages.en;
 const template=document.createElement('template');template.innerHTML=cleanContent(contentLanguage.cards.privacy.body.replace(optional[lang]||optional.en,'').replace(oldTail[lang]||oldTail.en,esc(t('privacyReuseQuestion'))));
 const paragraphs=template.content.querySelectorAll('p');
 if(paragraphs[0])paragraphs[0].append(' '+t('privacyPhoto'));
 if(paragraphs[2])paragraphs[2].textContent=t('privacyContacts');
 return template.innerHTML;
}
function initiatorContent(body){
 const copy={
  nl:'Maar dit project gaat niet over mij. Het gaat over alle makers, bijdragers, sponsors, organisaties en mensen wereldwijd die besluiten mee te doen en iets goeds door te geven.',
  en:'But this project is not about me. It is about all the makers, contributors, sponsors, organisations and people around the world who choose to take part and pass something good forward.',
  de:'Aber dieses Projekt handelt nicht von mir. Es handelt von allen Machern, Unterstützern, Sponsoren, Organisationen und Menschen weltweit, die sich anschließen und etwas Gutes weitergeben.',
  fr:'Mais ce projet ne parle pas de moi. Il parle de tous les créateurs, contributeurs, sponsors, organisations et personnes dans le monde qui choisissent de participer et de transmettre quelque chose de bon.',
  es:'Pero este proyecto no trata de mí. Trata de todos los creadores, colaboradores, patrocinadores, organizaciones y personas de todo el mundo que deciden participar y transmitir algo bueno.',
  it:'Ma questo progetto non riguarda me. Riguarda tutti i creatori, contributori, sponsor, organizzazioni e persone nel mondo che scelgono di partecipare e trasmettere qualcosa di buono.'
 };
 const template=document.createElement('template');template.innerHTML=cleanContent(body);
 const p=document.createElement('p');p.innerHTML=`${copy[lang]||copy.en} <a href="#community">${t('networkViewAll')}</a>.`;
 const last=template.content.lastElementChild;
 template.content.insertBefore(p,last&&last.tagName==='P'?last:null);
 return template.innerHTML;
}
function reader(topic){if(topic==='expo'){logisticsPage();return;}if(topic==='press'){pressPage();return;}const contentLanguage=C.languages[lang]||C.languages.en;const card=contentLanguage.cards[topic]||C.languages.en.cards[topic];if(!card){resources();return;}const title=card.title.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+/u,'');main.innerHTML=`${heading(esc(title),'',t('movement'),q(topic))}<section class="page-content"><div class="shell reader-layout">${sideNav(topic)}<article class="reader">${topic==='initiator'?`<figure class="reader-image"><img src="assets/jakko-woudenberg.jpg" alt="${esc(t('founderCaption'))}" width="800" height="533"><figcaption>${t('founderCaption')}</figcaption></figure>`:''}${['project','kunstwerk'].includes(topic)?regionalNotice():''}${topic==='project'?`<div class="media-actions">${button(t('helpWithoutPanel'),'#help')}${button(t('meetMakers'),'#community','outline')}</div>`:''}${['news','kickoff'].includes(topic)?`<div class="reader-update">${link(t('newsCurrent'),'#read/expo')}</div>`:''}${topic==='privacy'?privacyContent():topic==='share'?sharingContent(card.body):topic==='initiator'?initiatorContent(card.body):cleanContent(card.body)}${topic==='privacy'?moderationNote():''}<div class="route-footer">${topic==='initiator'?button(t('networkViewAll'),'#community'):button(t('join'),'#join')}${button(t('allInfo'),'#resources','outline')}</div></article></div></section>`;}
function sharingContent(body){
 const template=document.createElement('template');template.innerHTML=cleanContent(body);
 const list=template.content.querySelector('ul');
 if(list){
  const instructions=document.createElement('div');instructions.className='social-instructions';
  instructions.innerHTML=`<div class="social-guide"><section class="social-card" aria-labelledby="instagram-heading"><span class="eyebrow">${t('socialInstagramAudience')}</span><h2 id="instagram-heading">Instagram</h2><h3>${t('socialInstagramTitle')}</h3><p>${t('socialInstagramIntro')}</p><ol>${[1,2,3].map(n=>`<li>${t('socialInstagramStep'+n)}</li>`).join('')}</ol>${socialLink(t('socialInstagramCta'),'instagram',true)}</section><section class="social-card" aria-labelledby="facebook-heading"><span class="eyebrow">${t('socialFacebookAudience')}</span><h2 id="facebook-heading">${t('socialFacebook')}</h2><h3>${t('socialFacebookTitle')}</h3><p>${t('socialFacebookIntro')}</p><ul>${['Work','Questions','Knowledge'].map(k=>`<li>${t('socialFacebook'+k)}</li>`).join('')}</ul>${socialLink(t('socialFacebookCta'),'facebook',true)}</section></div><p class="social-app-note">${t('socialAppNote')} ${link(t('submitPanel'),'#upload')}</p>`;
  list.replaceWith(instructions);
 }
 // Keep the existing story; make the existing all-participants paragraph's channel explicit.
 const allParticipants=template.content.querySelector('.qcard strong');
 if(allParticipants)allParticipants.prepend('Instagram · ');
 return template.innerHTML;
}
function plainText(html){const node=document.createElement('div');node.innerHTML=html||'';return (node.textContent||'').replace(/\s+/g,' ').trim();}
function normaliseSearch(text){return String(text).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase(lang).replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
function searchIndex(){
 if(searchIndexes.has(lang))return searchIndexes.get(lang);
 const hints=window.UWFL_EXPERIENCE.search[lang]||window.UWFL_EXPERIENCE.search.en,index=new Map();
 const hintKey={sponsors:'partners',sponsorform:'partners',orgs:'organisations',orgform:'organisations',specs:'makers',paneel:'makers'};
 for(const [group,topics] of infoGroups())for(const topic of topics){
  const contentLanguage=C.languages[lang]||C.languages.en;
  const extra=({visitors:t('heroIntro')+' '+t('collectiveIntro')+' '+['Knowledge','Reach','Craft'].map(k=>t('collective'+k+'Text')).join(' ')+' '+t('answer2'),makers:t('costQuestion')+' '+t('costAnswer'),help:t('helpIntro')+' '+t('contributorDescription')+' '+t('helpExamples'),about:t('projectResponsibility'),share:plainText(sharingContent(contentLanguage.cards.share.body)),privacy:plainText(privacyContent()),press:t('heroIntro')+' '+t('pressNote'),join:t('prepareRegistration')+' '+t('moderationText'),sponsorform:t('prepareProfile')+' '+t('moderationText'),orgform:t('organisationProfileIntro')+' '+t('prepareProfile'),sponsors:t('partnerIntro')+' '+t('supportProcess1'),orgs:t('organisationIntro')+' '+t('groupProcess2'),upload:t('uploadIntro')+' '+t('moderationText')})[topic]||'';
  const body=extra||plainText(contentLanguage.cards[topic]?.body||'');
  index.set(topic,{text:normaliseSearch([topicLabel(topic),t(group),body,hints[hintKey[topic]||topic]||''].join(' ')),body});
 }
 searchIndexes.set(lang,index);return index;
}
function resourceGroups(query=''){
 const term=normaliseSearch(query),index=searchIndex();
 const stopwords=normaliseSearch('hoe kan ik mijn het de een waar wat is moet ik doen how can I my the a where what do wie kann ich mein der die das wo was comment puis je mon le la les où quoi cómo puedo mi el la los dónde qué come posso mio il lo dove cosa').split(' ');
 const terms=term.split(' ').filter(word=>word&&!stopwords.includes(word));
 let count=0;
 const groups=infoGroups().map(([label,items])=>{
  const matches=items.filter(k=>!term||(terms.length?terms:[term]).every(word=>index.get(k).text.includes(word)));
  count+=matches.length;
  if(!matches.length)return '';
  return `<details class="resource-group" ${term?'open':''}><summary>${t(label)}<span class="topic-count">${matches.length}</span></summary><div>${matches.map(k=>`<a href="${topicHref(k)}"><span>${topicLabel(k)}${term&&index.get(k).body?`<small>${esc(index.get(k).body.slice(0,155))}${index.get(k).body.length>155?'…':''}</small>`:''}</span>${icon('arrow',17)}</a>`).join('')}</div></details>`;
 }).join('');
 return `<p class="search-result-count" role="status">${term?`${count} ${t('searchMatches')}`:''}</p>`+(groups||`<p class="resource-empty">${t('noTopics')}</p>`);
}
function resources(){main.innerHTML=`${heading(t('allInfo'),t('searchHelp'))}<section class="page-content"><div class="shell audience-page"><div class="field topic-search"><label for="topic-search">${t('searchTopics')}</label><div>${icon('search',20)}<input id="topic-search" type="search" autocomplete="off" placeholder="${esc(t('searchExample'))}" aria-controls="topic-results"></div></div><div class="quick-topics"><a href="#read/expo">${t('expoDetails')}</a><a href="#makers">${t('costQuestion')}</a><a href="#help">${t('helpWithoutPanel')}</a></div><div id="topic-results" class="resource-list">${resourceGroups()}</div><div class="help-strip"><span>${t('helpNeed')}</span>${link(q('contact'),'#contact')}</div></div></section>`;}

function field(id,label,type='text',value='',options={}){const req=(options.required?'required':'')+(options.hint?` aria-describedby="${id}-hint"`:'');return `<div class="field"><label for="${id}">${label}${options.required?' *':''}${options.optional?` <span class="muted">(${t('optional')})</span>`:''}</label>${type==='textarea'?`<textarea id="${id}" name="${id}" ${req} maxlength="${options.max||4000}" ${options.placeholder?`placeholder="${esc(options.placeholder)}"`:''}>${esc(value)}</textarea>`:`<input id="${id}" name="${id}" type="${type}" value="${esc(value)}" ${req} ${options.max?`maxlength="${options.max}"`:''} ${options.placeholder?`placeholder="${esc(options.placeholder)}"`:''} ${options.autocomplete?`autocomplete="${options.autocomplete}"`:''}>`}${options.hint?`<small id="${id}-hint">${options.hint}</small>`:''}</div>`;}
function countryField(id,value='',label=jt().country){const unique=window.UWFL_COMMUNITY.countryCodes;let dn;try{dn=new Intl.DisplayNames([lang],{type:'region'});}catch{}const countries=unique.map(code=>({code,name:dn?.of(code)||code})).sort((a,b)=>a.name.localeCompare(b.name,lang));return `<div class="field"><label for="${id}">${label}${id==='profile-country'?'':' *'}</label><select id="${id}" name="${id}" ${id==='profile-country'?'':'required'}><option value="">${jt().country_select}</option>${countries.map(c=>`<option value="${c.code}" ${value===c.code?'selected':''}>${esc(c.name)}</option>`).join('')}<option value="Other" ${value==='Other'?'selected':''}>${lang==='nl'?'Anders':lang==='de'?'Andere':lang==='fr'?'Autre':lang==='es'?'Otro':lang==='it'?'Altro':'Other'}</option></select>${value==='Other'?field(id+'-other',jt().country,'text',(id==='country'?joinDraft:id==='shipping-country'?uploadDraft:contactDraft)[id+'-other'],{required:true,max:100}):''}</div>`;}
function errorMarkup(){return `<div id="form-error" class="form-error" role="alert" ${formError?'':'hidden'}>${esc(formError)}</div>`;}
function setError(text){formError=text;const el=document.getElementById('form-error');if(el){el.hidden=!text;el.textContent=text;if(text)el.scrollIntoView({block:'nearest',behavior:'smooth'});}}
function capture(){const form=document.getElementById('work-form');if(!form)return;const values={};for(const [k,v]of new FormData(form))if(typeof v==='string')values[k]=v;const kind=form.dataset.kind;if(kind==='join')joinDraft={...joinDraft,...values};if(kind==='upload')uploadDraft={...uploadDraft,...values};if(kind==='contact'||kind==='sponsor'||kind==='organisation'||kind==='media-partner'){const context=form.dataset.context||'';contactDraft={...(contactDrafts[context]||{}),...values};contactDrafts[context]=contactDraft;}if(kind==='idea')ideaDraft={...ideaDraft,...values};}
function workAside(step,labels,title=t('joinAside')){return `<aside class="work-aside"><h2>${title}</h2><ol class="stepper">${labels.map((s,i)=>`<li class="${i===step?'current':i<step?'done':''}" ${i===step?'aria-current="step"':''}><span>${i<step?icon('check',14):i+1}</span>${s}</li>`).join('')}</ol><p>${t('freeInclusive')}</p><div class="mini-support">${t('helpNeed')}<br><a href="#contact">${t('askContact')} ↗</a></div></aside>`;}
function formActions(step,last=false){return `<div class="form-actions">${step>0?`<button type="button" class="button outline" data-action="previous">${icon('back',17)}${t('back')}</button>`:`<span>${t('required')} *</span>`}<button class="button" type="submit">${t(last?'checkPreview':'next')}${icon(last?'check':'arrow',18)}</button></div>`;}
function fileInput(id,label,multiple=false,files=[]){return `<div class="field"><label for="${id}">${label} *</label><div class="file-field"><input id="${id}" name="${id}" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" ${multiple?'multiple':''} aria-required="true" aria-describedby="${id}-hint"><small id="${id}-hint">${t('imageHint')}</small><div id="${id}-preview" class="image-preview">${files.map(f=>`<img src="${f.url}" alt="${esc(f.file.name)}"><small>${esc(f.file.name)}</small>`).join('')}</div></div></div>`;}
function join(){const j=jt(),d=joinDraft;const labels=['stepRole','stepDetails','stepStory','stepReview'].map(t);let body='';if(joinStep===0){const roles=[['maker','panel','maker'],['participant','hand','part'],['contributor','book','contrib'],['student','people','student']];body=`<h2>${t('chooseRoute')}</h2><p class="form-intro">${t('joinIntro')}</p><div class="role-grid">${roles.map(([role,i,k])=>`<label class="role-card"><input type="radio" name="role" value="${role}" ${d.role===role?'checked':''} required>${icon(i,25)}<strong>${esc(j[k+'_title'])}</strong><p>${esc(j[k+'_desc'])}</p></label>`).join('')}</div><p class="fineprint">${t('supportMovement')}? <a class="text-button" href="#partners">${t('support')} ↗</a></p>`;}else if(joinStep===1){body=`<h2>${t('stepDetails')}</h2><p class="form-intro">${t('detailsIntro')}</p>${field('name',j.name,'text',d.name,{required:true,autocomplete:'name',max:120})}${field('company',j.company,'text',d.company,{optional:true,autocomplete:'organization',max:150})}${field('email',j.email,'email',d.email,{required:true,autocomplete:'email'})}<div class="field-row">${countryField('country',d.country)}${field('phone',t('phone'),'tel',d.phone,{required:true,autocomplete:'tel',hint:t('phoneHint')})}</div>${d.role==='maker'?field('trade',j.trade||'Trade','text',d.trade,{required:true,placeholder:j.trade_ph||'',max:150}):''}`;}else if(joinStep===2){body=`<h2>${t('stepStory')}</h2><p class="form-intro">${t('storyIntro')}</p>${field('story',j.label_default,'textarea',d.story,{required:true,placeholder:j.story_ph||'',max:4000})}${fileInput('join-photo',t('photo'),false,joinPhoto?[joinPhoto]:[])}<label class="checkbox"><input type="checkbox" name="share" value="yes" ${d.share==='yes'?'checked':''}>${esc(j.label_social||(({nl:'Ik deel mijn deelname op social media.',en:'I share my participation on social media.',de:'Ich teile meine Teilnahme in sozialen Medien.',fr:'Je partage ma participation sur les réseaux sociaux.',es:'Comparto mi participación en las redes sociales.',it:'Condivido la mia partecipazione sui social media.'}[lang]||'I share my participation on social media.')))}</label>`;}else{const roleKey={maker:'maker_title',participant:'part_title',contributor:'contrib_title',student:'student_title'};body=`<h2>${t('stepReview')}</h2><p class="form-intro">${t('reviewIntro')}</p><dl class="review-list"><dt>${t('stepRole')}</dt><dd>${esc(j[roleKey[d.role]])}</dd><dt>${j.name}</dt><dd>${esc(d.name)}</dd><dt>${j.email}</dt><dd>${esc(d.email)}</dd><dt>${j.country}</dt><dd>${esc(d.country==='Other'?d['country-other']:displayRegion(d.country))}</dd><dt>${t('phone')}</dt><dd>${esc(d.phone)}</dd><dt>${t('yourStory')}</dt><dd>${esc(d.story)}</dd><dt>${t('photo')}</dt><dd>${joinPhoto?`<img class="review-logo" src="${joinPhoto.url}" alt="${esc(joinPhoto.file.name)}">`:''}</dd></dl><label class="checkbox"><input id="agree" type="checkbox" name="agree" required><span>${esc(j.agree_rules)} <a href="#read/regels" target="_blank" rel="noopener">${esc(j.agree_rules_link)}</a>.</span></label><div class="info-note">${t('preview')}</div>`;}main.innerHTML=`${heading(t('signUp'),t('allWelcome'))}<section class="page-content"><div class="shell work-layout">${workAside(joinStep,labels)}<form class="form-panel" id="work-form" data-kind="join">${joinStep<2?`<div class="form-preparation">${t('prepareRegistration')}</div>`:''}${joinStep>0?`<div class="chosen-role"><span>${t('yourContribution')}: <strong>${esc(j[({maker:'maker_title',participant:'part_title',contributor:'contrib_title',student:'student_title'})[d.role]])}</strong></span><button type="button" class="text-button" data-action="choose-role">${t('changeContribution')}</button></div>`:''}${body}${joinStep===0||joinStep===3?moderationNote():''}${errorMarkup()}${formActions(joinStep,joinStep===3)}</form></div></section>`;}
function displayRegion(code){try{return code?new Intl.DisplayNames([lang],{type:'region'}).of(code):'';}catch{return code||'';}}
function success(title,text,extra=''){main.innerHTML=`${heading(title,'','Pay It Forward')}<section class="page-content"><div class="compact-page success-panel"><div class="success-icon">${icon('check',26)}</div><h2>${title}</h2><p>${text}</p>${extra}<div class="actions">${button(t('home'),'#home')}${button(t('allInfo'),'#resources','outline')}</div></div></section>`;window.scrollTo({top:0});}
async function community(){
 main.innerHTML=`${heading(t('networkTitle'),t('networkIntro'))}<section class="page-content"><div class="shell directory-page">${directoryJump()}<div class="directory-filters"><div class="field"><label for="people-search">${t('search')}</label><input id="people-search" type="search" value="${esc(directoryFilters.search)}" placeholder="${esc(t('search'))}" aria-controls="people-grid"></div><div class="field"><label for="people-country">${jt().country}</label><select id="people-country" disabled aria-controls="people-grid"><option value="">${t('allCountries')}</option></select></div><div class="field"><label for="people-group">${t('networkGroup')}</label><select id="people-group" aria-controls="people-grid"><option value="">${t('networkAll')}</option>${directoryGroups().map(([group,label])=>`<option value="${group}" ${directoryFilters.group===group?'selected':''}>${t(label)}</option>`).join('')}</select></div><button type="button" class="text-button" data-action="reset-community">${t('networkReset')}</button></div><p class="directory-hint" id="directory-hint"></p><p class="equality-note">${icon('people',19)}${t('equalVisibility')}</p><p class="directory-error" id="directory-error" role="status" hidden></p><div class="result-count" id="people-count" aria-live="polite"></div><div id="people-grid" class="cards-grid"><p class="loading">${t('loading')}</p></div></div></section>`;
 try{await getDirectory();if(route!=='community')return;const select=document.getElementById('people-country');select.innerHTML=countryOptions(directoryFilters.country);if(directoryFilters.country&&![...select.options].some(o=>o.value===directoryFilters.country)){select.insertAdjacentHTML('beforeend',`<option selected value="${esc(directoryFilters.country)}">${esc(countryName(directoryFilters.country))}</option>`);}select.disabled=false;renderPeople();}catch{loadError('people-grid');}
}
function directoryRole(profile){const j=jt();return profile.source==='participants'?({maker:j.maker_title,contributor:j.contrib_title,participant:t('networkHelper'),student:j.student_title,initiator:t('networkInitiator')}[profile.role]||t('networkOther')):t(profile.group==='media'?'networkMedia':profile.group==='sponsors'?'audSponsors':'networkOrganisations');}
function directoryCard(profile){const p=profile.record,person=profile.source==='participants',title=person||['organisations','media'].includes(profile.source)?p.name:p.company,src=imageUrl(person?p.photo_url:p.logo_url),story=person?p.message:p.role||p.why;return `<article class="maker-card directory-card" data-profile-key="${esc(profile.key)}" data-profile-group="${profile.group}"><div class="portrait${person?' participant-photo':' directory-logo'}">${src?`<img src="${src}" alt="" loading="lazy" referrerpolicy="no-referrer">`:icon(person?'people':'hand',45)}</div><div class="maker-card-body"><div class="maker-meta"><span>${esc(countryName(p.country)||t('networkCountryMissing'))}</span>${person?`<span data-participant-number>#${esc(String(p.participant_number||'').padStart(4,'0'))}</span>`:''}</div><p class="directory-role">${esc(directoryRole(profile))}</p><h3>${esc(title)}</h3>${person&&p.company?`<p>${esc(p.company)}</p>`:''}${story?`<p class="maker-story">${esc(story)}</p><button type="button" data-action="story" aria-expanded="false">${t('readMore')}</button>`:''}${!person&&urlSafe(p.contact_website)?`<a class="text-link" href="${urlSafe(p.contact_website)}" target="_blank" rel="noopener noreferrer">Website ${icon('arrow',17)}</a>`:''}</div></article>`;}
function renderPeople(){
 const grid=document.getElementById('people-grid');if(!grid||!directoryData)return;
 const term=(document.getElementById('people-search').value||'').toLocaleLowerCase(lang).trim(),country=directoryFilters.country,group=directoryFilters.group;
 const hintKey={makers:'networkMakerHint',contributors:'networkContributorHint',organisations:'networkOrgHint',media:'networkMediaHint'}[group];document.getElementById('directory-hint').textContent=hintKey?t(hintKey):'';
 const relevantFailure=group?directoryData.failed.includes(sourceForGroup(group)):directoryData.failed.length>0,error=document.getElementById('directory-error');error.hidden=!directoryData.failed.length;error.textContent=t('networkPartial');
 if(group==='media'&&!LIVE){document.getElementById('people-count').textContent=t('networkMediaPending');grid.innerHTML=`<div class="directory-empty"><h2>${t('networkMedia')}</h2><p>${t('networkMediaEmpty')}</p><div class="actions">${button(t('mediaRegister'),'#media-partner')}${link(t('pressContact'),'#contact/media')}</div></div>`;return;}
 const list=directoryData.profiles.filter(p=>(!country||p.country===country)&&(!group||p.group===group)&&(!term||[p.record.name,p.record.company,p.record.country,countryName(p.country),directoryRole(p)].join(' ').toLocaleLowerCase(lang).includes(term)));
 document.getElementById('people-count').textContent=`${group&&relevantFailure?'—':list.length} ${t('networkProfiles')}`;
 grid.innerHTML=list.length?list.map(directoryCard).join(''):relevantFailure?`<div class="directory-empty"><p>${t('unavailable')}</p><button type="button" class="button" data-action="retry">${t('retry')}</button></div>`:`<div class="directory-empty"><p>${t('networkNoResults')}</p><button type="button" class="text-button" data-action="reset-community">${t('networkReset')}</button></div>`;
}
function updateDirectoryFilters(){directoryFilters={country:document.getElementById('people-country').value,group:document.getElementById('people-group').value,search:document.getElementById('people-search').value};history.replaceState(null,'',directoryHref(directoryFilters.group,directoryFilters.country,directoryFilters.search));renderPeople();}
function loadError(id){const el=document.getElementById(id);if(el)el.innerHTML=`<div class="full-width-message"><p>${t('unavailable')}</p><button type="button" data-action="retry" class="button outline small" style="margin-top:16px">${t('retry')}</button></div>`;}
function partnerCard(p,isOrg=false){const title=isOrg?p.name:p.company;const logo=imageUrl(p.logo_url);return `<article class="partner-card"><div class="partner-logo">${logo?`<img src="${logo}" alt="${esc(title)}" loading="lazy" referrerpolicy="no-referrer">`:icon('hand',40)}</div><span class="eyebrow">${esc(countryName(p.country||''))}</span><h3>${esc(title)}</h3>${p.role?`<p>${esc(p.role)}</p>`:''}${p.why?`<p>${esc(p.why)}</p>`:''}${p.what?`<p><strong>${t('whatSupport')}</strong><br>${esc(p.what)}</p>`:''}${urlSafe(p.contact_website)?`<a class="text-link" href="${urlSafe(p.contact_website)}" target="_blank" rel="noopener noreferrer">Website ${icon('arrow',17)}</a>`:''}</article>`;}
function shuffled(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
async function supporterList(name,target){
 try{const rows=await getPublic(name);const el=document.getElementById(target);if(!el)return;el.innerHTML=rows.length?rows.map(p=>partnerCard(p,name==='organisations')).join(''):`<p class="full-width-message">${t('partnerIntro')}</p>`;}catch{loadError(target);}
}
async function partners(){
 main.innerHTML=`${heading(t('audSponsors'),t('partnerIntro'))}<section class="page-content"><div class="shell audience-page">${directoryJump(true)}<div class="support-actions">${button(t('discuss'),'#contact/support')}<a class="text-link" href="#sponsor">${t('registerSponsor')}${icon('arrow',17)}</a></div><p class="fineprint support-private">${t('privateEnquiry')}</p><section class="contribution-section"><h2>${t('supportNeeds')}</h2>${contributions()}</section><section class="explain-section"><h2>${t('supportAgreement')}</h2>${numberedSteps([t('supportProcess1'),t('supportProcess2'),t('supportProcess3')])}<div class="actions">${link(t('collectiveRead'),'#visitors')}${link(t('whoBehind'),'#about')}</div></section><div class="support-list-heading"><div><h2>${t('supporters')}</h2><p>${t('equal')}</p></div><p class="equality-note">${icon('people',19)}${t('equalVisibility')}</p></div><div id="sponsors-grid" class="partner-cards"><p class="loading">${t('loading')}</p></div></div></section>`;
 await supporterList('sponsors','sponsors-grid');
}
async function organisations(){
 main.innerHTML=`${heading(t('audOrganisations'),t('organisationIntro'))}<section class="page-content"><div class="shell audience-page">${directoryJump(true)}<div class="support-actions">${button(t('discuss'),'#contact/organisation-support')}${link(q('orgform'),'#organisation')}</div><p class="fineprint support-private">${t('privateEnquiry')}</p><section class="group-examples">${[['panel','groupMaking'],['people','groupNetwork'],['book','groupKnowledge']].map(([i,key])=>`<div>${icon(i,25)}<h2>${t(key)}</h2></div>`).join('')}</section>${learningNote('groupLearningText')}<section class="explain-section"><h2>${t('organisationStart')}</h2>${numberedSteps([t('groupProcess1'),t('groupProcess2'),t('groupProcess3')])}<div class="actions">${link(q('specs'),'#drawing')}${link(t('helpWithoutPanel'),'#help')}${link(t('whoBehind'),'#about')}</div></section><div class="support-list-heading"><h2>${t('organisations')}</h2><p class="equality-note">${icon('people',19)}${t('equalVisibility')}</p></div><div id="organisations-grid" class="partner-cards"><p class="loading">${t('loading')}</p></div></div></section>`;
 await supporterList('organisations','organisations-grid');
}

async function gallery(){main.innerHTML=`${heading(q('galerij'),t('panelIntro'))}<section class="page-content"><div class="shell"><div id="gallery-content"><p class="loading">${t('loading')}</p></div></div></section>`;try{const rows=await getPublic('panels');if(route!=='gallery')return;const el=document.getElementById('gallery-content');if(!rows.length){el.innerHTML=`<div class="empty-state">${icon('panel',46)}<h2>${t('galleryEmpty')}</h2><p>${t('galleryEmptyText')}</p><div class="actions" style="justify-content:center">${button(t('makePanel'),'#join/maker')}${button(t('myPanel'),'#upload','outline')}</div></div>`;return;}el.innerHTML=`<div class="cards-grid">${rows.map((p,i)=>`<article class="maker-card"><div class="portrait">${imageUrl(p.photos?.[0])?`<img src="${imageUrl(p.photos[0])}" alt="${esc(p.artwork_name)}" loading="lazy">`:icon('panel',40)}</div><div class="maker-card-body"><h3>${esc(p.artwork_name)}</h3><p>${esc([p.first_name,p.last_name].filter(Boolean).join(' '))}</p><a class="text-button" href="#gallery/${encodeURIComponent(String(p.id))}" data-panel-id="${esc(p.id)}">${t('readMore')}</a></div></article>`).join('')}</div>`;el._panels=rows;}catch{loadError('gallery-content');}}
function panelStory(p){const sections=window.UWFL_PANEL.sections(p),craft=window.UWFL_PANEL.craft(p);return `<div class="panel-story-details">${sections.map(({key,label,value})=>`<section class="panel-story-section" data-story-field="${key}"><h2>${t(label)}</h2><p>${esc(value)}</p></section>`).join('')}${craft.length?`<section class="panel-craft"><h2>${t('panelCraft')}</h2><dl class="review-list">${craft.map(({key,label,value})=>`<dt>${t(label)}</dt><dd data-story-field="${key}">${esc(value)}</dd>`).join('')}</dl></section>`:''}</div>`;}
async function showPanel(){
 const detailRoute=route;
 main.innerHTML=`${heading(q('galerij'),t('panelIntro'))}<section class="page-content"><div class="compact-page" id="gallery-content"><p class="loading">${t('loading')}</p></div></section>`;
 try{
  const id=decodeURIComponent(detailRoute.slice('gallery/'.length)),rows=await getPublic('panels');
  if(route!==detailRoute)return;
  const p=rows.find(panel=>String(panel.id)===id);
  if(!p){document.getElementById('gallery-content').innerHTML=`<p>${t('panelUnavailable')}</p>${button(q('galerij'),'#gallery','outline')}`;return;}
  const maker=[p.first_name,p.last_name].filter(Boolean).join(' ');main.innerHTML=`${heading(esc(p.artwork_name),esc(maker),q('galerij'))}<section class="page-content"><div class="compact-page reader">${(p.photos||[]).filter(imageUrl).map(src=>`<figure class="reader-image"><img src="${imageUrl(src)}" alt="${esc(p.artwork_name)}"><figcaption>${esc(maker)} · UWFL Pay It Forward</figcaption><a class="text-link image-save" href="${esc(src)}" target="_blank" rel="noopener noreferrer">${t('downloadImage')}${icon('download',16)}</a></figure>`).join('')}${panelStory(p)}${button(q('galerij'),'#gallery','outline')}</div></section>`;window.scrollTo({top:0});
 }catch{if(route===detailRoute)loadError('gallery-content');}
}
function contact(kind=''){
 const isProfile=['sponsor','organisation','media-partner'].includes(kind),j=jt(),d=contactDrafts[kind]||{};contactDraft=d;if(isProfile)sponsorLogo=profileLogos[kind];
 const title=kind==='media-partner'?t('mediaRegister'):isProfile?q(kind==='sponsor'?'sponsorform':'orgform'):kind==='media'?t('pressContact'):t('contactTitle');
 const intro=kind==='media-partner'?t('mediaProfileIntro'):kind==='organisation'?t('organisationProfileIntro'):isProfile?t('profileIntro'):kind==='organisation-support'?t('contactGroupHint'):kind==='support'?t('contactSupportHint'):kind==='media'?t('contactMediaHint'):t('contactIntro');
 main.innerHTML=`${heading(title,intro)}<section class="page-content"><div class="shell work-layout"><aside class="work-aside"><h2>${isProfile?t('beforeStart'):t('helpNeed')}</h2><p>${isProfile?t('prepareProfile'):t('privateContact')}</p>${isProfile?moderationNote():''}<div class="mini-support">${link(t('whoBehind'),'#about')}</div></aside><form id="work-form" data-kind="${isProfile?kind:'contact'}" data-context="${esc(kind)}" class="form-panel message-form">${isProfile?`<div class="form-preparation">${t('prepareProfile')}</div>`:field('contact-name',j.name,'text',d['contact-name'],{required:true,autocomplete:'name',max:120})}${field('contact-company',t(kind==='media-partner'?'mediaName':'company'),'text',d['contact-company'],{required:isProfile,optional:!isProfile,autocomplete:'organization',max:200})}${isProfile?countryField('profile-country',d['profile-country']):''}${field('contact-email',j.email,'email',d['contact-email'],{required:!isProfile,autocomplete:'email',optional:isProfile})}${isProfile?field('contact-website','Website','url',d['contact-website'],{placeholder:'https://',optional:true})+field('contact-phone',t('phone'),'tel',d['contact-phone'],{optional:true})+fileInput('sponsor-logo','Logo',false,sponsorLogo?[sponsorLogo]:[])+field('why',t('whySupport'),'textarea',d.why,{required:true})+field('what',t(kind==='media-partner'?'mediaContribution':'whatSupport'),'textarea',d.what,{required:true}):field('contact-message',t('message'),'textarea',d['contact-message'],{required:true,max:6000})}<div class="info-note">${isProfile?t('publicContact'):t('privateContact')}</div>${isProfile?moderationNote():''}<p class="fineprint">${t('preview')}</p>${errorMarkup()}<div class="form-actions end"><button type="submit" class="button">${t('previewMessage')}${icon('arrow',18)}</button></div></form></div></section>`;
}
function drawing(){main.innerHTML=`${heading(q('specs'),'','Pay It Forward')}<section class="page-content"><div class="shell reader-layout">${sideNav('paneel')}<article class="reader"><div class="drawing-wrap">${C.makeDrawing(lang)}</div><div class="drawing-download"><button type="button" class="button" data-action="download-drawing">${icon('download',18)}${t('downloadDrawing')}</button><button type="button" class="button outline" data-action="print">${t('print')}</button></div><div class="panel-specs">${[['100 × 100 cm','outer'],['90 × 90 cm','creative'],['5 cm','frame'],['24 mm','thickness']].map(([v,k])=>`<div><strong>${v}</strong><span>${t(k)}</span></div>`).join('')}</div>${cleanContent(C.backPanel[lang]||C.backPanel.en)}<div class="route-footer">${button(t('makePanel'),'#join/maker')}${button(q('expo'),'#read/expo','outline')}</div></article></div></section>`;}
function upload(){
 const d=uploadDraft,labels=[t('stepDetails'),q('paneel'),t('panelStoryStep'),t('stepReview')];let body='';
 if(uploadStep===0){
  body=`<h2>${t('stepDetails')}</h2><div class="info-note">${t('uploadPreview')}</div>${field('participant-number',t('participantNumber'),'text',d['participant-number'],{required:true,placeholder:'0001',max:20})}${field('panel-email',jt().email,'email',d['panel-email'],{required:true})}${LIVE?'':`<button type="button" data-action="sample-upload" class="text-button" style="margin-top:20px">${t('trySample')}</button>`}`;
 }else if(uploadStep===1){
  body=`<h2>${q('paneel')}</h2><p class="form-intro">${t('uploadIntro')}</p>${field('artwork-name',t('artworkName'),'text',d['artwork-name'],{required:true,max:200})}${fileInput('panel-photos',t('photoPanel'),true,uploadPhotos)}<fieldset class="panel-form-section"><legend>${t('panelCraft')}</legend><div class="field-row">${field('wood-species',t('woodSpecies'),'text',d['wood-species'],{required:true,max:300})}${field('pattern',t('panelTechnique'),'text',d.pattern,{optional:true,max:300})}</div>${field('panel-materials',t('panelMaterials'),'textarea',d['panel-materials'],{optional:true,max:2000,hint:t('panelMaterialsHint')})}</fieldset><fieldset class="panel-form-section"><legend>${t('shippingReview')}</legend>${countryField('shipping-country',d['shipping-country'],t('shippingCountry'))}<p class="fineprint">${t('shippingCountryHelp')}</p>${shippingAdvice()}</fieldset>`;
 }else if(uploadStep===2){
  body=`<h2>${t('panelStoryTitle')}</h2><p class="form-intro">${t('panelStoryIntro')}</p>${field('panel-story',t('panelStoryHeading'),'textarea',d['panel-story'],{required:true,max:4000,hint:t('panelStoryHint')})}${field('panel-why',t('panelWhy'),'textarea',d['panel-why'],{optional:true,max:2000,hint:t('panelWhyHint')})}${field('panel-meaning',t('panelMeaning'),'textarea',d['panel-meaning'],{optional:true,max:2000,hint:t('panelMeaningHint')})}<p class="fineprint">${t('panelStoryPublic')}</p>`;
 }else{
  body=`<h2>${t('stepReview')}</h2><p class="form-intro">${t('reviewIntro')}</p><dl class="review-list panel-review"><dt>${t('participantNumber')}</dt><dd>${esc(d['participant-number'])}</dd><dt>${t('artworkName')}</dt><dd>${esc(d['artwork-name'])}</dd><dt>${t('shippingCountry')}</dt><dd>${esc(countryName(d['shipping-country']==='Other'?d['shipping-country-other']:d['shipping-country']))}</dd></dl><div class="image-preview">${uploadPhotos.map(p=>`<img src="${p.url}" alt="${esc(p.file.name)}">`).join('')}</div>${panelStory(window.UWFL_PANEL.fromDraft(d))}${shippingAdvice()}<div class="info-note">${t('uploadPreview')}</div>`;
 }
 main.innerHTML=`${heading(t('submitPanel'),t('uploadIntro'))}<section class="page-content"><div class="shell work-layout">${workAside(uploadStep,labels,t('panelTitle'))}<form class="form-panel" id="work-form" data-kind="upload">${body}${uploadStep===0||uploadStep===3?moderationNote():''}${errorMarkup()}${formActions(uploadStep,uploadStep===3)}</form></div></section>`;
}
function idea(){main.innerHTML=`${heading(q('panelidea'),t('ideaIntro'),q('paneel'))}<section class="page-content"><div class="compact-page"><form id="work-form" data-kind="idea" class="form-panel"><h2>${t('yourStory')}</h2>${t('ideaQuestions').map((label,i)=>field('idea-'+i,`${i+1}. ${label}`,'text',ideaDraft['idea-'+i],{required:i===0,max:500})).join('')}<div class="form-actions end"><button type="submit" class="button">${t('makePrompt')}${icon('arrow',18)}</button></div></form></div></section>`;}
function generatePrompt(){const questions=t('ideaQuestions');const answers=questions.map((q,i)=>ideaDraft['idea-'+i]?`${q}\n${ideaDraft['idea-'+i]}`:'').filter(Boolean).join('\n\n');const prefixes={nl:'Maak een visueel ontwerpconcept voor mijn houten kunstpaneel voor United Wood Floor Layers — Pay It Forward. Het paneel is 100 × 100 cm, met een fysiek eiken molenwiekframe van 5 cm met de klok mee. De binnenruimte is 90 × 90 cm; totale dikte 24 mm. Behoud dat kader en vertaal mijn verhaal naar een voorstel dat ik met hout kan maken. Toon het paneel recht van voren, zonder toegevoegde tekst. Gebruik natuurlijke houtkleuren. Dit is een verkenning, geen afgerond of bestaand paneel.',en:'Create a visual design concept for my wooden art panel for United Wood Floor Layers — Pay It Forward. The panel is 100 × 100 cm, with a physical 5 cm clockwise oak windmill frame. The inner space is 90 × 90 cm; total thickness 24 mm. Preserve the frame and translate my story into a proposal that I can make in wood. Show the panel straight on, without added text, using natural wood colours. This is an exploration, not a finished or existing panel.',de:'Erstelle ein visuelles Konzept für mein Holzkunstpaneel für United Wood Floor Layers — Pay It Forward. Außenmaß 100 × 100 cm, physischer Eichenrahmen 5 cm im Uhrzeigersinn als Windmühlenmuster. Innenraum 90 × 90 cm, Gesamtdicke 24 mm. Behalte den Rahmen bei und übersetze meine Geschichte in einen mit Holz umsetzbaren Entwurf. Zeige das Paneel frontal ohne Text, in natürlichen Holzfarben. Es ist ein Konzept, kein fertiges Paneel.',fr:'Crée un concept visuel pour mon panneau artistique en bois pour United Wood Floor Layers — Pay It Forward. Dimensions 100 × 100 cm, cadre physique en chêne de 5 cm en moulin dans le sens horaire. Espace intérieur 90 × 90 cm, épaisseur totale 24 mm. Préserve le cadre et traduis mon histoire en une proposition réalisable en bois. Vue de face, sans texte ajouté, couleurs naturelles du bois. Il s’agit d’un concept, pas d’un panneau réalisé.',es:'Crea un concepto visual para mi panel artístico de madera para United Wood Floor Layers — Pay It Forward. Medidas 100 × 100 cm, marco físico de roble de 5 cm en molinete horario. Interior 90 × 90 cm, grosor total 24 mm. Conserva el marco y traduce mi historia en un diseño realizable con madera. Vista frontal, sin texto añadido, con colores naturales de madera. Es un concepto, no un panel terminado.',it:'Crea un concetto visivo per il mio pannello artistico in legno per United Wood Floor Layers — Pay It Forward. Dimensioni 100 × 100 cm, cornice fisica in rovere di 5 cm a mulino in senso orario. Interno 90 × 90 cm, spessore totale 24 mm. Conserva la cornice e traduci la mia storia in un progetto realizzabile in legno. Vista frontale, senza testo aggiunto, colori naturali del legno. È un concetto, non un pannello finito.'};const prompt=(prefixes[lang]||prefixes.en)+'\n\n'+answers;main.innerHTML=`${heading(q('panelidea'),t('ideaIntro'))}<section class="page-content"><div class="compact-page"><div class="prompt-result" id="prompt-result">${esc(prompt)}</div><div class="actions"><button type="button" class="button" data-action="copy-prompt">${t('copy')}</button>${button('ChatGPT ↗','https://chatgpt.com/','outline')}<button type="button" class="text-button" data-action="edit-idea">${t('back')}</button></div></div></section>`;window.scrollTo({top:0});}
function render(){
 clearInterval(communityTimer);
 capture();formError='';const previousRoute=route;const rawRoute=location.hash.replace(/^#/,'');route=rawRoute.split('?')[0]||'home';
 if(route==='community'){const params=new URLSearchParams(rawRoute.split('?')[1]||'');directoryFilters={group:directoryGroups().some(([key])=>key===params.get('group'))?params.get('group'):'',country:window.UWFL_COMMUNITY.countryKey(params.get('country')||''),search:params.get('q')||''};}
 if(route.startsWith('join/')&&route!==previousRoute){const role=route.split('/')[1];if(['maker','participant','contributor','student'].includes(role)){joinDraft.role=role;joinStep=1;}}
 if(route==='join'&&previousRoute!==route)joinStep=0;
 document.documentElement.lang=lang;document.title=LIVE?'United Woodfloor Layers — Pay It Forward':`UWFL — Pay It Forward · ${t('preview').split(' · ')[0]}`;header();footer();
 if(route==='home')home();else if(route==='makers')makers();else if(route==='visitors')visitors();else if(route==='help')helpPage();else if(route==='about')aboutPage();else if(route==='panel')panelHub();else if(route==='join'||route.startsWith('join/'))join();else if(route==='community')community();else if(route==='gallery')gallery();else if(route.startsWith('gallery/'))showPanel();else if(route==='organisations'||route==='partners/organisations')organisations();else if(route==='partners')partners();else if(route==='drawing')drawing();else if(route.startsWith('read/'))reader(route.slice(5));else if(route==='resources')resources();else if(route==='upload')upload();else if(route==='idea')idea();else if(route.startsWith('contact'))contact(route.split('/')[1]);else if(['sponsor','organisation','media-partner'].includes(route))contact(route);else resources();
 window.scrollTo({top:0,behavior:'instant'});
}
function focusWorkStep(){document.querySelector('.work-layout')?.scrollIntoView({block:'start',behavior:'instant'});}
function notify(message){const n=document.getElementById('notice');n.textContent=message;n.classList.add('active');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.classList.remove('active'),4500);}
function localImage(file){
 if(LIVE){
  const kind=window.UWFL_SUBMIT.imageKind(file);
  if(!file||!kind||file.size===0)throw new Error(t('liveImageDecode'));
  if(file.size>25*1024*1024)throw new Error(t('liveImageTooLarge'));
  return {file,url:URL.createObjectURL(file),heic:kind==='heic'};
 }
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024||file.size===0)throw new Error(t('imageError'));return {file,url:URL.createObjectURL(file)};}
function revokeImages(files){files.filter(Boolean).forEach(p=>URL.revokeObjectURL(p.url));}
document.addEventListener('change',event=>{const el=event.target;if(el.id==='language'){capture();lang=el.value;try{localStorage.setItem('uwfl_preview_lang',lang);}catch{}render();return;}if(el.id==='stats-country'){statsCountry=el.value;renderHomeStats();return;}if(el.id==='people-country'||el.id==='people-group'){updateDirectoryFilters();return;}if(el.id==='shipping-country'){capture();upload();document.getElementById('shipping-country')?.focus();return;}if(el.id==='country'||el.id==='profile-country'){capture();if(route.startsWith('join'))join();else contact(route);return;}if(el.name==='role'){joinDraft.role=el.value;header();return;}if(el.name==='share'){joinDraft.share=el.checked?'yes':'no';return;}if(['join-photo','panel-photos','sponsor-logo'].includes(el.id)){capture();try{const selected=[...el.files].map(localImage);if(!selected.length)return;if(el.id==='join-photo'){revokeImages([joinPhoto]);joinPhoto=selected[0];}else if(el.id==='sponsor-logo'){revokeImages([sponsorLogo]);sponsorLogo=selected[0];profileLogos[document.getElementById('work-form').dataset.kind]=sponsorLogo;}else{revokeImages(uploadPhotos);uploadPhotos=selected;}document.getElementById(el.id+'-preview').innerHTML=selected.map(p=>`<img src="${p.url}" alt="${esc(p.file.name)}"><small>${esc(p.file.name)}</small>`).join('');setError('');}catch(err){el.value='';setError(err.message);}}
 if(LIVE&&['join-photo','panel-photos','sponsor-logo'].includes(el.id)){
  const id=el.id;
  const current=()=>id==='join-photo'?(joinPhoto?[joinPhoto]:[]):id==='sponsor-logo'?(sponsorLogo?[sponsorLogo]:[]):uploadPhotos;
  for(const p of current().filter(p=>p.heic)){
   const image=new Image();image.src=p.url;
   Promise.resolve().then(()=>image.decode()).then(()=>{if(!image.naturalWidth||!image.naturalHeight)throw new Error('image_unreadable');}).catch(()=>{
    if(!current().includes(p))return;
    if(id==='join-photo')joinPhoto=null;else if(id==='sponsor-logo')sponsorLogo=null;else uploadPhotos=uploadPhotos.filter(x=>x!==p);
    revokeImages([p]);
    const preview=document.getElementById(id+'-preview');
    if(preview){preview.innerHTML=current().map(x=>'<span><img src="'+esc(x.url)+'" alt=""></span>').join('');const input=document.getElementById(id);if(input)input.value='';setError(t('liveImageDecode'));}
   });
  }
 }
});
document.addEventListener('input',event=>{if(event.target.id==='people-search')updateDirectoryFilters();if(event.target.id==='topic-search')document.getElementById('topic-results').innerHTML=resourceGroups(event.target.value);});
function working(form,value){
 submitting=value;form.setAttribute('aria-busy',String(value));
 for(const el of form.querySelectorAll('input,select,textarea,button'))el.disabled=value;
 const button=form.querySelector('[type="submit"]');
 if(button){if(value){button.dataset.label=button.innerHTML;button.textContent=t('liveSending');}else if(button.dataset.label)button.innerHTML=button.dataset.label;}
}
async function sendLive(kind,form){
 if(submitting)return;
 const expected=route;working(form,true);
 try{
  let result,extra=kind==='contact'?'':moderationNote();
  if(kind==='join')result=await window.UWFL_SUBMIT.join(joinDraft,joinPhoto,lang);
  else if(kind==='upload')result=await window.UWFL_SUBMIT.panel(uploadDraft,uploadPhotos,lang);
  else if(kind==='contact')result=await window.UWFL_SUBMIT.contact(contactDraft,form.dataset.context||'',lang);
  else result=await window.UWFL_SUBMIT.profile(kind,contactDraft,sponsorLogo,lang);
  if(result.participant_number)extra=`<p class="registration-number"><strong>${t('participantNumber')}: #${esc(String(result.participant_number).padStart(4,'0'))}</strong></p>`+extra;
  if(result.notification==='unconfirmed'&&kind!=='contact')extra+=`<p class="info-note">${t('liveMailNote')}</p>`;
  if(kind==='join'){revokeImages([joinPhoto]);joinPhoto=null;joinDraft={role:joinDraft.role};joinStep=0;}
  else if(kind==='upload'){revokeImages(uploadPhotos);uploadPhotos=[];uploadDraft={};uploadStep=0;}
  else{contactDrafts[form.dataset.context||'']={};if(profileLogos[kind]){revokeImages([profileLogos[kind]]);profileLogos[kind]=null;sponsorLogo=null;}contactDraft={};}
  if(route===expected)success(t('liveSaved'),t(kind==='contact'?'liveContact':'liveReview'),extra);
  else notify(t('liveSaved'));
 }catch(error){if(route===expected)setError(t(window.UWFL_SUBMIT.error(error)));else notify(t('liveError'));}
 finally{working(form,false);}
}
document.addEventListener('submit',async event=>{
 const form=event.target;if(form.id!=='work-form')return;
 event.preventDefault();if(submitting)return;capture();setError('');const kind=form.dataset.kind;
 if(kind==='join'){
  if(joinStep===0&&!joinDraft.role){setError(jt().alert_route);return;}
  if(joinStep===2&&!joinPhoto){setError(jt().alert_photo);return;}
  if(joinStep<3){joinStep++;join();focusWorkStep();}
  else if(LIVE)await sendLive(kind,form);else success(t('previewSuccess'),t('nothingSent'),moderationNote());
 }else if(kind==='upload'){
  if(uploadStep===1&&!uploadPhotos.length){setError(t('photoPanel')+' — '+t('required'));return;}
  if(LIVE&&uploadPhotos.length>8){setError(t('liveImages'));return;}
  if(LIVE&&uploadStep===0){
   working(form,true);const expected=route;
   try{await window.UWFL_SUBMIT.lookup(uploadDraft);if(route===expected){uploadStep=1;upload();focusWorkStep();}}
   catch(error){if(route===expected)setError(t(window.UWFL_SUBMIT.error(error)));}
   finally{working(form,false);}return;
  }
  if(uploadStep<3){uploadStep++;upload();focusWorkStep();}
  else if(LIVE)await sendLive(kind,form);else success(t('uploadDone'),t('messageNotSent'),moderationNote()+shippingAdvice());
 }else if(kind==='contact'){
  if(LIVE)await sendLive(kind,form);else success(t('messageSuccess'),t('messageNotSent'));
 }else if(['sponsor','organisation','media-partner'].includes(kind)){
  if(!sponsorLogo){setError('Logo — '+t('required'));return;}
  if(LIVE)await sendLive(kind,form);else success(t('messageSuccess'),t('messageNotSent'),moderationNote());
 }else if(kind==='idea')generatePrompt();
});
document.addEventListener('click',async event=>{const el=event.target.closest('[data-action]');if(!el)return;const action=el.dataset.action;if(action==='skip'){event.preventDefault();main.focus();main.scrollIntoView({block:'start',behavior:'instant'});return;}if(action==='choose-role'){capture();joinStep=0;setError('');if(route!=='join')location.hash='join';else join();return;}if(action==='previous'){capture();setError('');if(route.startsWith('join')){joinStep=Math.max(0,joinStep-1);join();}else if(route==='upload'){uploadStep=Math.max(0,uploadStep-1);upload();}focusWorkStep();}if(action==='story'){const p=el.previousElementSibling;const open=p.classList.toggle('expanded');el.textContent=t(open?'readLess':'readMore');el.setAttribute('aria-expanded',String(open));}if(action==='retry'){directoryPromise=null;directoryData=null;publicLoads.clear();render();}if(action==='reset-community'){document.getElementById('people-country').value='';document.getElementById('people-group').value='';document.getElementById('people-search').value='';updateDirectoryFilters();}if(action==='sample-upload'&&!LIVE){capture();uploadDraft['participant-number']='0001';uploadDraft['panel-email']='preview@example.com';uploadStep=1;upload();focusWorkStep();}if(action==='download-drawing'){const blob=new Blob([C.makeDrawing(lang)],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`UWFL-panel-100x100-${lang}.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}if(action==='print')window.print();if(action==='copy-prompt'){try{await navigator.clipboard.writeText(document.getElementById('prompt-result').innerText);notify(t('copied'));}catch{notify(t('copyError'));}}if(action==='edit-idea'){idea();window.scrollTo({top:0});}});
window.addEventListener('hashchange',render);
render();
})();
