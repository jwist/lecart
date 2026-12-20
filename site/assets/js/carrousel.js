// Previous / next buttons for the image galleries (scrolling also works by swipe or keyboard)
(function () {
  document.querySelectorAll('.carrousel').forEach(function (c) {
    var piste = c.querySelector('.carrousel-piste');
    var nav = document.createElement('div'); nav.className = 'carrousel-nav';
    [['‹', -1, 'Image précédente'], ['›', 1, 'Image suivante']].forEach(function (b) {
      var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = b[0]; btn.setAttribute('aria-label', b[2]);
      btn.addEventListener('click', function () { piste.scrollBy({ left: b[1] * piste.clientWidth, behavior: 'smooth' }); });
      nav.appendChild(btn);
    });
    c.appendChild(nav);
  });
})();
