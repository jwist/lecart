// Mobile menu toggle
(function () {
  var b = document.querySelector('.menu-bouton');
  var m = document.getElementById('menu-principal');
  if (!b || !m) return;
  b.addEventListener('click', function () {
    var open = m.classList.toggle('ouvert');
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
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
