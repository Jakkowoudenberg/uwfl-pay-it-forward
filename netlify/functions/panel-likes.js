'use strict';
// Anonymous likes for approved artworks. Stores only an HMAC of a random device id.
const crypto = require('node:crypto');
const { reply, fail, uuid, body, limit, db, config } = require('../lib/core');

const panelId = value => {
  const id = String(value ?? '');
  if (!/^[1-9][0-9]{0,15}$/.test(id)) fail(400, 'invalid_panel');
  return id;
};
function deviceHash(value) {
  if (!uuid(value)) fail(400, 'invalid_device');
  const { key } = config();
  return crypto.createHmac('sha256', key).update('uwfl-panel-like:' + value.toLowerCase()).digest('hex');
}
async function approvedIds() {
  const rows = await db('panels?select=id&status=eq.approved');
  if (!Array.isArray(rows)) fail(502, 'service_unavailable');
  return rows.map(row => String(row.id));
}
async function allLikes() {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await db('panel_likes?select=panel_id,device_hash&order=id.asc&limit=1000&offset=' + offset);
    if (!Array.isArray(page)) fail(502, 'service_unavailable');
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}
async function readState(device) {
  const [approved, likes] = await Promise.all([approvedIds(), allLikes()]);
  const hash = device ? deviceHash(device) : '';
  const counts = Object.fromEntries(approved.map(id => [id, 0]));
  const liked = [];
  for (const like of likes) {
    const id = String(like.panel_id);
    if (!(id in counts)) continue;
    counts[id]++;
    if (hash && like.device_hash === hash) liked.push(id);
  }
  return { ok: true, counts, liked };
}
async function countFor(id) {
  const rows = await db('panel_likes?select=id&panel_id=eq.' + id);
  return Array.isArray(rows) ? rows.length : 0;
}
async function writeLike(event) {
  const data = body(event);
  const id = panelId(data.panel_id);
  const hash = deviceHash(data.device_id);
  if (typeof data.liked !== 'boolean') fail(400, 'invalid_fields');
  const panel = await db('panels?select=id&status=eq.approved&id=eq.' + id);
  if (!Array.isArray(panel) || !panel[0]) fail(404, 'not_found');
  if (data.liked) {
    await db('panel_likes?on_conflict=panel_id,device_hash', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify({ panel_id: Number(id), device_hash: hash })
    });
  } else {
    await db('panel_likes?panel_id=eq.' + id + '&device_hash=eq.' + hash, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  }
  return { ok: true, panel_id: id, liked: data.liked, count: await countFor(id) };
}
exports.handler = async event => {
  if (event.httpMethod === 'OPTIONS') return reply(200, {});
  try {
    if (event.httpMethod === 'GET') {
      limit(event, 120, 'panel-likes-read');
      const device = event.headers?.['x-like-device'] || '';
      return reply(200, await readState(device));
    }
    if (event.httpMethod === 'POST') {
      limit(event, 40, 'panel-likes-write');
      return reply(200, await writeLike(event));
    }
    fail(405, 'method_not_allowed');
  } catch (error) {
    return reply(error.status || 502, { ok: false, error: error.status ? error.message : 'service_unavailable' });
  }
};
