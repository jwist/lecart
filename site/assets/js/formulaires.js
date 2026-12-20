// Send the contact, membership and sponsorship forms to the Apps Script web app.
// Sent as application/x-www-form-urlencoded: a "simple" request, so the browser
// makes no preflight (Apps Script cannot answer one) and can read the JSON reply.
(function () {
  var MESSAGES = {
    ok: 'Merci, votre message a bien été envoyé. Nous vous répondrons rapidement.',
    champs: 'Merci de remplir tous les champs obligatoires.',
    email: 'L’adresse e-mail ne semble pas valide.',
    trop_rapide: 'Envoi trop rapide, merci de réessayer dans quelques secondes.',
    limite: 'Trop d’envois depuis cette adresse. Merci de réessayer plus tard ou d’écrire à contact@lecart.ch.',
    defaut: 'L’envoi n’a pas abouti. Merci de réessayer ou d’écrire à contact@lecart.ch.'
  };
  var ouverture = Date.now();
  document.querySelectorAll('form[data-formulaire]').forEach(function (form) {
    var etat = form.querySelector('.formulaire-etat');
    var nojs = form.querySelector('input[name=nojs]');
    if (nojs) nojs.remove();
    var t0 = document.createElement('input'); t0.type = 'hidden'; t0.name = 'duree';
    form.appendChild(t0);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.action || form.getAttribute('action') === '') { etat.className = 'formulaire-etat erreur'; etat.textContent = 'Formulaire non configuré.'; return; }
      t0.value = String(Date.now() - ouverture);
      var bouton = form.querySelector('button[type=submit]');
      bouton.disabled = true; etat.className = 'formulaire-etat'; etat.textContent = 'Envoi en cours…';
      fetch(form.action, { method: 'POST', body: new URLSearchParams(new FormData(form)) })
        .then(function (r) { return r.json(); })
        .then(function (rep) {
          if (rep.ok) { form.reset(); etat.className = 'formulaire-etat ok'; etat.textContent = MESSAGES.ok; }
          else { etat.className = 'formulaire-etat erreur'; etat.textContent = MESSAGES[rep.erreur] || MESSAGES.defaut; }
        })
        .catch(function () { etat.className = 'formulaire-etat erreur'; etat.textContent = MESSAGES.defaut; })
        .finally(function () { bouton.disabled = false; });
    });
  });
})();
