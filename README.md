# HACDC Website

A static, mobile-first website adapted from the supplied eLearning HTML template's visual assets and interaction inspiration.

## Run locally
Use VS Code Live Server or another local HTTP server. Do not open the HTML files directly with `file://`, because reusable navbar/footer components and JSON data are loaded with `fetch()`.

## Main architecture
- `assets/css/main.css` — the only project stylesheet.
- `assets/js/main.js` — the only project JavaScript entry.
- `components/navbar.html`, `components/footer.html` — reusable shared components.
- `data/*.json` — all editable site content: Home, About (history is merged into About), Gallery, Executive Members, Notices (which also feed the bell dropdown), Events, Achievements and Member Experiences.
- `manifest.json`, `service-worker.js` — PWA setup.

## Before publishing
1. Replace the About page bracketed editorial placeholders (who we are, purpose, history) with verified club information.
2. Add verified people, photos and records to `data/executive-members.json`.
3. Add approved images/videos to `assets/images/` or `assets/videos/`, then reference them in `data/gallery.json`.
4. Add notice records to `data/notices.json`.
5. The contact form is configured with the supplied Formspree endpoint. Update the form action only if the endpoint changes.
6. Replace `YOUR-DOMAIN` in `robots.txt` and `sitemap.xml` after deployment.
7. Replace the starter stock imagery with approved HACDC photographs before public launch.

## JSON examples

Gallery:
```json
[
  {
    "id": "event-001",
    "title": "Event title",
    "category": "events",
    "year": "2026",
    "type": "image",
    "src": "assets/images/your-photo.jpg",
    "thumbnail": "assets/images/your-photo.jpg",
    "alt": "Describe the photo",
    "caption": "Optional caption"
  }
]
```

Executive members:
```json
[
  {
    "year": 2026,
    "members": [
      {
        "name": "Member name",
        "position": "President",
        "photo": "assets/images/member-name.jpg"
      }
    ]
  }
]
```

Notices (each one gets its own page at `notice.html?id=<id>` using the same default layout, and the latest ones appear in the header bell dropdown):
```json
[
  {
    "id": "notice-001",
    "title": "Notice title",
    "summary": "Short public summary",
    "content": "Notice details",
    "date": "2026-11-29",
    "category": "General",
    "attachment": "assets/documents/notice.pdf"
  }
]
```

For a basic client-side password prompt, add `"password": "your-password"` to a notice object. **This is not secure confidentiality**: the password and content are delivered to the browser in the public JSON file. Do not put confidential information or private files in this static setup.

## Important
This is a first complete HACDC website conversion, not a verified historical archive. No founding dates, achievements, official contacts or committee names have been invented. Complete all bracketed placeholders with club-approved information.


## Homepage content data (v1.1)
- `data/events.json` — Upcoming Events (fields: `title`, `description`, `date`, `venue`).
- `data/achievements.json` — Achievements & Awards (fields: `title`, `description`, `year`, `category`).
- `data/member-experiences.json` — approved member testimonials (fields: `name`, `role` or `batch`, `quote`).
- Homepage previews also read the existing gallery and latest-year executive member JSON files.

The home hero uses the supplied local images `carousel-1.jpg`, `carousel-2.jpg` and `about.jpg` as a rotating background. Replace them with club-approved photographs when available. Page hero headings are centered; eyebrow labels and breadcrumbs have been removed from page hero areas.

## Demo data (v1.1.1)
All JSON files in `data/` now contain clearly labelled **demo** entries so every section can be previewed. They are placeholders, not verified club records. Replace or delete them before public launch. The demo private notice password is `demo123`. The service worker cache name was bumped to `hacdc-static-v3` so the new data loads.


## v1.2 — JSON-driven pages, template animations, frosted glass
- **Home, About and History now load all their text from JSON**: `data/home.json`, `data/about.json`, `data/history.json`. Edit the JSON, not the HTML.
  - In headings, wrap a word in `*stars*` to highlight it in the accent colour and use `\n` for a line break (example: `"Give your ideas\n*a powerful voice.*"`).
  - `home.json` holds the hero slides, feature cards, about block, section headings and the closing call-to-action. Achievements, events, executives, gallery and testimonials on the Home page still come from their own JSON files.
  - Optional fields: `image` on an achievement or event, `social` (`facebook`, `instagram`, `linkedin`, `twitter`, `email`) on an executive member, `date` on a history timeline entry.
- **Animations follow the eLEARNING template**: WOW-style scroll reveals (fadeInUp, zoomIn, slideInDown/Left/Right with 0.1s / 0.3s / 0.5s / 0.7s delays), a sliding hero carousel whose captions re-animate on every slide, a centred testimonial carousel, header that slides in after 300px of scrolling, image zoom on hover, accent fill on service cards and an eased 1.5s back-to-top scroll. Everything is self-hosted (no extra libraries).
- **Frosted glass theme** is defined at the end of `assets/css/main.css` (`--glass-*` variables).
- `prefers-reduced-motion` users get no animations.

### v1.2.1
The original centered hero (crossfading background images + typing line) is back. Its text, typing phrases, buttons and images are in `data/home.json` under `hero` (`title`, `typed`, `primary`, `secondary`, `images`).

### v1.2.2
Homepage hero: the heading, typing line and buttons stay fixed (only the background image changes) and have no glass/blur effect. Glass styling still applies to the rest of the site.

## v1.3 UI update (changes)
Hero (mobile compact, no scroll cue/arrows, smaller CTAs in one row) · unified button system · mobile 2-column Achievements/Events (no "Join Now") · larger editorial section titles · mobile floating glass bottom nav (`components/navbar.html`) · three cards after hero removed (`features` data kept in `data/home.json`, just not rendered) · masonry/puzzle gallery (spans assigned in `initGallery`). Service-worker cache bumped to v5.


## Responsive and accessibility maintenance
- Desktop and tablet widths use the header navigation; phone widths use the floating bottom navigation.
- The contact form submits to the configured Formspree endpoint.
- The notice password dialog includes dialog semantics, Escape-to-close, focus trapping and focus restoration.


## v2.0 update
- **Hero**: heading, two typed lines and 4 social icons are in `data/home.json` → `hero` (`title`, `typed`, `social`). Replace the placeholder social URLs with the club's real pages; an empty `url` hides that icon.
- **Home About**: one paragraph only, cut automatically with "…" and a Read More button to `about.html`. Edit `about.text` and `about.previewChars` in `data/home.json`.
- **Achievements & Events**: cards show image, name, date, short `description`. "Read More" opens a popup with `details` (blank line = new paragraph). Fields: `title`, `date` (YYYY-MM-DD), `category`, `image`, `description`, `details`, and `venue` for events. 1 card per row on mobile, 2 on tablet, 3 on desktop.
- **Executive board**: home shows only the 3 main members of the newest year (President, Co/Vice President, Secretary order). Each member: `name`, `position`, `photo`, `social` (facebook, instagram, linkedin, youtube, twitter, email). The President card has its own design.
- **About page**: History is now part of `about.html` (`#history`). Text is in `data/about.json` → `sections` (paragraphs + one image each). `history.html` and `data/history.json` were removed.
- **Code comments**: every HTML, CSS and JS section is wrapped in START / END comments.


## Notices & the notification bell (v1.2)
- The separate Notifications page is gone. The bell in the header opens a dropdown with the latest notices (short description + "See more").
- "See more" opens `notice.html?id=<id>`, one default layout for every notice: category, date, summary, body, optional attachment, link back to the Notice Board, and other notices.
- `id` must be unique and is used in the notice link. Use blank lines in `content` to make paragraphs.
- Add `"notify": false` to a notice to keep it out of the dropdown.
- The red number on the bell counts notices the visitor has not opened the dropdown for yet (stored in their own browser).


---
# Supabase integration (CMS)

The site is still plain static HTML/CSS/JS. Dynamic content is now read from the **same Supabase project as the Admin Panel**.

| Page / section | Source |
|---|---|
| Home: upcoming events, achievements, activities, executive preview, gallery highlights, member experiences | `events`, `achievements`, `activities`, `executive_members`, `gallery`, `testimonials` |
| Notice board + notice detail | `notices` (public); private notices via `list_private_notices()` / `get_private_notice()` |
| Events (new `events.html`): upcoming + past, details popup | `events` |
| Activities (new `activities.html`) | `activities` |
| Gallery: category filters built from the categories in use | `gallery` |
| Executive members: grouped by year (newest first) | `executive_members` |
| Social links, home hero images, maintenance banner | `website_settings` (public rows) |
About, History and Contact pages are unchanged static content.

Code: `assets/js/hacdc-data.js` (data layer, returns the same shapes the old `data/*.json` had) + small hooks in `assets/js/main.js`.

## Configure
```bash
cp .env.example .env     # fill in SUPABASE_URL + SUPABASE_PUBLISHABLE_KEY (publishable key only!)
SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... SITE_URL=https://hacdc.vercel.app npm run build   # writes assets/js/config.js + sitemap.xml
```
While `config.js` has an empty URL the site falls back to the sample files in `/data` (local preview only). **Once configured, the sample data is never used**; if Supabase is unreachable the site shows an error/empty state instead.
For production you may delete the sample lists in `data/` (keep `home.json` and `about.json`).

Deploy on **Vercel** (https://hacdc.vercel.app): import the GitHub repo, Framework Preset *Other*. `vercel.json` sets the build command (`config.js` + `sitemap.xml`). Add Environment Variables `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SITE_URL=https://hacdc.vercel.app`, then redeploy. The sitemap is rebuilt on every deploy (redeploy, or add a Vercel Deploy Hook on a schedule, to include newly published notices).

## Freshness
Every page load queries Supabase, so published changes appear on the next load/refresh (no realtime subscription is used). The service worker (`service-worker.js`) only caches this site's own static files, never Supabase responses. **Bump `CACHE_NAME` in `service-worker.js` after changing site code**, otherwise returning visitors keep the old JS.

## SEO limitation (honest)
Dynamic content is rendered in the browser. Googlebot executes JavaScript, but this is slower and less reliable than server-rendered HTML, and social-media crawlers (Facebook/WhatsApp) do **not** run JS. Done: dynamic `<title>`, meta description, canonical and Open Graph tags per notice, a generated `sitemap.xml` that lists every published notice, semantic markup and alt text. Not done (would need a framework migration or pre-rendering service): server-rendered HTML for each notice/event. If link previews matter, add a pre-render step (e.g. build-time static notice pages) later.

## Private notices
Visitors see a title only. The text is delivered after the password is verified **in the database** (bcrypt, rate-limited). The old behaviour of shipping the password in a JSON file is gone. Attachments of private notices are staff-only (see `SUPABASE-SETUP/README.md`).

## Tournament page (new)
`tournament.html` (linked from the navbar, mobile "More" menu and footer) shows only **published** tournaments from Supabase: name, description, dates, status, statistics (teams / categories / matches), category filter, group-wise or combined point tables (P W L D Pts + total marks), overall ranking, round-wise schedule with team logos, marks, winner highlight and bye info, upcoming/completed filter, semi-finalists, finalists, admin-selected qualifiers, the final, champion and runner-up. Standings are calculated in `assets/js/tournament-calc.js` from the match marks, so they follow results automatically. Deep link: `tournament.html?t=<slug>`. Requires `006_tournaments.sql`.
The header/footer logo can be changed from the admin panel (Logo & Branding); the built-in logo is the fallback.
