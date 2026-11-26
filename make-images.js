// Makes the web copies of every gallery photo from the client's originals in _originals/.
// Run with: node make-images.js            (all photos)
//           node make-images.js fun-days-14 (just the ones named)
// Needs sharp (npm install). The originals stay in the git-ignored _originals/ folder.
//
// Each photo <name> gets six files in assets/images/gallery/:
//   <name>-480.avif / .webp   480px wide: tiles and card pictures on small screens
//   <name>.avif / .webp       720px wide: tiles on phones and computers with sharp screens
//   <name>-large.avif / .webp fits within 1000 x 1000: the lightbox
// index.html lists them in <picture> + srcset, so each browser picks the smallest that
// looks sharp, and AVIF (about a third smaller) where the browser supports it.
//
// Files are kept for a year by browsers (see _headers), so a photo that CHANGES must get
// a new <name>; re-running this on unchanged originals gives the same files.
'use strict';
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ORIG = path.join(__dirname, '_originals');
const OUT = path.join(__dirname, 'assets', 'images', 'gallery');

// Where each name's original lives: <prefix>-<number> -> <folder>/<code><number>.*
const FOLDERS = {
    'ongwediva-campus': ['Ongwediva Premises', 'ONP'],
    'okatana-campus': ['Okatana Premises', 'OKP'],
    'educational-activities': ['Educational Activities', 'EA'],
    'fun-days': ['Fun days', 'FD'],
    'petting-zoo': ['Petting Zoo', 'PZ'],
    'sports-day': ['November 2026', 's']
};
// Photos the client sent under other names (November 2026)
const SPECIAL = {
    'educational-activities-13': 'November 2026/newea1.jpeg',
    'educational-activities-14': 'November 2026/newea2.jpeg',
    'fun-days-14': 'November 2026/newfd1.jpeg',
    'petting-zoo-20': 'November 2026/newpz.jpeg'
};

function originalFor(name) {
    if (SPECIAL[name]) return path.join(ORIG, SPECIAL[name]);
    const m = name.match(/^(.*)-(\d+)$/);
    const [folder, code] = FOLDERS[m[1]] || [];
    if (!folder) throw new Error('No original folder for ' + name);
    const want = (code + Number(m[2])).toLowerCase();
    const file = fs.readdirSync(path.join(ORIG, folder)).find(f => f.replace(/\.[a-z]+$/i, '').toLowerCase() === want);
    if (!file) throw new Error('No original for ' + name + ' in ' + folder);
    return path.join(ORIG, folder, file);
}

// maxKB: size targets. A busy (leafy) photo that comes out bigger is re-encoded at a
// slightly lower quality, step by step, until it fits (or reaches the quality floor).
const VARIANTS = [
    { suffix: '-480', resize: { width: 480 }, maxKB: 60 },
    { suffix: '', resize: { width: 720 }, maxKB: 120 },
    { suffix: '-large', resize: { width: 1000, height: 1000, fit: 'inside', withoutEnlargement: true }, maxKB: 240 }
];
const FORMATS = {
    webp: { start: 68, floor: 50, options: { effort: 6 } },  // q68 looked the same as q78 at 100%
    avif: { start: 50, floor: 38, options: { effort: 5 } }
};

async function encode(base, format, maxKB, file) {
    const f = FORMATS[format];
    let quality = f.start, buffer, info;
    for (;;) {
        ({ data: buffer, info } = await base.clone().toFormat(format, Object.assign({ quality }, f.options)).toBuffer({ resolveWithObject: true }));
        if (buffer.length <= maxKB * 1024 || quality <= f.floor) break;
        quality -= 6;
    }
    fs.writeFileSync(file, buffer);
    return { width: info.width, height: info.height, kb: Math.round(buffer.length / 1024), quality };
}

async function make(name) {
    const src = originalFor(name);
    const out = [];
    for (const v of VARIANTS) {
        const base = sharp(src).rotate().resize(v.resize);
        const w = await encode(base, 'webp', v.maxKB, path.join(OUT, name + v.suffix + '.webp'));
        const a = await encode(base, 'avif', v.maxKB, path.join(OUT, name + v.suffix + '.avif'));
        out.push(`${v.suffix || '-720'} ${w.width}x${w.height} webp ${w.kb}KB${w.quality < FORMATS.webp.start ? ' q' + w.quality : ''} avif ${a.kb}KB${a.quality < FORMATS.avif.start ? ' q' + a.quality : ''}`);
    }
    console.log(name.padEnd(26) + out.join(' | '));
}

(async () => {
    // Every photo with a 720px copy (some, like the Petting Zoo learning card's, have no lightbox use)
    const all = fs.readdirSync(OUT).filter(f => /^[a-z-]+-\d+\.webp$/.test(f)).map(f => f.replace('.webp', ''));
    const names = process.argv.length > 2 ? process.argv.slice(2) : all;
    for (const name of names) await make(name);
})().catch(err => { console.error(err.message); process.exit(1); });
