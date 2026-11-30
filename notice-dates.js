/* Notice Board: shows only the notices whose dates include today.
   Loaded in <head> (not deferred) on index.html and notices.html, so it runs before the
   page is first drawn: the home page strip and the notices are already right on the
   first paint and nothing jumps. build-notices.js writes every notice into the page
   (including ones that start later) plus a <meta name="lss-notices"> list of their dates;
   this works out today's date in Namibia (Africa/Windhoek) and hides the rest.
   Without JavaScript the page shows what was current on the day it was built. */
(function () {
    'use strict';
    var meta = document.querySelector('meta[name="lss-notices"]');
    if (!meta) return;
    var notices;
    try { notices = JSON.parse(meta.getAttribute('content')); } catch (e) { return; }
    if (!notices || !notices.length) return;

    // Today in Namibia as YYYY-MM-DD (UTC+2 all year if the browser has no time zone data)
    var today = '';
    try {
        var parts = {};
        new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Windhoek', year: 'numeric', month: '2-digit', day: '2-digit' })
            .formatToParts(new Date())
            .forEach(function (p) { parts[p.type] = p.value; });
        today = parts.year + '-' + parts.month + '-' + parts.day;
    } catch (e) { /* fall through */ }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) today = new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 10);

    // Demo posters may only appear on this computer, never on the live site
    var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);

    var active = notices.filter(function (n) {
        return (!n.demo || isLocal) && n.from <= today && (!n.until || today <= n.until);
    });
    // The strip shows the first active pinned notice (notices are listed pinned first, newest first)
    var strip = null;
    for (var i = 0; i < active.length; i++) {
        if (active[i].pinned) { strip = active[i]; break; }
    }

    var css = '[data-notice],[data-notice-strip],[data-notice-empty],[data-notice-section]{display:none!important}';
    active.forEach(function (n) { css += '[data-notice="' + n.id + '"]{display:block!important}'; });
    if (strip) css += '[data-notice-strip="' + strip.id + '"]{display:block!important}';
    // Home page: the Notice Board section shows only while a notice is current
    if (active.length) css += '[data-notice-section]{display:block!important}';
    else css += '[data-notice-empty]{display:block!important}';
    // For script.js: the Notices menu item goes to the section only while it shows
    document.documentElement.setAttribute('data-notices', active.length ? 'on' : 'off');
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
})();
