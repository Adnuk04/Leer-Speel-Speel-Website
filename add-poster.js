// Turns a notice poster (PNG or JPG, e.g. from Canva or WhatsApp) into the web copies the
// Notice Board uses, and prints a notices.json entry to fill in. See NOTICES-HOW-TO.md.
//
//   npm run add-poster -- "path/to/poster.png" <slug> [YYYY-MM]
//   e.g. npm run add-poster -- "assets/december.jpg" christmas-out-of-office 2026-12
//
// Makes, in assets/images/notices/:
//   notice-YYYY-MM-<slug>-540.webp   540px wide (phones)
//   notice-YYYY-MM-<slug>.webp       the poster's own width, at most 1080px (never upscaled)
// and keeps the original in _originals/Notices/ (git-ignored, never uploaded). If the poster
// was dropped inside this project's assets/ folder, it is moved out of there.
//
// A name that already exists is refused: browsers keep these images for a year, so a
// changed poster always needs a new name (e.g. add -v2 to the slug).
'use strict';
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = __dirname;
const OUT_DIR = path.join(ROOT, 'assets', 'images', 'notices');
const ORIG_DIR = path.join(ROOT, '_originals', 'Notices');
const MAX_WIDTH = 1080;
const SMALL_WIDTH = 540;
const QUALITY = 82; // posters are mostly text: keep letters crisp

function fail(msg) {
    console.error('\n  ' + msg + '\n');
    console.error('  Usage: npm run add-poster -- "path/to/poster.png" <slug> [YYYY-MM]');
    console.error('  e.g.   npm run add-poster -- "C:/Users/me/Downloads/poster.png" sports-day-2027 2027-03\n');
    process.exit(1);
}

(async () => {
    const [input, rawSlug, monthArg] = process.argv.slice(2);
    if (!input || !rawSlug) fail('Give the poster file and a short name (slug).');
    const src = path.resolve(input);
    if (!fs.existsSync(src)) fail('File not found: ' + src);
    if (!/\.(png|jpe?g)$/i.test(src)) fail('Only PNG or JPG posters, please: ' + path.basename(src));

    const slug = rawSlug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) fail('The slug needs letters or numbers, e.g. sports-day-2027');
    const now = new Date();
    const month = monthArg || now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) fail('The month must look like 2026-12');

    const name = 'notice-' + month + '-' + slug;
    const full = path.join(OUT_DIR, name + '.webp');
    const small = path.join(OUT_DIR, name + '-' + SMALL_WIDTH + '.webp');
    if (fs.existsSync(full) || fs.existsSync(small)) {
        fail(name + ' already exists. Use a new name (e.g. ' + slug + '-v2): browsers keep old posters for a year.');
    }

    const meta = await sharp(src).metadata();
    const rotated = meta.orientation >= 5; // phone photos may be stored sideways
    const srcW = rotated ? meta.height : meta.width;
    const srcH = rotated ? meta.width : meta.height;
    const width = Math.min(srcW, MAX_WIDTH);
    const height = Math.round(srcH * width / srcW);
    const smallWidth = Math.min(srcW, SMALL_WIDTH);

    fs.mkdirSync(OUT_DIR, { recursive: true });
    await sharp(src).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: QUALITY }).toFile(full);
    await sharp(src).rotate().resize({ width: smallWidth, withoutEnlargement: true }).webp({ quality: QUALITY }).toFile(small);

    // Keep the original outside the deployed files
    fs.mkdirSync(ORIG_DIR, { recursive: true });
    const keep = path.join(ORIG_DIR, name + path.extname(src).toLowerCase());
    fs.copyFileSync(src, keep);
    const inAssets = src.toLowerCase().startsWith(path.join(ROOT, 'assets').toLowerCase() + path.sep);
    if (inAssets) fs.rmSync(src);

    const kb = f => Math.round(fs.statSync(f).size / 1024) + ' KB';
    const rel = f => path.relative(ROOT, f).split(path.sep).join('/');
    console.log('\n  Poster ready (' + srcW + ' x ' + srcH + ' original):');
    console.log('    ' + rel(full) + '  ' + width + ' x ' + height + ', ' + kb(full));
    console.log('    ' + rel(small) + '  ' + smallWidth + ' wide, ' + kb(small));
    console.log('  Original kept in ' + rel(keep) + (inAssets ? ' (moved out of assets/)' : ''));
    if (srcW < MAX_WIDTH) console.log('  Note: the poster is only ' + srcW + 'px wide; it is never shown bigger than that.');
    if (Math.abs(srcW / srcH - 0.8) > 0.03) console.log('  Note: not 4:5 (1080 x 1350); fine, the frame follows the poster\'s own shape.');

    const today = new Date().toISOString().slice(0, 10);
    const entry = {
        id: month + '-' + slug,
        image: name,
        width,
        height,
        title: 'TITLE',
        message: 'One to three short lines saying what the poster says.',
        strip: 'Short line for the home page strip (pinned notices only).',
        posted: today,
        campus: 'both',
        showFrom: today,
        showUntil: 'YYYY-MM-DD',
        pinned: false
    };
    console.log('\n  Paste this into assets/data/notices.json and fill it in (see NOTICES-HOW-TO.md):\n');
    console.log(JSON.stringify(entry, null, 2).replace(/^/gm, '  '));
    console.log('');
})().catch(err => fail(err.message));
