'use strict';
// UWFL Floorum: members-only feed for approved participants.
// Members activate by email and log in with a participant number or email + password. The server issues a signed,
// expiring session token; every read and write verifies it and re-checks approval.
// Emails are never returned. Tables have RLS with no anon access; only this function (service key) reads them.
const crypto = require('node:crypto');
const core = require('../lib/core');
const { reply, fail, body, limit, storage, config, admin } = core;
// PostgREST answers writes with an empty body when nothing is returned (e.g. ignored duplicates); treat that as success.
async function db(path, options = {}) {
  try { return await core.db(path, options); }
  catch (error) { if (error instanceof SyntaxError && options.method && options.method !== 'GET') return []; throw error; }
}

const authLib = require('../lib/community-auth');
const communityMail = require('../lib/community-mail');
const push = require('../lib/push');
const SESSION_HOURS = 24 * 90;
const MAX_POST = 2000, MAX_COMMENT = 1000, MAX_REASON = 500, MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024;
const BUCKET = 'community-photos';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const b64u = buf => Buffer.from(buf).toString('base64url');
function secret() { return crypto.createHmac('sha256', config().key).update('uwfl-community-session-v1').digest(); }
function emailTag(value) { return crypto.createHmac('sha256', secret()).update('email:' + String(value || '').trim().toLowerCase()).digest('base64url').slice(0, 22); }
function sign(participantNumber, email, version) {
  const payload = b64u(JSON.stringify({ n: participantNumber, e: emailTag(email), v: version, exp: Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600, r: crypto.randomBytes(8).toString('hex') }));
  const sig = b64u(crypto.createHmac('sha256', secret()).update(payload).digest());
  return payload + '.' + sig;
}
function verify(token) {
  if (typeof token !== 'string' || token.length > 600) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = b64u(crypto.createHmac('sha256', secret()).update(payload).digest());
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!Number.isInteger(data.n) || data.n < 1 || !(data.exp > Date.now() / 1000) || typeof data.v !== 'string') return null;
    return { n: data.n, e: data.e || '', v: data.v };
  } catch { return null; }
}
function bearer(event) {
  const h = String(event.headers?.authorization || event.headers?.Authorization || '');
  return h.startsWith('Bearer ') ? h.slice(7).trim() : '';
}
async function member(event) {
  const session = verify(bearer(event));
  if (!session) fail(401, 'login_required');
  const number = session.n;
  const row = await authLib.lookup(number);
  const passwordSession = !!row?.password_hash && row.session_version === session.v;
  const fallbackSession = !communityMail.passwordMode() && !!row?.session_version && !row.password_hash && session.v === 'fallback:' + row.session_version;
  const founderSession = number === 1 && !!row?.session_version && session.v === 'founder:' + row.session_version;
  if (!row || row.status !== 'approved' || (!passwordSession && !fallbackSession && !founderSession)) fail(401, 'login_required');
  const stored = String(row.email || '').trim().toLowerCase();
  // Changing the email, password or approval status ends existing sessions.
  // Participant #1 may have no email; the founder session is tied to the empty address and the session version.
  if (founderSession) {
    if (session.e !== emailTag(stored)) fail(401, 'login_required');
  } else if (!stored || session.e !== emailTag(stored)) fail(401, 'login_required');
  return { number, name: cleanName(row.name) };
}
function cleanName(name) {
  const value = String(name || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80);
  return value || 'UWFL participant';
}
function clean(value, max, required = true) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') fail(400, 'invalid_fields');
  const result = value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
  if (result.length > max || (required && !result)) fail(400, 'invalid_fields');
  return result;
}
const uuid = value => { if (typeof value !== 'string' || !UUID.test(value)) fail(400, 'invalid_id'); return value.toLowerCase(); };
const inList = ids => '(' + ids.join(',') + ')';

const auth = authLib.create({ sign, cleanName });

async function signedPhotos(ids) {
  const map = new Map();
  if (!ids.length) return map;
  const rows = await db('community_photos?select=id,path,width,height&id=in.' + inList(ids));
  if (!rows.length) return map;
  const response = await storage('object/sign/' + BUCKET, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 3600, paths: rows.map(r => r.path) }) });
  if (!response.ok) return map;
  const signed = await response.json();
  const byPath = new Map((Array.isArray(signed) ? signed : []).map(s => [String(s.path || '').replace(/^\/?/, ''), s.signedURL || s.signedUrl]));
  for (const row of rows) {
    const s = byPath.get(row.path) || byPath.get(BUCKET + '/' + row.path);
    if (s) map.set(row.id, { url: config().url + '/storage/v1' + (s.startsWith('/') ? s : '/' + s), width: row.width, height: row.height });
  }
  return map;
}

async function dismissIntro(number) {
  const rows = await db('community_accounts?participant_number=eq.' + number, { method:'PATCH', body:JSON.stringify({ intro_dismissed_at:new Date().toISOString() }) });
  if (!rows[0]) fail(502, 'service_unavailable');
  return { ok:true };
}
async function introPrompt(me) {
  try {
    const [own, accounts] = await Promise.all([
      db('community_posts?select=id&participant_number=eq.' + me.number + '&limit=1'),
      db('community_accounts?select=intro_dismissed_at&participant_number=eq.' + me.number)
    ]);
    return own.length === 0 && !!accounts[0] && !accounts[0].intro_dismissed_at;
  } catch { return false; } // An optional welcome prompt must not prevent reading the feed.
}
async function feed(me) {
  const showIntro = introPrompt(me);
  const posts = await db('community_posts?select=id,participant_number,author_name,kind,body,photo_ids,created_at,official,pinned,updated_at&hidden=eq.false&order=pinned.desc,created_at.desc&limit=50');
  const ids = posts.map(p => p.id);
  let comments = [], likes = [];
  if (ids.length) {
    [comments, likes] = await Promise.all([
      db('community_comments?select=id,post_id,participant_number,author_name,body,created_at,official,updated_at&hidden=eq.false&post_id=in.' + inList(ids) + '&order=created_at.asc&limit=2000'),
      db('community_likes?select=post_id,participant_number&post_id=in.' + inList(ids) + '&limit=20000')
    ]);
  }
  const photoIds = [...new Set(posts.flatMap(p => p.photo_ids || []))];
  const photos = await signedPhotos(photoIds);
  return {
    ok: true,
    me: { participant_number: me.number, name: me.name },
    show_intro_prompt: await showIntro,
    posts: posts.map(p => {
      const postLikes = likes.filter(l => l.post_id === p.id);
      return {
        id: p.id, kind: p.kind, body: p.body, created_at: p.created_at,
        official: p.official === true, founder: p.official !== true && Number(p.participant_number) === 1, pinned: p.pinned === true, updated_at: p.updated_at || null,
        author: { name: p.author_name, participant_number: p.participant_number },
        mine: !p.official && p.participant_number === me.number,
        photos: (p.photo_ids || []).map(id => photos.get(id)).filter(Boolean),
        likes: postLikes.length,
        liked: postLikes.some(l => l.participant_number === me.number),
        comments: comments.filter(c => c.post_id === p.id).map(c => ({
          id: c.id, body: c.body, created_at: c.created_at,
          official: c.official === true, updated_at: c.updated_at || null,
          author: { name: c.author_name, participant_number: c.participant_number },
          mine: c.official !== true && c.participant_number === me.number
        }))
      };
    })
  };
}

async function recentCount(table, number, minutes) {
  const since = new Date(Date.now() - minutes * 60000).toISOString();
  const rows = await db(table + '?select=created_at&participant_number=eq.' + number + '&created_at=gte.' + encodeURIComponent(since) + '&limit=100');
  return rows.length;
}

async function uploadPhoto(event, me) {
  limit(event, 30, 'community-upload');
  if (await recentCount('community_photos', me.number, 60) >= 40) fail(429, 'rate_limited');
  const data = body(event);
  if (typeof data.fileData !== 'string' || data.fileData.length > 2.2e6) fail(400, 'image_too_large');
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(data.fileData);
  if (!match) fail(400, 'invalid_image');
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length < 12) fail(400, 'invalid_image');
  if (bytes.length > MAX_PHOTO_BYTES) fail(400, 'image_too_large');
  let ext = '', mime = '';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) { ext = 'jpg'; mime = 'image/jpeg'; }
  else if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) { ext = 'png'; mime = 'image/png'; }
  else if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') { ext = 'webp'; mime = 'image/webp'; }
  if (!ext || mime !== match[1]) fail(400, 'invalid_image');
  const dim = v => Number.isInteger(v) && v > 0 && v <= 10000 ? v : null;
  const path = me.number + '/' + crypto.randomUUID() + '.' + ext;
  const up = await storage('object/' + BUCKET + '/' + path, { method: 'POST', headers: { 'Content-Type': mime, 'x-upsert': 'false' }, body: bytes });
  if (!up.ok) fail(502, 'upload_failed');
  const saved = await db('community_photos', { method: 'POST', body: JSON.stringify({ participant_number: me.number, path, bytes: bytes.length, mime, width: dim(data.width), height: dim(data.height) }) });
  if (!saved[0]) fail(502, 'upload_failed');
  return { ok: true, photo_id: saved[0].id, bytes: bytes.length };
}

async function createPost(me, data, event) {
  if (await recentCount('community_posts', me.number, 10) >= 5) fail(429, 'rate_limited');
  const text = clean(data.body, MAX_POST, false);
  const kind = data.kind === 'question' || data.kind === 'intro' ? data.kind : 'post';
  let photoIds = Array.isArray(data.photo_ids) ? data.photo_ids.map(uuid) : [];
  photoIds = [...new Set(photoIds)];
  if (photoIds.length > MAX_PHOTOS) fail(400, 'too_many_photos');
  if (!text && !photoIds.length) fail(400, 'invalid_fields');
  if (photoIds.length) {
    const owned = await db('community_photos?select=id&participant_number=eq.' + me.number + '&post_id=is.null&id=in.' + inList(photoIds));
    if (owned.length !== photoIds.length) fail(400, 'invalid_photo');
  }
  const saved = await db('community_posts', { method: 'POST', body: JSON.stringify({ participant_number: me.number, author_name: me.name, kind, body: text || ' ', photo_ids: photoIds }) });
  if (!saved[0]) fail(502, 'service_unavailable');
  if (photoIds.length) await db('community_photos?id=in.' + inList(photoIds), { method: 'PATCH', body: JSON.stringify({ post_id: saved[0].id }) });
  // Keep the first-visit prompt closed even if the member later deletes this post.
  try { await dismissIntro(me.number); } catch { /* The saved post already hides the prompt. */ }
  await push.queue({ kind: 'post', post_id: saved[0].id, webhook: true }, event);
  return { ok: true, id: saved[0].id };
}

async function visiblePost(id) {
  const rows = await db('community_posts?select=id&id=eq.' + id + '&hidden=eq.false');
  if (!rows[0]) fail(404, 'not_found');
}

async function like(me, data) {
  const id = uuid(data.post_id);
  if (typeof data.liked !== 'boolean') fail(400, 'invalid_fields');
  await visiblePost(id);
  if (data.liked) {
    await db('community_likes?on_conflict=post_id,participant_number', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' }, body: JSON.stringify({ post_id: id, participant_number: me.number }) });
  } else {
    await db('community_likes?post_id=eq.' + id + '&participant_number=eq.' + me.number, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
  }
  const rows = await db('community_likes?select=participant_number&post_id=eq.' + id);
  return { ok: true, post_id: id, liked: data.liked, likes: rows.length };
}

async function likers(data) {
  const id = uuid(data.post_id);
  await visiblePost(id);
  const likes = [];
  for (let offset = 0; ; offset += 1000) {
    const rows = await db('community_likes?select=participant_number&post_id=eq.' + id + '&order=created_at.desc,participant_number.asc&limit=1000&offset=' + offset);
    likes.push(...rows);
    if (rows.length < 1000) break;
  }
  const numbers = likes.map(l => Number(l.participant_number)).filter(n => Number.isInteger(n) && n > 0);
  const names = new Map();
  for (let i = 0; i < numbers.length; i += 100) {
    const chunk = numbers.slice(i, i + 100);
    const rows = await db('registrations?select=participant_number,name&participant_number=in.' + inList(chunk));
    for (const row of rows) names.set(Number(row.participant_number), cleanName(row.name));
  }
  return { ok: true, post_id: id, likers: numbers.map(n => ({ name: names.get(n) || cleanName(''), participant_number: n })) };
}

async function comment(me, data, event) {
  if (await recentCount('community_comments', me.number, 10) >= 20) fail(429, 'rate_limited');
  const id = uuid(data.post_id);
  const text = clean(data.body, MAX_COMMENT, true);
  await visiblePost(id);
  const saved = await db('community_comments', { method: 'POST', body: JSON.stringify({ post_id: id, participant_number: me.number, author_name: me.name, body: text }) });
  await push.queue({ kind: 'comment', post_id: id, comment_id: saved[0]?.id, webhook: true, comment_author: me.number, comment_author_name: me.name, comment_body: text }, event);
  return { ok: true, id: saved[0]?.id };
}

async function report(me, data) {
  const reason = clean(data.reason, MAX_REASON, false);
  const row = { reporter_number: me.number, reason };
  if (data.comment_id) {
    const cid = uuid(data.comment_id);
    const c = await db('community_comments?select=id,post_id&id=eq.' + cid + '&hidden=eq.false');
    if (!c[0]) fail(404, 'not_found');
    row.comment_id = cid; row.post_id = c[0].post_id;
  } else {
    row.post_id = uuid(data.post_id);
    await visiblePost(row.post_id);
  }
  const since = new Date(Date.now() - 60 * 60000).toISOString();
  const recent = await db('community_reports?select=id&reporter_number=eq.' + me.number + '&created_at=gte.' + encodeURIComponent(since));
  if (recent.length >= 20) fail(429, 'rate_limited');
  await db('community_reports', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
  return { ok: true };
}

async function remove(me, data) {
  // Authors may delete their own post or comment.
  if (data.comment_id) {
    const cid = uuid(data.comment_id);
    await db('community_comments?id=eq.' + cid + '&participant_number=eq.' + me.number, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
    return { ok: true };
  }
  const id = uuid(data.post_id);
  const rows = await db('community_posts?select=id,photo_ids&id=eq.' + id + '&participant_number=eq.' + me.number + '&official=eq.false');
  if (!rows[0]) fail(404, 'not_found');
  await deletePhotos(rows[0].photo_ids || []);
  await db('community_posts?id=eq.' + id + '&official=eq.false', { method: 'DELETE', headers: { Prefer: 'return=representation' } });
  return { ok: true };
}
async function deletePhotos(ids) {
  if (!ids.length) return;
  const rows = await db('community_photos?select=id,path&id=in.' + inList(ids));
  if (rows.length) await storage('object/' + BUCKET, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: rows.map(r => r.path) }) });
  await db('community_photos?id=in.' + inList(ids), { method: 'DELETE', headers: { Prefer: 'return=representation' } });
}

async function adminList() {
  const [posts, comments, reports] = await Promise.all([
    db('community_posts?select=id,participant_number,author_name,kind,body,photo_ids,hidden,created_at,official,pinned,updated_at&order=pinned.desc,created_at.desc&limit=200'),
    db('community_comments?select=id,post_id,participant_number,author_name,body,hidden,created_at&order=created_at.asc&limit=2000'),
    db('community_reports?select=id,post_id,comment_id,reporter_number,reason,resolved,created_at&order=created_at.desc&limit=500')
  ]);
  const photos = await signedPhotos([...new Set(posts.flatMap(p => p.photo_ids || []))]);
  return {
    ok: true,
    posts: posts.map(p => ({ ...p, photo_ids: undefined, photos: (p.photo_ids || []).filter(id => photos.has(id)).map(id => ({ ...photos.get(id), id })), comments: comments.filter(c => c.post_id === p.id) })),
    reports
  };
}
async function adminHide(data) {
  if (typeof data.hidden !== 'boolean') fail(400, 'invalid_fields');
  const patch = JSON.stringify({ hidden: data.hidden, hidden_at: data.hidden ? new Date().toISOString() : null });
  if (data.comment_id) await db('community_comments?id=eq.' + uuid(data.comment_id), { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: patch });
  else await db('community_posts?id=eq.' + uuid(data.post_id), { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: patch });
  if (data.report_id) await db('community_reports?id=eq.' + uuid(data.report_id), { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ resolved: true }) });
  return { ok: true };
}
async function adminResolve(data) {
  await db('community_reports?id=eq.' + uuid(data.report_id), { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ resolved: true }) });
  return { ok: true };
}

async function officialRpc(name, args) {
  const { url, key } = config();
  const response = await fetch(url + '/rest/v1/rpc/' + name, {
    method:'POST', headers:{ apikey:key, Authorization:'Bearer ' + key, 'Content-Type':'application/json' },
    body:JSON.stringify(args), signal:AbortSignal.timeout(18000)
  });
  if (!response.ok) fail(502, 'service_unavailable');
  const result = await response.json();
  if (result?.error) fail(result.error === 'not_found' ? 404 : result.error === 'pin_limit' ? 409 : 400, result.error);
  if (!result?.ok) fail(502, 'service_unavailable');
  return { ok:true, ...result };
}
async function officialPost(id) {
  const rows = await db('community_posts?select=id,photo_ids,body,pinned&id=eq.' + uuid(id) + '&official=eq.true');
  if (!rows[0]) fail(404, 'not_found');
  return rows[0];
}
async function saveOfficial(data, edit) {
  const existing = edit ? await officialPost(data.post_id) : null;
  const text = clean(data.body !== undefined ? data.body : existing?.body, MAX_POST, false);
  const input = data.photo_ids !== undefined ? data.photo_ids : (existing?.photo_ids || []);
  if (!Array.isArray(input)) fail(400, 'invalid_photo');
  const photoIds = input.map(uuid);
  if (new Set(photoIds).size !== photoIds.length) fail(400, 'invalid_photo');
  if (photoIds.length > MAX_PHOTOS) fail(400, 'too_many_photos');
  if (!text && !photoIds.length) fail(400, 'invalid_fields');
  const pinned = data.pinned !== undefined ? data.pinned : (existing?.pinned || false);
  if (typeof pinned !== 'boolean') fail(400, 'invalid_fields');
  const result = await officialRpc('community_save_official', {
    p_id:existing?.id || null, p_body:text || ' ', p_photos:photoIds, p_pinned:pinned
  });
  if (result.removed?.length) {
    try { await deletePhotos(result.removed); } catch { console.error('Official post saved; removed photo cleanup failed'); }
  }
  return { ok:true, id:result.id };
}
async function officialList() {
  const all = await adminList();
  return { ok:true, posts:all.posts.filter(p=>p.official).map(p=>({...p,comments:undefined})) };
}
async function showFloorumPost(data) {
  const id = uuid(data.post_id);
  const posts = await db('community_posts?select=id,participant_number,author_name,kind,body,photo_ids,hidden,created_at,official,pinned,updated_at&id=eq.' + id);
  const p = posts[0];
  if (!p) fail(404, 'not_found');
  const comments = [];
  for (let offset = 0; ; offset += 1000) {
    const rows = await db('community_comments?select=id,post_id,participant_number,author_name,body,hidden,created_at,official,updated_at&post_id=eq.' + id + '&order=created_at.asc,id.asc&limit=1000&offset=' + offset);
    comments.push(...rows);
    if (rows.length < 1000) break;
  }
  const photos = await signedPhotos(p.photo_ids || []);
  return {
    ok: true,
    post: {
      id: p.id, kind: p.kind, body: p.body, created_at: p.created_at, updated_at: p.updated_at || null,
      official: p.official === true, pinned: p.pinned === true, hidden: p.hidden === true,
      author: { name: p.author_name, participant_number: p.participant_number },
      photos: (p.photo_ids || []).map(photo => photos.get(photo)).filter(Boolean)
    },
    comments: comments.map(c => ({
      id: c.id, post_id: c.post_id, body: c.body, created_at: c.created_at, updated_at: c.updated_at || null,
      official: c.official === true, hidden: c.hidden === true,
      author: { name: c.author_name, participant_number: c.participant_number }
    }))
  };
}

async function officialComment(data, operation, event) {
  if (operation === 'create') {
    const postId = uuid(data.post_id);
    const text = clean(data.body, MAX_COMMENT, true);
    await visiblePost(postId);
    const rows = await db('community_comments', {
      method: 'POST',
      body: JSON.stringify({ post_id: postId, participant_number: 0, author_name: 'United Wood Floor Layers', body: text, official: true })
    });
    if (!rows[0]) fail(502, 'service_unavailable');
    await push.queue({ kind: 'comment', post_id: postId, comment_author: 0, comment_author_name: 'United Wood Floor Layers', comment_body: text }, event);
    return { ok: true, id: rows[0].id, post_id: postId };
  }
  const id = uuid(data.comment_id);
  const filter = 'community_comments?id=eq.' + id + '&official=eq.true&participant_number=eq.0';
  let rows;
  if (operation === 'edit') {
    const text = clean(data.body, MAX_COMMENT, true);
    rows = await db(filter, {
      method: 'PATCH', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ body: text, updated_at: new Date().toISOString() })
    });
  } else if (operation === 'delete') {
    rows = await db(filter, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
  } else fail(400, 'invalid_action');
  if (!rows[0]) fail(404, 'not_found');
  return { ok: true, id: rows[0].id, post_id: rows[0].post_id };
}

async function moderateMember(data, operation, event) {
  const id = uuid(data.id);
  let type = data.type;
  if (type !== undefined && type !== 'post' && type !== 'comment') fail(400, 'invalid_fields');
  const note = clean(data.note, MAX_REASON, false);
  const actor = event.uwflActor
    ? { kind: event.uwflActor.kind, id: event.uwflActor.id, label: event.uwflActor.label, role: event.uwflActor.role }
    : { kind: 'floorum_admin_token', id: null, label: 'UWFL Floorum admin token', role: 'owner' };
  const { url, key } = config();

  for (let attempt = 0; attempt < 3; attempt++) {
    let row = null;
    for (const candidate of type ? [type] : ['post', 'comment']) {
      const table = candidate === 'post' ? 'community_posts' : 'community_comments';
      const rows = await db(table + '?select=id,body,official,participant_number' + (candidate === 'comment' ? ',post_id' : '') + '&id=eq.' + id);
      if (rows[0]) { row = rows[0]; type = candidate; break; }
    }
    if (!row) fail(404, 'not_found');
    if (row.official || Number(row.participant_number) <= 0) fail(403, 'official_content');
    const stripped = operation === 'strip_links' ? require('../lib/floorum-links').stripLinks(row.body) : null;
    const postId = type === 'post' ? row.id : row.post_id;
    if (stripped && !stripped.removed) {
      return { ok: true, type, id, post_id: postId, removed: 0, body: row.body };
    }
    const limit = type === 'post' ? 8000 : 4000;
    // If replacing many very short links exceeds the storage limit, hide the content instead.
    const hide = operation === 'hide' || (stripped && [...stripped.body].length > limit);
    const detail = { note: note || null };
    if (stripped) Object.assign(detail, { removed: stripped.removed, links: stripped.links, hidden: hide });
    const response = await fetch(url + '/rest/v1/rpc/community_moderate_member', {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_type: type, p_id: id, p_operation: hide ? 'hide' : 'strip_links',
        p_expected: row.body, p_body: stripped ? stripped.body : null,
        p_detail: detail, p_actor: actor
      }),
      signal: AbortSignal.timeout(18000)
    });
    if (!response.ok) fail(502, 'service_unavailable');
    const result = await response.json();
    if (result?.error === 'conflict') continue;
    if (result?.error) fail(result.error === 'not_found' ? 404 : result.error === 'official_content' ? 403 : 400, result.error);
    if (!result?.ok) fail(502, 'service_unavailable');
    return stripped
      ? { ok: true, type, id, post_id: postId, removed: stripped.removed, hidden: hide, ...(hide ? {} : { body: stripped.body }) }
      : { ok: true, type, id, post_id: postId, hidden: true };
  }
  fail(409, 'conflict');
}

async function editMemberContent(me, data, event, type) {
  limit(event, 30, 'community-edit-' + me.number);
  const id = uuid(type === 'post' ? data.post_id : data.comment_id);
  const text = clean(data.body, type === 'post' ? MAX_POST : MAX_COMMENT, true);
  const table = type === 'post' ? 'community_posts' : 'community_comments';
  const rows = await db(table + '?select=id,body' + (type === 'comment' ? ',post_id' : '') +
    '&id=eq.' + id + '&participant_number=eq.' + me.number + '&official=eq.false&hidden=eq.false');
  if (!rows[0]) fail(404, 'not_found');
  const postId = type === 'post' ? id : rows[0].post_id;
  await visiblePost(postId);
  // Do not overwrite a moderation change that happened after this read.
  const { url, key } = config();
  const response = await fetch(url + '/rest/v1/rpc/community_edit_member', {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_type: type, p_id: id, p_member: me.number, p_expected: rows[0].body, p_body: text }),
    signal: AbortSignal.timeout(18000)
  });
  if (!response.ok) fail(502, 'service_unavailable');
  const result = await response.json();
  if (result?.error) fail(result.error === 'not_found' ? 404 : 409, result.error);
  if (!result?.ok) fail(502, 'service_unavailable');
  if (require('../lib/floorum-links').extractLinks(text).length) {
    await push.queue({ kind: type, post_id: postId, comment_id: type === 'comment' ? id : null, webhook: true, edited: true }, event);
  }
  return { ok: true, id };
}

async function officialAdmin(event, action) {
  const token = event.headers?.['x-uwfl-floorum-token'] || event.headers?.['X-UWFL-Floorum-Token'];
  if (token === undefined) {
    const staff = require('../lib/admin-staff');
    const helperOk = ['admin_list','admin_hide','admin_resolve','admin_official_list','admin_official_upload','admin_official_post','admin_official_edit','admin_official_delete','admin_official_pin','admin_moderate_strip_links','admin_moderate_hide'];
    const actor = await staff.requireActor(event, helperOk.includes(action) ? ['owner','helper'] : ['owner']);
    event.uwflActor = actor;
    return;
  }
  const expected = process.env.UWFL_FLOORUM_ADMIN_TOKEN || '';
  const allowed = ['admin_official_list','admin_official_upload','admin_official_post','admin_official_edit','admin_official_delete','admin_official_pin','admin_official_show','admin_official_comment','admin_official_comment_edit','admin_official_comment_delete','admin_moderate_strip_links','admin_moderate_hide'];
  if (!expected || expected.length < 32 || typeof token !== 'string' ||
      !crypto.timingSafeEqual(crypto.createHash('sha256').update(token).digest(), crypto.createHash('sha256').update(expected).digest())) {
    limit(event,20,'admin-failure');
    fail(401,'Unauthorized');
  }
  if (!allowed.includes(action)) fail(403,'forbidden');
}

function adminNumber(value) {
  const number = String(value ?? '').trim().replace(/^#/, '');
  if (!/^[0-9]{1,9}$/.test(number) || +number < 1) fail(400, 'invalid_number');
  return Number(number);
}
async function adminParticipant(data) {
  const number = adminNumber(data.participant_number);
  const rows = await db('registrations?select=participant_number,name,email,status&participant_number=eq.' + number + '&limit=1');
  if (!rows[0]) fail(404, 'not_found');
  const r = rows[0];
  const account = await authLib.lookup(number);
  return { ok: true, participant: { participant_number: r.participant_number, name: r.name || '', status: r.status, email: r.email || '', password_set: !!account?.password_hash }, password_login: communityMail.passwordMode() };
}
async function adminSetEmail(data) {
  const number = adminNumber(data.participant_number);
  if (typeof data.email !== 'string') fail(400, 'invalid_email');
  const value = data.email.trim().toLowerCase();
  if (!value || value.length > 254 || !/^[^\s@\u0000-\u001f\u007f]+@[^\s@\u0000-\u001f\u007f]+\.[^\s@\u0000-\u001f\u007f]+$/.test(value)) fail(400, 'invalid_email');
  if (typeof data.previous_email !== 'string') fail(400, 'invalid_fields');
  const rows = await db('registrations?select=id,participant_number,name,email,status&participant_number=eq.' + number + '&limit=1');
  const row = rows[0];
  if (!row) fail(404, 'not_found');
  if (row.status !== 'approved') fail(409, 'not_approved');
  if (String(row.email || '') !== data.previous_email) fail(409, 'email_changed');
  // Only the email field is changed; the filter prevents overwriting a concurrent change.
  const previous = row.email === null || row.email === undefined ? 'is.null' : 'eq.' + encodeURIComponent(row.email);
  const saved = await db('registrations?id=eq.' + row.id + '&status=eq.approved&email=' + previous + '&select=participant_number,name,email,status', {
    method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ email: value })
  });
  if (!Array.isArray(saved) || saved.length !== 1) fail(409, 'email_changed');
  return adminParticipant({ participant_number: number });
}

exports.handler = async event => {
  if (event.httpMethod === 'OPTIONS') return reply(200, {});
  try {
    if (event.httpMethod !== 'POST' && event.httpMethod !== 'GET') fail(405, 'method_not_allowed');
    const action = event.httpMethod === 'GET' ? 'feed' : String(body(event).action || '');
    if (action.startsWith('admin_')) {
      await officialAdmin(event, action);
      const data = event.httpMethod === 'GET' ? {} : body(event);
      const audited = async (result, target) => {
        if (!['admin_list','admin_official_list','admin_official_show','admin_participant'].includes(action) && event.uwflActor) {
          await require('../lib/admin-staff').audit(event.uwflActor, 'community:' + action, target ?? data.post_id ?? data.comment_id ?? data.report_id ?? data.participant_number ?? null, {});
        }
        return result;
      };
      if (action === 'admin_list') return audited(reply(200, await adminList()));
      if (action === 'admin_official_list') return audited(reply(200, await officialList()));
      if (action === 'admin_official_show') return audited(reply(200, await showFloorumPost(data)));
      if (action === 'admin_official_comment') {
        const result = await officialComment(data, 'create', event);
        return audited(reply(200, result), result.id);
      }
      if (action === 'admin_official_comment_edit') return audited(reply(200, await officialComment(data, 'edit', event)));
      if (action === 'admin_official_comment_delete') return audited(reply(200, await officialComment(data, 'delete', event)));
      if (action === 'admin_official_upload') return audited(reply(200, await uploadPhoto(event, { number:0 })));
      if (action === 'admin_official_post') {
        const posted = await saveOfficial(data, false);
        await push.queue({ kind: 'official', post_id: posted.id }, event);
        return audited(reply(200, posted));
      }
      if (action === 'admin_official_edit') return audited(reply(200, await saveOfficial(data, true)));
      if (action === 'admin_official_pin') {
        if (typeof data.pinned !== 'boolean') fail(400, 'invalid_fields');
        return audited(reply(200, await officialRpc('community_pin_official', { p_id:uuid(data.post_id), p_pinned:data.pinned })));
      }
      if (action === 'admin_official_delete') {
        const existing = await officialPost(data.post_id);
        await db('community_posts?id=eq.' + existing.id + '&official=eq.true', { method:'DELETE', headers:{ Prefer:'return=representation' } });
        try { await deletePhotos(existing.photo_ids || []); } catch { console.error('Official post deleted; photo cleanup failed'); }
        return audited(reply(200, { ok:true }), existing.id);
      }
      if (action === 'admin_moderate_strip_links') return reply(200, await moderateMember(data, 'strip_links', event));
      if (action === 'admin_moderate_hide') return reply(200, await moderateMember(data, 'hide', event));
      if (action === 'admin_hide') return audited(reply(200, await adminHide(data)));
      if (action === 'admin_resolve') return audited(reply(200, await adminResolve(data)));
      if (action === 'admin_participant') return audited(reply(200, await adminParticipant(data)));
      if (action === 'admin_set_email') return audited(reply(200, await adminSetEmail(data)));
      if (action === 'admin_reset_password') {
        const number = adminNumber(data.participant_number);
        await auth.adminReset({ participant_number: number });
        return audited(reply(200, await adminParticipant({ participant_number: number })));
      }
      fail(400, 'invalid_action');
    }
    if (action === 'auth_config') return reply(200, { ok: true, password_login: communityMail.passwordMode() });
    if (action === 'login_email') return reply(200, await auth.fallbackLogin(event));
    if (action === 'login') return reply(200, await auth.login(event));
    if (action === 'request_activation') return reply(200, await auth.requestLink(event));
    if (action === 'check_activation') return reply(200, await auth.checkLink(event));
    if (action === 'set_password') return reply(200, await auth.setPassword(event));
    if (action === 'claim_activation_mail') return reply(200, await auth.claimMail(event));
    limit(event, 120, 'community');
    const me = await member(event);
    if (action === 'feed') return reply(200, await feed(me));
    const data = body(event);
    if (action === 'upload') return reply(200, await uploadPhoto(event, me));
    if (action === 'push_config') return reply(200, { ok: true, configured: push.configured(), publicKey: push.publicKey() });
    if (action === 'push_status') return reply(200, await push.hasSubscription(me.number, data.endpoint));
    if (action === 'push_subscribe') return reply(200, await push.saveSubscription(me.number, data.subscription, event.headers?.['user-agent']));
    if (action === 'push_unsubscribe') return reply(200, await push.removeSubscription(me.number, data.endpoint));
    if (action === 'post') return reply(200, await createPost(me, data, event));
    if (action === 'like') return reply(200, await like(me, data));
    if (action === 'likers') return reply(200, await likers(data));
    if (action === 'comment') return reply(200, await comment(me, data, event));
    if (action === 'report') return reply(200, await report(me, data));
    if (action === 'edit_post') return reply(200, await editMemberContent(me, data, event, 'post'));
    if (action === 'edit_comment') return reply(200, await editMemberContent(me, data, event, 'comment'));
    if (action === 'delete') return reply(200, await remove(me, data));
    if (action === 'dismiss_intro') return reply(200, await dismissIntro(me.number));
    fail(400, 'invalid_action');
  } catch (error) {
    return reply(error.status || 502, { ok: false, error: error.status ? error.message : 'service_unavailable' });
  }
};
