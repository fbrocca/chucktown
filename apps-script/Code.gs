/**
 * Chucktown Startups: Google Sheet backend.
 *
 * Lives inside the "Chucktown Startups Directory" spreadsheet (Extensions > Apps Script).
 * Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone.
 *
 * GET  ?t=companies|events|sessions|logos  returns public JSON for the website.
 * POST {type: join|edit|subscribe}   appends a row for an admin to review.
 *
 * Nothing here ever returns the Email, Notes or Submitted columns.
 * The Logo column holds either a path to a file on the website or an uploaded image as text. Clear the cell to remove a logo.
 */

var VERSION = '2026-12-06c';     // bump on every change, so ?t=version shows what is deployed
var TZ = 'America/New_York';
var MAX_PENDING = 300;          // stop accepting submissions if the review queue is flooded
var NOTIFY = true;              // email the script owner when a profile is submitted

// Works both inside the sheet (bound script) and as a standalone project at script.google.com.
var SHEET_ID = '1QlVse-93jKHv8c7Qj6YO4F40IIBT14gp9x7OeHF78ng';
function book_() { return SpreadsheetApp.getActive() || SpreadsheetApp.openById(SHEET_ID); }

function doGet(e) {
  var t = (e && e.parameter && e.parameter.t) || 'companies';
  // Which code is live, and how many people get notification emails (a count only, never the addresses).
  if (t === 'version') return json_({ version: VERSION, notify: recipients_().split(',').length });
  var readers = { companies: companies_, events: events_, sessions: sessions_, logos: logos_ };
  if (!readers[t]) return json_({ error: 'unknown table' });
  return json_(readers[t]());
}

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents || '{}');
    if (d.website_url) return json_({ ok: true });            // honeypot: bots fill it, people never see it
    if (d.type === 'subscribe') return json_(subscribe_(d));
    if (d.type === 'join' || d.type === 'edit') return json_(submit_(d));
    return json_({ ok: false, error: 'Unknown request.' });
  } catch (err) {
    return json_({ ok: false, error: 'Something went wrong. Please try again.' });
  }
}

/* ---------- reads ---------- */

function rows_(name) {
  var v = book_().getSheetByName(name).getDataRange().getValues();
  var head = v.shift().map(function (h) { return String(h).trim(); });
  return v.filter(function (r) { return r.join('') !== ''; }).map(function (r) {
    var o = {};
    head.forEach(function (h, i) { o[h] = r[i]; });
    return o;
  });
}
function s_(v) { return v === null || v === undefined ? '' : String(v).trim(); }
function yes_(v) { return /^(yes|true|y)$/i.test(s_(v)); }
function put_(o, k, v) { if (v !== '' && v !== null && v !== undefined && v !== false) o[k] = v; }

function companies_() {
  return rows_('Companies').filter(function (r) { return s_(r.Status).toLowerCase() === 'approved' && s_(r.Company); }).map(function (r) {
    var o = { id: Number(r.ID) || 0, name: s_(r.Company) };
    put_(o, 'contact', s_(r.Contact)); put_(o, 'city', s_(r.City));
    put_(o, 'website', s_(r.Website)); put_(o, 'linkedin', s_(r.LinkedIn)); put_(o, 'instagram', s_(r.Instagram));
    put_(o, 'facebook', s_(r.Facebook)); put_(o, 'tiktok', s_(r.TikTok)); put_(o, 'x', s_(r.X));
    put_(o, 'services', s_(r.Services)); put_(o, 'affiliations', s_(r.Affiliations));
    put_(o, 'employees', parseInt(r.Employees, 10) || ''); put_(o, 'founded', parseInt(r.Founded, 10) || '');
    put_(o, 'stage', s_(r.Stage)); put_(o, 'raising', yes_(r.Raising));
    // Logo cell: a file path on the website, or an image uploaded through the form (served by ?t=logos).
    var logo = s_(r.Logo);
    o.logo = LOGO_PATH.test(logo) ? logo : LOGO_DATA.test(logo) ? 'sheet' : '';   // always present, so the site knows an empty cell means no logo
    return o;
  });
}

var LOGO_PATH = /^assets\/logos\/[A-Za-z0-9._-]+$/;
var LOGO_DATA = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/;
function logos_() {
  return rows_('Companies').filter(function (r) { return s_(r.Status).toLowerCase() === 'approved' && LOGO_DATA.test(s_(r.Logo)); })
    .map(function (r) { return { id: Number(r.ID) || 0, logo: s_(r.Logo) }; });
}

function iso_(v) {
  if (!v) return '';
  var d = v instanceof Date ? v : Utilities.parseDate(s_(v).replace('T', ' ').slice(0, 16), TZ, 'yyyy-MM-dd HH:mm');
  return Utilities.formatDate(d, TZ, "yyyy-MM-dd'T'HH:mm:ssXXX");
}
function events_() {
  var accents = ['sky', 'sun', 'coral'];
  return rows_('Events').filter(function (r) { return s_(r.Title) && !/^no$/i.test(s_(r.Show)); }).map(function (r, i) {
    var o = { id: s_(r.ID) || 'event-' + i, title: s_(r.Title), accent: accents[i % 3] };
    put_(o, 'tag', s_(r.Tag)); put_(o, 'start', iso_(r.Start)); put_(o, 'end', iso_(r.End));
    var rep = s_(r.Repeats);
    if (rep) { var k = rep.indexOf(' '); o.recurring = k > 0 ? [rep.slice(0, k), rep.slice(k + 1)] : ['Every', rep]; }
    put_(o, 'time', s_(r['Repeat time'])); put_(o, 'venue', s_(r.Venue)); put_(o, 'address', s_(r.Address));
    put_(o, 'desc', s_(r.Description)); put_(o, 'url', s_(r.Link)); put_(o, 'cta', s_(r.Button));
    put_(o, 'featured', yes_(r.Featured)); put_(o, 'short', s_(r['Short title'])); put_(o, 'blurb', s_(r['Hero line']));
    if (s_(r['Second link'])) o.alt = { label: s_(r['Second link label']) || 'More', url: s_(r['Second link']) };
    return o;
  });
}

function sessions_() {
  return rows_('Sessions').filter(function (r) { return s_(r.Title); }).map(function (r) {
    var d = r.Date instanceof Date ? Utilities.formatDate(r.Date, TZ, 'yyyy-MM-dd') : s_(r.Date).slice(0, 10);
    return { date: d, series: s_(r.Series), title: s_(r.Title), presenter: s_(r.Presenter), url: s_(r.Link) };
  }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
}

/* ---------- writes ---------- */

// Trim, cap length, and strip leading characters a spreadsheet would read as a formula.
function clean_(v, max) { return s_(v).replace(/[\u0000-\u001f]+/g, ' ').replace(/^[=+\-@\s]+/, '').slice(0, max || 200); }
function email_(v) { var m = s_(v).toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m) && m.length < 120 ? m : ''; }
function link_(v) {
  var u = clean_(v, 300);
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  return /^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i.test(u) ? u : '';
}

function submit_(d) {
  var email = email_(d.email), name = clean_(d.name, 120), contact = clean_(d.contact, 120), city = clean_(d.city, 60);
  if (!name || !contact || !city) return { ok: false, error: 'Company, your name and city are required.' };
  if (!email) return { ok: false, error: 'Please enter a valid email address.' };

  var logo = s_(d.logo);
  if (logo.length > 45000 || !LOGO_DATA.test(logo)) logo = '';   // a cell holds 50,000 characters

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sh = book_().getSheetByName('Companies');
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
    var statusCol = head.indexOf('Status');
    if (statusCol >= 0 && sh.getLastRow() > 1) {
      var pending = sh.getRange(2, statusCol + 1, sh.getLastRow() - 1, 1).getValues().filter(function (r) { return /^pending/i.test(r[0]); }).length;
      if (pending >= MAX_PENDING) return { ok: false, error: 'Submissions are paused for a moment. Please try again later.' };
    }
    var year = parseInt(d.founded, 10), team = parseInt(d.employees, 10);
    var edit = d.type === 'edit';
    var rec = {
      'ID': new Date().getTime(), 'Status': edit ? 'Pending edit' : 'Pending',
      'Company': name, 'Contact': contact, 'Email': email, 'City': city,
      'Website': link_(d.website), 'LinkedIn': link_(d.linkedin), 'Instagram': link_(d.instagram),
      'Facebook': link_(d.facebook), 'TikTok': link_(d.tiktok), 'X': link_(d.x),
      'Services': clean_(d.services, 400), 'Affiliations': clean_(d.affiliations, 300),
      'Employees': team >= 0 && team < 100000 ? team : '', 'Founded': year > 1900 && year < 2100 ? year : '',
      'Stage': clean_(d.stage, 30), 'Raising': d.raising === true || yes_(d.raising) ? 'Yes' : 'No',
      'Submitted': new Date(), 'Logo': logo,
      'Notes': edit ? 'Update request for existing listing ' + clean_(d.existing_id, 20) + '. Copy the changes onto that row, then delete this one.' : 'New submission from the website.'
    };
    sh.appendRow(head.map(function (h) { return rec.hasOwnProperty(h) ? rec[h] : ''; }));
  } finally {
    lock.releaseLock();
  }
  if (NOTIFY) {
    try {
      var to = recipients_();
      MailApp.sendEmail(to, (edit ? 'Profile update request: ' : 'New directory submission: ') + name,
        name + ' (' + city + ') submitted by ' + contact + ' <' + email + '>.' + (logo ? ' Logo included.' : '') + '\n\nReview it in the Companies tab and set Status to Approved:\n' + book_().getUrl());
      status_('Sent to ' + to.split(',').length + ' recipient(s)');
    } catch (err) { status_('FAILED: ' + err); }   // best effort: the submission is already saved
  }
  return { ok: true };
}

// The account that deployed the script, plus any addresses listed in the Settings tab
// (row "Notification emails", separated by commas). Addresses stay in the sheet, never in this code.
function recipients_() {
  var to = [email_(Session.getEffectiveUser().getEmail())].filter(String);
  var sh = book_().getSheetByName('Settings');
  if (sh && sh.getLastRow() > 0) {
    sh.getRange(1, 1, sh.getLastRow(), 2).getValues().forEach(function (r) {
      if (/^notification emails?$/i.test(s_(r[0]))) s_(r[1]).split(/[,;\s]+/).forEach(function (a) { a = email_(a); if (a && to.indexOf(a) === -1) to.push(a); });
    });
  }
  return to.join(',');
}

// Record the outcome of the last notification in the Settings tab, so a failure is visible in the sheet.
function status_(text) {
  try {
    var sh = book_().getSheetByName('Settings');
    if (!sh) return;
    var keys = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues().map(function (r) { return s_(r[0]).toLowerCase(); });
    var row = keys.indexOf('last notification') + 1 || sh.getLastRow() + 1;
    sh.getRange(row, 1, 1, 3).setValues([['Last notification', Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm') + '  ' + text, 'Written by the script. Shows whether the last notification email went out.']]);
  } catch (err) { /* never block a submission on this */ }
}

// Run this from the editor (pick testEmail in the toolbar, click Run) to check that email works.
// Google asks for the email permission here if it was never granted.
function testEmail() {
  var to = recipients_();
  MailApp.sendEmail(to, 'Chucktown Startups: test email', 'If you can read this, website notifications work.');
  status_('Test email sent to ' + to.split(',').length + ' recipient(s)');
  Logger.log('Sent to ' + to.split(',').length + ' recipient(s). Emails left today: ' + MailApp.getRemainingDailyQuota());
}

function subscribe_(d) {
  var email = email_(d.email);
  if (!email) return { ok: false, error: 'Please enter a valid email address.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sh = book_().getSheetByName('Subscribers');
    var last = sh.getLastRow();
    if (last > 5000) return { ok: false, error: 'Please try again later.' };
    var have = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0]).toLowerCase(); }) : [];
    if (have.indexOf(email) === -1) sh.appendRow([email, new Date(), clean_(d.source, 40) || 'website']);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
