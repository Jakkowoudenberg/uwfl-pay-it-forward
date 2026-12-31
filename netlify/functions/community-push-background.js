'use strict';
const crypto = require('node:crypto');
const push = require('../lib/push');
const webhook = require('../lib/floorum-webhook');

function matches(given, expected) {
  if (!given || !expected) return false;
  const a = Buffer.from(given), b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

exports.handler = async event => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: '' };
  const given = String(event.headers?.['x-uwfl-push-dispatch'] || event.headers?.['X-UWFL-Push-Dispatch'] || '');
  if (!matches(given, push.internalToken()) && !matches(given, webhook.dispatchToken())) {
    return { statusCode: 401, body: '' };
  }
  let job = {};
  try { job = JSON.parse(event.body || '{}'); } catch { return { statusCode: 400, body: '' }; }
  if (!job || typeof job !== 'object') return { statusCode: 400, body: '' };
  const tasks = [Promise.resolve().then(() => job.edited === true ? undefined : push.dispatch(job)).catch(() => console.error('push_dispatch_failed'))];
  if (job.webhook === true) {
    tasks.push(Promise.resolve().then(() => webhook.deliver(job)).catch(() => console.error('floorum_webhook_failed')));
  }
  await Promise.all(tasks);
  return { statusCode: 200, body: '' };
};
