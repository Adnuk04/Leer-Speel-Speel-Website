// Notice Board: writes the notices from assets/data/notices.json into the pages.
//
//   npm run notices            update index.html and notices.html (real notices only)
//   npm run notices -- --demo  the same, plus the "demo": true test posters (for local testing)
//
// What it does (see NOTICES-HOW-TO.md for adding a poster):
// - Checks every entry in notices.json. A broken entry (missing field, bad date, missing
//   image) is skipped with a warning; it never breaks the page.
// - notices.html: writes every notice that has not ended yet, pinned first then newest
//   first, including ones that start later. notice-dates.js hides the ones outside their
//   dates in the visitor's browser (Namibia time), so a scheduled notice appears by
//   itself on its start date and an ended one disappears, without a deploy.
// - index.html: writes the slim strip under the header for each pinned notice (only the
//   first one active today is shown; its link jumps to the section below), and the same
//   notices as /notices into the "Notice Board" section (#notices, after About). That
//   section is hidden as a whole on days with no current notice, and the Notices menu
//   item then goes to /notices instead of #notices.
// - Copies the header, footer, quick-contact bar and lightbox from index.html into
//   notices.html (links such as #about become /#about), so they are only ever edited in
//   index.html. build-upload.js runs all of this again for every deploy, without demos.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DATA = path.join(ROOT, 'assets', 'data', 'notices.json');
const IMG_DIR = 'assets/images/notices';
const SMALL = 540;
const CAMPUSES = { both: '', ongwediva: 'For our Ongwediva campus', okatana: 'For our Okatana campus' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WHATSAPP = 'https://wa.me/264812156444?text=Hi%20Leer%20Speel-Speel%2C%20I%27d%20like%20to%20ask%20about%20enrolment';
const NEW_TAB = '<span class="sr-only"> (opens in a new tab)</span>';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z'));
const niceDate = s => { const [y, m, d] = s.split('-').map(Number); return d + ' ' + MONTHS[m - 1] + ' ' + y; };

// Today in Namibia (the same rule notice-dates.js uses in the browser)
function windhoekToday() {
    const parts = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Windhoek', year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(new Date()).forEach(p => { parts[p.type] = p.value; });
    return parts.year + '-' + parts.month + '-' + parts.day;
}

// Width and height of a WebP file, read from its header (no extra tools needed)
function webpSize(file) {
    const b = fs.readFileSync(file);
    if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
    const chunk = b.toString('ascii', 12, 16);
    if (chunk === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (chunk === 'VP8L') {
        const bits = b.readUInt32LE(21);
        return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
    }
    if (chunk === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    return null;
}

function loadNotices({ demo, warn }) {
    let list;
    try {
        list = JSON.parse(fs.readFileSync(DATA, 'utf8'));
    } catch (err) {
        warn('notices.json could not be read (' + err.message + '). No notices will be shown.');
        return [];
    }
    if (!Array.isArray(list)) { warn('notices.json must be a list [ ... ]. No notices will be shown.'); return []; }
    const seen = new Set();
    const ok = [];
    list.forEach((n, i) => {
        const name = 'Entry ' + (i + 1) + (n && n.id ? ' (' + n.id + ')' : '');
        const skip = why => warn(name + ' skipped: ' + why);
        if (!n || typeof n !== 'object') return skip('not an entry { ... }');
        if (n.demo === true && !demo) return; // test posters never go live
        if (typeof n.id !== 'string' || !/^[a-z0-9-]+$/.test(n.id)) return skip('"id" must be lowercase letters, numbers and dashes');
        if (seen.has(n.id)) return skip('another entry has the same "id"');
        for (const f of ['image', 'title', 'message']) {
            if (typeof n[f] !== 'string' || !n[f].trim()) return skip('"' + f + '" is missing');
        }
        if (!isDate(n.showFrom)) return skip('"showFrom" must be a date like 2026-12-01');
        if (n.showUntil !== undefined && !isDate(n.showUntil)) return skip('"showUntil" must be a date like 2027-01-11');
        if (n.showUntil && n.showUntil < n.showFrom) return skip('"showUntil" is before "showFrom"');
        if (n.posted !== undefined && !isDate(n.posted)) return skip('"posted" must be a date like 2026-12-01');
        const campus = n.campus === undefined ? 'both' : n.campus;
        if (!(campus in CAMPUSES)) return skip('"campus" must be "both", "ongwediva" or "okatana"');
        if (n.link !== undefined && (!n.link || typeof n.link.text !== 'string' || typeof n.link.href !== 'string' || !n.link.text.trim() || !n.link.href.trim())) {
            return skip('"link" needs both "text" and "href"');
        }
        if (n.strip !== undefined && typeof n.strip !== 'string') return skip('"strip" must be text');
        const full = path.join(ROOT, IMG_DIR, n.image + '.webp');
        const small = path.join(ROOT, IMG_DIR, n.image + '-' + SMALL + '.webp');
        if (!fs.existsSync(full) || !fs.existsSync(small)) return skip('poster not found: ' + IMG_DIR + '/' + n.image + '.webp (run npm run add-poster)');
        const real = webpSize(full);
        if (!real) return skip('poster is not a readable WebP: ' + n.image + '.webp');
        if (n.width !== real.width || n.height !== real.height) {
            warn(name + ': width/height in notices.json (' + n.width + ' x ' + n.height + ') do not match the poster (' + real.width + ' x ' + real.height + '); using the poster\'s.');
        }
        const smallSize = webpSize(small);
        seen.add(n.id);
        ok.push(Object.assign({}, n, { campus, width: real.width, height: real.height, smallWidth: smallSize ? smallSize.width : SMALL, pinned: n.pinned === true, demo: n.demo === true }));
    });
    // Pinned first, then newest first
    ok.sort((a, b) => (b.pinned - a.pinned) || (b.posted || b.showFrom).localeCompare(a.posted || a.showFrom));
    return ok;
}

const isActive = (n, day) => n.showFrom <= day && (!n.showUntil || day <= n.showUntil);

function linkHtml(link, home) {
    const sameSite = /^\/?#/.test(link.href) || /^\/(?!assets\/)/.test(link.href);
    // On the home page, "/#downloads" becomes "#downloads" so it is a normal in-page jump
    const href = home ? link.href.replace(/^\/#/, '#') : link.href;
    return sameSite
        ? '<a href="' + esc(href) + '">' + esc(link.text) + '</a>'
        : '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(link.text) + NEW_TAB + '</a>';
}

/**
 * One notice: poster + its text version + links. The one template for both pages.
 * eager: the first poster on /notices (in the first screen). home: the home page section,
 * where the notice titles sit under the section's <h2>, so they are <h3>s.
 */
function noticeHtml(n, day, { eager = false, home = false } = {}) {
    const base = '/' + IMG_DIR + '/' + n.image;
    const off = isActive(n, day) ? '' : ' notice-off';
    const alt = n.title.trim() + '. ' + n.message.trim();
    const h = home ? 'h3' : 'h2';
    const meta = [];
    if (n.posted) meta.push('<time datetime="' + n.posted + '">Posted ' + niceDate(n.posted) + '</time>');
    if (CAMPUSES[n.campus]) meta.push('<span>' + CAMPUSES[n.campus] + '</span>');
    const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
    return [
        '                <li class="notice-item' + off + '" data-notice="' + n.id + '" id="' + n.id + '">',
        '                    <article class="notice" style="--pw:' + n.width + ';--ph:' + n.height + '" aria-labelledby="' + n.id + '-title">',
        '                        <div class="notice-poster-wrap" data-gallery-group>',
        '                            <button type="button" class="gallery-item notice-poster" data-poster data-caption="' + esc(n.title) + '" data-file="' + base + '.webp">',
        '                                <span class="sr-only">Enlarge the poster: </span>',
        '                                <img src="' + base + '-' + SMALL + '.webp" srcset="' + base + '-' + SMALL + '.webp ' + n.smallWidth + 'w, ' + base + '.webp ' + n.width + 'w" sizes="(min-width: 1024px) 580px, (min-width: 768px) 520px, calc(100vw - 48px)" width="' + n.width + '" height="' + n.height + '" alt="' + esc(alt) + '" ' + load + ' decoding="async">',
        '                            </button>',
        '                            <p class="notice-hint" aria-hidden="true">Tap to enlarge</p>',
        '                        </div>',
        '                        <div class="notice-text">',
        '                            <' + h + ' id="' + n.id + '-title">' + esc(n.title) + '</' + h + '>',
        meta.length ? '                            <p class="notice-meta">' + meta.join(' <span aria-hidden="true">&middot;</span> ') + '</p>' : '',
        '                            <p class="notice-message">' + esc(n.message) + '</p>',
        n.link ? '                            <p class="notice-link">' + linkHtml(n.link, home) + '</p>' : '',
        '                            <p class="notice-ask">Questions? <a data-whatsapp href="' + WHATSAPP + '" target="_blank" rel="noopener noreferrer">WhatsApp us' + NEW_TAB + '</a></p>',
        '                        </div>',
        '                    </article>',
        '                </li>'
    ].filter(Boolean).join('\n');
}

function stripHtml(n, show) {
    const text = (n.strip && n.strip.trim()) || n.title.trim();
    return [
        '        <div class="notice-strip' + (show ? '' : ' notice-off') + '" data-notice-strip="' + n.id + '">',
        '            <div class="container">',
        '                <a class="notice-strip-link" href="#notices"><span class="notice-strip-label">Notice:</span> ' + esc(text) + ' <span class="notice-strip-more">See notice<span aria-hidden="true">&nbsp;&rarr;</span></span></a>',
        '            </div>',
        '        </div>'
    ].join('\n');
}

// The <meta> list of dates and the script that reads it (see notice-dates.js)
function datesHtml(notices, scriptSrc) {
    if (!notices.length) return '';
    const data = notices.map(n => {
        const o = { id: n.id, from: n.showFrom };
        if (n.showUntil) o.until = n.showUntil;
        if (n.pinned) o.pinned = 1;
        if (n.demo) o.demo = 1;
        return o;
    });
    return [
        '    <meta name="lss-notices" content=\'' + JSON.stringify(data) + '\'>',
        '    <script src="' + scriptSrc + '"></script>'
    ].join('\n');
}

// Replace what sits between <!-- name:start ... --> and <!-- name:end -->
function fill(html, name, content, file) {
    const re = new RegExp('(<!-- ' + name + ':start[^>]*-->)[\\s\\S]*?\\n([ \\t]*<!-- ' + name + ':end -->)');
    if (!re.test(html)) throw new Error(file + ' is missing the <!-- ' + name + ':start/end --> markers');
    return html.replace(re, (m, start, end) => start + '\n' + (content ? content + '\n' : '') + end);
}
function between(html, name, file) {
    const m = html.match(new RegExp('<!-- ' + name + ':start[^>]*-->\\n([\\s\\S]*?)\\n[ \\t]*<!-- ' + name + ':end -->'));
    if (!m) throw new Error(file + ' is missing the <!-- ' + name + ':start/end --> markers');
    return m[1];
}

// index.html's header/footer, made to work from /notices
function forNoticesPage(block) {
    return block
        // Only links: the icons' <use href="#icon-whatsapp"> must stay as they are
        .replace(/(<a\s[^>]*?href=")#top"/g, '$1/"')
        .replace(/(<a\s[^>]*?href=")#/g, '$1/#')
        .replace(/(src|href)="assets\//g, '$1="/assets/')
        // On /notices the Notices item is the current page (index.html points it at #notices)
        .replace(/<a href="[^"]*" data-notices-link>Notices<\/a>/, '<a href="/notices" class="is-current" aria-current="page">Notices</a>');
}

// Adds or removes notice-off on the element that carries the given attribute
function setOff(html, attr, off, file) {
    const re = new RegExp('(<[a-z]+ [^>]*class=")([^"]*)("[^>]*\\b' + attr + '\\b)');
    if (!re.test(html)) throw new Error(file + ' has no element with ' + attr);
    return html.replace(re, (m, a, cls, b) => a + cls.replace(/\s*notice-off\b/g, '') + (off ? ' notice-off' : '') + b);
}

/**
 * Builds both pages. Returns { index, notices, warnings, list } without writing anything.
 * demo: include "demo": true entries. day: the build date (YYYY-MM-DD), for visitors without JavaScript.
 */
function render({ demo = false, day = windhoekToday() } = {}) {
    const warnings = [];
    const list = loadNotices({ demo, warn: w => warnings.push(w) });
    // Notices that have ended are left out of the page altogether
    const current = list.filter(n => !n.showUntil || n.showUntil >= day);

    const norm = s => s.replace(/\r\n/g, '\n');
    let index = norm(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
    let notices = norm(fs.readFileSync(path.join(ROOT, 'notices.html'), 'utf8'));

    const firstActive = current.find(n => isActive(n, day));
    const pinned = current.filter(n => n.pinned);
    const stripNow = pinned.find(n => isActive(n, day));
    index = fill(index, 'notice-dates', datesHtml(current, 'notice-dates.js'), 'index.html');
    index = fill(index, 'notice-strip', pinned.map(n => stripHtml(n, n === stripNow)).join('\n'), 'index.html');
    // The home page "Notice Board" section: the same notices, hidden as a whole when none is current
    index = fill(index, 'notices:home', current.map(n => noticeHtml(n, day, { home: true })).join('\n'), 'index.html');
    index = setOff(index, 'data-notice-section', !firstActive, 'index.html');
    // The Notices menu item: to the section while a notice shows, otherwise to /notices
    // (notice-dates.js and script.js keep this right in the browser as the dates pass)
    index = index.replace(/<a href="[^"]*" data-notices-link>/, '<a href="' + (firstActive ? '#notices' : '/notices') + '" data-notices-link>');

    for (const block of ['shared:top', 'shared:bottom', 'shared:lightbox']) {
        notices = fill(notices, block, forNoticesPage(between(index, block, 'index.html')), 'notices.html');
    }
    notices = fill(notices, 'notice-dates', datesHtml(current, '/notice-dates.js'), 'notices.html');
    const items = current.map(n => noticeHtml(n, day, { eager: n === firstActive })).join('\n');
    notices = fill(notices, 'notices:list', items, 'notices.html');
    notices = notices.replace(/(<div class="notice-empty)[^"]*(")/, '$1' + (firstActive ? ' notice-off' : '') + '$2');

    return { index, notices, warnings, list: current, day };
}

module.exports = { render };

if (require.main === module) {
    const demo = process.argv.includes('--demo');
    const out = render({ demo });
    out.warnings.forEach(w => console.warn('  WARNING: ' + w));
    fs.writeFileSync(path.join(ROOT, 'index.html'), out.index);
    fs.writeFileSync(path.join(ROOT, 'notices.html'), out.notices);
    console.log('Notices written (' + (demo ? 'with demo posters' : 'real notices only') + ', today in Namibia: ' + out.day + '):');
    if (!out.list.length) console.log('  none (the page shows "No notices right now")');
    out.list.forEach(n => {
        const state = isActive(n, out.day) ? 'showing now' : (n.showFrom > out.day ? 'appears on ' + n.showFrom : 'ended');
        console.log('  ' + n.id + '  ' + n.showFrom + ' to ' + (n.showUntil || 'no end') + (n.pinned ? '  pinned' : '') + (n.demo ? '  DEMO' : '') + '  (' + state + ')');
    });
}
