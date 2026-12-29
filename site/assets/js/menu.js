// Mobile menu: the hamburger opens it, a tile unfolds its sections (one open at a time)
(function () {
  var b = document.querySelector('.menu-bouton');
  var m = document.getElementById('menu-principal');
  if (!b || !m) return;
  b.addEventListener('click', function () {
    var open = m.classList.toggle('ouvert');
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  var sections = m.querySelectorAll('.menu-section');
  sections.forEach(function (s) {
    s.addEventListener('click', function () {
      var ouvrir = s.getAttribute('aria-expanded') !== 'true';
      sections.forEach(function (x) { x.setAttribute('aria-expanded', x === s && ouvrir ? 'true' : 'false'); });
    });
  });
  m.addEventListener('click', function (e) {
    if (e.target.closest('a') && m.classList.contains('ouvert')) {
      m.classList.remove('ouvert'); b.setAttribute('aria-expanded', 'false');
    }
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
