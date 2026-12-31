'use strict';
const crypto = require('node:crypto');
const core = require('./core');

const LIVE = 'https://unitedwoodfloorlayers.com';
const PREVIEW = /^deploy-preview-[0-9]+--unitedwoodfloorlayers\.netlify\.app$/;
const PREVIEW_TEST_EMAIL = 'unitedwoodfloorlayers@gmail.com';

// Enable only after installing scripts/mail/community-activation.gs in the existing Apps Script.
// The previously documented contract contains fixed templates only.
const COMMUNITY_MAIL_READY = false;

function originFor(event) {
  const h = event.headers || {};
  const host = String(h.host || h.Host || '').toLowerCase();
  if (['unitedwoodfloorlayers.com','www.unitedwoodfloorlayers.com','app.unitedwoodfloorlayers.com'].includes(host)) return LIVE;
  if (PREVIEW.test(host)) return 'https://' + host;
  if (!process.env.NETLIFY && !process.env.AWS_LAMBDA_FUNCTION_NAME && /^(localhost|127\.0\.0\.1)(:[0-9]+)?$/.test(host)) return 'http://' + host;
  return null;
}
function allowedRecipient(origin, email) {
  return origin === LIVE || email === PREVIEW_TEST_EMAIL;
}
function encryptionKey() {
  return crypto.createHmac('sha256', core.config().key).update('uwfl-community-mail-v1').digest();
}
function encrypt(value) {
  const iv = crypto.randomBytes(12), cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);
  return [iv,cipher.getAuthTag(),data].map(x=>x.toString('base64url')).join('.');
}
function decrypt(value) {
  const [iv,tag,data] = value.split('.').map(x=>Buffer.from(x,'base64url'));
  const decipher = crypto.createDecipheriv('aes-256-gcm',encryptionKey(),iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data),decipher.final()]).toString('utf8');
}
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function message({name,number,purpose,link}) {
  const reset=purpose==='reset';
  const greeting='Hi '+(String(name||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,80)||'there')+',';
  const subject=reset?'Reset your UWFL Floorum password':'Activate your UWFL Floorum access';
  const intro=reset
    ? 'We received a request to reset your password for UWFL Floorum. Use the link below to choose a new one.'
    : 'We are so happy to welcome you to UWFL Floorum, the place where our wood flooring makers meet, share their work and help each other.';
  const action=reset?'Choose a new password':'Create your password';
  const instruction=reset?'Choose your new password here:':'Use the link below to activate your account and create your password:';
  const participant='Your participant number is #'+String(number).padStart(4,'0')+'. Once your password is saved, open the installed UWFL app and open Floorum and log in with your participant number or email address and your password.';
  const invitation=reset?'':'After you activate your account, we’d love for you to open the installed UWFL app and briefly introduce yourself to the group in UWFL Floorum.';
  const expiry='This personal link works once and expires in 24 hours. Please do not share it with anyone.';
  const ignore='If you did not request this email, you can safely ignore it.';
  const text=[greeting,intro,instruction+'\n'+link,participant,...(invitation?[invitation]:[]),expiry,ignore,'Warm regards,\nUnited Wood Floor Layers'].join('\n\n');
  const p=s=>'<p style="margin:0 0 16px">'+esc(s)+'</p>';
  const html='<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#24352b;max-width:560px">'+
    p(greeting)+p(intro)+p(instruction)+
    '<p style="margin:24px 0"><a href="'+esc(link)+'" style="display:inline-block;background:#243f30;color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">'+esc(action)+'</a></p>'+
    '<p style="margin:0 0 16px;font-size:13px;word-break:break-all"><a href="'+esc(link)+'">'+esc(link)+'</a></p>'+
    p(participant)+(invitation?p(invitation):'')+p(expiry)+p(ignore)+'<p>Warm regards,<br>United Wood Floor Layers</p></div>';
  return {from_name:'United Wood Floor Layers',subject,text,html};
}
async function dispatch({registrationId,tokenId,ticket,origin,participantNumber}) {
  if(!COMMUNITY_MAIL_READY && !module.exports.testEnabled) return 'awaiting_sender';
  const mail=require('./mail');
  return mail.notify('community_activation',{id:registrationId},{
    type:'community_activation',ticket,origin
  },'community_activation:'+tokenId,{participant_number:participantNumber});
}
function passwordMode(){return COMMUNITY_MAIL_READY || !!module.exports.testEnabled;}
module.exports={passwordMode,LIVE,originFor,allowedRecipient,encrypt,decrypt,esc,message,dispatch,COMMUNITY_MAIL_READY};
