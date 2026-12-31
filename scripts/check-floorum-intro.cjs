'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
process.env.SUPABASE_URL='https://database.invalid';
process.env.SUPABASE_SERVICE_KEY='test-only-key';
const tables={
 community_accounts:[1,2].map(n=>({participant_number:n,intro_dismissed_at:null})),
 community_posts:[],community_comments:[],community_likes:[],community_photos:[]
};
global.fetch=async(url,options={})=>{
 const u=new URL(url);
 assert.equal(u.hostname,'database.invalid','Network and email are disabled in this test');
 const p=u.pathname.replace('/rest/v1/',''),method=options.method||'GET';
 const data=options.body?JSON.parse(options.body):null;
 const json=v=>new Response(JSON.stringify(v),{status:200,headers:{'Content-Type':'application/json'}});
 if(p==='rpc/community_auth_limit')return json(true);
 if(p==='rpc/community_auth_lookup'){
  const n=data.p_number;
  return json([{registration_id:n,participant_number:n,name:'Test '+n,email:'test'+n+'@example.invalid',status:'approved',password_hash:null,session_version:'v1'}]);
 }
 assert(tables[p],'Unexpected database path '+p);
 const matches=r=>[...u.searchParams].every(([k,v])=>{
  if(v.startsWith('eq.'))return String(r[k])===v.slice(3);
  if(v.startsWith('gte.'))return String(r[k])>=v.slice(4);
  return true;
 });
 if(method==='POST'){
  const row={id:crypto.randomUUID(),hidden:false,official:false,created_at:new Date().toISOString(),...data};
  if(p==='community_posts')assert(['post','question','intro'].includes(row.kind));
  tables[p].push(row);return json([row]);
 }
 const rows=tables[p].filter(matches);
 if(method==='PATCH')rows.forEach(r=>Object.assign(r,data));
 if(method==='DELETE')tables[p]=tables[p].filter(r=>!rows.includes(r));
 return json(rows);
};
const community=require('../netlify/functions/community');
async function call(action,data={},token){
 const r=await community.handler({httpMethod:'POST',headers:token?{authorization:'Bearer '+token}:{},body:JSON.stringify({action,...data})});
 return {status:r.statusCode,body:JSON.parse(r.body)};
}
(async()=>{
 assert.equal((await call('dismiss_intro')).status,401);
 const login=async n=>(await call('login_email',{participant_number:n,email:'test'+n+'@example.invalid'})).body.token;
 const one=await login(1),two=await login(2);
 assert(one&&two);
 const feed=async t=>(await call('feed',{},t)).body;
 assert.equal((await feed(one)).show_intro_prompt,true);
 assert.equal((await feed(two)).show_intro_prompt,true);
 assert.equal((await call('dismiss_intro',{participant_number:2},one)).status,200);
 assert.equal((await feed(await login(1))).show_intro_prompt,false);
 assert.equal((await feed(two)).show_intro_prompt,true);

 tables.community_posts.push({id:crypto.randomUUID(),participant_number:2,author_name:'Test 2',kind:'post',body:'Hidden',photo_ids:[],hidden:true,created_at:'2020-01-01T00:00:00Z'});
 assert.equal((await feed(two)).show_intro_prompt,false);
 tables.community_posts=[];
 const intro=await call('post',{kind:'intro',body:'Hello everyone'},two);
 assert.equal(intro.status,200);
 for(const kind of ['post','question'])assert.equal((await call('post',{kind,body:'Test '+kind},one)).status,200);
 assert.deepEqual((await feed(two)).posts.map(p=>p.kind).sort(),['intro','post','question']);
 assert.equal((await feed(two)).show_intro_prompt,false);
 assert.equal((await call('delete',{post_id:intro.body.id},two)).status,200);
 assert.equal((await feed(two)).show_intro_prompt,false);

 const mail=require('../netlify/lib/community-mail');
 assert.equal(mail.COMMUNITY_MAIL_READY,false);
 const active=mail.message({name:'Test',number:1,purpose:'activation',link:'https://unitedwoodfloorlayers.com/#people&activate=test'});
 assert(active.text.includes('After you activate your account')&&active.text.includes('introduce yourself'));
 assert(active.html.includes('After you activate your account')&&active.html.includes('introduce yourself'));
 const reset=mail.message({name:'Test',number:1,purpose:'reset',link:'https://unitedwoodfloorlayers.com/'});
 assert(!reset.text.includes('introduce yourself'));
 const {approvalMessage}=require('../netlify/lib/approval-message');
 const {floorumInvitation}=require('../netlify/lib/floorum-invitation');
 for(const country of ['NL','US','JP']){
  const m=approvalMessage({first_name:'Test',participant_number:1,artwork_name:'Test',shipping_country:country,submitter_email:'test@example.invalid'});
  assert.equal(m.email,'test@example.invalid');
  assert(m.text.includes(floorumInvitation()));
  assert(m.text.includes('participant number and registered email'));
 }
 assert(floorumInvitation(true).includes('activation link'));
 const source=fs.readFileSync(path.join(__dirname,'../preview/assets/uwfl-community.js'),'utf8');
 for(const key of ['introWelcome','introAsk','introStart','introLater','postType','normalPost','introduction','introBadge','introPlaceholder']){
  const line=source.split('\n').find(l=>l.trim().startsWith(key+':'));
  assert(line,key);
  const values=JSON.parse(line.slice(line.indexOf(':')+1).replace(/,$/,''));
  assert.equal(values.length,8,key);assert(values.every(Boolean),key);
 }
 console.log('Floorum introduction and email rendering checks passed; no emails sent.');
})().catch(e=>{console.error(e);process.exitCode=1;});
