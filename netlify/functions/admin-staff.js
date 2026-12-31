'use strict';
const crypto = require('node:crypto');
const core = require('../lib/core');
const images = require('../lib/images');
const staff = require('../lib/admin-staff');
const { fail, body, reply } = core;

const REG_FIELDS = 'id,name,company,email,country,phone,type,trade,message,status,participant_number,created_at';
const PANEL_FIELDS = 'id,participant_number,first_name,last_name,company,nationality,country_made,place_made,production_date,artwork_name,wood_species,pattern,story,why,meaning,materials,shipping_country,status,submitter_email,created_at';

function text(value, max, required = false) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') fail(400, 'invalid_fields');
  const result = value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
  if (result.length > max || (required && !result)) fail(400, 'invalid_fields');
  return result;
}
function optionalEmail(value) {
  const v = text(value, 254);
  if (!v) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) fail(400, 'invalid_email');
  return v.toLowerCase();
}
async function savePhoto(data, bucket) {
  if (!data.fileData) return null;
  const image = images.decode({ fileData: data.fileData, fileType: data.fileType });
  const path = bucket + '/' + crypto.randomUUID() + '.' + image.ext;
  const response = await core.storage('object/uwfl-review/' + path, {
    method: 'POST', headers: { 'Content-Type': image.type, 'x-upsert': 'false' }, body: image.bytes
  });
  if (!response.ok) fail(502, 'upload_failed');
  return 'uwfl-pending://' + path;
}
async function publishIfApproved(value, bucket, approved) {
  if (!approved || !value) return value;
  return images.publishImage(value, bucket);
}

async function login(event) {
  const data = body(event);
  core.limit(event, 20, 'admin-login');
  const email = staff.cleanEmail(data.email);
  const password = typeof data.password === 'string' ? data.password : '';
  const rows = await core.db('admin_accounts?email=eq.' + encodeURIComponent(email) + '&select=id,email,name,role,password_hash,status,session_version');
  const row = rows[0];
  const ok = row && row.status === 'active' && row.password_hash && await staff.checkPassword(password, row.password_hash);
  if (!ok) {
    if (!row) await staff.checkPassword(password, null);
    fail(401, 'Unauthorized');
  }
  const actor = { kind: 'account', id: row.id, role: row.role, label: row.name + ' <' + row.email + '>' };
  await staff.audit(actor, 'login', row.id, {});
  return { ok: true, token: staff.sign(row), role: row.role, name: row.name, email: row.email };
}

async function setupInfo(data) {
  const hash = staff.hashToken(data.token);
  if (!hash) fail(400, 'invalid_link');
  const rows = await core.db('admin_setup_tokens?token_hash=eq.' + hash + '&select=account_id,purpose,expires_at,used_at');
  const token = rows[0];
  if (!token || token.used_at || new Date(token.expires_at) <= new Date()) fail(400, 'invalid_link');
  const account = await staff.accountById(token.account_id);
  if (!account || account.status === 'disabled') fail(400, 'invalid_link');
  return { ok: true, purpose: token.purpose, name: account.name, email: account.email };
}

async function setupPassword(event) {
  const data = body(event);
  core.limit(event, 12, 'admin-setup');
  const hash = staff.hashToken(data.token);
  if (!hash) fail(400, 'invalid_link');
  if (!staff.passwordOk(data.password) || data.password !== data.confirm) fail(400, 'invalid_password');
  const rows = await core.db('admin_setup_tokens?token_hash=eq.' + hash + '&select=token_hash,account_id,purpose,expires_at,used_at');
  const token = rows[0];
  if (!token || token.used_at || new Date(token.expires_at) <= new Date()) fail(400, 'invalid_link');
  const account = await staff.accountById(token.account_id);
  if (!account || account.status === 'disabled') fail(400, 'invalid_link');
  const password_hash = await staff.hashPassword(data.password);
  const version = crypto.randomUUID();
  const changed = await core.db('admin_setup_tokens?token_hash=eq.' + hash + '&used_at=is.null', {
    method: 'PATCH', body: JSON.stringify({ used_at: new Date().toISOString() })
  });
  if (!changed.length) fail(400, 'invalid_link');
  const saved = await core.db('admin_accounts?id=eq.' + account.id + '&status=neq.disabled', {
    method: 'PATCH',
    body: JSON.stringify({ password_hash, status: 'active', session_version: version, updated_at: new Date().toISOString() })
  });
  if (!saved.length) fail(400, 'invalid_link');
  const actor = { kind: 'account', id: account.id, role: account.role, label: account.name + ' <' + account.email + '>' };
  await staff.audit(actor, token.purpose === 'reset' ? 'password_reset_completed' : 'setup_completed', account.id, {});
  return { ok: true, token: staff.sign({ ...account, session_version: version, role: account.role }), role: account.role, name: account.name, email: account.email };
}

async function listHelpers() {
  const rows = await core.db('admin_accounts?select=id,email,name,role,status,created_at,updated_at&order=created_at.asc');
  return { ok: true, helpers: rows };
}
async function createHelper(actor, data) {
  const email = staff.cleanEmail(data.email);
  const name = staff.cleanName(data.name);
  const role = data.role === 'owner' ? 'owner' : 'helper';
  let created;
  try {
    created = await core.db('admin_accounts', { method: 'POST', body: JSON.stringify({ email, name, role, status: 'invited' }) });
  } catch { fail(409, 'email_taken'); }
  if (!created[0]) fail(409, 'email_taken');
  const token = await staff.issueToken(created[0].id, 'setup');
  await staff.audit(actor, 'helper_created', created[0].id, { email, role });
  return { ok: true, helper: { id: created[0].id, email, name, role, status: 'invited' }, setup_link: staff.setupLink(token) };
}
async function helperById(id) {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) fail(400, 'invalid_id');
  const row = await staff.accountById(id);
  if (!row) fail(404, 'not_found');
  return row;
}
async function setHelperStatus(actor, data, status) {
  const row = await helperById(data.id);
  const version = crypto.randomUUID();
  await core.db('admin_accounts?id=eq.' + row.id, {
    method: 'PATCH', body: JSON.stringify({ status, session_version: version, updated_at: new Date().toISOString() })
  });
  await staff.audit(actor, status === 'disabled' ? 'helper_disabled' : 'helper_enabled', row.id, { email: row.email });
  return { ok: true };
}
async function removeHelper(actor, data) {
  const row = await helperById(data.id);
  await core.db('admin_accounts?id=eq.' + row.id, { method: 'DELETE' });
  await staff.audit(actor, 'helper_removed', row.id, { email: row.email, name: row.name });
  return { ok: true };
}
async function resetHelper(actor, data) {
  const row = await helperById(data.id);
  if (row.status === 'disabled') fail(409, 'disabled');
  await core.db('admin_accounts?id=eq.' + row.id, {
    method: 'PATCH',
    body: JSON.stringify({ password_hash: null, status: 'invited', session_version: crypto.randomUUID(), updated_at: new Date().toISOString() })
  });
  const token = await staff.issueToken(row.id, 'reset');
  await staff.audit(actor, 'helper_password_reset', row.id, { email: row.email });
  return { ok: true, setup_link: staff.setupLink(token) };
}
async function auditList() {
  const rows = await core.db('admin_audit_log?select=id,created_at,actor_label,actor_role,action,target,detail&order=created_at.desc&limit=300');
  return { ok: true, entries: rows };
}

async function listRegistrations() {
  const rows = await core.db('registrations?select=' + REG_FIELDS + '&order=created_at.desc&limit=500');
  return { ok: true, rows };
}
async function listPanels() {
  const rows = await core.db('panels?select=' + PANEL_FIELDS + '&order=created_at.desc&limit=500');
  return { ok: true, rows };
}
async function addRegistration(actor, data) {
  const type = text(data.type, 30, true);
  if (!['Maker', 'Contributor', 'Participant', 'Student'].includes(type)) fail(400, 'invalid_fields');
  const row = {
    request_id: crypto.randomUUID(),
    name: text(data.name, 120, true),
    company: text(data.company, 150) || null,
    email: optionalEmail(data.email),
    country: text(data.country, 100) || null,
    phone: text(data.phone, 60) || null,
    type,
    trade: text(data.trade, 150) || null,
    message: text(data.message, 4000) || null,
    lang: 'en',
    status: 'pending'
  };
  const photo = await savePhoto(data, 'participant-photos');
  if (photo) row.photo_url = photo;
  const saved = await core.db('registrations', { method: 'POST', body: JSON.stringify(row) });
  if (!saved[0]) fail(502, 'service_unavailable');
  await staff.audit(actor, 'participant_added', saved[0].id, { name: row.name, participant_number: saved[0].participant_number });
  return { ok: true, row: saved[0] };
}
async function editRegistration(actor, data) {
  if (!core.validId(data.id)) fail(400, 'invalid_id');
  const rows = await core.db('registrations?id=eq.' + data.id + '&select=' + REG_FIELDS + ',photo_url');
  const row = rows[0];
  if (!row) fail(404, 'not_found');
  const patch = {};
  if (data.name !== undefined) patch.name = text(data.name, 120, true);
  if (data.company !== undefined) patch.company = text(data.company, 150) || null;
  if (data.email !== undefined) patch.email = optionalEmail(data.email);
  if (data.country !== undefined) patch.country = text(data.country, 100) || null;
  if (data.phone !== undefined) patch.phone = text(data.phone, 60) || null;
  if (data.trade !== undefined) patch.trade = text(data.trade, 150) || null;
  if (data.message !== undefined) patch.message = text(data.message, 4000) || null;
  if (data.type !== undefined) {
    const type = text(data.type, 30, true);
    if (!['Maker', 'Contributor', 'Participant', 'Student'].includes(type)) fail(400, 'invalid_fields');
    patch.type = type;
  }
  const photo = await savePhoto(data, 'participant-photos');
  if (photo) patch.photo_url = await publishIfApproved(photo, 'participant-photos', row.status === 'approved');
  if (!Object.keys(patch).length) fail(400, 'invalid_fields');
  const saved = await core.db('registrations?id=eq.' + row.id, { method: 'PATCH', body: JSON.stringify(patch) });
  if (!saved.length) fail(409, 'changed');
  await staff.audit(actor, 'participant_edited', row.id, { fields: Object.keys(patch) });
  return { ok: true, row: saved[0] };
}
async function addPanel(actor, data) {
  const number = String(data.participant_number ?? '').trim().replace(/^#/, '');
  if (!/^[0-9]{1,9}$/.test(number) || Number(number) < 1) fail(400, 'invalid_number');
  const makers = await core.db('registrations?participant_number=eq.' + Number(number) + '&select=id,name,email,company,status');
  if (!makers[0]) fail(404, 'maker_not_found');
  const maker = makers[0];
  const name = String(maker.name || '').split(/\s+/);
  const first = text(data.first_name, 80) || name.shift() || '';
  const last = text(data.last_name, 80) || name.join(' ');
  const row = {
    request_id: crypto.randomUUID(),
    participant_number: Number(number),
    first_name: first,
    last_name: last,
    company: text(data.company, 150) || maker.company || null,
    nationality: text(data.nationality, 100) || null,
    country_made: text(data.country_made, 100) || null,
    place_made: text(data.place_made, 150) || null,
    production_date: text(data.production_date, 40) || null,
    artwork_name: text(data.artwork_name, 200, true),
    wood_species: text(data.wood_species, 300) || null,
    pattern: text(data.pattern, 300) || null,
    story: text(data.story, 4000) || null,
    meaning: text(data.meaning, 4000) || null,
    materials: text(data.materials, 4000) || null,
    shipping_country: text(data.shipping_country, 100) || null,
    submitter_email: optionalEmail(data.submitter_email) || maker.email || null,
    lang: 'en',
    photos: [],
    status: 'pending'
  };
  const photo = await savePhoto(data, 'panel-photos');
  if (!photo) fail(400, 'image_required');
  row.photos = [photo];
  const saved = await core.db('panels', { method: 'POST', body: JSON.stringify(row) });
  if (!saved[0]) fail(502, 'service_unavailable');
  // New panels need a dossier before the owner can approve them.
  await core.db('artwork_dossiers?on_conflict=panel_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify({
      panel_id: saved[0].id,
      participant_number: row.participant_number,
      request_id: row.request_id,
      details: {
        version: 1,
        source: 'admin',
        title: row.artwork_name,
        story: row.story || '',
        meaning: row.meaning || '',
        wood: row.wood_species || '',
        materials: row.materials || '',
        made: row.place_made || '',
        shipping: row.shipping_country || '',
        date: row.production_date || '',
        nationality: row.nationality || '',
        country: row.country_made || '',
        photos: { front: photo }
      }
    })
  });
  await staff.audit(actor, 'panel_added', saved[0].id, { artwork_name: row.artwork_name, participant_number: row.participant_number });
  return { ok: true, row: saved[0] };
}
async function editPanel(actor, data) {
  if (!core.validId(data.id)) fail(400, 'invalid_id');
  const rows = await core.db('panels?id=eq.' + data.id + '&select=' + PANEL_FIELDS + ',photos');
  const row = rows[0];
  if (!row) fail(404, 'not_found');
  const patch = {};
  for (const [key, max] of Object.entries({
    first_name: 80, last_name: 80, company: 150, nationality: 100, country_made: 100, place_made: 150,
    production_date: 40, artwork_name: 200, wood_species: 300, pattern: 300, story: 4000, meaning: 4000,
    materials: 4000, shipping_country: 100
  })) {
    if (data[key] !== undefined) patch[key] = text(data[key], max, key === 'artwork_name') || null;
  }
  if (data.submitter_email !== undefined) patch.submitter_email = optionalEmail(data.submitter_email);
  const photo = await savePhoto(data, 'panel-photos');
  if (photo) {
    const stored = await publishIfApproved(photo, 'panel-photos', row.status === 'approved');
    patch.photos = [stored, ...(Array.isArray(row.photos) ? row.photos : [])].slice(0, 8);
  }
  if (!Object.keys(patch).length) fail(400, 'invalid_fields');
  const saved = await core.db('panels?id=eq.' + row.id, { method: 'PATCH', body: JSON.stringify(patch) });
  if (!saved.length) fail(409, 'changed');
  await staff.audit(actor, 'panel_edited', row.id, { fields: Object.keys(patch) });
  return { ok: true, row: saved[0] };
}

exports.handler = async event => {
  if (event.httpMethod === 'OPTIONS') return reply(200, {});
  try {
    if (event.httpMethod !== 'POST') fail(405, 'method_not_allowed');
    const data = body(event);
    const action = String(data.action || '');
    if (action === 'login') return reply(200, await login(event));
    if (action === 'setup_info') return reply(200, await setupInfo(data));
    if (action === 'setup_password') return reply(200, await setupPassword(event));

    const ownerOnly = ['helpers', 'helper_create', 'helper_disable', 'helper_enable', 'helper_remove', 'helper_reset', 'audit'];
    const staffActions = ['me', 'registrations', 'panels', 'registration_add', 'registration_edit', 'panel_add', 'panel_edit', 'logout'];
    if (![...ownerOnly, ...staffActions].includes(action)) fail(400, 'invalid_action');
    const actor = await staff.requireActor(event, ownerOnly.includes(action) ? ['owner'] : ['owner', 'helper']);

    if (action === 'me') return reply(200, { ok: true, role: actor.role, name: actor.name || 'Owner', email: actor.email || '', kind: actor.kind });
    if (action === 'logout') { await staff.audit(actor, 'logout', actor.id, {}); return reply(200, { ok: true }); }
    if (action === 'helpers') return reply(200, await listHelpers());
    if (action === 'helper_create') return reply(200, await createHelper(actor, data));
    if (action === 'helper_disable') return reply(200, await setHelperStatus(actor, data, 'disabled'));
    if (action === 'helper_enable') {
    const row = await helperById(data.id);
    return reply(200, await setHelperStatus(actor, data, row.password_hash ? 'active' : 'invited'));
  }
    if (action === 'helper_remove') return reply(200, await removeHelper(actor, data));
    if (action === 'helper_reset') return reply(200, await resetHelper(actor, data));
    if (action === 'audit') return reply(200, await auditList());
    if (action === 'registrations') return reply(200, await listRegistrations());
    if (action === 'panels') return reply(200, await listPanels());
    if (action === 'registration_add') return reply(200, await addRegistration(actor, data));
    if (action === 'registration_edit') return reply(200, await editRegistration(actor, data));
    if (action === 'panel_add') return reply(200, await addPanel(actor, data));
    if (action === 'panel_edit') return reply(200, await editPanel(actor, data));
    fail(400, 'invalid_action');
  } catch (error) {
    return reply(error.status || 502, { ok: false, error: error.status ? error.message : 'service_unavailable' });
  }
};
