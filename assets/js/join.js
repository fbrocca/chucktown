(function () {
  'use strict';
  var CT = window.CT;
  var $ = function (id) { return document.getElementById(id); };
  var form = $('join-form'), msg = $('join-msg'), btn = $('join-submit');
  var editId = new URLSearchParams(location.search).get('edit');
  var editing = !!editId;

  function say(text, kind) { msg.textContent = text; msg.className = 'form-msg ' + (kind || ''); }

  /* Logo: shrink in the browser to a small image so it fits in one spreadsheet cell. */
  var logo = '', file = $('logo-file'), preview = $('logo-preview'), clear = $('logo-clear');
  function showLogo(src) {
    preview.className = 'co-tile' + (src ? ' has-logo' : '');
    preview.innerHTML = src ? '<img src="' + CT.esc(src) + '" alt="">' : 'Logo';
  }
  function shrink(img) {
    var sizes = [160, 128, 96, 64], types = ['image/webp', 'image/jpeg'];
    for (var i = 0; i < sizes.length; i++) {
      var k = Math.min(1, sizes[i] / Math.max(img.naturalWidth, img.naturalHeight));
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      var g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      for (var t = 0; t < types.length; t++) {
        var u = c.toDataURL(types[t], 0.86);
        if (u.indexOf('data:' + types[t]) === 0 && u.length <= 40000) return u;
      }
    }
    return '';
  }
  if (file) {
    file.addEventListener('change', function () {
      var f = file.files[0];
      if (!f) return;
      if (f.size > 8e6) { file.value = ''; return say('That logo file is over 8 MB. Please pick a smaller one.', 'err'); }
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        logo = img.naturalWidth ? shrink(img) : '';
        URL.revokeObjectURL(url);
        if (!logo) { file.value = ''; return say('We could not read that image. Try a PNG or JPG.', 'err'); }
        showLogo(logo); clear.hidden = false; say('');
      };
      img.onerror = function () { URL.revokeObjectURL(url); file.value = ''; say('We could not read that image. Try a PNG or JPG.', 'err'); };
      img.src = url;
    });
    clear.addEventListener('click', function () { logo = ''; file.value = ''; showLogo(''); clear.hidden = true; });
  }

  if (!CT.api) {
    // Backend not connected yet: send people to the form that works.
    form.hidden = true;
    $('j-lede').innerHTML = 'Submissions on the new site open shortly. Until then, <a href="' + CT.links.join + '">use the current form</a>.';
    return;
  }

  if (editing) {
    $('j-eyebrow').textContent = 'Update your listing';
    $('j-title').textContent = 'Update your profile';
    $('j-lede').textContent = 'Change anything below and submit. A volunteer reviews the update before it goes live, and may email you to confirm it is you.';
    btn.firstChild.textContent = 'Submit update ';
    $('j-switch').innerHTML = 'Not listed yet? <a href="join.html">Add your company</a>.';
    $('done-text').textContent = 'Your update is in the review queue. It goes live once a volunteer approves it.';
    if (/^\d+$/.test(editId)) {
      CT.json('companies').then(function (list) {
        var c = list.filter(function (z) { return String(z.id) === editId; })[0];
        if (!c) return;
        ['name', 'website', 'city', 'services', 'founded', 'employees', 'stage', 'contact', 'linkedin', 'instagram', 'facebook', 'tiktok', 'x', 'affiliations'].forEach(function (k) {
          if (c[k] != null && form[k]) form[k].value = c[k];
        });
        form.raising.value = c.raising ? 'Yes' : 'No';
        $('j-title').textContent = 'Update ' + c.name;
        if (c.logo && c.logo !== 'sheet') showLogo(c.logo);   // current logo; picking a file replaces it
      }).catch(function () {});
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    Array.prototype.forEach.call(form.querySelectorAll('.bad'), function (el) { el.classList.remove('bad'); });
    var bad = [];
    ['name', 'city', 'contact'].forEach(function (k) { if (!form[k].value.trim()) bad.push(form[k]); });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.value.trim())) bad.push(form.email);
    if (bad.length) {
      bad.forEach(function (el) { el.classList.add('bad'); });
      bad[0].focus();
      return say(bad[0] === form.email && bad.length === 1 ? 'Please enter a valid email address.' : 'Please fill in the highlighted fields.', 'err');
    }
    if (!form.eligible.checked) return say('Please confirm your business is headquartered in the Charleston Metro Region.', 'err');

    var data = { type: editing ? 'edit' : 'join', existing_id: editing ? editId : '' };
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.name === 'eligible') return;
      if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; }
      else data[el.name] = el.value.trim();
    });
    if (logo) data.logo = logo;
    btn.disabled = true; say('Sending…');
    CT.send(data).then(function (r) {
      btn.disabled = false;
      if (!r.ok) return say(r.error || 'Something went wrong. Please try again.', 'err');
      form.hidden = true; $('join-done').hidden = false;
      $('join-done').scrollIntoView({ block: 'center' });
    });
  });
})();
