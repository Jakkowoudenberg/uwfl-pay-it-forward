'use strict';
const crypto = require('node:crypto');
const core = require('./core');
const { floorumLinkRanges, extractLinks } = require('./floorum-links');

function configured() {
  return !!(process.env.FLOORUM_WEBHOOK_URL && process.env.FLOORUM_WEBHOOK_SECRET);
}
function dispatchToken() {
  const secret = process.env.FLOORUM_WEBHOOK_SECRET || '';
  return secret ? crypto.createHmac('sha256', secret).update('uwfl-floorum-webhook-dispatch-v1').digest('hex') : '';
}
// Never forward email addresses, including those a member wrote inside a post or comment.
function redactPlain(value) {
  return String(value ?? '').replace(/[^\s<>()\[\]{},;:"']+@[^\s<>()\[\]{},;:"']+/gu, '[email removed]');
}
function redact(value) {
  // Keep URLs intact for moderation, including channel URLs containing @.
  // Redact complete email addresses that appear inside a URL query or fragment.
  const text = String(value ?? '');
  let out = '', last = 0;
  for (const link of floorumLinkRanges(text)) {
    out += redactPlain(text.slice(last, link.start));
    out += link.raw.replace(/[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)+/gi, '[email removed]');
    last = link.end;
  }
  return out + redactPlain(text.slice(last));
}
function clip(value, max) {
  const text = redact(value);
  if (text.length <= max) return text;
  let out = text.slice(0, max);
  if (/[\uD800-\uDBFF]$/.test(out)) out = out.slice(0, -1);
  return out;
}

async function deliver(job) {
  if (!configured() || !job || !job.post_id) return;
  if (job.kind !== 'post' && job.kind !== 'comment') return;
  const posts = await core.db('community_posts?id=eq.' + encodeURIComponent(job.post_id) +
    '&select=id,participant_number,author_name,kind,body,hidden,official,created_at');
  const post = posts[0];
  if (!post || post.hidden) return;
  let source = post;
  let commentId = null;
  if (job.kind === 'comment') {
    if (!job.comment_id) return;
    const comments = await core.db('community_comments?id=eq.' + encodeURIComponent(job.comment_id) +
      '&post_id=eq.' + encodeURIComponent(post.id) +
      '&select=id,participant_number,author_name,body,hidden,official,created_at');
    source = comments[0];
    if (!source || source.hidden) return;
    commentId = source.id;
  }
  if (source.official || !(Number(source.participant_number) > 0)) return;

  const url = new URL(process.env.FLOORUM_WEBHOOK_URL);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) throw new Error('invalid_webhook_url');

  const fullText = redact(source.body);
  const links = extractLinks(fullText);
  const type = commentId ? 'comment' : 'post';
  const edited = job.edited === true;
  if (edited && !links.length) return;
  const payload = {
    event: type + (edited ? '.edited' : '.created'),
    type,
    post_id: post.id,
    comment_id: commentId,
    kind: post.kind || 'post',
    author_name: clip(source.author_name, 80),
    participant_number: Number(source.participant_number),
    text: clip(source.body, 1500),
    full_text: fullText,
    post_text_excerpt: clip(post.body, 300),
    created_at: source.created_at,
    edited,
    links,
    contains_links: links.length > 0
  };
  const raw = JSON.stringify(payload);
  const signature = crypto.createHmac('sha256', process.env.FLOORUM_WEBHOOK_SECRET).update(raw, 'utf8').digest('hex');
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-Floorum-Signature': signature, 'X-Hub-Signature-256': 'sha256=' + signature },
    body: raw,
    signal: AbortSignal.timeout(10000)
  });
  const log = JSON.stringify({
    message: response.ok ? 'floorum_webhook_sent' : 'floorum_webhook_failed',
    status: response.status, event: payload.event, post_id: payload.post_id,
    comment_id: payload.comment_id, contains_links: payload.contains_links, link_count: payload.links.length
  });
  if (!response.ok) console.error(log);
  else console.log(log);
}

module.exports = { configured, dispatchToken, deliver };
