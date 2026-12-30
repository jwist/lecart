// Newsletter (partials/newsletter-infomaniak.html): nothing is loaded from Infomaniak until the visitor
// clicks « S’inscrire à la newsletter ». The click puts Infomaniak's form in place of the button, then
// loads its scripts in their original order (the ALTCHA module first, then the two others).
(function () {
  document.querySelectorAll('[data-newsletter]').forEach(function (bloc) {
    var bouton = bloc.querySelector('.newsletter-ouvrir');
    var modele = bloc.querySelector('template');
    if (!bouton || !modele) return;
    bouton.hidden = false;
    bouton.addEventListener('click', function () {
      bouton.replaceWith(modele.content.cloneNode(true));
      var adresses = [bloc.dataset.module].concat((bloc.dataset.scripts || '').split(/\s+/).filter(Boolean));
      adresses.forEach(function (src, i) {
        var s = document.createElement('script');
        if (i === 0) s.type = 'module';
        s.async = false;   // run in the order of the list, as the deferred scripts of the original did
        s.src = src;
        document.body.appendChild(s);
      });
      var champ = bloc.querySelector('input[type=email]');
      if (champ) champ.focus();
    }, { once: true });
  });
})();
