'use strict';
const crypto = require('node:crypto');
const core = require('./core');
const { hashPassword, checkPassword } = require('./community-auth');
const { fail } = core;

const SESSION_HOURS = 12;
const TOKEN_HOURS = 24 * 7;
const b64u = buf => Buffer.from(buf).toString('base64url');

function secret() {
  return crypto.createHmac('sha256', core.config().key).update('uwfl-admin-session-v1').digest();
}
function hashToken(token) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  return crypto.createHash('sha256').update(token).digest('hex');
}
function sign(account) {
  const payload = b64u(JSON.stringify({
    id: account.id, role: account.role, v: account.session_version,
    exp: Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600
  }));
  const sig = b64u(crypto.createHmac('sha256', secret()).update(payload).digest());
  return payload + '.' + sig;
}
function verify(token) {
  if (typeof token !== 'string' || token.length > 800) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = b64u(crypto.createHmac('sha256', secret()).update(payload).digest());
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.id !== 'string' || !['owner','helper'].includes(data.role) || typeof data.v !== 'string' || !(data.exp > Date.now() / 1000)) return null;
    return data;
  } catch { return null; }
}
function passwordMatches(given) {
  const expected = process.env.ADMIN_KEY || '';
  if (!expected || !given) return false;
  return crypto.timingSafeEqual(crypto.createHash('sha256').update(given).digest(), crypto.createHash('sha256').update(expected).digest());
}
function header(event, name) {
  const h = event.headers || {};
  return h[name] || h[name.toLowerCase()] || h[name.replace(/(^|-)([a-z])/g, (_, a, b) => a + b.toUpperCase())] || '';
}
async function accountById(id) {
  const rows = await core.db('admin_accounts?id=eq.' + encodeURIComponent(id) + '&select=id,email,name,role,password_hash,status,session_version');
  return rows[0] || null;
}
async function sessionActor(event) {
  const token = String(header(event, 'x-admin-session') || '');
  const data = verify(token);
  if (!data) return null;
  const row = await accountById(data.id);
  if (!row || row.status !== 'active' || row.session_version !== data.v || row.role !== data.role || !row.password_hash) return null;
  return { kind: 'account', id: row.id, role: row.role, label: row.name + ' <' + row.email + '>', email: row.email, name: row.name };
}
async function identify(event) {
  const key = String(header(event, 'x-admin-key') || '');
  if (key && passwordMatches(key)) return { kind: 'owner_password', id: null, role: 'owner', label: 'Owner (admin password)' };
  const actor = await sessionActor(event);
  if (actor) return actor;
  return null;
}
async function requireActor(event, roles) {
  const actor = await identify(event);
  if (!actor) {
    core.limit(event, 20, 'admin-failure');
    fail(401, 'Unauthorized');
  }
  if (roles && !roles.includes(actor.role)) fail(403, 'forbidden');
  event.uwflActor = actor;
  return actor;
}
async function audit(actor, action, target, detail) {
  if (!actor) return;
  try {
    await core.db('admin_audit_log', {
      method: 'POST',
      body: JSON.stringify({
        actor_kind: actor.kind, actor_id: actor.id, actor_label: actor.label, actor_role: actor.role,
        action, target: target == null ? null : String(target).slice(0, 200), detail: detail || {}
      })
    });
  } catch (error) { console.error('audit_failed'); }
}
function cleanEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'invalid_email');
  return email;
}
function cleanName(value) {
  const name = String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!name || name.length > 120) fail(400, 'invalid_fields');
  return name;
}
function passwordOk(password) {
  return typeof password === 'string' && Array.from(password).length >= 10 && password.length <= 256;
}
async function issueToken(accountId, purpose) {
  const token = crypto.randomBytes(32).toString('base64url');
  await core.db('admin_setup_tokens?account_id=eq.' + accountId + '&used_at=is.null', {
    method: 'PATCH', body: JSON.stringify({ used_at: new Date().toISOString() })
  });
  await core.db('admin_setup_tokens', {
    method: 'POST',
    body: JSON.stringify({
      token_hash: hashToken(token), account_id: accountId, purpose,
      expires_at: new Date(Date.now() + TOKEN_HOURS * 3600 * 1000).toISOString()
    })
  });
  return token;
}
function setupLink(token) {
  return 'https://unitedwoodfloorlayers.com/admin.html#setup=' + token;
}

module.exports = {
  SESSION_HOURS, hashPassword, checkPassword, sign, verify, identify, requireActor, audit,
  cleanEmail, cleanName, passwordOk, issueToken, setupLink, hashToken, accountById
};
