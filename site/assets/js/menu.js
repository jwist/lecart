// Mobile menu: the hamburger opens it, a tile unfolds its sections (one open at a time).
// Escape, a tap on the dimmed page or the focus leaving the header closes it (audit A11Y-06, VIS-17).
(function () {
  var b = document.querySelector('.menu-bouton');
  var m = document.getElementById('menu-principal');
  if (!b || !m) return;
  var entete = b.closest('.entete') || m.parentElement;
  var sections = m.querySelectorAll('.menu-section');
  function fermer(rendreFocus) {
    if (!m.classList.contains('ouvert')) return;
    m.classList.remove('ouvert');
    b.setAttribute('aria-expanded', 'false');
    sections.forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
    if (rendreFocus) b.focus();
  }
  b.addEventListener('click', function () {
    var open = m.classList.toggle('ouvert');
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  sections.forEach(function (s) {
    s.addEventListener('click', function () {
      var ouvrir = s.getAttribute('aria-expanded') !== 'true';
      sections.forEach(function (x) { x.setAttribute('aria-expanded', x === s && ouvrir ? 'true' : 'false'); });
    });
  });
  m.addEventListener('click', function (e) {
    if (e.target.closest('a')) fermer(false);
  });
  document.addEventListener('click', function (e) {
    if (!entete.contains(e.target)) fermer(false);
  });
  entete.addEventListener('focusout', function (e) {
    if (e.relatedTarget && !entete.contains(e.relatedTarget)) fermer(false);
  });

  // Wide screens: Escape closes the drop-down under the mouse or the focus until they leave it
  var items = m.querySelectorAll('.a-sous-menu');
  items.forEach(function (li) {
    function rouvrir(e) { if (!e.relatedTarget || !li.contains(e.relatedTarget)) li.classList.remove('ferme'); }
    li.addEventListener('mouseleave', function () { li.classList.remove('ferme'); });
    li.addEventListener('focusout', rouvrir);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    if (m.classList.contains('ouvert')) { fermer(m.contains(document.activeElement) || document.activeElement === b); return; }
    items.forEach(function (li) {
      if (!li.matches(':hover') && !li.contains(document.activeElement)) return;
      li.classList.add('ferme');
      var sm = li.querySelector('.sous-menu');
      if (sm && sm.contains(document.activeElement)) { var a = li.querySelector(':scope > a'); if (a) a.focus(); }
    });
  });
})();

// A link to an accordion (/page/#id) opens it on arrival: the id is either on the <details>
// itself (accordeon id="…") or on an empty anchor (<span class="ancre">) just before it.
(function () {
  function ouvrir() {
    if (!location.hash) return;
    var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!t) return;
    var det = t.tagName === 'DETAILS' ? t : t.closest('details');
    if (!det && t.classList.contains('ancre')) {
      det = Array.prototype.find.call(document.querySelectorAll('details'), function (d) {
        return t.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING;
      });
    }
    if (det && !det.open) { det.open = true; t.scrollIntoView(); }
  }
  ouvrir();
  window.addEventListener('hashchange', ouvrir);
})();

// Accordions and link boxes that follow one another alternate white and pale green, so a long
// run of them is easier to read. A run ends at anything else (text, a heading, a block).
(function () {
  function precedent(el) {
    // the box just before el, or null if something else comes between them
    var p = el.previousElementSibling;
    while (p && (p.hidden || p.hasAttribute('data-fin-bloc'))) p = p.previousElementSibling;
    if (!p && el.matches('a.boite-lien')) return precedent(el.parentElement);   // first link of its <p>
    if (!p) return null;
    if (p.matches('.accordeon')) return p;
    if (p.tagName === 'P' && p.children.length && p.querySelectorAll(':scope > a.boite-lien').length === p.children.length) return p.lastElementChild;
    return null;
  }
  document.querySelectorAll('.accordeon').forEach(function (el) {
    var p = precedent(el);
    if (p && !p.classList.contains('alterne')) el.classList.add('alterne');
  });
})();
