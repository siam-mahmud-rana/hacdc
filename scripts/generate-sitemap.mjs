// Builds sitemap.xml = static pages + every published PUBLIC notice (uses only the publishable key, via the public REST API).
//   SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... SITE_URL=https://hacdc.vercel.app node scripts/generate-sitemap.mjs
import { writeFileSync } from 'node:fs';
const url = (process.env.SUPABASE_URL || '').replace(/\/$/, ''), key = process.env.SUPABASE_PUBLISHABLE_KEY || '';
const site = (process.env.SITE_URL || 'https://hacdc.vercel.app').replace(/\/$/, '');
const pages = ['', 'about.html', 'gallery.html', 'executive-members.html', 'notices.html', 'tournament.html', 'events.html', 'activities.html', 'contact.html'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let notices = [];
if (url && key) {
  const r = await fetch(`${url}/rest/v1/notices?select=slug,published_at&status=eq.published&visibility=eq.public&order=published_at.desc&limit=1000`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!r.ok) { console.error('Could not read notices:', r.status); process.exit(1); }
  notices = await r.json();
}
const urls = [...pages.map((p) => ({ loc: `${site}/${p}` })), ...notices.map((n) => ({ loc: `${site}/notice.html?id=${encodeURIComponent(n.slug)}`, lastmod: String(n.published_at).slice(0, 10) }))];
writeFileSync(new URL('../sitemap.xml', import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
console.log(`sitemap.xml written with ${urls.length} URLs`);
