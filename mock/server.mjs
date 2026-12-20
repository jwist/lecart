// Local stand-in for the two Google services the site uses, for testing the prototype.
//
//   :8788  Calendar API  GET /calendar/v3/calendars/{id}/events   (CORS like googleapis.com)
//          Apps Script   POST /macros/s/{id}/exec                 (runs the real apps-script/Code.gs,
//                        then 302 to :8789 as Google does to script.googleusercontent.com)
//          Test helpers  GET /mock/outbox, POST /mock/reset, POST /mock/calendar-down
//   :8789  googleusercontent stand-in: returns the script output with Access-Control-Allow-Origin: *
//
// Behaviours copied from Google, checked against the real services on 2026-12-20:
//   - googleapis.com answers CORS preflights and echoes the page's Origin
//   - Apps Script cannot answer a preflight (OPTIONS): a JSON POST fails in the browser,
//     a form-encoded POST works
//   - an API key restricted to a website refuses requests whose Referer is elsewhere
//
// Run:  node mock/server.mjs
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { loadScript } from '../apps-script/harness.mjs';

const CAL = JSON.parse(readFileSync(new URL('./calendar-events.json', import.meta.url), 'utf8'));
const API_KEY = 'POC-KEY';
const ALLOWED_REFERER = /^http:\/\/(localhost|127\.0\.0\.1):(8090|1313)\//;
let script = loadScript();
let calendarDown = false;
const stored = new Map();
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
const googleError = (code, message, reason) => ({ error: { code, message, errors: [{ message, domain: 'global', reason }] } });

function readBody(req) {
  return new Promise((resolve) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => resolve(b)); });
}

// ---------------------------------------------------------------- :8788
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:8788');
  const origin = req.headers.origin;
  const cors = origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};

  // Calendar API
  const m = url.pathname.match(/^\/calendar\/v3\/calendars\/([^/]+)\/events$/);
  if (m) {
    if (req.method === 'OPTIONS') {
      return send(res, 200, '', { ...cors, 'Access-Control-Allow-Methods': 'DELETE,GET,HEAD,OPTIONS,PATCH,POST,PUT', 'Access-Control-Max-Age': '3600' });
    }
    const p = url.searchParams;
    log('calendar', p.get('timeMin') || '', p.get('timeMax') || '', 'referer=' + (req.headers.referer || '-'));
    if (calendarDown) return send(res, 503, googleError(503, 'Backend Error', 'backendError'), cors);
    if (!p.get('key')) return send(res, 403, googleError(403, 'Method doesn\'t allow unregistered callers', 'forbidden'), cors);
    if (p.get('key') !== API_KEY) return send(res, 400, googleError(400, 'API key not valid. Please pass a valid API key.', 'badRequest'), cors);
    if (!ALLOWED_REFERER.test(req.headers.referer || '')) {
      return send(res, 403, googleError(403, 'Requests from referer <empty> are blocked.', 'forbidden'), cors);
    }
    if (decodeURIComponent(m[1]) !== CAL.calendarId) return send(res, 404, googleError(404, 'Not Found', 'notFound'), cors);
    const t = (x) => new Date(x.dateTime || x.date + 'T00:00:00+01:00').getTime();
    const tMin = p.get('timeMin') ? Date.parse(p.get('timeMin')) : -Infinity;
    const tMax = p.get('timeMax') ? Date.parse(p.get('timeMax')) : Infinity;
    // Google: events that end after timeMin and start before timeMax
    let items = CAL.items.filter((e) => t(e.end) > tMin && t(e.start) < tMax).sort((a, b) => t(a.start) - t(b.start));
    items = items.slice(0, Number(p.get('maxResults') || 250));
    return send(res, 200, { kind: 'calendar#events', summary: 'L’ÉCART – Agenda', timeZone: 'Europe/Zurich', items }, cors);
  }

  // Apps Script web app
  if (/^\/macros\/s\/[^/]+\/exec$/.test(url.pathname)) {
    if (req.method === 'OPTIONS') { log('apps-script OPTIONS (preflight) → refused, like Google'); return send(res, 405, ''); }
    if (req.method === 'GET') { return redirectToOutput(res, script.doGet()); }
    if (req.method === 'POST') {
      const body = await readBody(req);
      const type = (req.headers['content-type'] || '').split(';')[0];
      let parameter = {};
      if (type === 'application/x-www-form-urlencoded' || type === 'text/plain' || type === '') {
        parameter = Object.fromEntries(new URLSearchParams(body));
      }
      log('apps-script POST', type, JSON.stringify({ ...parameter, message: parameter.message && parameter.message.slice(0, 40) }));
      return redirectToOutput(res, script.doPost(parameter));
    }
  }

  // test helpers
  if (url.pathname === '/mock/outbox') return send(res, 200, { emails: script.outbox, sheets: script.sheets }, { 'Access-Control-Allow-Origin': '*' });
  if (url.pathname === '/mock/reset' && req.method === 'POST') { script = loadScript(); calendarDown = false; return send(res, 200, { ok: true }, { 'Access-Control-Allow-Origin': '*' }); }
  if (url.pathname === '/mock/calendar-down' && req.method === 'POST') { calendarDown = url.searchParams.get('on') !== '0'; return send(res, 200, { calendarDown }, { 'Access-Control-Allow-Origin': '*' }); }
  send(res, 404, { error: 'not found' });
}).listen(8788, '127.0.0.1', () => log('mock Google on http://127.0.0.1:8788'));

function redirectToOutput(res, out) {
  const key = randomUUID();
  stored.set(key, out);
  // Google's 302 must carry the CORS header too, or the browser rejects the whole chain.
  // Assumed (real-world fetch() of Apps Script works); confirm on the first real deployment.
  res.writeHead(302, { Location: `http://127.0.0.1:8789/macros/echo?user_content_key=${key}`, 'Access-Control-Allow-Origin': '*' });
  res.end();
}

// ---------------------------------------------------------------- :8789
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:8789');
  const out = stored.get(url.searchParams.get('user_content_key'));
  if (!out) return send(res, 404, { error: 'expired' });
  stored.delete(url.searchParams.get('user_content_key'));
  const html = out.mime === 'text/html';
  res.writeHead(200, { 'Content-Type': (html ? 'text/html' : 'application/json') + '; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(out.getContent());
}).listen(8789, '127.0.0.1', () => log('googleusercontent stand-in on http://127.0.0.1:8789'));
