'use strict';
const crypto = require('node:crypto');
const push = require('../lib/push');

exports.handler = async event => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: '' };
  const given = String(event.headers?.['x-uwfl-push-dispatch'] || event.headers?.['X-UWFL-Push-Dispatch'] || '');
  const expected = push.internalToken();
  if (!expected || !given || given.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return { statusCode: 401, body: '' };
  }
  let job = {};
  try { job = JSON.parse(event.body || '{}'); } catch { return { statusCode: 400, body: '' }; }
  try { await push.dispatch(job); } catch (error) { console.error('push_dispatch_failed'); }
  return { statusCode: 200, body: '' };
};
