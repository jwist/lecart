// Filter the speaker list as you type (accents and case ignored)
(function () {
  var q = document.getElementById('filtre-intervenants');
  if (!q) return;
  var none = document.getElementById('filtre-aucun');
  var items = [].slice.call(document.querySelectorAll('.intervenant'));
  // the message stays in the page as a live region, empty while there are results, so screen readers
  // hear "no result" when it appears (audit A11Y-13)
  var texteAucun = none.textContent;
  none.setAttribute('role', 'status');
  none.textContent = '';
  none.hidden = false;
  var norm = function (s) { return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  q.addEventListener('input', function () {
    var v = norm(q.value.trim()), shown = 0;
    items.forEach(function (it) {
      var hit = !v || norm(it.dataset.nom + ' ' + it.textContent).indexOf(v) !== -1;
      it.hidden = !hit; if (hit) shown++;
    });
    none.textContent = shown === 0 ? texteAucun : '';
  });
  // open the entry an old address (/marc-boivin/ → #marc-boivin) points to
  if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t && t.tagName === 'DETAILS') t.open = true; }
})();
