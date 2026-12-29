// Events from a public Google Calendar, read through the Calendar API v3.
// Each [data-agenda] element says which events to show (data-mode: a-venir | passes).
(function () {
  var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // Google returns descriptions as HTML (events typed in the Calendar UI) or
  // as plain text (imported events). Keep a few safe tags, drop everything else.
  var ALLOWED = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, P: 1, UL: 1, OL: 1, LI: 1, A: 1 };
  function sanitise(html) {
    var doc = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html');
    var out = document.createElement('div');
    (function copy(src, dst) {
      src.childNodes.forEach(function (n) {
        if (n.nodeType === 3) { dst.appendChild(document.createTextNode(n.nodeValue)); return; }
        if (n.nodeType !== 1) return;
        if (!ALLOWED[n.tagName]) { if (!/^(SCRIPT|STYLE|IFRAME|OBJECT)$/.test(n.tagName)) copy(n, dst); return; }
        var c = document.createElement(n.tagName);
        if (n.tagName === 'A') {
          var href = n.getAttribute('href') || '';
          if (/^(https?:|mailto:)/i.test(href)) { c.href = href; c.target = '_blank'; c.rel = 'noopener'; }
        }
        dst.appendChild(c); copy(n, c);
      });
    })(doc.body.firstChild, out);
    return out;
  }
  function plainToNodes(text) {
    var out = document.createElement('div');
    text.split(/\n/).forEach(function (line, i) {
      if (i) out.appendChild(document.createElement('br'));
      line.split(/(https?:\/\/[^\s<]+)/).forEach(function (part) {
        if (/^https?:\/\//.test(part)) { var a = el('a', null, part); a.href = part; a.target = '_blank'; a.rel = 'noopener'; out.appendChild(a); }
        else if (part) out.appendChild(document.createTextNode(part));
      });
    });
    return out;
  }
  function description(d) { return /<[a-z][\s\S]*>/i.test(d) ? sanitise(d) : plainToNodes(d); }

  function parts(ev, tz) {
    var allDay = !!ev.start.date;
    var start = allDay ? new Date(ev.start.date + 'T12:00:00') : new Date(ev.start.dateTime);
    var end = allDay ? new Date(new Date(ev.end.date + 'T12:00:00').getTime() - 864e5) : new Date(ev.end.dateTime);
    var d = function (x, o) { return new Intl.DateTimeFormat('fr-CH', Object.assign({ timeZone: allDay ? undefined : tz }, o)).format(x); };
    var longDate = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    var quand;
    if (allDay) {
      quand = start.toDateString() === end.toDateString() ? d(start, longDate) : 'Du ' + d(start, { day: 'numeric', month: 'long' }) + ' au ' + d(end, { day: 'numeric', month: 'long', year: 'numeric' });
    } else {
      var hm = { hour: '2-digit', minute: '2-digit' };
      quand = d(start, longDate) + ', ' + d(start, hm) + ' – ' + (d(start, longDate) === d(end, longDate) ? d(end, hm) : d(end, longDate) + ', ' + d(end, hm));
    }
    var dayParts = new Intl.DateTimeFormat('fr-CH', { timeZone: allDay ? undefined : tz, day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(start);
    var get = function (t) { return +dayParts.find(function (p) { return p.type === t; }).value; };
    return { allDay: allDay, start: start, end: end, quand: quand, jour: get('day'), mois: MOIS[get('month') - 1], annee: get('year') };
  }

  // One event as an .ics file, for Apple Calendar, Outlook, Thunderbird…
  function ics(ev) {
    var esc = function (s) { return (s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); };
    var stamp = function (iso) { return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
    var dt = function (x) { return x.date ? ';VALUE=DATE:' + x.date.replace(/-/g, '') : ':' + stamp(x.dateTime); };
    var text = (ev.description || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//L’ECART//Agenda//FR', 'BEGIN:VEVENT',
      'UID:' + (ev.iCalUID || ev.id), 'DTSTAMP:' + stamp(new Date().toISOString()),
      'DTSTART' + dt(ev.start), 'DTEND' + dt(ev.end), 'SUMMARY:' + esc(ev.summary),
      ev.location ? 'LOCATION:' + esc(ev.location) : null, text ? 'DESCRIPTION:' + esc(text) : null,
      'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
  }

  function render(box, items, tz, past) {
    box.textContent = '';
    if (!items.length) { box.appendChild(el('p', 'agenda-etat', past ? 'Aucun événement passé.' : 'Aucun événement prévu pour le moment.')); return; }
    items.forEach(function (ev) {
      var p = parts(ev, tz);
      var art = el('article', 'evenement' + (past ? ' passe' : ''));
      var date = el('div', 'evenement-date');
      date.appendChild(el('span', 'jour', p.jour)); date.appendChild(el('span', 'mois', p.mois)); date.appendChild(el('span', 'annee', p.annee));
      var body = el('div');
      body.appendChild(el('h3', null, ev.summary || '(sans titre)'));
      body.appendChild(el('p', 'quand', p.quand));
      if (ev.location) {
        var ou = el('p', 'ou'); var a = el('a', null, ev.location);
        a.href = 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(ev.location); a.target = '_blank'; a.rel = 'noopener';
        ou.appendChild(document.createTextNode('Lieu : ')); ou.appendChild(a); body.appendChild(ou);
      }
      if (ev.description) {
        var det = el('details', 'description'); det.appendChild(el('summary', null, 'En savoir plus'));
        det.appendChild(description(ev.description)); body.appendChild(det);
      }
      if (!past) {
        var act = el('p', 'actions');
        var dl = el('a', null, 'Ajouter à mon agenda (.ics)');
        dl.href = URL.createObjectURL(new Blob([ics(ev)], { type: 'text/calendar' }));
        dl.download = (ev.summary || 'evenement').replace(/[^\w\u00C0-\u017F-]+/g, '-').slice(0, 60) + '.ics';
        act.appendChild(dl);
        if (ev.htmlLink) { var g = el('a', null, 'Voir dans Google Agenda'); g.href = ev.htmlLink; g.target = '_blank'; g.rel = 'noopener'; act.appendChild(g); }
        body.appendChild(act);
      }
      art.appendChild(date); art.appendChild(body); box.appendChild(art);
    });
  }

  function load(box) {
    var id = box.dataset.id, key = box.dataset.cle, api = box.dataset.api, tz = box.dataset.fuseau || 'Europe/Zurich';
    var past = box.dataset.mode === 'passes', n = +box.dataset.nombre || 10;
    if (!id || !key) { box.textContent = ''; box.appendChild(el('p', 'agenda-etat', 'Agenda non configuré (identifiant ou clé manquant).')); return; }
    var now = new Date();
    var q = new URLSearchParams({ key: key, singleEvents: 'true', orderBy: 'startTime', timeZone: tz, maxResults: past ? '250' : String(n) });
    if (past) { q.set('timeMin', new Date(now.getTime() - 365 * 864e5).toISOString()); q.set('timeMax', now.toISOString()); }
    else q.set('timeMin', now.toISOString());
    fetch(api + '/calendars/' + encodeURIComponent(id) + '/events?' + q)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        var t0 = q.get('timeMin') ? new Date(q.get('timeMin')) : null, t1 = q.get('timeMax') ? new Date(q.get('timeMax')) : null;
        var debut = function (e) { return new Date(e.start.dateTime || e.start.date); };
        // Google already filters and sorts; doing it here too lets a static copy of the
        // events (the demo agenda of the preview) behave the same.
        var items = (data.items || []).filter(function (e) {
          return e.status !== 'cancelled' && (!t0 || new Date(e.end.dateTime || e.end.date) > t0) && (!t1 || debut(e) < t1);
        }).sort(function (a, b) { return debut(a) - debut(b); });
        if (!past) items = items.slice(0, n);
        if (past) {
          // a multi-day event still running is "upcoming", not "past"
          items = items.filter(function (e) { return new Date(e.end.dateTime || e.end.date) <= now; }).reverse().slice(0, n);
        }
        render(box, items, tz, past);
      })
      .catch(function (err) {
        box.textContent = '';
        var p = el('p', 'agenda-etat', 'L’agenda n’a pas pu être chargé. ');
        var a = el('a', null, 'Ouvrir l’agenda Google');
        a.href = 'https://calendar.google.com/calendar/embed?src=' + encodeURIComponent(id) + '&ctz=' + encodeURIComponent(tz);
        p.appendChild(a); box.appendChild(p);
        console.warn('agenda:', err);
      });
  }

  document.querySelectorAll('[data-agenda]').forEach(load);

  // Meeting programme (data/programme.yaml): hide the meetings whose day has passed, here
  // rather than at build time so the page stays right between two builds.
  document.querySelectorAll('[data-programme]').forEach(function (liste) {
    var d = new Date(), aujourdhui = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    var restantes = 0;
    liste.querySelectorAll('[data-date]').forEach(function (c) {
      if (c.getAttribute('data-date') < aujourdhui) c.hidden = true; else restantes++;
    });
    var vide = liste.querySelector('.programme-vide');
    if (vide && !restantes) vide.hidden = false;
    // Only the next few meetings show; the button with the triangle unfolds the others.
    var nombre = parseInt(liste.getAttribute('data-programme'), 10) || 4;
    var suivantes = Array.prototype.filter.call(liste.querySelectorAll('[data-date]'), function (c) { return !c.hidden; }).slice(nombre);
    var bouton = liste.querySelector('.programme-suite');
    if (!bouton || !suivantes.length) return;
    var texte = bouton.querySelector('span');
    function plier(replie) {
      suivantes.forEach(function (c) { c.classList.toggle('replie', replie); });
      bouton.setAttribute('aria-expanded', String(!replie));
      texte.textContent = replie
        ? (suivantes.length > 1 ? 'Voir les ' + suivantes.length + ' rencontres suivantes' : 'Voir la rencontre suivante')
        : 'Masquer les rencontres suivantes';
    }
    plier(true);
    bouton.hidden = false;
    bouton.addEventListener('click', function () { plier(bouton.getAttribute('aria-expanded') === 'true'); });
  });

  // Home page, "Activités de L’ÉCART": hide what is past, and show only the next few meetings
  // of the programme (data-rencontre); the other dated links all show until their day.
  document.querySelectorAll('[data-activites]').forEach(function (liste) {
    var d = new Date(), aujourdhui = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    var nombre = parseInt(liste.getAttribute('data-activites'), 10), vues = 0;
    liste.querySelectorAll('[data-date]').forEach(function (c) {
      var cache = c.getAttribute('data-date') < aujourdhui;
      if (!cache && c.hasAttribute('data-rencontre')) cache = ++vues > nombre;
      c.hidden = cache;
    });
  });

  // Rencontres (data/rencontres.yaml): a rencontre moves from the next ones to the past list
  // the day after it ends.
  document.querySelectorAll('[data-rencontres]').forEach(function (liste) {
    var d = new Date(), aujourdhui = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    var passees = liste.getAttribute('data-rencontres') === 'passees', visibles = 0;
    liste.querySelectorAll('[data-fin]').forEach(function (c) {
      var finie = c.getAttribute('data-fin') < aujourdhui;
      c.hidden = finie !== passees;
      if (!c.hidden) visibles++;
    });
    var vide = liste.querySelector('.rencontres-vide');
    if (vide) vide.hidden = visibles > 0;
  });

  // Agenda page: Google's calendar view, loaded only once the visitor agrees (it connects to
  // Google, which may set cookies). The choice is kept in localStorage, not in a cookie.
  // Month view on a computer, list view on a phone, where the month grid is too cramped.
  var CHOIX = 'lecart-agenda-google';
  function showGoogle(box) {
    var f = document.createElement('iframe');
    var etroit = window.matchMedia('(max-width: 700px)');
    f.title = 'Agenda de L’ÉCART (Google Agenda)';
    f.src = box.getAttribute('data-agenda-google').replace('mode=MONTH', etroit.matches ? 'mode=AGENDA' : 'mode=MONTH');
    box.textContent = '';
    box.appendChild(f);
    etroit.addEventListener('change', function (e) {
      f.src = f.src.replace(e.matches ? 'mode=MONTH' : 'mode=AGENDA', e.matches ? 'mode=AGENDA' : 'mode=MONTH');
    });
  }
  document.querySelectorAll('[data-agenda-google]').forEach(function (box) {
    var accepte = false;
    try { accepte = localStorage.getItem(CHOIX) === 'oui'; } catch (e) {}
    if (accepte) { showGoogle(box); return; }
    var b = box.querySelector('button');
    if (b) b.addEventListener('click', function () {
      try { localStorage.setItem(CHOIX, 'oui'); } catch (e) {}
      showGoogle(box);
    });
  });
})();
