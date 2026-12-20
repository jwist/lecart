/**
 * L'ÉCART – receives the website's forms (contact, adhésion, parrainage).
 *
 * Each submission is emailed to the association and added as a row to a
 * Google Sheet (one tab per form). Deploy as a web app:
 *   Deploy > New deployment > Web app
 *     Execute as: Me            Who has access: Anyone
 * then put the /exec URL in site/hugo.toml under [params.formulaires].
 *
 * Script properties (Project settings > Script properties):
 *   DESTINATAIRE   address that receives the forms, e.g. contact@lecart.ch
 *   SHEET_ID       id of the Google Sheet that keeps a copy (optional)
 */

var TYPES = {
  contact:    { sujet: 'Message du site',            requis: ['prenom', 'nom', 'email', 'message'] },
  adhesion:   { sujet: 'Demande d’adhésion',         requis: ['nom', 'email', 'telephone', 'adresse'] },
  parrainage: { sujet: 'Parrainage / Fonds de défense', requis: ['choix', 'nom', 'email', 'telephone', 'adresse'] }
};
var CHAMPS = ['choix', 'prenom', 'nom', 'email', 'telephone', 'adresse', 'message'];
var LONGUEUR_MAX = { message: 5000, adresse: 300, defaut: 200 };
var DUREE_MIN_MS = 3000;          // a person takes more than 3 s to fill a form
var MAX_PAR_EMAIL_HEURE = 5;
var MAX_PAR_JOUR = 80;            // stays under MailApp's daily quota

function doGet() {
  return json_({ ok: true, service: 'formulaires lecart.ch' });
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  var res = traiter_(p);
  if (p.nojs) return page_(res, p.retour);   // browser without JavaScript: show a page
  return json_(res);
}

function traiter_(p) {
  // honeypot: a hidden field only robots fill in. Pretend it worked.
  if (p.site_web) return { ok: true };
  var type = TYPES[p.type];
  if (!type) return { ok: false, erreur: 'type' };
  if (p.duree && Number(p.duree) < DUREE_MIN_MS) return { ok: false, erreur: 'trop_rapide' };

  var d = {};
  CHAMPS.forEach(function (k) { d[k] = nettoyer_(p[k], LONGUEUR_MAX[k] || LONGUEUR_MAX.defaut, k === 'message' || k === 'adresse'); });
  for (var i = 0; i < type.requis.length; i++) {
    if (!d[type.requis[i]]) return { ok: false, erreur: 'champs' };
  }
  if (p.consentement !== 'oui') return { ok: false, erreur: 'champs' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return { ok: false, erreur: 'email' };

  var cache = CacheService.getScriptCache();
  var cleEmail = 'n:' + d.email.toLowerCase();
  var cleJour = 'jour:' + Utilities.formatDate(new Date(), 'Europe/Zurich', 'yyyy-MM-dd');
  var nEmail = Number(cache.get(cleEmail) || 0);
  var nJour = Number(cache.get(cleJour) || 0);
  if (nEmail >= MAX_PAR_EMAIL_HEURE || nJour >= MAX_PAR_JOUR) return { ok: false, erreur: 'limite' };

  var props = PropertiesService.getScriptProperties();
  var destinataire = props.getProperty('DESTINATAIRE');
  if (!destinataire) return { ok: false, erreur: 'configuration' };

  var nomComplet = [d.prenom, d.nom].filter(String).join(' ');
  var lignes = CHAMPS.filter(function (k) { return d[k]; }).map(function (k) { return libelle_(k) + ' : ' + d[k]; });
  MailApp.sendEmail({
    to: destinataire,
    replyTo: d.email,
    name: 'Site lecart.ch',
    subject: '[lecart.ch] ' + type.sujet + ' – ' + nomComplet,
    body: lignes.join('\n\n') + '\n\n—\nEnvoyé depuis ' + (p.retour || 'lecart.ch')
  });

  var sheetId = props.getProperty('SHEET_ID');
  if (sheetId) {
    var ss = SpreadsheetApp.openById(sheetId);
    var onglet = ss.getSheetByName(p.type) || ss.insertSheet(p.type);
    if (onglet.getLastRow() === 0) onglet.appendRow(['Date'].concat(CHAMPS.map(libelle_)));
    // a leading = + - @ would make Sheets read the cell as a formula
    onglet.appendRow([new Date()].concat(CHAMPS.map(function (k) { return /^[=+\-@]/.test(d[k]) ? "'" + d[k] : d[k]; })));
  }

  cache.put(cleEmail, String(nEmail + 1), 3600);
  cache.put(cleJour, String(nJour + 1), 86400);
  return { ok: true };
}

function nettoyer_(v, max, multiligne) {
  v = String(v == null ? '' : v);
  v = multiligne ? v.replace(/\r\n?/g, '\n') : v.replace(/[\r\n]+/g, ' ');  // no line breaks in one-line fields (mail subject)
  v = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  return v.length > max ? v.slice(0, max) : v;
}

function libelle_(k) {
  return { choix: 'Souhait', prenom: 'Prénom', nom: 'Nom', email: 'E-mail', telephone: 'Téléphone', adresse: 'Adresse', message: 'Message' }[k] || k;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function page_(res, retour) {
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var lien = /^https?:\/\//.test(retour || '') ? retour : 'https://lecart.ch/';
  var msg = res.ok ? 'Merci, votre message a bien été envoyé.' : 'L’envoi n’a pas abouti. Merci de vérifier le formulaire ou d’écrire à contact@lecart.ch.';
  return HtmlService.createHtmlOutput(
    '<meta charset="utf-8"><div style="font-family:sans-serif;max-width:32rem;margin:3rem auto;text-align:center">' +
    '<p style="font-size:1.2rem">' + esc(msg) + '</p><p><a href="' + esc(lien) + '" target="_top">Retour au site</a></p></div>'
  ).setTitle("L'ÉCART");
}
