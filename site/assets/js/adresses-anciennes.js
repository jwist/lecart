// Loaded by the « Page introuvable » page (layouts/404.html). A script file, not a script in the page:
// the security policy (head.html, script-src 'self') blocks scripts written into the page.
// 1. Old WordPress files (/wp-content/uploads/2025/04/x.pdf, linked from the press, partners and
//    e-mails) are now at /uploads/2025/04/x.pdf. GitHub Pages has no server redirects.
// 2. Files removed because they were a second copy or an older version: their old address leads to the
//    file the site uses (list kept in step with the removals; see issue #11).
(function () {
  var copies = {
    "/uploads/2026/10/prison-info-2025-02-f-2.pdf": "/uploads/2026/03/prison-info-2025-02-f-2.pdf",
    "/uploads/2026/09/Rapport-de-la-Commission-des-petitions-septembre-2025.pdf": "/uploads/2026/04/Rapport-de-la-Commission-des-petitions-septembre-2025.pdf",
    "/uploads/2026/11/LECART-Premiere-VICTOIRE-au-Tribunal-federal.pdf": "/uploads/2026/12/LECART-Victoire-Tribunal-federal-28-nov2025.pdf",
    "/uploads/2026/11/18-dec2025-LECART-Une-deuxieme-victoire-et-lhistoire-de-Marc-handicap-mental-condamne-a-la-prison.pdf": "/uploads/2026/12/LECART-18-decembre-2025-V3.pdf"
  };
  var chemin = location.pathname.replace("/wp-content/uploads/", "/uploads/");
  for (var ancien in copies) {
    var i = chemin.indexOf(ancien);
    if (i !== -1 && i + ancien.length === chemin.length) { chemin = chemin.slice(0, i) + copies[ancien]; break; }
  }
  if (chemin !== location.pathname) location.replace(chemin + location.search + location.hash);
})();
