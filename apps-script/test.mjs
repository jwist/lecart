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

test('rejects: no consent, bad email', () => {
  const s = loadScript();
  assert.equal(reply(s.doPost({ ...message, consentement: undefined })).erreur, 'champs');
  assert.equal(reply(s.doPost({ ...message, email: 'pas-une-adresse' })).erreur, 'email');
  assert.equal(s.outbox.length, 0);
});

test('timing: too fast, missing or not a number is refused with a neutral code, unless the page had no JavaScript', () => {
  const s = loadScript();
  const neutre = { ok: false, erreur: 'refuse' };   // formulaires.js has no text for it: it shows its general message
  assert.deepEqual(reply(s.doPost({ ...message, duree: '500' })), neutre, 'too fast');
  assert.deepEqual(reply(s.doPost({ ...message, duree: undefined })), neutre, 'no duree and no nojs (a script posting directly)');
  assert.deepEqual(reply(s.doPost({ ...message, duree: '' })), neutre, 'empty duree');
  assert.deepEqual(reply(s.doPost({ ...message, duree: 'abc' })), neutre, 'duree not a number');
  assert.equal(s.outbox.length, 0);
  assert.equal(s.sheets.demandes, undefined, 'nothing written for a refused post');
  const sansJs = s.doPost({ ...message, nojs: '1', duree: undefined });
  assert.match(sansJs.getContent(), /Merci, votre message a bien été envoyé/, 'the page without JavaScript sends nojs and no duree');
  assert.equal(s.outbox.length, 1);
  const refus = s.doPost({ ...message, email: 'r@example.org', nojs: '1', duree: '10' });
  assert.match(refus.getContent(), /L’envoi n’a pas abouti/, 'refused without JavaScript: the general message, not the reason');
  assert.doesNotMatch(refus.getContent(), /rapide|robot|refus/i);
  assert.equal(s.outbox.length, 1, 'nojs does not excuse a duree that is too short');
});

test('rate limit: at most 5 messages per address per hour', () => {
  const s = loadScript();
  for (let i = 0; i < 5; i++) assert.equal(reply(s.doPost(message)).ok, true);
  assert.deepEqual(reply(s.doPost(message)), { ok: false, erreur: 'limite' });
  assert.deepEqual(reply(s.doPost({ ...message, email: 'ANNE@example.org' })), { ok: false, erreur: 'limite' }, 'case does not matter');
  assert.equal(reply(s.doPost({ ...message, email: 'autre@example.org' })).ok, true);
});

const aujourdhui = () => new Date().toISOString().slice(0, 10);   // the harness formats dates in UTC

test('daily cap: above 80 e-mails the rows still go to the Sheet, one notice per day, the sender gets the thank-you', () => {
  const s = loadScript({ props: { DESTINATAIRE: 'contact@lecart.ch', SHEET_ID: 'SHEET', COMPTEUR_JOUR: `${aujourdhui()} 79` } });
  assert.deepEqual(reply(s.doPost({ ...message, email: 'a80@example.org' })), { ok: true });
  assert.equal(s.props.COMPTEUR_JOUR, `${aujourdhui()} 80`);
  assert.equal(s.outbox.length, 1, 'the 80th is still e-mailed');
  for (let i = 0; i < 3; i++) assert.deepEqual(reply(s.doPost({ ...message, email: `b${i}@example.org` })), { ok: true }, 'not refused');
  assert.equal(s.outbox.length, 2, 'no more requests e-mailed, only one notice');
  const avis = s.outbox[1];
  assert.equal(avis.to, 'contact@lecart.ch');
  assert.match(avis.subject, /Limite d’e-mails du jour atteinte/);
  assert.match(avis.body, /tableau Google Sheets/);
  assert.equal(s.props.AVIS_QUOTA, aujourdhui());
  assert.equal(s.props.COMPTEUR_JOUR, `${aujourdhui()} 80`, 'the counter stays at the cap');
  assert.equal(s.sheets.demandes.length, 5, 'header + 4 rows: nothing lost');
  assert.equal(s.sheets.demandes[1][1], 'Message');
  assert.equal(s.sheets.demandes[2][1], 'Message (sans e-mail : limite du jour atteinte)');
  assert.equal(s.sheets.demandes[4][4], 'b2@example.org');
});

test('daily cap: a new day starts a new count, and the notice is sent again once', () => {
  const s = loadScript({ props: { DESTINATAIRE: 'contact@lecart.ch', SHEET_ID: 'SHEET', COMPTEUR_JOUR: '2000-01-01 80', AVIS_QUOTA: '2000-01-01' } });
  assert.deepEqual(reply(s.doPost(message)), { ok: true });
  assert.equal(s.outbox.length, 1);
  assert.equal(s.outbox[0].subject, '[lecart.ch] Message – Anne Test');
  assert.equal(s.props.COMPTEUR_JOUR, `${aujourdhui()} 1`);
});

test('daily cap without a Sheet: nothing could keep the request, so it is refused with the neutral code', () => {
  const s = loadScript({ props: { DESTINATAIRE: 'contact@lecart.ch', COMPTEUR_JOUR: `${aujourdhui()} 80` } });
  assert.deepEqual(reply(s.doPost(message)), { ok: false, erreur: 'refuse' });
  assert.equal(s.outbox.length, 0);
});

test('counters are read and written under the script lock, released every time', () => {
  const s = loadScript();
  s.doPost(message);
  for (let i = 0; i < 5; i++) s.doPost(message);   // the 6th is refused inside the lock
  assert.deepEqual(s.locks.slice(0, 2), ['try', 'release']);
  assert.equal(s.locks.filter((x) => x === 'try').length, 6);
  assert.equal(s.locks.filter((x) => x === 'release').length, 6);
  const occupe = loadScript({ lockFree: false });   // lock not obtained in 10 s: the request still goes through
  assert.deepEqual(reply(occupe.doPost(message)), { ok: true });
  assert.deepEqual(occupe.locks, ['try'], 'a lock that was not obtained is not released');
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
  const bad = s.doPost({ ...message, email: 'x@example.org', nojs: '1', duree: undefined, retour: 'javascript:alert(1)' });
  assert.match(bad.getContent(), /href="https:\/\/lecart\.ch\/"/);
});

test('retour: only the site\'s own addresses, cut to 200 characters, else the home page (link and e-mail)', () => {
  const lien = (retour, i) => {
    const s = loadScript();
    const out = s.doPost({ ...message, email: `r${i}@example.org`, nojs: '1', duree: undefined, retour });
    return { href: out.getContent().match(/href="([^"]*)"/)[1], corps: s.outbox[0].body };
  };
  const cas = [
    ['https://lecart.ch/soutenir/', 'https://lecart.ch/soutenir/'],
    ['https://jwist.github.io/lecart/coordonnees/', 'https://jwist.github.io/lecart/coordonnees/'],
    ['https://evil.example/merci', 'https://lecart.ch/'],
    ['https://lecart.ch.evil.example/', 'https://lecart.ch/'],
    ['http://lecart.ch/', 'https://lecart.ch/'],
    ['https://jwist.github.io/autre/', 'https://lecart.ch/'],
    ['  https://evil.example/ https://lecart.ch/', 'https://lecart.ch/'],
    [undefined, 'https://lecart.ch/'],
  ];
  cas.forEach(([retour, attendu], i) => {
    const r = lien(retour, i);
    assert.equal(r.href, attendu, String(retour));
    assert.ok(r.corps.endsWith(' depuis ' + attendu), 'the e-mail names the same page');
  });
  const long = lien('https://lecart.ch/' + 'a'.repeat(500), 99);
  assert.equal(long.href.length, 200);
  assert.ok(long.corps.endsWith('a'.repeat(50)) && !long.corps.includes('a'.repeat(183)));
  const s = loadScript();
  s.doPost({ ...message, retour: 'https://lecart.ch/x\r\nBcc: victim@example.org' });
  assert.ok(!/[\r\n]Bcc/.test(s.outbox[0].body), 'no line break from retour in the e-mail');
});

test('missing configuration is reported, not hidden', () => {
  const s = loadScript({ props: {} });
  assert.deepEqual(reply(s.doPost(message)), { ok: false, erreur: 'configuration' });
});
