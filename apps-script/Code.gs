/**
 * L'ÉCART – receives the website's form (one form for messages, membership
 * and sponsorship: the person ticks what they want).
 *
 * Each submission is emailed to the association and added as a row to a
 * Google Sheet (tab "demandes"). The email subject says what the request is
 * about, e.g. "[lecart.ch] Adhésion + Parrainage – Anne Exemple".
 *
 * Deploy as a web app:
 *   Deploy > New deployment > Web app
 *     Execute as: Me            Who has access: Anyone
 * then put the /exec URL in the site settings under [params.formulaires].
 * To update the code later and keep the same URL:
 *   Deploy > Manage deployments > (pencil) > Version: New version > Deploy
 *
 * Script properties (Project settings > Script properties):
 *   DESTINATAIRE   address that receives the forms, e.g. contact@lecart.ch
 *   SHEET_ID       id of the Google Sheet that keeps a copy (optional, but
 *                  without it nothing is kept once the daily cap is reached)
 * The script writes two more itself: COMPTEUR_JOUR (e-mails sent today) and
 * AVIS_QUOTA (day the "daily cap reached" notice was sent). Leave them.
 *
 * Anti-abuse (SEC-05 of the December 2026 audit):
 *   - the page's script sends `duree` (ms since the page opened); a post
 *     without it is refused, unless it carries `nojs`, which only the page
 *     without JavaScript sends (the script removes that field);
 *   - at most 5 posts per address per hour;
 *   - at most 80 e-mails per day: above that, requests are still copied to
 *     the Sheet (the sender gets the usual thank-you) and one notice per day
 *     tells the association to read the Sheet;
 *   - a refused sender gets a neutral message, never the reason;
 *   - `retour` is kept only if it is an address of the site.
 */

// What the person can ask for. Order = order in the subject and the sheet.
var DEMANDES = [
  { cle: 'adhesion',   sujet: 'Adhésion',         texte: 'Devenir membre (cotisation annuelle CHF 30.–)' },
  { cle: 'parrainage', sujet: 'Parrainage',       texte: 'Parrainer un patient détenu' },
  { cle: 'fdj',        sujet: 'Fonds de défense', texte: 'Soutenir le Fonds de défense judiciaire' }
];
var CHAMPS = ['prenom', 'nom', 'email', 'telephone', 'adresse', 'message'];
var LONGUEUR_MAX = { message: 5000, adresse: 300, defaut: 200 };
var FUSEAU = 'Europe/Zurich';
var ONGLET = 'demandes';
var DUREE_MIN_MS = 3000;          // a person takes more than 3 s to fill a form
var MAX_PAR_EMAIL_HEURE = 5;
var MAX_PAR_JOUR = 80;            // e-mails per day, under MailApp's daily quota (100 on a free account)
var RETOURS = ['https://lecart.ch/', 'https://jwist.github.io/lecart/'];   // where `retour` may point
var RETOUR_DEFAUT = 'https://lecart.ch/';
var REFUS = { ok: false, erreur: 'refuse' };   // the page shows its general "did not go through" message

function doGet() {
  return json_({ ok: true, service: 'formulaires lecart.ch' });
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  var res = traiter_(p);
  if (p.nojs) return page_(res, retour_(p.retour));   // browser without JavaScript: show a page
  return json_(res);
}

function traiter_(p) {
  // honeypot: a hidden field only robots fill in. Pretend it worked.
  if (p.site_web) return { ok: true };
  // The page's script always sends `duree`; only the page without JavaScript
  // posts without it, and then it sends `nojs`. A robot that leaves out both is refused.
  if (p.duree || !p.nojs) {
    if (!(Number(p.duree) >= DUREE_MIN_MS)) return REFUS;
  }
  ancienFormat_(p);
  var retour = retour_(p.retour);

  var d = {};
  CHAMPS.forEach(function (k) { d[k] = nettoyer_(p[k], LONGUEUR_MAX[k] || LONGUEUR_MAX.defaut, k === 'message' || k === 'adresse'); });
  var choisies = DEMANDES.filter(function (x) { return p[x.cle] === 'oui'; });

  // Always: name, e-mail, consent. A support request also needs phone and
  // address (membership card, receipts); a plain message needs a message.
  var requis = ['prenom', 'nom', 'email'].concat(choisies.length ? ['telephone', 'adresse'] : ['message']);
  for (var i = 0; i < requis.length; i++) {
    if (!d[requis[i]]) return { ok: false, erreur: 'champs' };
  }
  if (p.consentement !== 'oui') return { ok: false, erreur: 'champs' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return { ok: false, erreur: 'email' };

  var props = PropertiesService.getScriptProperties();
  var destinataire = props.getProperty('DESTINATAIRE');
  if (!destinataire) return { ok: false, erreur: 'configuration' };
  var sheetId = props.getProperty('SHEET_ID');

  var maintenant = new Date();
  var jour = Utilities.formatDate(maintenant, FUSEAU, 'yyyy-MM-dd');
  var place = compter_(d.email.toLowerCase(), jour, !!sheetId);
  if (place.refus) return place.refus;

  var objet = objet_(choisies, d.message);
  if (place.courriel) {
    var nomComplet = d.prenom + ' ' + d.nom;
    var lignes = ['Demande : ' + (choisies.length ? choisies.map(function (x) { return x.texte; }).join(' ; ') : 'Message')]
      .concat(CHAMPS.filter(function (k) { return d[k]; }).map(function (k) { return libelle_(k) + ' : ' + d[k]; }));
    MailApp.sendEmail({
      to: destinataire,
      replyTo: d.email,
      name: 'Site lecart.ch',
      subject: '[lecart.ch] ' + objet + ' – ' + nomComplet,
      body: lignes.join('\n\n') + '\n\n—\nReçu le ' + Utilities.formatDate(maintenant, FUSEAU, 'dd.MM.yyyy à HH:mm') +
        ' depuis ' + retour
    });
  }
  if (place.avis) avisQuota_(destinataire, jour);

  if (sheetId) {
    var ss = SpreadsheetApp.openById(sheetId);
    var onglet = ss.getSheetByName(ONGLET) || ss.insertSheet(ONGLET);
    if (onglet.getLastRow() === 0) onglet.appendRow(['Date', 'Objet'].concat(CHAMPS.map(libelle_)));
    // a leading = + - @ would make Sheets read the cell as a formula
    onglet.appendRow([maintenant, objet + (place.courriel ? '' : ' (sans e-mail : limite du jour atteinte)')]
      .concat(CHAMPS.map(function (k) { return /^[=+\-@]/.test(d[k]) ? "'" + d[k] : d[k]; })));
  }
  return { ok: true };
}

// Counts this post, under a script lock so that two posts at the same moment
// cannot both read the same count. Returns { refus } to refuse it, otherwise
// { courriel: send the e-mail?, avis: send today's "cap reached" notice? }.
// Per address and hour: CacheService. Per day: script properties, because a
// cached value lives 6 hours at most and can be dropped at any time.
function compter_(email, jour, avecTableau) {
  var verrou = LockService.getScriptLock();
  var tenu = verrou.tryLock(10000);   // not free after 10 s: count without it rather than lose the request
  try {
    var cache = CacheService.getScriptCache();
    var props = PropertiesService.getScriptProperties();
    var cleEmail = 'n:' + email;
    var nEmail = Number(cache.get(cleEmail) || 0);
    if (nEmail >= MAX_PAR_EMAIL_HEURE) return { refus: { ok: false, erreur: 'limite' } };
    var compteur = String(props.getProperty('COMPTEUR_JOUR') || '').split(' ');
    var nJour = compteur[0] === jour ? Number(compteur[1]) || 0 : 0;
    var r = { courriel: nJour < MAX_PAR_JOUR, avis: false };
    if (!r.courriel && !avecTableau) return { refus: REFUS };   // no Sheet to keep it in
    cache.put(cleEmail, String(nEmail + 1), 3600);
    if (r.courriel) props.setProperty('COMPTEUR_JOUR', jour + ' ' + (nJour + 1));
    else if (props.getProperty('AVIS_QUOTA') !== jour) { props.setProperty('AVIS_QUOTA', jour); r.avis = true; }
    return r;
  } finally {
    if (tenu) verrou.releaseLock();
  }
}

function avisQuota_(destinataire, jour) {
  MailApp.sendEmail({
    to: destinataire,
    name: 'Site lecart.ch',
    subject: '[lecart.ch] Limite d’e-mails du jour atteinte (' + jour + ')',
    body: 'Le formulaire du site a envoyé ' + MAX_PAR_JOUR + ' e-mails aujourd’hui, la limite fixée par jour.\n\n' +
      'Les demandes suivantes ne sont plus envoyées par e-mail jusqu’à demain : elles sont copiées dans le ' +
      'tableau Google Sheets, onglet « ' + ONGLET + ' », avec la mention « sans e-mail ». Merci de les y lire.\n\n' +
      'Si ce sont des envois automatiques (spam), signalez-le à la personne qui gère le site.'
  });
}

// `retour` (the page the form was on) is kept only if it is an address of the
// site, cut to 200 characters; anything else becomes the home page.
function retour_(v) {
  v = nettoyer_(v, 200, false);
  for (var i = 0; i < RETOURS.length; i++) {
    if (v.indexOf(RETOURS[i]) === 0) return v;
  }
  return RETOUR_DEFAUT;
}

// "Adhésion + Parrainage", "Fonds de défense (avec message)", or "Message".
function objet_(choisies, message) {
  if (!choisies.length) return 'Message';
  return choisies.map(function (x) { return x.sujet; }).join(' + ') + (message ? ' (avec message)' : '');
}

// Pages built before the forms were merged sent type=contact|adhesion|parrainage
// and one "Nom et prénom" field. Accept them while browsers still have them.
function ancienFormat_(p) {
  if (p.type === 'adhesion') p.adhesion = 'oui';
  if (p.type === 'parrainage') {
    if (/fonds/i.test(p.choix || '')) p.fdj = 'oui';
    else if (/parrain/i.test(p.choix || '')) p.parrainage = 'oui';
  }
  if (p.type && p.nom && !p.prenom) {
    var m = String(p.nom).trim().split(/\s+/);
    p.prenom = m.length > 1 ? m.pop() : '–';
    p.nom = m.join(' ');
  }
}

function nettoyer_(v, max, multiligne) {
  v = String(v == null ? '' : v);
  v = multiligne ? v.replace(/\r\n?/g, '\n') : v.replace(/[\r\n]+/g, ' ');  // no line breaks in one-line fields (mail subject)
  v = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  return v.length > max ? v.slice(0, max) : v;
}

function libelle_(k) {
  return { prenom: 'Prénom', nom: 'Nom', email: 'E-mail', telephone: 'Téléphone', adresse: 'Adresse', message: 'Message' }[k] || k;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function page_(res, lien) {   // lien: already checked by retour_
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var msg = res.ok ? 'Merci, votre message a bien été envoyé.' : 'L’envoi n’a pas abouti. Merci de vérifier le formulaire ou d’écrire à contact@lecart.ch.';
  return HtmlService.createHtmlOutput(
    '<meta charset="utf-8"><div style="font-family:sans-serif;max-width:32rem;margin:3rem auto;text-align:center">' +
    '<p style="font-size:1.2rem">' + esc(msg) + '</p><p><a href="' + esc(lien) + '" target="_top">Retour au site</a></p></div>'
  ).setTitle("L'ÉCART");
}
