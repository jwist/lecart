// The strip of photos that slides by itself (shortcode defile): its « Pause » button stops it and starts
// it again (aria-pressed="true" while it is stopped). Without JavaScript the button stays hidden.
(function () {
  document.querySelectorAll('.defile-pause').forEach(function (b) {
    var p = b.closest('.defile-commande');
    var d = p && p.previousElementSibling;
    if (!d || !d.classList.contains('defile')) return;
    b.hidden = false;
    b.addEventListener('click', function () {
      var pause = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', pause ? 'true' : 'false');
      d.classList.toggle('en-pause', pause);
    });
  });
})();
