/* Shared across every page: config, header and footer, nav, data helpers, event rendering. */
(function () {
  'use strict';
  var CT = window.CT = {};

  // The only links that still depend on the old Wild Apricot site. Change them here when the new backend is live.
  CT.links = {
    join: 'https://www.chucktownstartups.com/join-us',
    subscribe: 'https://www.chucktownstartups.com/Subscribe',
    login: 'https://www.chucktownstartups.com/Sys/Login'
  };
  CT.tz = 'America/New_York';

  CT.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  CT.json = function (name) {
    return fetch('data/' + name + '.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(name + ' ' + r.status);
      return r.json();
    });
  };
  CT.host = function (u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };

  /* ---------- Header and footer ---------- */
  var page = document.body.getAttribute('data-page') || '';
  function nav(href, label, key) {
    return '<a href="' + href + '"' + (key === page ? ' aria-current="page"' : '') + '>' + label + '</a>';
  }
  var header = document.getElementById('site-header');
  if (header) {
    header.className = 'nav';
    header.innerHTML =
      '<div class="wrap nav-in">' +
      '<a class="brand" href="index.html" aria-label="Chucktown Startups, home"><img src="assets/img/logo.png" alt="Chucktown Startups" width="380" height="280"></a>' +
      '<nav class="nav-links" id="nav-links" aria-label="Primary">' +
      nav('events.html', 'Events', 'events') + nav('directory.html', 'Directory', 'directory') +
      nav('index.html#programs', 'Programs', 'programs') + nav('archive.html', 'Archive', 'archive') + nav('about.html', 'About', 'about') +
      '<a class="btn btn-ink btn-sm" data-link="join" href="' + CT.links.join + '">List your startup <span aria-hidden="true">&rarr;</span></a>' +
      '</nav>' +
      '<button class="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="nav-links" aria-label="Menu"><span></span><span></span></button>' +
      '</div>';
  }
  var footer = document.getElementById('site-footer');
  if (footer) {
    footer.className = 'footer';
    footer.innerHTML =
      '<div class="wrap footer-grid">' +
      '<div class="footer-brand"><img src="assets/img/logo.png" alt="Chucktown Startups" width="380" height="280" loading="lazy">' +
      '<p>Supporting and strengthening the entrepreneurial ecosystem in the Charleston, SC metro region.</p></div>' +
      '<div><h4>Community</h4><a href="events.html">Events</a><a href="directory.html">Startup directory</a><a href="index.html#programs">Programs</a><a data-link="join" href="' + CT.links.join + '">List your startup</a><a data-link="login" href="' + CT.links.login + '">Update your profile</a></div>' +
      '<div><h4>Media</h4><a data-link="subscribe" href="' + CT.links.subscribe + '">Newsletter</a><a href="https://www.buzzsprout.com/2512710">Podcast</a><a href="archive.html">Session archive</a><a href="https://www.youtube.com/playlist?list=PLzraKNZFu_kGPbQvLzSg2-Fcx5M3_w3iE">YouTube</a></div>' +
      '<div><h4>Connect</h4><a href="mailto:toby@chucktownstartups.com">toby@chucktownstartups.com</a><a href="https://www.linkedin.com/company/chucktown-startups/">LinkedIn</a><a href="https://www.instagram.com/chucktownstartups/">Instagram</a><a href="https://www.facebook.com/ChucktownStartups">Facebook</a></div>' +
      '</div>' +
      '<div class="wrap footer-base"><p>&copy; ' + new Date().getFullYear() + ' Chucktown Startups. A 501(c)(3) non-profit organization. Charleston, SC 29403.</p>' +
      '<p><a href="about.html">About</a><a href="terms.html">Terms of use and investment disclaimer</a></p></div>';
  }
  // Any element with data-link picks up its URL from CT.links, so pages never hardcode the old site.
  Array.prototype.forEach.call(document.querySelectorAll('[data-link]'), function (a) {
    var u = CT.links[a.getAttribute('data-link')];
    if (u) a.href = u;
  });

  /* ---------- Nav behavior ---------- */
  var links = document.getElementById('nav-links');
  var toggle = document.getElementById('nav-toggle');
  if (header && links && toggle) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  CT.reveal = function (root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('.reveal:not(.in)'), function (el) {
      if (!io) { el.classList.add('in'); return; }
      var sib = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('reveal'); });
      el.style.setProperty('--d', (Math.min(sib.indexOf(el), 6) * 0.07) + 's');
      io.observe(el);
    });
  };
  CT.reveal();

  /* ---------- Events ---------- */
  function part(d, opts) {
    opts.timeZone = CT.tz;
    return new Intl.DateTimeFormat('en-US', opts).format(d);
  }
  function clock(d) { return part(d, { hour: 'numeric', minute: '2-digit' }); }
  CT.events = {
    load: function () {
      return CT.json('events').then(function (list) {
        var now = Date.now();
        var dated = list.filter(function (e) { return e.start && new Date(e.end || e.start).getTime() > now; })
          .sort(function (a, b) { return new Date(a.start) - new Date(b.start); });
        return { recurring: list.filter(function (e) { return e.recurring; }), upcoming: dated };
      });
    },
    when: function (e) {
      if (e.recurring) return e.time || '';
      var s = new Date(e.start);
      return part(s, { weekday: 'short' }) + ' · ' + clock(s).replace(/ [AP]M$/, '') + ' to ' + clock(new Date(e.end || e.start));
    },
    dateBlock: function (e) {
      if (e.recurring) return e.recurring;
      var s = new Date(e.start);
      return [part(s, { month: 'short' }), part(s, { day: '2-digit' })];
    },
    ics: function (e) {
      var z = function (iso) { return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
      var t = function (s) { return String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'); };
      var body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Chucktown Startups//Events//EN', 'BEGIN:VEVENT',
        'UID:' + e.id + '@chucktownstartups.com', 'DTSTAMP:' + z(new Date().toISOString()), 'DTSTART:' + z(e.start), 'DTEND:' + z(e.end || e.start),
        'SUMMARY:' + t(e.title), 'LOCATION:' + t([e.venue, e.address].filter(Boolean).join(', ')),
        'DESCRIPTION:' + t(e.desc + (e.url ? '\n' + e.url : '')), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(body);
    },
    card: function (e, full) {
      var d = CT.events.dateBlock(e), x = CT.esc;
      var place = full ? [e.venue, e.address].filter(Boolean).join(', ') : [e.venue, (e.address || '').split(',')[0]].filter(Boolean).join(', ');
      var actions = '';
      if (e.url) actions += '<a class="event-link' + (full ? '' : ' cover') + '" href="' + x(e.url) + '">' + x(e.cta || 'Details') + ' <span aria-hidden="true">&rarr;</span></a>';
      if (full && e.start) actions += '<a class="event-ics" href="' + CT.events.ics(e) + '" download="' + x(e.id) + '.ics">Add to calendar</a>';
      if (full && e.alt) actions += '<a class="event-ics" href="' + x(e.alt.url) + '">' + x(e.alt.label) + '</a>';
      if (!e.url && !full) actions += '<a class="event-link cover" href="events.html">Details <span aria-hidden="true">&rarr;</span></a>';
      return '<article class="event reveal' + (full ? ' event-wide' : '') + '" style="--accent:var(--' + x(e.accent || 'sky') + ')">' +
        '<div class="event-date"><span class="display">' + x(d[0]) + '</span><b class="display">' + x(d[1]) + '</b></div>' +
        '<div class="event-body"><p class="tag">' + x(e.tag || 'Event') + '</p><h3>' + x(e.title) + '</h3>' +
        '<p class="event-meta">' + x(CT.events.when(e)) + '<br>' + x(place) + '</p>' +
        '<p class="event-desc">' + x(e.desc) + '</p></div>' +
        (actions ? '<div class="event-actions">' + actions + '</div>' : '') + '</article>';
    }
  };
})();
