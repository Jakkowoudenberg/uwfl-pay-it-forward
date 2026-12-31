'use strict';
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const core = require('./core');
const mail = require('./community-mail');
const { fail, body } = core;

const normalize = value => String(value || '').trim().toLowerCase();
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const validEmail = value => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
function numberOf(value) {
  const n = String(value ?? '').trim().replace(/^#/, '');
  return /^[0-9]{1,9}$/.test(n) && Number(n) > 0 ? Number(n) : null;
}
async function rpc(name, args) {
  const { url, key } = core.config();
  const response = await fetch(url + '/rest/v1/rpc/' + name, {
    method:'POST',
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify(args),
    signal:AbortSignal.timeout(18000)
  });
  if (!response.ok) throw new Error('database_unavailable');
  const raw = await response.text();
  return raw ? JSON.parse(raw) : null;
}
async function lookup(number) {
  const rows = await rpc('community_auth_lookup', {p_number:number});
  return Array.isArray(rows) ? rows[0] || null : null;
}
async function throttle(scope, value, max, seconds, participant=null) {
  const bucket = scope + ':' + crypto.createHmac('sha256',core.config().key).update(scope+':'+String(value)).digest('hex');
  return (await rpc('community_auth_limit',{p_bucket:bucket,p_max:max,p_seconds:seconds,p_participant:participant})) === true;
}
function ip(event) {
  const h=event.headers || {};
  return String(h['x-nf-client-connection-ip'] || h['x-forwarded-for'] || 'unknown').split(',')[0].trim();
}
async function enforce(scope,value,max,seconds,participant=null) {
  if (!await throttle(scope,value,max,seconds,participant)) fail(429,'rate_limited');
}
const PARAMS={N:32768,r:8,p:1,maxmem:64*1024*1024};
async function hashPassword(password) {
  const salt=crypto.randomBytes(16);
  const derived=await scrypt(password,salt,64,PARAMS);
  return ['scrypt',PARAMS.N,PARAMS.r,PARAMS.p,salt.toString('base64'),derived.toString('base64')].join('$');
}
async function checkPassword(password,stored) {
  if (!stored) {
    await scrypt(password,Buffer.alloc(16),64,PARAMS);
    return false;
  }
  const parts=String(stored).split('$');
  if(parts.length!==6 || parts[0]!=='scrypt')return false;
  const expected=Buffer.from(parts[5],'base64');
  const derived=await scrypt(password,Buffer.from(parts[4],'base64'),expected.length,{N:Number(parts[1]),r:Number(parts[2]),p:Number(parts[3]),maxmem:64*1024*1024});
  return expected.length===derived.length && crypto.timingSafeEqual(expected,derived);
}
function tokenHash(token) {
  if(typeof token!=='string' || !/^[A-Za-z0-9_-]{43}$/.test(token))return null;
  return hash(token);
}

function create({sign,cleanName}) {
  const session=(row,version)=>({
    ok:true,
    token:sign(row.participant_number,normalize(row.email),version),
    me:{participant_number:row.participant_number,name:cleanName(row.name)}
  });

  async function emailMatches(email) {
    // Page through approved registrations on the server; no address is returned to the client.
    const found=[];
    for(let offset=0;;offset+=500) {
      const rows=await core.db('registrations?select=participant_number,email&status=eq.approved&participant_number=not.is.null&order=id.asc&limit=500&offset='+offset);
      for(const r of rows)if(normalize(r.email)===email)found.push(r.participant_number);
      if(rows.length<500)break;
    }
    return found;
  }

  async function requestLink(event) {
    const data=body(event);
    await enforce('mail-ip',ip(event),10,3600);
    const number=numberOf(data.participant_number);
    const supplied=typeof data.email==='string'?normalize(data.email):'';
    if(!number || !validEmail(supplied))fail(400,'missing_credentials');
    const generic={ok:true};
    const origin=mail.originFor(event);
    if(!origin)fail(503,'service_unavailable');
    try {
      const row=await lookup(number);
      const stored=normalize(row?.email);
      const matches=crypto.timingSafeEqual(crypto.createHash('sha256').update(stored).digest(),crypto.createHash('sha256').update(supplied).digest());
      if(!row || row.status!=='approved' || !stored || !matches)return generic;
      if(!await throttle('mail-participant',number,3,3600,number))return generic;
      if(!mail.allowedRecipient(origin,stored))return generic;
      if(!mail.COMMUNITY_MAIL_READY && !mail.testEnabled) {
        // Delivery remains disabled until the existing Apps Script supports this message.
        return generic;
      }
      const token=crypto.randomBytes(32).toString('base64url');
      const ticket=crypto.randomBytes(32).toString('base64url');
      const tokenId=crypto.randomUUID();
      const link=origin+'/#floorum&activate='+token;
      const issued=await rpc('community_issue_activation',{
        p_number:number,p_registration:row.registration_id,p_email:stored,
        p_token_hash:hash(token),p_dispatch_hash:hash(ticket),p_payload:mail.encrypt(link)
      });
      if(issued)await mail.dispatch({registrationId:row.registration_id,tokenId,ticket,origin,participantNumber:number});
    } catch {
      // Keep the public response identical even when delivery fails; never log tokens.
      console.error('community_activation_request_failed');
    }
    return generic;
  }

  async function checkLink(event) {
    await enforce('link-ip',ip(event),60,3600);
    const h=tokenHash(body(event).token);
    const result=h?await rpc('community_check_activation',{p_token_hash:h}):null;
    if(!result)fail(400,'invalid_link');
    return {ok:true,purpose:result.purpose,participant_number:result.participant_number};
  }

  async function setPassword(event) {
    await enforce('set-ip',ip(event),30,3600);
    const data=body(event),h=tokenHash(data.token);
    if(!h)fail(400,'invalid_link');
    const password=data.password;
    if(typeof password!=='string' || Array.from(password).length<10)fail(400,'password_short');
    if(password.length>256)fail(400,'password_long');
    if(data.confirm!==undefined && data.confirm!==password)fail(400,'password_mismatch');
    const valid=await rpc('community_check_activation',{p_token_hash:h});
    if(!valid)fail(400,'invalid_link');
    const encoded=await hashPassword(password);
    const row=await rpc('community_set_password',{p_token_hash:h,p_password_hash:encoded});
    if(!row)fail(400,'invalid_link');
    return session(row,row.session_version);
  }

  async function fallbackLogin(event) {
    if(mail.passwordMode())fail(403,'credentials_mismatch');
    const data=body(event);
    await enforce('login-ip',ip(event),30,900);
    const number=numberOf(data.participant_number);
    const supplied=typeof data.email==='string'?normalize(data.email):'';
    await enforce('login-account',number||'invalid',10,900,number);
    const row=number?await lookup(number):null;
    const stored=normalize(row?.email);
    const matches=crypto.timingSafeEqual(crypto.createHash('sha256').update(stored).digest(),crypto.createHash('sha256').update(supplied).digest());
    if(!row || row.status!=='approved' || !stored || !validEmail(supplied) || !matches)fail(403,'credentials_mismatch');

    // Private community account: email and status changes revoke this session as well.
    if(!row.session_version) {
      try {
        await core.db('community_accounts?on_conflict=participant_number',{
          method:'POST',
          headers:{Prefer:'resolution=ignore-duplicates,return=representation'},
          body:JSON.stringify({participant_number:number,registration_id:row.registration_id})
        });
      } catch(error) { if(!(error instanceof SyntaxError))throw error; }
    }
    const current=await lookup(number);
    if(!current || current.status!=='approved' || normalize(current.email)!==stored ||
       current.registration_id!==row.registration_id || !current.session_version)fail(403,'credentials_mismatch');
    // Members who already have a password must use that password.
    if(current.password_hash)fail(403,'credentials_mismatch');
    if(row.session_version && current.session_version!==row.session_version)fail(403,'credentials_mismatch');
    return session(current,'fallback:'+current.session_version);
  }

  async function login(event) {
    const data=body(event);
    await enforce('login-ip',ip(event),30,900);
    const identifier=typeof data.identifier==='string'||typeof data.identifier==='number'
      ? normalize(data.identifier) : normalize(data.participant_number);
    const password=data.password;
    if(!identifier || identifier.length>254 || typeof password!=='string' || !password || password.length>256)fail(403,'credentials_mismatch');
    // Participant #1 (Jakko) has no email on file and may use the existing admin password.
    if(!identifier.includes('@') && numberOf(identifier)===1) {
      await enforce('login-account',1,10,900,1);
      const expected=process.env.ADMIN_KEY || '';
      const given=password;
      const matches=!!expected && crypto.timingSafeEqual(crypto.createHash('sha256').update(given).digest(), crypto.createHash('sha256').update(expected).digest());
      const row=await lookup(1);
      if(!matches || !row || row.status!=='approved' || Number(row.participant_number)!==1) fail(403,'credentials_mismatch');
      if(!row.session_version) {
        try {
          await core.db('community_accounts?on_conflict=participant_number',{
            method:'POST',
            headers:{Prefer:'resolution=ignore-duplicates,return=representation'},
            body:JSON.stringify({participant_number:1,registration_id:row.registration_id})
          });
        } catch(error) { if(!(error instanceof SyntaxError))throw error; }
      }
      const current=await lookup(1);
      if(!current || current.status!=='approved' || !current.session_version) fail(403,'credentials_mismatch');
      return session(current,'founder:'+current.session_version);
    }
    let numbers=[];
    if(identifier.includes('@')) {
      if(validEmail(identifier))numbers=await emailMatches(identifier);
    } else {
      const n=numberOf(identifier);
      if(n)numbers=[n];
    }
    if(!numbers.length) {
      await enforce('login-account','unknown:'+identifier,10,900);
      await checkPassword(password,null);
      fail(403,'credentials_mismatch');
    }
    let matched=null,checked=false;
    for(const number of numbers.slice(0,5)) {
      await enforce('login-account',number,10,900,number);
      const row=await lookup(number);
      checked=true;
      const stored=row && row.status==='approved' && normalize(row.email) ? row.password_hash : null;
      const ok=await checkPassword(password,stored);
      if(ok){matched=row;break;}
    }
    if(!checked)await checkPassword(password,null);
    if(!matched)fail(403,'credentials_mismatch');
    // Re-read after hashing in case an administrator changed the account meanwhile.
    const current=await lookup(matched.participant_number);
    if(!current || current.status!=='approved' || current.session_version!==matched.session_version ||
       normalize(current.email)!==normalize(matched.email) || !current.password_hash)fail(403,'credentials_mismatch');
    return session(current,current.session_version);
  }

  async function claimMail(event) {
    const h=tokenHash(body(event).ticket);
    if(!h)fail(404,'not_found');
    const result=await rpc('community_claim_mail',{p_dispatch_hash:h});
    if(!result)fail(404,'not_found');
    const rows=await core.db('registrations?select=name&id=eq.'+Number(result.registration_id)+'&limit=1');
    const content=mail.message({name:rows[0]?.name,number:result.participant_number,purpose:result.purpose,link:mail.decrypt(result.payload)});
    return {ok:true,to:result.email,...content};
  }

  async function adminReset(data) {
    const number=numberOf(data.participant_number);
    if(!number)fail(400,'invalid_number');
    const result=await rpc('community_admin_reset_password',{p_number:number});
    if(!result)fail(404,'not_found');
    return {ok:true};
  }
  return {requestLink,checkLink,setPassword,login,fallbackLogin,claimMail,adminReset};
}
module.exports={create,lookup,rpc,hashPassword,checkPassword};
