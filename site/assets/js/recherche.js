// The search page (layouts/_default/recherche.html): Pagefind's box, filled with ?q= when the address has
// one. Its input gets the page's visible label, and the line « N résultats pour … » is repeated in a
// live region so that screen readers announce it.
window.addEventListener('DOMContentLoaded', function () {
  if (typeof PagefindUI === 'undefined') return;
  var q = new URLSearchParams(location.search).get('q') || '';
  var ui = new PagefindUI({ element: '#recherche', showSubResults: true, showImages: false, resetStyles: false });
  var boite = document.getElementById('recherche');
  var etat = document.getElementById('recherche-etat');
  function nommer() {
    var champ = boite.querySelector('input');
    if (champ && !champ.id) champ.id = 'recherche-champ';
  }
  nommer();
  var dernier = '';
  var attente;
  new MutationObserver(function () {
    nommer();
    clearTimeout(attente);
    attente = setTimeout(function () {
      var msg = boite.querySelector('.pagefind-ui__message');
      var texte = msg ? msg.textContent.trim() : '';
      if (texte !== dernier) { dernier = texte; etat.textContent = texte; }
    }, 400);
  }).observe(boite, { childList: true, subtree: true, characterData: true });
  if (q) ui.triggerSearch(q);
});
