/*! ZeroIDE site counter: no cookies, no identifiers, no fingerprint. */
(function () {
  'use strict';
  var script = document.currentScript;
  var endpoint = script && script.getAttribute('data-endpoint');
  var nav = navigator;
  // Nothing is sent when the visitor asked not to be tracked, from automated browsers, or from a page opened from disk.
  if (!endpoint || nav.doNotTrack === '1' || window.doNotTrack === '1' || nav.globalPrivacyControl || nav.webdriver || !/^https?:$/.test(location.protocol)) return;

  function send(payload) {
    var body = JSON.stringify(payload);
    // A plain-text body keeps it a "simple" request without a preflight; credentials are off, so no cookie ever travels.
    try {
      fetch(endpoint, { method: 'POST', body: body, keepalive: true, credentials: 'omit', mode: 'cors' }).catch(function () {});
      return;
    } catch (e) { /* an old browser: fall through */ }
    try { nav.sendBeacon(endpoint, body); } catch (e) { /* no way to send: the visit is simply not counted */ }
  }

  /** Number of the Monday-to-Sunday week a date falls into, for comparing two dates. */
  function weekOf(day) {
    return Math.floor((Date.parse(day + 'T00:00:00Z') / 864e5 + 3) / 7);
  }

  // The only thing kept in the browser is the date of the last visit. It never leaves the browser:
  // it becomes four yes/no answers (first view today, this week, this month, ever), and that is how
  // unique visitors are counted without telling one visitor from another.
  var today = new Date().toISOString().slice(0, 10);
  var last = null;
  try {
    last = localStorage.getItem('zs') || '';
    localStorage.setItem('zs', today);
  } catch (e) { /* storage is blocked: the view is counted, the visitor is not */ }
  var known = last !== null;
  var dated = known && /^\d{4}-\d\d-\d\d$/.test(last);

  var zone = '', from = '', mark = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* stays unknown */ }
  try { from = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { /* stays a direct visit */ }
  try { mark = (new URLSearchParams(location.search).get('utm_source') || '').slice(0, 32); } catch (e) { /* no mark */ }
  var width = Math.min(window.innerWidth || 0, screen.width || 0) || screen.width || 0;

  send({
    t: 'view',
    p: location.pathname,                 // the path only: no query string, no hash
    r: from,                              // the host of the page the visitor came from, never its full address
    s: mark,                              // ?utm_source=..., when the link carried one
    l: (nav.language || '').slice(0, 2),
    tz: zone,                             // the time zone stands in for a country, so the IP address is not needed
    dev: !width ? '' : width < 600 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop',
    d: known && last !== today,
    w: known && (!dated || weekOf(last) !== weekOf(today)),
    m: known && (!dated || last.slice(0, 7) !== today.slice(0, 7)),
    f: known && !last
  });

  // Clicks: mark an element with data-zs="download" (and, if useful, data-zs-label="hero").
  document.addEventListener('click', function (event) {
    var el = event.target && event.target.closest ? event.target.closest('[data-zs]') : null;
    if (el) send({ t: 'click', n: el.getAttribute('data-zs'), l: el.getAttribute('data-zs-label') || '' });
  }, true);
})();
