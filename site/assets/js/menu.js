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
