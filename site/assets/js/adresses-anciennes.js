// Loaded by the « Page introuvable » page (layouts/404.html). A script file, not a script in the page:
// the security policy (head.html, script-src 'self') blocks scripts written into the page.
// 1. Old WordPress files (/wp-content/uploads/2025/04/x.pdf, linked from the press, partners and
//    e-mails) are now at /uploads/2025/04/x.pdf. GitHub Pages has no server redirects.
// 2. Files removed because they were a second copy: their old address leads to the copy that is kept.
(function () {
  var copies = {
    "/uploads/2026/10/prison-info-2025-02-f-2.pdf": "/uploads/2026/03/prison-info-2025-02-f-2.pdf"
  };
  var chemin = location.pathname.replace("/wp-content/uploads/", "/uploads/");
  for (var ancien in copies) {
    var i = chemin.indexOf(ancien);
    if (i !== -1 && i + ancien.length === chemin.length) { chemin = chemin.slice(0, i) + copies[ancien]; break; }
  }
  if (chemin !== location.pathname) location.replace(chemin + location.search + location.hash);
})();
