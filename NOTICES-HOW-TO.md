# Notice Board: how to add, replace and remove a poster

The Notice Board lives at **https://leerspeelspeel.com/notices**. Each notice is a poster (an image the school makes in Canva) plus a short text version. All notices are listed in one file, `assets/data/notices.json`. You never need to edit HTML.

How it works, in short:

- `npm run notices` writes the notices from `notices.json` into `notices.html` (the page) and `index.html` (the slim strip under the header, and the "Notice Board" section after About Us on the home page).
- Every notice that hasn't ended yet goes into the page, **including ones that start later**. The visitor's browser checks today's date (Namibia time) and only shows notices whose `showFrom` to `showUntil` includes today. A scheduled notice therefore appears by itself on its start date, and an ended one disappears by itself, with no deploy.
- The home page strip shows the first **pinned** notice that is showing today. No pinned notice means no strip. Its "See notice" link jumps to the home page's Notice Board section.
- The home page's Notice Board section (`#notices`, between About Us and Meet Our Founder) shows the same notices as the page, with the same dates. The Notices menu item jumps to it while a notice is showing, and opens `/notices` when none is.
- `npm run build` (before every deploy) does all of this again by itself, always **without** demo posters.

---

## Add a poster

1. **Save the poster** the school sent (PNG or JPG) anywhere on this computer, e.g. `Downloads`.

2. **Convert it.** In the project folder:

   ```bash
   npm run add-poster -- "C:/Users/<you>/Downloads/poster.png" sports-day-2027 2027-03
   ```

   - `sports-day-2027` is a short name you choose (lowercase, dashes).
   - `2027-03` is the month the notice belongs to (leave it out to use this month).

   This makes `assets/images/notices/notice-2027-03-sports-day-2027.webp` (the poster's own width, at most 1080px) and `...-540.webp` (for phones). It keeps the original in `_originals/Notices/`, which is git-ignored and never uploaded, and it prints a JSON entry with the poster's width and height already filled in.

3. **Add the entry** the script printed to `assets/data/notices.json`, inside the `[ ... ]`, with a comma between entries. Fill in the text (see the template and fields below).

4. **Write it into the pages:**

   ```bash
   npm run notices
   ```

   It lists every notice and says whether it is *showing now* or *appears on* a later date. Any problem is printed as a `WARNING`: that entry is skipped and the rest still work.

5. **Check it locally:** `npm start`, then open the address it prints, followed by `/notices` (e.g. http://localhost:3000/notices). Use `npm start`, not `npm run dev`: live-server can't open `/notices` without `.html`.

6. **Commit, then deploy** (see "Deploy" below).

### The template to copy

```json
{
  "id": "2027-03-sports-day-2027",
  "image": "notice-2027-03-sports-day-2027",
  "width": 1080,
  "height": 1350,
  "title": "Sports Day on 14 March",
  "message": "One to three short lines that say what the poster says.",
  "link": { "text": "Download the registration form", "href": "/assets/documents/registration-form-2027.pdf" },
  "strip": "Sports Day is on 14 March. Parents welcome!",
  "posted": "2027-03-01",
  "campus": "both",
  "showFrom": "2027-03-01",
  "showUntil": "2027-03-14",
  "pinned": true
}
```

### The fields

| Field | Needed? | What it is |
|-|-|-|
| `id` | yes | Unique, lowercase letters, numbers and dashes. Use the same as the image name without `notice-`. |
| `image` | yes | The name `add-poster` gave the poster, **without** `.webp` or `-540`. |
| `width`, `height` | yes | Printed by `add-poster`. If they are wrong, `npm run notices` warns and uses the real size. |
| `title` | yes | Short heading shown next to the poster. |
| `message` | yes | The text version of the poster, 1 to 3 short lines. Google and screen readers read this, not the poster. The poster's `alt` text is the title plus this message. |
| `link` | no | A text link under the message. Links to our own pages (e.g. `/#downloads`) open in the same tab; PDFs and other sites open in a new tab. |
| `strip` | no | The line in the home page strip (pinned notices only). "Notice:" goes in front and "See notice →" at the end by themselves. Without it, the title is used. |
| `posted` | no | Shown as "Posted 1 Mar 2027". |
| `campus` | no | `"both"` (default, shows nothing), `"ongwediva"` or `"okatana"` (shows "For our ... campus"). |
| `showFrom` | yes | First day it shows (Namibia time). |
| `showUntil` | no | Last day it shows (it is included). Leave it out for a notice with no end. |
| `pinned` | no | `true` puts it first on the page and in the home page strip. |
| `demo` | no | `true` = test poster. It is never in the live site (see "Testing"). |

Dates are always written `YYYY-MM-DD`, e.g. `2027-03-14`.

Order on the page: pinned first, then newest `posted` first.

---

## Replace a poster

Never overwrite a poster file under the same name: browsers keep posters for a year, so parents would keep seeing the old one.

1. Run `add-poster` with a **new** short name, e.g. `sports-day-2027-v2`. The script refuses a name that already exists.
2. In `notices.json`, change that entry's `image`, `width` and `height` to the new ones (keep the `id` if you like).
3. `npm run notices`, check, commit, deploy.
4. You can delete the old `.webp` files from `assets/images/notices/`; the build only uploads posters that are in use anyway.

To change only the text: edit the entry, then `npm run notices` and deploy.

## Remove a poster

- **It has ended:** nothing to do. It disappears by itself the day after `showUntil`. Now and then, delete old entries from `notices.json` (and their `.webp` files) to keep the file short.
- **Take it down early:** set `showUntil` to yesterday, or delete the entry. Then `npm run notices`, commit and deploy.

When no notice is showing, the page says "No notices right now. Check back soon." and the home page strip and Notice Board section are hidden (no empty gap).

---

## Testing

- **Demo posters:** `notices.json` has two entries with `"demo": true` (Demo notice A and B). They only show when you build with `npm run notices -- --demo`, and even then only on `localhost`. `npm run build` always leaves them out. Run `npm run notices` (without `--demo`) before committing, so the committed pages match the live site.
- **To see a notice that starts later:** temporarily set its `showFrom` to today, run `npm run notices`, look, then put the date back and run `npm run notices` again.

## Deploy

Only when Sean says so. Same as for every change:

1. `npm run build` (writes the notices fresh into `../LSS-cloudflare-upload`, real ones only, and prints which notices went in).
2. Set `lastmod` for `/notices` in `sitemap.xml` to today, then run `npm run build` again.
3. From an empty temporary folder: `npx wrangler deploy --config "<project>/wrangler.jsonc"` (a `--dry-run` first is cheap).
4. Check https://leerspeelspeel.com/notices on a phone and a laptop, and the strip and Notice Board section on the home page.

---

## For the school: making a poster

Please send posters like this, so they look sharp and are easy to read on a phone:

- **Size: 1080 × 1350 px** (Canva: Create a design → Custom size → 1080 × 1350).
- **Download as PNG** and send it on WhatsApp **as a document**, not as a photo (WhatsApp shrinks photos).
- **Keep important text away from the edges**: leave a margin of about 60 px all round.
- **Keep text large**: most parents will read the poster on a phone. A few big lines work better than a lot of small text.
- Also send the key details in a WhatsApp message (dates, times, what parents need to do). That text goes next to the poster on the website.

Other sizes still work: the page always shows the whole poster in its own shape, never cropped.
