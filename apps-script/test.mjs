// node --test apps-script/test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScript } from './harness.mjs';

const message = { prenom: 'Anne', nom: 'Test', email: 'anne@example.org', message: 'Bonjour', consentement: 'oui', duree: '8000', retour: 'https://lecart.ch/coordonnees/' };
const soutien = { prenom: 'Jean', nom: 'Test', email: 'j@example.org', telephone: '079', adresse: 'Rue 1, 1143 Apples', consentement: 'oui', duree: '9000' };
const reply = (out) => JSON.parse(out.getContent());

test('plain message: subject "Message", one email, one row in "demandes"', () => {
  const s = loadScript();
  assert.deepEqual(reply(s.doPost(message)), { ok: true });
  assert.equal(s.outbox.length, 1);
  const m = s.outbox[0];
  assert.equal(m.to, 'contact@lecart.ch');
  assert.equal(m.replyTo, 'anne@example.org');
  assert.equal(m.subject, '[lecart.ch] Message – Anne Test');
  assert.match(m.body, /^Demande : Message/);
  assert.match(m.body, /Message : Bonjour/);
  assert.deepEqual([...s.sheets.demandes[0]], ['Date', 'Objet', 'Prénom', 'Nom', 'E-mail', 'Téléphone', 'Adresse', 'Message']);
  assert.equal(s.sheets.demandes[1][1], 'Message');
});

test('the subject names every box ticked, in a fixed order', () => {
  const s = loadScript();
  const cas = [
    [{ adhesion: 'oui' }, 'Adhésion'],
    [{ parrainage: 'oui' }, 'Parrainage'],
    [{ fdj: 'oui' }, 'Fonds de défense'],
    [{ fdj: 'oui', adhesion: 'oui' }, 'Adhésion + Fonds de défense'],
    [{ adhesion: 'oui', parrainage: 'oui', message: 'Une question' }, 'Adhésion + Parrainage (avec message)'],
  ];
  cas.forEach(([coches, objet], i) => {
    assert.deepEqual(reply(s.doPost({ ...soutien, email: `p${i}@example.org`, ...coches })), { ok: true }, objet);
    assert.equal(s.outbox[i].subject, `[lecart.ch] ${objet} – Jean Test`);
    assert.equal(s.sheets.demandes[i + 1][1], objet);
  });
  assert.match(s.outbox[4].body, /^Demande : Devenir membre \(cotisation annuelle CHF 30\.–\) ; Parrainer un patient détenu/);
});

test('required fields depend on what is ticked', () => {
  const s = loadScript();
  assert.equal(reply(s.doPost({ ...message, message: '' })).erreur, 'champs', 'a plain message needs a message');
  assert.equal(reply(s.doPost({ ...soutien, adhesion: 'oui', telephone: '' })).erreur, 'champs', 'membership needs a phone');
  assert.equal(reply(s.doPost({ ...soutien, parrainage: 'oui', adresse: '' })).erreur, 'champs', 'sponsorship needs an address');
  assert.equal(reply(s.doPost({ ...soutien, adhesion: 'oui', prenom: '' })).erreur, 'champs', 'first name always');
  assert.equal(reply(s.doPost({ ...soutien, adhesion: 'oui' })).ok, true, 'no message needed with a tick');
  assert.equal(reply(s.doPost({ ...soutien, adhesion: 'non', email: 'x@example.org' })).erreur, 'champs', 'only "oui" ticks a box');
});

test('pages built before the merge (type=…) still work', () => {
  const s = loadScript();
  assert.equal(reply(s.doPost({ type: 'contact', ...message })).ok, true);
  assert.equal(reply(s.doPost({ type: 'adhesion', ...soutien, prenom: undefined, nom: 'Muster Hans', email: 'h@example.org' })).ok, true);
  assert.equal(reply(s.doPost({ type: 'parrainage', choix: 'Soutenir le Fonds de défense judiciaire', ...soutien, email: 'f@example.org' })).ok, true);
  assert.deepEqual(s.outbox.map((m) => m.subject), [
    '[lecart.ch] Message – Anne Test', '[lecart.ch] Adhésion – Hans Muster', '[lecart.ch] Fonds de défense – Jean Test']);
});

test('honeypot: robots get a fake success and nothing is sent', () => {
  const s = loadScript();
  assert.deepEqual(reply(s.doPost({ ...message, site_web: 'http://spam' })), { ok: true });
  assert.equal(s.outbox.length, 0);
});

test('rejects: no consent, bad email, too fast', () => {
  const s = loadScript();
  assert.equal(reply(s.doPost({ ...message, consentement: undefined })).erreur, 'champs');
  assert.equal(reply(s.doPost({ ...message, email: 'pas-une-adresse' })).erreur, 'email');
  assert.equal(reply(s.doPost({ ...message, duree: '500' })).erreur, 'trop_rapide');
  assert.equal(s.outbox.length, 0);
});

test('rate limit: at most 5 messages per address per hour', () => {
  const s = loadScript();
  for (let i = 0; i < 5; i++) assert.equal(reply(s.doPost(message)).ok, true);
  assert.deepEqual(reply(s.doPost(message)), { ok: false, erreur: 'limite' });
  assert.equal(reply(s.doPost({ ...message, email: 'autre@example.org' })).ok, true);
});

test('no header injection: line breaks are removed from one-line fields', () => {
  const s = loadScript();
  s.doPost({ ...message, nom: 'Test\r\nBcc: victim@example.org' });
  assert.ok(!/[\r\n]/.test(s.outbox[0].subject));
});

test('long values are cut, formulas are neutralised in the sheet', () => {
  const s = loadScript();
  s.doPost({ ...message, message: 'x'.repeat(9000), prenom: '=HYPERLINK("http://evil")' });
  assert.equal(s.sheets.demandes[1][7].length, 5000);
  assert.equal(s.sheets.demandes[1][2], '\'=HYPERLINK("http://evil")');
});

test('dates are written in Zurich time', () => {
  const s = loadScript();
  s.doPost(message);
  assert.deepEqual(s.zones, ['Europe/Zurich', 'Europe/Zurich']);
  assert.ok(s.sheets.demandes[1][0] instanceof Date || Object.prototype.toString.call(s.sheets.demandes[1][0]) === '[object Date]');
});

test('without JavaScript the browser gets an HTML thank-you page with a safe link back', () => {
  const s = loadScript();
  const out = s.doPost({ ...message, nojs: '1', duree: undefined });
  assert.equal(out.mime, 'text/html');
  assert.match(out.getContent(), /Merci, votre message a bien été envoyé/);
  assert.match(out.getContent(), /href="https:\/\/lecart\.ch\/coordonnees\/"/);
  const bad = s.doPost({ ...message, email: 'x@example.org', nojs: '1', retour: 'javascript:alert(1)' });
  assert.match(bad.getContent(), /href="https:\/\/lecart\.ch\/"/);
});

test('missing configuration is reported, not hidden', () => {
  const s = loadScript({ props: {} });
  assert.deepEqual(reply(s.doPost(message)), { ok: false, erreur: 'configuration' });
});
