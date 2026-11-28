// Rebuilds the clean deploy folder ../LSS-cloudflare-upload from this project.
// Run with: node build-upload.js   (then deploy, see CLAUDE.md "Deployment")
//
// - Copies only the public root files, _headers, and the asset files that the pages
//   actually reference (index.html, notices.html, 404.html, style.css, script.js,
//   site.webmanifest). Anything else in assets/ (client originals dropped in by mistake,
//   working notes, demo posters, notices.json) is left out and listed, so private or raw
//   files can never be uploaded.
// - Writes index.html and notices.html fresh from assets/data/notices.json (build-notices.js),
//   always WITHOUT the "demo": true test posters, so those can never go live, whatever
//   state the project's own copies are in.
// - Stamps style.css, script.js and notice-dates.js with ?v=<content hash> in the copied
//   HTML. _headers lets browsers keep those files for a year, so the hash is what makes a
//   changed file load straight away. The project's own HTML stays unstamped for local preview.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const notices = require('./build-notices.js');

const SRC = __dirname;
// An optional folder argument builds somewhere else (e.g. a scratch folder for testing)
const OUT = path.resolve(process.argv[2] || path.join(SRC, '..', 'LSS-cloudflare-upload'));
if (OUT === SRC || SRC.startsWith(OUT + path.sep)) throw new Error('Refusing to build into the project folder');
const ROOT_FILES = ['index.html', 'notices.html', '404.html', 'style.css', 'script.js', 'notice-dates.js', 'robots.txt', 'sitemap.xml', 'favicon.ico', 'site.webmanifest', '_headers'];
const REFERRERS = ['index.html', 'notices.html', '404.html', 'style.css', 'script.js', 'site.webmanifest'];

// The two pages with notices are built fresh (real notices only); every other file as it is
const built = notices.render({ demo: false });
built.warnings.forEach(w => console.warn('  WARNING (notices): ' + w));
const GENERATED = { 'index.html': built.index, 'notices.html': built.notices };
const read = f => GENERATED[f] !== undefined ? GENERATED[f] : fs.readFileSync(path.join(SRC, f), 'utf8');
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(SRC, f))).digest('hex').slice(0, 10);
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
});

if (!fs.existsSync(OUT)) fs.mkdirSync(OUT);
// Empty the upload folder (only that folder) before copying
for (const entry of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, entry), { recursive: true, force: true });

const referenced = REFERRERS.map(read).join('\n');
const copied = [], skipped = [];
for (const file of walk(path.join(SRC, 'assets'))) {
    const rel = path.relative(SRC, file).split(path.sep).join('/');
    // assets/data/ (notices.json) is only read by build-notices.js, never by the browser
    if (referenced.includes(rel) && !rel.startsWith('assets/data/')) {
        fs.mkdirSync(path.join(OUT, path.dirname(rel)), { recursive: true });
        fs.copyFileSync(file, path.join(OUT, rel));
        copied.push(rel);
    } else {
        skipped.push(rel);
    }
}

const stamps = { 'style.css': hash('style.css'), 'script.js': hash('script.js'), 'notice-dates.js': hash('notice-dates.js') };
for (const f of ROOT_FILES) {
    if (!fs.existsSync(path.join(SRC, f))) throw new Error('Missing root file: ' + f);
    if (f.endsWith('.html')) {
        let html = read(f);
        for (const [name, v] of Object.entries(stamps)) {
            const re = new RegExp('((?:href|src)="/?)' + name.replace('.', '\\.') + '"', 'g');
            if (!re.test(html) && name === 'style.css') throw new Error(f + ' has no link to ' + name);
            html = html.replace(re, '$1' + name + '?v=' + v + '"');
        }
        fs.writeFileSync(path.join(OUT, f), html);
    } else {
        fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
    }
}

const bytes = walk(OUT).reduce((s, f) => s + fs.statSync(f).size, 0);
console.log('Upload folder: ' + OUT);
console.log('  ' + (copied.length + ROOT_FILES.length) + ' files, ' + (bytes / 1048576).toFixed(1) + ' MB');
console.log('  style.css?v=' + stamps['style.css'] + '  script.js?v=' + stamps['script.js'] + '  notice-dates.js?v=' + stamps['notice-dates.js']);
console.log('  Notices: ' + (built.list.map(n => n.id + ' (' + n.showFrom + ' to ' + (n.showUntil || 'no end') + ')').join(', ') || 'none'));
if (skipped.length) console.log('  Left out (not referenced by any page):\n    ' + skipped.join('\n    '));
