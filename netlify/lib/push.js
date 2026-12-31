'use strict';
const crypto = require('node:crypto');
const core = require('./core');

function configured() {
  return !!(process.env.UWFL_VAPID_PUBLIC_KEY && process.env.UWFL_VAPID_PRIVATE_KEY);
}
function publicKey() {
  return process.env.UWFL_VAPID_PUBLIC_KEY || '';
}
function internalToken() {
  const secret = process.env.UWFL_VAPID_PRIVATE_KEY || '';
  if (!secret) return '';
  return crypto.createHmac('sha256', secret).update('uwfl-push-dispatch-v1').digest('hex');
}
function validSubscription(sub) {
  if (!sub || typeof sub !== 'object') return null;
  const endpoint = typeof sub.endpoint === 'string' ? sub.endpoint.trim() : '';
  const keys = sub.keys || {};
  const p256dh = typeof keys.p256dh === 'string' ? keys.p256dh.trim() : '';
  const auth = typeof keys.auth === 'string' ? keys.auth.trim() : '';
  if (!/^https:\/\/[^\s]{12,1000}$/.test(endpoint)) return null;
  if (!/^[A-Za-z0-9_\-+/=]{20,200}$/.test(p256dh) || !/^[A-Za-z0-9_\-+/=]{8,100}$/.test(auth)) return null;
  return { endpoint, p256dh, auth };
}
function excerpt(text) {
  const value = String(text || '').replace(/\s+/g, ' ').trim();
  if (value.length <= 120) return value;
  return value.slice(0, 117).trim() + '…';
}
async function saveSubscription(number, sub, userAgent) {
  const clean = validSubscription(sub);
  if (!clean) core.fail(400, 'invalid_subscription');
  await core.db('community_push_subscriptions?on_conflict=endpoint', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({
      participant_number: number,
      endpoint: clean.endpoint,
      p256dh: clean.p256dh,
      auth: clean.auth,
      user_agent: String(userAgent || '').slice(0, 300) || null,
      updated_at: new Date().toISOString()
    })
  });
  return { ok: true };
}
async function removeSubscription(number, endpoint) {
  if (typeof endpoint !== 'string' || !endpoint) core.fail(400, 'invalid_subscription');
  await core.db('community_push_subscriptions?participant_number=eq.' + Number(number) + '&endpoint=eq.' + encodeURIComponent(endpoint), {
    method: 'DELETE'
  });
  return { ok: true };
}
async function hasSubscription(number, endpoint) {
  if (typeof endpoint !== 'string' || !endpoint) return { ok: true, subscribed: false, configured: configured(), publicKey: publicKey() };
  const rows = await core.db('community_push_subscriptions?participant_number=eq.' + Number(number) + '&endpoint=eq.' + encodeURIComponent(endpoint) + '&select=id');
  return { ok: true, subscribed: rows.length > 0, configured: configured(), publicKey: publicKey() };
}

async function approvedNumbers() {
  const rows = await core.db('registrations?select=participant_number&status=eq.approved&participant_number=not.is.null&limit=2000');
  return new Set(rows.map(r => Number(r.participant_number)));
}

async function dispatch(job) {
  if (!configured() || !job || !job.post_id) return;
  const posts = await core.db('community_posts?id=eq.' + encodeURIComponent(job.post_id) + '&select=id,participant_number,author_name,body,hidden,official');
  const post = posts[0];
  if (!post || post.hidden) return;
  const approved = await approvedNumbers();
  let recipients = [];
  let title = '';
  let body = excerpt(post.body);
  if (job.kind === 'comment') {
    const author = Number(post.participant_number);
    if ((job.comment_author !== 0 && !job.comment_author) || Number(job.comment_author) === author) return;
    if (!approved.has(author)) return;
    recipients = [author];
    title = (job.comment_author_name || 'UWFL') + ' commented on your post';
    body = excerpt(job.comment_body || post.body);
  } else if (job.kind === 'official') {
    if (!post.official) return;
    title = 'United Wood Floor Layers';
    recipients = [...approved];
  } else if (job.kind === 'post') {
    if (post.official) return;
    title = post.author_name || 'UWFL';
    recipients = [...approved].filter(n => n !== Number(post.participant_number));
  } else return;

  if (!recipients.length) return;
  const subs = [];
  for (let i = 0; i < recipients.length; i += 100) {
    const chunk = recipients.slice(i, i + 100);
    const rows = await core.db('community_push_subscriptions?participant_number=in.(' + chunk.join(',') + ')&select=id,endpoint,p256dh,auth,participant_number');
    subs.push(...rows);
  }
  if (!subs.length) return;
  const webpush = require('web-push');
  webpush.setVapidDetails(
    process.env.UWFL_VAPID_SUBJECT || 'mailto:jakko@dutchwoodartist.com',
    process.env.UWFL_VAPID_PUBLIC_KEY,
    process.env.UWFL_VAPID_PRIVATE_KEY
  );
  const payload = JSON.stringify({
    title,
    body: body || 'UWFL Floorum',
    url: '/?floorum_post=' + encodeURIComponent(post.id) + '#floorum',
    post_id: post.id
  });
  for (let i = 0; i < subs.length; i += 20) {
    const batch = subs.slice(i, i + 20);
    await Promise.all(batch.map(async sub => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, { TTL: 60 * 60 * 12 });
      } catch (error) {
        const status = error && error.statusCode;
        if (status === 404 || status === 410) {
          try { await core.db('community_push_subscriptions?id=eq.' + sub.id, { method: 'DELETE' }); } catch {}
        }
      }
    }));
  }
}

async function queue(job, event) {
  const webhook = require('./floorum-webhook');
  const sendWebhook = job.webhook === true && webhook.configured();
  if (!configured() && !sendWebhook) return;
  const host = event && (event.headers?.['x-forwarded-host'] || event.headers?.host);
  const base = host ? ('https://' + host) : (process.env.URL || 'https://unitedwoodfloorlayers.com');
  const token = internalToken() || (sendWebhook ? webhook.dispatchToken() : '');
  try {
    await fetch(base.replace(/\/$/, '') + '/.netlify/functions/community-push-background', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-UWFL-Push-Dispatch': token },
      body: JSON.stringify(job),
      signal: AbortSignal.timeout(4000)
    });
  } catch (error) {
    console.error('push_queue_failed');
  }
}

module.exports = { configured, publicKey, internalToken, saveSubscription, removeSubscription, hasSubscription, dispatch, queue, excerpt };
