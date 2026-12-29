// A click on the poster of a YouTube video plays it in the page (shortcode youtube-lien).
// Nothing is loaded from YouTube before that click.
(function () {
  document.querySelectorAll('.youtube-lien[data-video]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;   // "open in a new tab" still goes to YouTube
      e.preventDefault();
      var f = document.createElement('iframe');
      f.className = 'youtube-lecteur';
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(a.dataset.video) + '?autoplay=1&rel=0&playsinline=1&hl=fr';
      f.title = a.dataset.titre;
      f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      f.referrerPolicy = 'strict-origin-when-cross-origin';   // YouTube refuses to play without the address of the site
      f.allowFullscreen = true;
      a.replaceWith(f);
      f.focus();
    });
  });
})();
