(function () {
  'use strict';
  var CT = window.CT;
  var $ = function (id) { return document.getElementById(id); };
  var form = $('join-form'), msg = $('join-msg'), btn = $('join-submit');
  var editId = new URLSearchParams(location.search).get('edit');
  var editing = !!editId;

  function say(text, kind) { msg.textContent = text; msg.className = 'form-msg ' + (kind || ''); }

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
    btn.disabled = true; say('Sending…');
    CT.send(data).then(function (r) {
      btn.disabled = false;
      if (!r.ok) return say(r.error || 'Something went wrong. Please try again.', 'err');
      form.hidden = true; $('join-done').hidden = false;
      $('join-done').scrollIntoView({ block: 'center' });
    });
  });
})();
