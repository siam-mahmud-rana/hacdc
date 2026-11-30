# HACDC Website

A static, mobile-first website adapted from the supplied eLearning HTML template's visual assets and interaction inspiration.

## Run locally
Use VS Code Live Server or another local HTTP server. Do not open the HTML files directly with `file://`, because reusable navbar/footer components and JSON data are loaded with `fetch()`.

## Main architecture
- `assets/css/main.css` — the only project stylesheet.
- `assets/js/main.js` — the only project JavaScript entry.
- `components/navbar.html`, `components/footer.html` — reusable shared components.
- `data/*.json` — all editable site content: Home, About, History, Gallery, Executive Members, Notices, Events, Achievements and Member Experiences.
- `manifest.json`, `service-worker.js` — PWA setup.

## Before publishing
1. Replace the About and History bracketed editorial placeholders with verified club information.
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

Notices:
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
