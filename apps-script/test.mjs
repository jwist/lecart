// node --test apps-script/test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScript } from './harness.mjs';

const contact = { type: 'contact', prenom: 'Anne', nom: 'Test', email: 'anne@example.org', message: 'Bonjour', consentement: 'oui', duree: '8000', retour: 'https://lecart.ch/coordonnees/' };
const reply = (out) => JSON.parse(out.getContent());

test('contact form: emails the association and stores a row', () => {
  const s = loadScript();
  assert.deepEqual(reply(s.doPost(contact)), { ok: true });
  assert.equal(s.outbox.length, 1);
  const m = s.outbox[0];
  assert.equal(m.to, 'contact@lecart.ch');
  assert.equal(m.replyTo, 'anne@example.org');
  assert.match(m.subject, /^\[lecart\.ch\] Message du site – Anne Test$/);
  assert.match(m.body, /Message : Bonjour/);
  assert.equal(s.sheets.contact.length, 2, 'header row + one entry');
});

test('membership and sponsorship forms need their own fields', () => {
  const s = loadScript();
  const base = { nom: 'Jean Test', email: 'j@example.org', telephone: '079', adresse: 'Rue 1', consentement: 'oui', duree: '9000' };
  assert.deepEqual(reply(s.doPost({ ...base, type: 'adhesion' })), { ok: true });
  assert.deepEqual(reply(s.doPost({ ...base, type: 'parrainage' })), { ok: false, erreur: 'champs' }, 'choice missing');
  assert.deepEqual(reply(s.doPost({ ...base, type: 'parrainage', choix: 'Parrainer un patient détenu' })), { ok: true });
  assert.match(s.outbox[1].body, /Souhait : Parrainer un patient détenu/);
  assert.ok(s.sheets.adhesion && s.sheets.parrainage);
});

test('honeypot: robots get a fake success and nothing is sent', () => {
  const s = loadScript();
  assert.deepEqual(reply(s.doPost({ ...contact, site_web: 'http://spam' })), { ok: true });
  assert.equal(s.outbox.length, 0);
});

test('rejects: unknown type, missing field, no consent, bad email, too fast', () => {
  const s = loadScript();
  assert.equal(reply(s.doPost({ ...contact, type: 'autre' })).erreur, 'type');
  assert.equal(reply(s.doPost({ ...contact, message: '   ' })).erreur, 'champs');
  assert.equal(reply(s.doPost({ ...contact, consentement: undefined })).erreur, 'champs');
  assert.equal(reply(s.doPost({ ...contact, email: 'pas-une-adresse' })).erreur, 'email');
  assert.equal(reply(s.doPost({ ...contact, duree: '500' })).erreur, 'trop_rapide');
  assert.equal(s.outbox.length, 0);
});

test('rate limit: at most 5 messages per address per hour', () => {
  const s = loadScript();
  for (let i = 0; i < 5; i++) assert.equal(reply(s.doPost(contact)).ok, true);
  assert.deepEqual(reply(s.doPost(contact)), { ok: false, erreur: 'limite' });
  assert.equal(reply(s.doPost({ ...contact, email: 'autre@example.org' })).ok, true);
});

test('no header injection: line breaks are removed from one-line fields', () => {
  const s = loadScript();
  s.doPost({ ...contact, nom: 'Test\r\nBcc: victim@example.org' });
  assert.ok(!/[\r\n]/.test(s.outbox[0].subject));
});

test('long values are cut, formulas are neutralised in the sheet', () => {
  const s = loadScript();
  s.doPost({ ...contact, message: 'x'.repeat(9000), prenom: '=HYPERLINK("http://evil")' });
  assert.equal(s.sheets.contact[1][7].length, 5000);
  assert.equal(s.sheets.contact[1][2], '\'=HYPERLINK("http://evil")');
});

test('without JavaScript the browser gets an HTML thank-you page with a safe link back', () => {
  const s = loadScript();
  const out = s.doPost({ ...contact, nojs: '1', duree: undefined });
  assert.equal(out.mime, 'text/html');
  assert.match(out.getContent(), /Merci, votre message a bien été envoyé/);
  assert.match(out.getContent(), /href="https:\/\/lecart\.ch\/coordonnees\/"/);
  const bad = s.doPost({ ...contact, email: 'x@example.org', nojs: '1', retour: 'javascript:alert(1)' });
  assert.match(bad.getContent(), /href="https:\/\/lecart\.ch\/"/);
});

test('missing configuration is reported, not hidden', () => {
  const s = loadScript({ props: {} });
  assert.deepEqual(reply(s.doPost(contact)), { ok: false, erreur: 'configuration' });
});
