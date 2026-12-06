(function () {
  'use strict';
  var CT = window.CT, x = CT.esc;
  var PAGE = 48;
  var STAGES = ['Idea', 'Pre-seed', 'Seed', 'Early stage', 'Growth', 'Mature', 'Exit'];
  var COLORS = ['coral', 'sky', 'sun'];
  var $ = function (id) { return document.getElementById(id); };
  var all = [], view = [], shown = PAGE;
  var params = new URLSearchParams(location.search);
  var state = { q: params.get('q') || '', city: params.get('city') || '', stage: params.get('stage') || '', raising: params.get('raising') === '1', sort: params.get('sort') || 'az' };

  function initials(name) {
    var w = name.replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/);
    return ((w[0] || '?').charAt(0) + (w[1] ? w[1].charAt(0) : '')).toUpperCase();
  }
  // Logo tile. Falls back to coloured initials when there is no logo or the image fails.
  var sheetLogos = {};
  function logoSrc(c) { return c.logo === 'sheet' ? sheetLogos[c.id] : c.logo; }
  function tile(c) {
    var src = logoSrc(c), bg = 'background:var(--' + COLORS[c.id % 3] + ')';
    if (!src) return '<span class="co-tile" data-tile="' + c.id + '" style="' + bg + '">' + x(initials(c.name)) + '</span>';
    return '<span class="co-tile has-logo" data-tile="' + c.id + '" data-i="' + x(initials(c.name)) + '" data-bg="' + bg + '"><img src="' + x(src) + '" alt="" loading="lazy" decoding="async"></span>';
  }
  document.addEventListener('error', function (e) {
    var t = e.target, p = t && t.parentNode;
    if (!t || t.tagName !== 'IMG' || !p || !p.classList || !p.classList.contains('has-logo')) return;
    p.classList.remove('has-logo'); p.setAttribute('style', p.getAttribute('data-bg')); p.textContent = p.getAttribute('data-i');
  }, true);
  function meta(c) {
    var m = [c.city];
    if (c.founded) m.push('Founded ' + c.founded);
    if (c.employees) m.push(c.employees === 1 ? 'Solo founder' : c.employees + ' people');
    return m.filter(Boolean).join(' · ');
  }
  function card(c) {
    return '<a class="co" href="#c' + c.id + '" data-id="' + c.id + '">' +
      tile(c) +
      '<span class="co-main"><strong>' + x(c.name) + '</strong><em>' + x(meta(c)) + '</em></span>' +
      (c.services ? '<span class="co-desc">' + x(c.services) + '</span>' : '') +
      '<span class="co-tags">' + (c.stage ? '<i>' + x(c.stage) + '</i>' : '') + (c.raising ? '<i class="raise">Open to investment</i>' : '') + '</span></a>';
  }

  function apply() {
    var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    view = all.filter(function (c) {
      if (state.city && c.city !== state.city) return false;
      if (state.stage && c.stage !== state.stage) return false;
      if (state.raising && !c.raising) return false;
      return terms.every(function (t) { return c._s.indexOf(t) !== -1; });
    });
    if (state.sort === 'new') view.sort(function (a, b) { return (b.founded || 0) - (a.founded || 0) || a.name.localeCompare(b.name); });
    else if (state.sort === 'team') view.sort(function (a, b) { return (b.employees || 0) - (a.employees || 0) || a.name.localeCompare(b.name); });
    else view.sort(function (a, b) { return a._n < b._n ? -1 : a._n > b._n ? 1 : 0; });
    shown = PAGE;
    draw();
    var p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.city) p.set('city', state.city);
    if (state.stage) p.set('stage', state.stage);
    if (state.raising) p.set('raising', '1');
    if (state.sort !== 'az') p.set('sort', state.sort);
    var qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }
  function draw() {
    var filtered = view.length !== all.length;
    $('dir-count').innerHTML = view.length
      ? '<b>' + view.length + '</b> ' + (view.length === 1 ? 'company' : 'companies') + (filtered ? ' of ' + all.length + ' <button class="dir-reset" id="reset">Clear filters</button>' : '')
      : 'No companies match. <button class="dir-reset" id="reset">Clear filters</button>';
    $('grid').innerHTML = view.slice(0, shown).map(card).join('');
    $('more').hidden = shown >= view.length;
    $('more').textContent = 'Show ' + Math.min(PAGE, view.length - shown) + ' more';
    Array.prototype.forEach.call(document.querySelectorAll('#stages button'), function (b) {
      var on = b.dataset.raising ? state.raising : (b.dataset.stage || '') === state.stage;
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function row(label, value) { return value ? '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>' : ''; }
  function link(label, u) { return u ? '<a class="btn btn-ghost btn-sm" href="' + x(u) + '" target="_blank" rel="noopener nofollow">' + label + ' <span aria-hidden="true">&nearr;</span></a>' : ''; }
  function open(id) {
    var c = all.filter(function (z) { return String(z.id) === String(id); })[0];
    var d = $('profile');
    if (!c) { if (d.open) d.close(); return; }
    d.innerHTML =
      '<form method="dialog"><button class="p-close" aria-label="Close">&times;</button></form>' +
      '<div class="p-head">' + tile(c) +
      '<div><h2 id="p-name">' + x(c.name) + '</h2><p>' + x(c.city) + ', South Carolina</p></div></div>' +
      '<div class="co-tags">' + (c.stage ? '<i>' + x(c.stage) + '</i>' : '') + (c.raising ? '<i class="raise">Open to investment</i>' : '') + '</div>' +
      (c.services ? '<p class="p-desc">' + x(c.services) + '</p>' : '') +
      '<dl class="p-facts">' + row('Founded', c.founded) + row('Team', c.employees ? (c.employees === 1 ? 'Solo founder' : c.employees + ' people') : '') +
      row('Stage', x(c.stage)) + row('Seeking outside investment', c.raising ? 'Yes' : 'No') + row('Contact', x(c.contact)) + row('Affiliations', x(c.affiliations)) + '</dl>' +
      '<div class="p-links">' + (c.website ? '<a class="btn btn-ink btn-sm" href="' + x(c.website) + '" target="_blank" rel="noopener nofollow">' + x(CT.host(c.website)) + ' <span aria-hidden="true">&nearr;</span></a>' : '') +
      link('LinkedIn', c.linkedin) + link('Instagram', c.instagram) + link('Facebook', c.facebook) + link('TikTok', c.tiktok) + link('X', c.x) + '</div>' +
      '<p class="p-foot">Self submitted and not independently verified. <a href="' + (CT.api ? 'join.html?edit=' + c.id : CT.links.login) + '">Is this your company? Update it.</a></p>';
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }
  function route() { var m = location.hash.match(/^#c(\d+)$/); if (m) open(m[1]); else if ($('profile').open) $('profile').close(); }

  var known = {};
  function load(data) {
    // An older backend script does not send logos at all: keep the ones from the static snapshot in that case.
    data.forEach(function (c) { if (c.logo === undefined) { if (known[c.id]) c.logo = known[c.id]; } else known[c.id] = c.logo; });
    all = data;
    all.forEach(function (c) {
      c._n = c.name.toLowerCase();
      c._s = [c.name, c.contact, c.city, c.services, c.affiliations, c.stage].join(' ').toLowerCase();
    });
    $('dir-total').textContent = all.length;
    var cities = {};
    all.forEach(function (c) { cities[c.city] = (cities[c.city] || 0) + 1; });
    $('city').innerHTML = '<option value="">All cities</option>' + Object.keys(cities).sort(function (a, b) { return cities[b] - cities[a] || a.localeCompare(b); })
      .map(function (k) { return '<option value="' + x(k) + '">' + x(k) + ' (' + cities[k] + ')</option>'; }).join('');
    var counts = {};
    all.forEach(function (c) { counts[c.stage] = (counts[c.stage] || 0) + 1; });
    $('stages').innerHTML = '<button data-stage="">All stages</button>' +
      STAGES.filter(function (s) { return counts[s]; }).map(function (s) { return '<button data-stage="' + s + '">' + s + ' <small>' + counts[s] + '</small></button>'; }).join('') +
      '<button data-raising="1" class="raise">Open to investment <small>' + all.filter(function (c) { return c.raising; }).length + '</small></button>';
    $('q').value = state.q; $('city').value = state.city; $('sort').value = state.sort;
    apply(); route();
  }
  CT.file('companies').then(load).catch(function () {
    if (!CT.api) $('dir-count').textContent = 'The directory could not load. Refresh to try again.';
  }).then(function () {
    return CT.sheet('companies').then(load).catch(function () {});
  }).then(function () {
    // Logos uploaded through the form live in the sheet and arrive in one extra request.
    if (!all.some(function (c) { return c.logo === 'sheet'; })) return;
    return CT.sheet('logos').then(function (list) {
      list.forEach(function (l) { sheetLogos[l.id] = l.logo; });
      all.forEach(function (c) {
        if (c.logo !== 'sheet' || !sheetLogos[c.id]) return;
        Array.prototype.forEach.call(document.querySelectorAll('[data-tile="' + c.id + '"]'), function (el) { el.outerHTML = tile(c); });
      });
    }).catch(function () {});
  });

  var timer;
  $('q').addEventListener('input', function (e) { clearTimeout(timer); timer = setTimeout(function () { state.q = e.target.value.trim(); apply(); }, 90); });
  $('city').addEventListener('change', function (e) { state.city = e.target.value; apply(); });
  $('sort').addEventListener('change', function (e) { state.sort = e.target.value; apply(); });
  $('stages').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.raising) state.raising = !state.raising; else state.stage = b.dataset.stage || '';
    apply();
  });
  $('more').addEventListener('click', function () { shown += PAGE; draw(); });
  document.addEventListener('click', function (e) {
    if (e.target.id === 'reset') {
      state = { q: '', city: '', stage: '', raising: false, sort: state.sort };
      $('q').value = ''; $('city').value = ''; apply();
    }
  });
  window.addEventListener('hashchange', route);
  $('profile').addEventListener('close', function () { if (location.hash) history.replaceState(null, '', location.pathname + location.search); });
  $('profile').addEventListener('click', function (e) { if (e.target === e.currentTarget) e.currentTarget.close(); });
})();
