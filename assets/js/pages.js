/* Events page and archive page. Each block runs only when its mount points exist. */
(function () {
  'use strict';
  var CT = window.CT, x = CT.esc;
  var $ = function (id) { return document.getElementById(id); };

  if ($('upcoming')) {
    CT.events.load().then(function (ev) {
      $('upcoming').innerHTML = ev.upcoming.length
        ? ev.upcoming.map(function (e) { return CT.events.card(e, true); }).join('')
        : '<p class="events-empty">Nothing dated on the calendar right now. New events are announced in the Chucktown Rundown.</p>';
      $('recurring').innerHTML = ev.recurring.map(function (e) { return CT.events.card(e, true); }).join('');
      CT.reveal();
    }).catch(function () { $('upcoming').innerHTML = '<p class="events-empty">Events could not load. Refresh to try again.</p>'; });
  }

  if ($('sessions')) {
    var series = new URLSearchParams(location.search).get('series') || '';
    var fmt = function (iso, opts) { opts.timeZone = 'UTC'; return new Intl.DateTimeFormat('en-US', opts).format(new Date(iso + 'T12:00:00Z')); };
    CT.json('sessions').then(function (list) {
      var names = [];
      list.forEach(function (s) { if (names.indexOf(s.series) === -1) names.push(s.series); });
      function draw() {
        $('series').innerHTML = '<button data-s="" aria-pressed="' + (series === '') + '">All <small>' + list.length + '</small></button>' + names.map(function (n) {
          return '<button data-s="' + x(n) + '" aria-pressed="' + (series === n) + '">' + x(n) + ' <small>' + list.filter(function (s) { return s.series === n; }).length + '</small></button>';
        }).join('');
        $('sessions').innerHTML = list.filter(function (s) { return !series || s.series === series; }).map(function (s) {
          return '<li><a href="' + x(s.url) + '" target="_blank" rel="noopener"><time datetime="' + s.date + '">' + fmt(s.date, { month: 'short', day: 'numeric' }) + '<small>' + fmt(s.date, { year: 'numeric' }) + '</small></time>' +
            '<span class="a-title"><small>' + x(s.series) + '</small>' + x(s.title) + '</span><span class="a-who">' + x(s.presenter) + '</span><span class="a-go">Watch &rarr;</span></a></li>';
        }).join('');
      }
      $('series').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { series = b.dataset.s; draw(); } });
      draw();
    }).catch(function () { $('sessions').innerHTML = '<li class="events-empty">Sessions could not load. Refresh to try again.</li>'; });
    CT.json('newsletters').then(function (list) {
      $('issues').innerHTML = list.map(function (n) {
        return '<a href="' + x(n.url) + '" target="_blank" rel="noopener"><span>' + x(n.title.replace(/ \d+, /, ' ')) + '</span><em>Read on LinkedIn &nearr;</em></a>';
      }).join('');
    }).catch(function () {});
  }
})();
