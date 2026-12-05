/* Shop showcase. Remote products when published rows exist, otherwise the local JSON. */
(function () {
  var ASSET = '23';
  var IG = 'https://www.instagram.com/projectthp/';
  var products = [];
  var openSlug = '';
  var ARTS = {
    tee: {
      view: '0 0 160 180',
      paths: ['M52 28c-2 8-14 12-28 18L8 78l22 10 10-22v86h80V66l10 22 22-10-16-32c-14-6-26-10-28-18-6 10-46 10-58 0z']
    },
    hoodie: {
      view: '0 0 200 240',
      rule: 'evenodd',
      paths: ['M100 16C70 16 58 42 56 62L40 76 14 112l28 16 14-32v112h88V96l14 32 28-16-26-36-16-14C142 42 130 16 100 16zM82 74c0 24 36 24 36 0 0-12-8-20-18-20s-18 8-18 20zM68 128h64v40c-12 10-52 10-64 0z']
    },
    cap: {
      view: '0 0 220 140',
      paths: ['M40 82c0-38 56-54 96-36 20 10 28 24 28 36v8l54 6c8 2 10 12 0 16l-54-4c-6 12-108 16-128-8-6-10 0-22 4-18z'],
      circle: ['128', '42', '6']
    }
  };

  function isEn() {
    return document.documentElement.lang === 'en';
  }

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function t(node, nl, en) {
    var dutch = nl || '';
    var english = en || '';
    node.textContent = dutch;
    if (!english || english === dutch) return;
    node.setAttribute('data-nl', dutch);
    node.setAttribute('data-en', english);
    if (isEn()) node.textContent = english;
  }

  function clip(value, max) {
    if (typeof value !== 'string') return '';
    var next = value.replace(/\r\n/g, '\n').trim();
    return next.length > max ? next.slice(0, max) : next;
  }

  function asList(value) {
    var src = Array.isArray(value) ? value : [];
    var out = [];
    for (var i = 0; i < src.length && out.length < 12; i++) {
      if (typeof src[i] !== 'string') continue;
      var item = src[i].replace(/\s+/g, ' ').trim();
      if (!item || item.length > 40) continue;
      out.push(item);
    }
    return out;
  }

  function asImages(value) {
    var src = Array.isArray(value) ? value : [];
    var out = [];
    for (var i = 0; i < src.length && out.length < 8; i++) {
      var safe = safeImage(typeof src[i] === 'string' ? src[i] : '');
      if (safe) out.push(safe);
    }
    return out;
  }

  function safeImage(url) {
    if (typeof url !== 'string') return '';
    var u = url.trim();
    if (!u || u.length > 2000) return '';
    if (/^https:\/\/[a-z0-9.-]+(?:\/[^\s<>"']*)?$/i.test(u)) return u;
    if (/^assets\/(?:[a-zA-Z0-9._-]+\/)*[a-zA-Z0-9._-]+$/.test(u)) return u;
    return '';
  }

  function normalize(row) {
    if (!row || typeof row !== 'object') return null;
    if (row.published === false) return null;
    var slug = typeof row.slug === 'string' ? row.slug.trim() : '';
    var name = clip(row.name, 120).replace(/\s+/g, ' ');
    if (!/^[a-z0-9-]{1,60}$/.test(slug) || !name) return null;
    if (row.collection !== 'apparel' && row.collection !== 'pulse') return null;
    var art = row.art === 'tee' || row.art === 'hoodie' || row.art === 'cap' ? row.art : '';
    return {
      id: row.id != null ? String(row.id) : slug,
      collection: row.collection,
      slug: slug,
      name: name,
      nameEn: clip(row.name_en, 120).replace(/\s+/g, ' '),
      category: clip(row.category, 40).replace(/\s+/g, ' '),
      description: clip(row.description, 2000),
      descriptionEn: clip(row.description_en, 2000),
      sizes: asList(row.sizes),
      colors: asList(row.colors),
      images: asImages(row.images),
      sort: typeof row.sort === 'number' && isFinite(row.sort) ? row.sort : 0,
      art: art
    };
  }

  function bySort(a, b) {
    if (a.sort !== b.sort) return a.sort - b.sort;
    return a.name.localeCompare(b.name, 'nl');
  }

  function cfg() {
    var c = window.THP_CONFIG || {};
    var url = String(c.supabaseUrl || '').trim().replace(/\/+$/, '');
    var key = String(c.supabaseKey || '').trim();
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || !key) return null;
    return { url: url, key: key };
  }

  function loadRemote() {
    var c = cfg();
    if (!c) return Promise.reject(new Error('config'));
    return fetch(c.url + '/rest/v1/products?select=*&published=eq.true&order=sort.asc', {
      method: 'GET',
      credentials: 'omit',
      headers: {
        apikey: c.key,
        Authorization: 'Bearer ' + c.key,
        Accept: 'application/json'
      }
    }).then(function (res) {
      if (!res.ok) throw new Error('http');
      return res.json();
    }).then(function (rows) {
      if (!Array.isArray(rows) || !rows.length) throw new Error('empty');
      var list = rows.map(normalize).filter(Boolean).sort(bySort);
      if (!list.length) throw new Error('empty');
      return list;
    });
  }

  function loadLocal() {
    return fetch('assets/shop-products.json?v=' + ASSET, { credentials: 'omit' }).then(function (res) {
      if (!res.ok) throw new Error('json');
      return res.json();
    }).then(function (rows) {
      var list = (Array.isArray(rows) ? rows : []).map(normalize).filter(Boolean);
      return list.sort(bySort);
    });
  }

  function hashToken() {
    var raw = (location.hash || '').replace(/^#/, '');
    try { raw = decodeURIComponent(raw); } catch (e) {}
    return raw;
  }

  function collectionName(p) {
    return p.collection === 'pulse' ? 'PULSE' : 'THP Apparel';
  }

  function nameOf(p) {
    return isEn() && p.nameEn ? p.nameEn : p.name;
  }

  function artKey(p) {
    if (p.art && ARTS[p.art]) return p.art;
    var blob = (p.category + ' ' + p.slug + ' ' + p.name).toLowerCase();
    if (blob.indexOf('hood') !== -1) return 'hoodie';
    if (/cap|pet|access|muts|beanie/.test(blob)) return 'cap';
    return 'tee';
  }

  function drawArt(key) {
    var spec = ARTS[key] || ARTS.tee;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'garment-svg');
    svg.setAttribute('viewBox', spec.view);
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('aria-hidden', 'true');
    spec.paths.forEach(function (d) {
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('fill', 'currentColor');
      if (spec.rule) path.setAttribute('fill-rule', spec.rule);
      path.setAttribute('d', d);
      svg.appendChild(path);
    });
    if (spec.circle) {
      var circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('fill', 'currentColor');
      circle.setAttribute('cx', spec.circle[0]);
      circle.setAttribute('cy', spec.circle[1]);
      circle.setAttribute('r', spec.circle[2]);
      svg.appendChild(circle);
    }
    return svg;
  }

  function mark() {
    var node = el('span', 'logo mark garment-mark');
    node.setAttribute('aria-hidden', 'true');
    return node;
  }

  function svgBox(key) {
    var box = el('div', 'garment-art');
    box.setAttribute('data-garment', key);
    box.setAttribute('aria-hidden', 'true');
    box.appendChild(drawArt(key));
    box.appendChild(mark());
    return box;
  }

  function media(p, opts) {
    opts = opts || {};
    var key = artKey(p);
    var src = p.images[0];
    if (!src) return svgBox(key);
    if (src.indexOf('assets/') === 0 && src.indexOf('?') === -1) src = src + '?v=' + ASSET;
    var box = el('div', 'garment-art');
    box.setAttribute('data-garment', key);
    var img = document.createElement('img');
    img.className = 'shop-photo';
    img.src = src;
    img.width = 1000;
    img.height = 1000;
    img.decoding = 'async';
    img.alt = '';
    if (opts.named) {
      img.alt = p.name;
      if (p.nameEn && p.nameEn !== p.name) {
        img.setAttribute('data-nl-alt', p.name);
        img.setAttribute('data-en-alt', p.nameEn);
        if (isEn()) img.alt = p.nameEn;
      }
    }
    if (opts.eager) {
      img.decoding = 'sync';
    } else {
      img.loading = 'lazy';
      img.decoding = 'async';
    }
    img.addEventListener('error', function () {
      box.replaceWith(svgBox(key));
    });
    box.appendChild(img);
    return box;
  }

  function soon() {
    var node = el('span', 'soon');
    t(node, 'Binnenkort', 'Coming soon');
    return node;
  }

  function flags() {
    var row = el('div', 'shop-flags');
    row.appendChild(soon());
    return row;
  }

  function fillChip(li, value) {
    if (value === 'Eén maat' || value === 'One size') {
      t(li, 'Eén maat', 'One size');
      return;
    }
    if (value === 'Zwart') {
      t(li, 'Zwart', 'Black');
      return;
    }
    if (value === 'Wit') {
      t(li, 'Wit', 'White');
      return;
    }
    li.textContent = value;
  }

  function buildCard(p, eager) {
    var link = el('a', 'garment-card shop-card');
    link.href = '#' + p.slug;
    link.appendChild(media(p, eager));
    var meta = el('div', 'garment-meta');
    var copy = el('div', 'shop-card-copy');
    var col = el('p', 'shop-collection');
    col.textContent = collectionName(p);
    var heading = el('h3');
    t(heading, p.name, p.nameEn);
    copy.appendChild(col);
    copy.appendChild(heading);
    meta.appendChild(copy);
    meta.appendChild(flags());
    link.appendChild(meta);
    return link;
  }

  function chips(parent, items, nl, en) {
    if (!items.length) return;
    var label = el('h3', 'shop-label');
    t(label, nl, en);
    var list = el('ul', 'chip-list shop-chips');
    list.setAttribute('data-nl-label', nl);
    list.setAttribute('data-en-label', en);
    list.setAttribute('aria-label', isEn() ? en : nl);
    items.forEach(function (item) {
      var li = el('li');
      fillChip(li, item);
      list.appendChild(li);
    });
    parent.appendChild(label);
    parent.appendChild(list);
  }

  function buildDetail(p) {
    var body = document.getElementById('shop-detail-body');
    var mediaCol = el('div', 'shop-detail-media');
    mediaCol.appendChild(media(p, { named: true, eager: true }));
    var copy = el('div', 'shop-copy');
    var eye = el('p', 'eyebrow');
    eye.textContent = collectionName(p);
    var heading = el('h2');
    t(heading, p.name, p.nameEn);
    copy.appendChild(eye);
    copy.appendChild(heading);
    copy.appendChild(flags());
    if (p.description || p.descriptionEn) {
      var desc = el('p', 'prose');
      t(desc, p.description, p.descriptionEn);
      copy.appendChild(desc);
    }
    chips(copy, p.sizes, 'Maten', 'Sizes');
    chips(copy, p.colors, 'Kleuren', 'Colours');
    var actions = el('div', 'actions');
    var ig = el('a', 'btn btn-primary');
    ig.href = IG;
    ig.rel = 'noopener noreferrer';
    var igLabel = el('span');
    t(igLabel, 'Volg de drop op Instagram', 'Follow the drop on Instagram');
    ig.appendChild(igLabel);
    var apply = el('a', 'btn btn-ghost');
    apply.href = 'apply.html';
    apply.textContent = 'Apply Now';
    actions.appendChild(ig);
    actions.appendChild(apply);
    copy.appendChild(actions);
    body.replaceChildren(mediaCol, copy);
  }

  function currentFilter() {
    var token = hashToken();
    if (token === 'apparel' || token === 'pulse') return token;
    return 'all';
  }

  function visible() {
    var filter = currentFilter();
    if (filter === 'all') return products.slice();
    return products.filter(function (p) { return p.collection === filter; });
  }

  function paintLive(count) {
    var live = document.getElementById('shop-live');
    if (!live) return;
    var nl = count === 1 ? '1 product' : count + ' producten';
    var en = count === 1 ? '1 product' : count + ' products';
    live.textContent = isEn() ? en : nl;
  }

  function titles() {
    var baseNl = (document.body && document.body.dataset.titleNl) || 'THP Apparel, Project THP';
    var baseEn = (document.body && document.body.dataset.titleEn) || baseNl;
    if (!openSlug) {
      document.title = isEn() ? baseEn : baseNl;
      return;
    }
    var match = products.filter(function (p) { return p.slug === openSlug; })[0];
    if (match) document.title = nameOf(match) + ', ' + (isEn() ? baseEn : baseNl);
  }

  function showGrid() {
    openSlug = '';
    document.getElementById('shop-detail').hidden = true;
    document.getElementById('shop').hidden = false;
    var filter = currentFilter();
    document.querySelectorAll('.shop-filter').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-filter') === filter ? 'true' : 'false');
    });
    var items = visible();
    var grid = document.getElementById('shop-grid');
    var cards = items.map(function (p) { return buildCard(p, {}); });
    var existing = grid.querySelector('.shop-photo');
    var nextImg = cards[0] && cards[0].querySelector('.shop-photo');
    if (existing && nextImg && existing.getAttribute('src') === nextImg.getAttribute('src')) {
      var art = existing.closest('.garment-art');
      var slot = nextImg.closest('.garment-art');
      if (art && slot) slot.replaceWith(art);
    }
    grid.replaceChildren.apply(grid, cards);
    document.getElementById('shop-empty').hidden = items.length !== 0;
    paintLive(items.length);
    titles();
  }

  function showDetail(p) {
    openSlug = p.slug;
    document.getElementById('shop').hidden = true;
    document.getElementById('shop-detail').hidden = false;
    buildDetail(p);
    titles();
    scrollToId('shop-detail');
  }

  function focusFilter() {
    var btn = document.querySelector('.shop-filter[data-filter="' + currentFilter() + '"]');
    if (btn) btn.focus();
  }

  function scrollToId(id) {
    function go() {
      var node = document.getElementById(id);
      if (!node) return;
      node.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    go();
    requestAnimationFrame(go);
  }

  function route(fromUser) {
    var token = hashToken();
    if (token === 'collectie' || token === 'inhoud') {
      showGrid();
      return;
    }
    if (!token || token === 'all' || token === 'shop' || token === 'apparel' || token === 'pulse') {
      showGrid();
      if (token === 'all' || token === 'apparel' || (fromUser && token === 'shop')) scrollToId('shop');
      if (fromUser && (token === 'all' || token === 'apparel')) focusFilter();
      return;
    }
    var match = products.filter(function (p) { return p.slug === token; })[0];
    if (!match) {
      history.replaceState(null, '', 'apparel.html#shop');
      showGrid();
      scrollToId('shop');
      return;
    }
    showDetail(match);
    if (fromUser) {
      var back = document.getElementById('shop-back');
      if (back) back.focus({ preventScroll: true });
    }
  }

  function showFatal() {
    var grid = document.getElementById('shop-grid');
    grid.replaceChildren();
    document.getElementById('shop-empty').hidden = true;
    document.getElementById('shop-error').hidden = false;
    document.getElementById('shop').style.minHeight = '0';
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.shop-filter').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var filter = btn.getAttribute('data-filter') || 'all';
        var next = filter === 'all' ? 'shop' : filter;
        if (hashToken() !== next) history.pushState(null, '', 'apparel.html#' + next);
        route(false);
        scrollToId('shop');
        focusFilter();
      });
    });
    document.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('a') : null;
      if (!link || !products.length) return;
      var href = link.getAttribute('href') || '';
      if (href.charAt(0) !== '#') return;
      var hash = href.slice(1);
      if (!/^[a-z0-9-]{1,60}$/.test(hash)) return;
      if (hash === 'shop' || hash === 'all' || hash === 'apparel' || hash === 'pulse' || hash === 'collectie' || hash === 'inhoud') return;
      e.preventDefault();
      if (hashToken() !== hash) history.pushState(null, '', 'apparel.html#' + hash);
      route(true);
    });
    window.addEventListener('hashchange', function () {
      if (products.length) route(true);
    });
    window.addEventListener('popstate', function () {
      if (products.length) route(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !openSlug) return;
      var nav = document.getElementById('site-nav');
      if (nav && nav.classList.contains('is-open')) return;
      location.hash = 'shop';
    }, true);
    document.addEventListener('thp-lang', function () {
      titles();
      if (!openSlug) paintLive(visible().length);
    });
    var remote = loadRemote();
    var local = loadLocal();
    remote.then(function (rows) {
      products = rows;
      route(false);
    }).catch(function () {
      return local.then(function (rows) {
        if (!rows.length) throw new Error('empty');
        products = rows;
        route(false);
      });
    }).catch(function () {
      showFatal();
    });
  });
})();
