/* Visitor statistics (GoatCounter, loaded in partials/head.html when [params.statistiques] goatcounter
   is set): a click on a PDF or on a link to another site is counted as an event, under the file's
   path or the address it leads to. Nothing is stored in the browser. */
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || !window.goatcounter || !window.goatcounter.count) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (_) { return; }
    var pdf = /\.pdf$/i.test(url.pathname);
    var dehors = /^https?:$/.test(url.protocol) && url.host !== location.host;
    if (!pdf && !dehors) return;
    window.goatcounter.count({
      path: pdf && !dehors ? url.pathname : url.host + url.pathname,
      title: (a.textContent || '').trim().slice(0, 120) || url.pathname,
      event: true
    });
  });
})();
