(function () {
  'use strict';

  var now = Date.now();
  var CALENDAR = 'https://www.chucktownstartups.com/events';

  // Nav: border on scroll, mobile toggle
  var nav = document.getElementById('nav');
  var links = document.getElementById('nav-links');
  var toggle = document.getElementById('nav-toggle');
  function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toggle.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  links.addEventListener('click', function (e) {
    if (e.target.closest('a')) {
      links.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  // Events: hide dated cards once they have ended, so the page never shows stale events
  function ended(el) {
    var end = el.getAttribute('data-end');
    return end && new Date(end).getTime() < now;
  }
  Array.prototype.forEach.call(document.querySelectorAll('.event[data-end]'), function (card) {
    if (ended(card)) card.hidden = true;
  });

  // Hero banner: fall back to a generic calendar card when the featured event has passed
  var nextUp = document.getElementById('next-up');
  if (nextUp && ended(nextUp)) {
    document.getElementById('nu-label').textContent = 'Ecosystem calendar';
    document.getElementById('nu-title').textContent = "What's on";
    document.getElementById('nu-meta').textContent = 'Pitch nights, workshops and meetups across the Charleston metro.';
    var cta = document.getElementById('nu-cta');
    cta.href = CALENDAR;
    cta.firstChild.textContent = 'See the calendar ';
    document.getElementById('nu-alt').hidden = true;
    document.getElementById('nu-side').innerHTML = '<span>CHS</span><b></b><span>SC</span>';
  }

  // Reveal on scroll, staggered within each group of siblings
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    Array.prototype.forEach.call(reveals, function (el) {
      var siblings = Array.prototype.filter.call(el.parentNode.children, function (c) {
        return c.classList.contains('reveal') && !c.hidden;
      });
      el.style.setProperty('--d', (Math.min(siblings.indexOf(el), 6) * 0.07) + 's');
      io.observe(el);
    });
  } else {
    Array.prototype.forEach.call(reveals, function (el) { el.classList.add('in'); });
  }

  // Hero: bars drift against the pointer, a small parallax on the logo composition
  var art = document.getElementById('hero-art');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (art && fine && !still) {
    var bars = art.querySelectorAll('.bar');
    art.addEventListener('pointermove', function (e) {
      var r = art.getBoundingClientRect();
      var y = (e.clientY - r.top) / r.height - 0.5;
      Array.prototype.forEach.call(bars, function (bar, i) {
        bar.style.transform = 'translateY(' + (y * (i - 1) * 18 - Math.abs(y) * 6).toFixed(1) + 'px)';
      });
    });
    art.addEventListener('pointerleave', function () {
      Array.prototype.forEach.call(bars, function (bar) { bar.style.transform = ''; });
    });
  }

  document.getElementById('year').textContent = new Date().getFullYear();
})();
