// Filter the speaker list as you type (accents and case ignored)
(function () {
  var q = document.getElementById('filtre-intervenants');
  if (!q) return;
  var none = document.getElementById('filtre-aucun');
  var items = [].slice.call(document.querySelectorAll('.intervenant'));
  var norm = function (s) { return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  q.addEventListener('input', function () {
    var v = norm(q.value.trim()), shown = 0;
    items.forEach(function (it) {
      var hit = !v || norm(it.dataset.nom + ' ' + it.textContent).indexOf(v) !== -1;
      it.hidden = !hit; if (hit) shown++;
    });
    none.hidden = shown !== 0;
  });
  // open the entry an old address (/marc-boivin/ → #marc-boivin) points to
  if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t && t.tagName === 'DETAILS') t.open = true; }
})();
