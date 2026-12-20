/* Decap CMS: forms for the site's shortcodes (card grids, buttons, accordions, columns,
   image beside text),
   and a preview pane styled with the site's own stylesheet. */
(function () {
  if (!window.CMS) return;
  var CMS = window.CMS, h = window.h, createClass = window.createClass;

  // ---------------------------------------------------------------- helpers
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  // Shortcode values sit between straight double quotes: a straight quote typed in a
  // field becomes a typographic one, and line breaks become spaces.
  var val = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().replace(/"/g, '”'); };
  var arg = function (name, v) { return v && String(v).trim() ? ' ' + name + '="' + val(v) + '"' : ''; };
  var getArg = function (s, name) {
    var m = s.match(new RegExp('\\b' + name + '="([^"]*)"'));
    return m ? m[1].replace(/&quot;/g, '"') : '';
  };
  var plain = function (x) { return x && x.toJS ? x.toJS() : (x || []); };

  // ---------------------------------------------------------------- card grid
  var CARTE = /\{\{< carte((?:\s+[a-z]+="[^"]*")*)\s*>\}\}/g;
  // Decap tries multi-paragraph patterns against the rest of the page from the current
  // block, so these end without `$`; the lazy body stops at the first closing tag.
  var GRILLE = /^<div class="cartes">\n((?:(?!<\/div>)[\s\S])*?)\n<\/div>/;

  var carteHtml = function (c) {
    var titre = c.titre ? (c.lien ? '<a href="' + esc(c.lien) + '">' + esc(c.titre) + '</a>' : esc(c.titre)) : '';
    return '<div class="carte">' + (c.image ? '<img src="' + esc(c.image) + '" alt="">' : '') +
      '<div class="carte-texte">' + (titre ? '<h3>' + titre + '</h3>' : '') +
      (c.texte ? '<p>' + esc(c.texte) + '</p>' : '') + '</div></div>';
  };
  var grilleHtml = function (cartes) { return '<div class="cartes">' + plain(cartes).map(carteHtml).join('') + '</div>'; };
  var lireCartes = function (texte) {
    var out = [], m;
    CARTE.lastIndex = 0;
    while ((m = CARTE.exec(texte))) {
      out.push({ titre: getArg(m[1], 'titre'), texte: getArg(m[1], 'texte'), image: getArg(m[1], 'image'), lien: getArg(m[1], 'lien') });
    }
    return out;
  };

  CMS.registerEditorComponent({
    id: 'cartes',
    label: 'Grille de cartes',
    fields: [{
      name: 'cartes', label: 'Cartes', label_singular: 'carte', widget: 'list',
      summary: '{{fields.titre}}',
      fields: [
        { name: 'titre', label: 'Titre', widget: 'string', required: false },
        { name: 'texte', label: 'Texte', widget: 'text', required: false },
        { name: 'image', label: 'Image', widget: 'image', required: false },
        { name: 'lien', label: 'Lien (adresse de la page, ex. /association/)', widget: 'string', required: false },
      ],
    }],
    pattern: GRILLE,
    fromBlock: function (m) { return { cartes: lireCartes(m[1]) }; },
    toBlock: function (data) {
      var cartes = plain(data.cartes).map(function (c) {
        return '{{< carte' + arg('titre', c.titre) + arg('texte', c.texte) + arg('image', c.image) + arg('lien', c.lien) + ' >}}';
      });
      return '<div class="cartes">\n\n' + cartes.join('\n\n') + '\n\n</div>';
    },
    toPreview: function (data) { return grilleHtml(data.cartes); },
  });

  // ---------------------------------------------------------------- button
  var BOUTON = /^\{\{< bouton lien="([^"]*)" >\}\}(.*?)\{\{< \/bouton >\}\}$/;
  var boutonHtml = function (texte, lien) { return '<p><a class="btn" href="' + esc(lien) + '">' + esc(texte) + '</a></p>'; };

  CMS.registerEditorComponent({
    id: 'bouton',
    label: 'Bouton',
    fields: [
      { name: 'texte', label: 'Texte du bouton', widget: 'string' },
      { name: 'lien', label: 'Lien (adresse de la page, d’un PDF ou d’un site)', widget: 'string' },
    ],
    pattern: BOUTON,
    fromBlock: function (m) { return { lien: m[1], texte: m[2] }; },
    toBlock: function (d) { return '{{< bouton lien="' + val(d.lien) + '" >}}' + val(d.texte) + '{{< /bouton >}}'; },
    toPreview: function (d) { return boutonHtml(d.texte, d.lien); },
  });

  // ---------------------------------------------------------------- accordion
  // The body may hold card grids and buttons, never another accordion.
  var ACCORDEON = /^\{\{% accordeon titre="([^"]*)" %\}\}\n((?:(?!\{\{% \/?accordeon)[\s\S])*?)\n\{\{% \/accordeon %\}\}/;

  // Small Markdown renderer for the accordion body in the preview pane only.
  var enLigne = function (s) {
    return esc(s)
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1">')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  };
  var markdownHtml = function (md) {
    var html = String(md || '')
      .replace(new RegExp(GRILLE.source.slice(1), 'g'), function (m, inner) { return '\n\n' + grilleHtml(lireCartes(inner)) + '\n\n'; })
      .replace(new RegExp(BOUTON.source.slice(1, -1), 'gm'), function (m, lien, texte) { return '\n\n' + boutonHtml(texte, lien) + '\n\n'; });
    return html.split(/\n{2,}/).map(function (bloc) {
      bloc = bloc.trim();
      if (!bloc) return '';
      if (bloc.charAt(0) === '<') return bloc;
      var t = bloc.match(/^(#{1,6})\s+(.*)$/);
      if (t) return '<h' + t[1].length + '>' + enLigne(t[2]) + '</h' + t[1].length + '>';
      var lignes = bloc.split('\n');
      if (lignes.every(function (l) { return /^\s*[-*]\s+/.test(l); })) {
        return '<ul>' + lignes.map(function (l) { return '<li>' + enLigne(l.replace(/^\s*[-*]\s+/, '')) + '</li>'; }).join('') + '</ul>';
      }
      return '<p>' + lignes.map(enLigne).join('<br>') + '</p>';
    }).join('');
  };

  CMS.registerEditorComponent({
    id: 'accordeon',
    label: 'Accordéon (bloc dépliable)',
    fields: [
      { name: 'titre', label: 'Titre (toujours visible)', widget: 'string' },
      { name: 'contenu', label: 'Contenu (visible une fois déplié)', widget: 'markdown', editor_components: ['image', 'cartes', 'bouton'] },
    ],
    pattern: ACCORDEON,
    fromBlock: function (m) { return { titre: m[1].replace(/&quot;/g, '"'), contenu: m[2].trim() }; },
    toBlock: function (d) {
      return '{{% accordeon titre="' + val(d.titre) + '" %}}\n\n' + String(d.contenu || '').trim() + '\n\n{{% /accordeon %}}';
    },
    toPreview: function (d) {
      return '<details class="accordeon" open><summary>' + esc(d.titre) + '</summary><div class="accordeon-corps">' +
        markdownHtml(d.contenu) + '</div></details>';
    },
  });

  // ---------------------------------------------------------------- columns
  // {{% colonnes rapport="1-2" fond="vert" %}} col 1 {{% colonne fond="gris" %}} col 2 {{% /colonnes %}}
  // A block holds no other column block; it may hold cards, buttons, accordions, images.
  var COLONNES = /^\{\{% colonnes((?:\s+[a-z]+="[^"]*")*)\s*%\}\}\n((?:(?!\{\{% \/?colonnes)[\s\S])*?)\n\{\{% \/colonnes %\}\}/;
  var SEPARATEUR = /\n\{\{% colonne((?:\s+[a-z]+="[^"]*")*)\s*%\}\}\n/;
  var FONDS = [{ label: 'Aucun', value: 'aucun' }, { label: 'Vert pâle', value: 'vert' },
    { label: 'Turquoise pâle', value: 'turquoise' }, { label: 'Gris pâle', value: 'gris' }];
  var fondArg = function (f) { return f && f !== 'aucun' ? ' fond="' + val(f) + '"' : ''; };

  CMS.registerEditorComponent({
    id: 'colonnes',
    label: 'Colonnes (côte à côte)',
    fields: [
      { name: 'rapport', label: 'Largeur des colonnes', widget: 'select', default: '1-1', options: [
        { label: 'Deux colonnes égales', value: '1-1' },
        { label: 'Étroite à gauche, large à droite', value: '1-2' },
        { label: 'Large à gauche, étroite à droite', value: '2-1' },
        { label: 'Trois par ligne (grille)', value: '1-1-1' }] },
      { name: 'colonnes', label: 'Colonnes', label_singular: 'colonne', widget: 'list', summary: '{{fields.contenu | truncate(60, "…")}}',
        fields: [
          { name: 'fond', label: 'Fond', widget: 'select', default: 'aucun', options: FONDS },
          { name: 'contenu', label: 'Contenu', widget: 'markdown', editor_components: ['image', 'cartes', 'bouton', 'accordeon', 'image-texte'] },
        ] },
    ],
    pattern: COLONNES,
    fromBlock: function (m) {
      var morceaux = ('\n' + m[2] + '\n').split(SEPARATEUR);   // [contenu, args, contenu, args, contenu...]
      var colonnes = [{ fond: getArg(m[1], 'fond') || 'aucun', contenu: morceaux[0].trim() }];
      for (var i = 1; i < morceaux.length; i += 2) colonnes.push({ fond: getArg(morceaux[i], 'fond') || 'aucun', contenu: morceaux[i + 1].trim() });
      return { rapport: getArg(m[1], 'rapport') || '1-1', colonnes: colonnes };
    },
    toBlock: function (d) {
      var cols = plain(d.colonnes);
      if (!cols.length) cols = [{}];
      var rapport = d.rapport && d.rapport !== '1-1' ? ' rapport="' + val(d.rapport) + '"' : '';
      var out = '{{% colonnes' + rapport + fondArg(cols[0].fond) + ' %}}\n\n' + String(cols[0].contenu || '').trim();
      cols.slice(1).forEach(function (c) { out += '\n\n{{% colonne' + fondArg(c.fond) + ' %}}\n\n' + String(c.contenu || '').trim(); });
      return out + '\n\n{{% /colonnes %}}';
    },
    toPreview: function (d) {
      return '<div class="colonnes rapport-' + esc(d.rapport || '1-1') + '">' + plain(d.colonnes).map(function (c) {
        return '<div class="colonne' + (c.fond && c.fond !== 'aucun' ? ' fond-' + esc(c.fond) : '') + '">' + markdownHtml(c.contenu) + '</div>';
      }).join('') + '</div>';
    },
  });

  // ---------------------------------------------------------------- image beside text
  var IMAGE_TEXTE = /^\{\{% image-texte((?:\s+[a-z]+="[^"]*")*)\s*%\}\}\n((?:(?!\{\{% \/?image-texte)[\s\S])*?)\n\{\{% \/image-texte %\}\}/;

  CMS.registerEditorComponent({
    id: 'image-texte',
    label: 'Image à côté du texte',
    fields: [
      { name: 'image', label: 'Image', widget: 'image' },
      { name: 'cote', label: 'Côté de l’image', widget: 'select', default: 'gauche', options: [{ label: 'À gauche', value: 'gauche' }, { label: 'À droite', value: 'droite' }] },
      { name: 'largeur', label: 'Largeur de l’image', widget: 'select', default: '33', options: [
        { label: 'Un quart', value: '25' }, { label: 'Un tiers', value: '33' }, { label: '40 %', value: '40' }, { label: 'La moitié', value: '50' }] },
      { name: 'legende', label: 'Légende (sous l’image)', widget: 'string', required: false },
      { name: 'alt', label: 'Ce que montre l’image (pour les personnes aveugles)', widget: 'string', required: false },
      { name: 'lien', label: 'Lien de l’image (facultatif)', widget: 'string', required: false },
      { name: 'texte', label: 'Texte', widget: 'markdown', editor_components: ['image', 'cartes', 'bouton', 'accordeon'] },
    ],
    pattern: IMAGE_TEXTE,
    fromBlock: function (m) {
      var a = m[1];
      return { image: getArg(a, 'image'), cote: getArg(a, 'cote') || 'gauche', largeur: getArg(a, 'largeur') || '33',
        legende: getArg(a, 'legende'), alt: getArg(a, 'alt'), lien: getArg(a, 'lien'), texte: m[2].trim() };
    },
    toBlock: function (d) {
      return '{{% image-texte' + arg('image', d.image) + (d.cote === 'droite' ? ' cote="droite"' : '') +
        (d.largeur && d.largeur !== '33' ? ' largeur="' + val(d.largeur) + '"' : '') + arg('legende', d.legende) + arg('alt', d.alt) +
        arg('lien', d.lien) + ' %}}\n\n' + String(d.texte || '').trim() + '\n\n{{% /image-texte %}}';
    },
    toPreview: function (d) {
      return '<div class="image-texte image-' + esc(d.cote || 'gauche') + '" style="--part-image:' + esc(d.largeur || '33') + '%">' +
        '<figure class="image-texte-image"><img src="' + esc(d.image) + '" alt="' + esc(d.alt) + '">' +
        (d.legende ? '<figcaption>' + esc(d.legende) + '</figcaption>' : '') + '</figure>' +
        '<div class="image-texte-corps">' + markdownHtml(d.texte) + '</div></div>';
    },
  });

  // ---------------------------------------------------------------- preview pane
  if (window.APERCU_CSS) CMS.registerPreviewStyle(window.APERCU_CSS);
  if (h && createClass) {
    var Page = createClass({
      render: function () {
        var e = this.props.entry;
        return h('article', { className: 'page' },
          h('header', { className: 'page-titre' }, h('h1', {}, e.getIn(['data', 'title']))),
          h('div', { className: 'contenu' }, this.props.widgetFor('body')));
      },
    });
    ['articles', 'accueil', 'actions-concretes', 'collectif-59', 'association', 'coordonnees', 'soutenir', 'ers-cery',
      'mentions-legales', 'conditions-generales', 'politique-de-confidentialite', 'politique-de-cookies-ue']
      .forEach(function (n) { CMS.registerPreviewTemplate(n, Page); });
  }
})();
