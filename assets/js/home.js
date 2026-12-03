(function () {
  'use strict';
  var CT = window.CT;

  CT.events.load().then(function (ev) {
    // Three cards: recurring first, then the next dated events
    var list = document.getElementById('event-list');
    var cards = ev.recurring.slice(0, 1).concat(ev.upcoming).slice(0, 3);
    if (cards.length) { list.innerHTML = cards.map(function (e) { return CT.events.card(e, false); }).join(''); CT.reveal(list); }

    // Hero banner: the featured upcoming event, else the next one, else a generic calendar card
    var e = ev.upcoming.filter(function (x) { return x.featured; })[0] || ev.upcoming[0];
    var $ = function (id) { return document.getElementById(id); };
    if (e) {
      var d = CT.events.dateBlock(e);
      $('nu-title').textContent = e.short || e.title;
      $('nu-meta').innerHTML = (e.blurb ? CT.esc(e.blurb) + '<br>' : '') + CT.esc(startLabel(e)) + ' \u00b7 ' + CT.esc(e.venue || '');
      $('nu-cta').href = e.url || 'events.html';
      $('nu-cta').firstChild.textContent = (e.cta || 'Details') + ' ';
      if (e.alt) { $('nu-alt').href = e.alt.url; $('nu-alt').textContent = e.alt.label; } else { $('nu-alt').hidden = true; }
      $('nu-side').innerHTML = '<span>' + CT.esc(d[0]) + '</span><b></b><span>' + CT.esc(d[1]) + '</span>';
    } else {
      $('nu-label').textContent = 'Ecosystem calendar';
      $('nu-title').textContent = "What's on";
      $('nu-meta').textContent = 'Pitch nights, workshops and meetups across the Charleston metro.';
      $('nu-cta').href = 'events.html';
      $('nu-cta').firstChild.textContent = 'See the calendar ';
      $('nu-alt').hidden = true;
      $('nu-side').innerHTML = '<span>CHS</span><b></b><span>SC</span>';
    }
  }).catch(function () { /* static fallback markup stays in place */ });

  function startLabel(e) {
    return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: CT.tz }).format(new Date(e.start));
  }

  // Hero: bars drift against the pointer
  var art = document.getElementById('hero-art');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (art && fine && !still) {
    var bars = art.querySelectorAll('.bar');
    art.addEventListener('pointermove', function (ev) {
      var r = art.getBoundingClientRect();
      var y = (ev.clientY - r.top) / r.height - 0.5;
      Array.prototype.forEach.call(bars, function (bar, i) {
        bar.style.transform = 'translateY(' + (y * (i - 1) * 18 - Math.abs(y) * 6).toFixed(1) + 'px)';
      });
    });
    art.addEventListener('pointerleave', function () {
      Array.prototype.forEach.call(bars, function (bar) { bar.style.transform = ''; });
    });
  }
})();
