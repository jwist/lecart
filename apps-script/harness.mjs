// Runs Code.gs under Node with stand-ins for the Google services it uses
// (MailApp, SpreadsheetApp, CacheService, PropertiesService, LockService,
// ContentService, HtmlService, Utilities). Used by the tests and by the local mock server.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export function loadScript({ props: props0 = { DESTINATAIRE: 'contact@lecart.ch', SHEET_ID: 'SHEET' }, lockFree = true } = {}) {
  const props = { ...props0 };   // the script writes its daily counter here
  const outbox = [];
  const locks = [];   // 'try' / 'release', in order
  const sheets = {};
  const cache = new Map();
  const zones = [];   // time zones Code.gs formats dates in
  const output = (content, mime) => ({ content, mime, setMimeType(m) { this.mime = m; return this; }, setTitle(t) { this.title = t; return this; }, getContent() { return this.content; } });
  const ctx = {
    MailApp: { sendEmail: (m) => { outbox.push(m); }, getRemainingDailyQuota: () => 100 },
    SpreadsheetApp: {
      openById: (id) => ({
        getSheetByName: (n) => sheets[n] ? sheetObj(n) : null,
        insertSheet: (n) => { sheets[n] = []; return sheetObj(n); },
      }),
    },
    CacheService: { getScriptCache: () => ({ get: (k) => cache.has(k) ? cache.get(k) : null, put: (k, v) => cache.set(k, v) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => { locks.push('try'); return lockFree; }, waitLock: () => { locks.push('wait'); }, releaseLock: () => { locks.push('release'); } }) },
    ContentService: { createTextOutput: (s) => output(s, 'text'), MimeType: { JSON: 'application/json' } },
    HtmlService: { createHtmlOutput: (s) => output(s, 'text/html') },
    Utilities: { formatDate: (d, tz, fmt) => { zones.push(tz); return d.toISOString().slice(0, 10) + (/HH/.test(fmt) ? ' ' + d.toISOString().slice(11, 16) : ''); } },
  };
  function sheetObj(n) { return { getLastRow: () => sheets[n].length, appendRow: (r) => sheets[n].push(r) }; }
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL('./Code.gs', import.meta.url), 'utf8'), ctx, { filename: 'Code.gs' });
  return { doPost: (parameter) => ctx.doPost({ parameter, parameters: {} }), doGet: () => ctx.doGet({}), outbox, sheets, cache, zones, props, locks };
}
