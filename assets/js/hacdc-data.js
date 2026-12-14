/* ==========================================================================
   HACDC data layer: reads PUBLISHED content from Supabase and returns it in the
   same shapes the old data/*.json files had, so the page code and animations are unchanged.
   - Only the publishable key is used; Row Level Security decides what is visible.
   - If SUPABASE_URL is empty (local preview) window.HACDC.enabled is false and main.js reads /data/*.json.
   ========================================================================== */
(() => {
  "use strict";
  const cfg = window.HACDC_CONFIG || {};
  const enabled = /^https?:\/\//.test(cfg.SUPABASE_URL || "") && (cfg.SUPABASE_PUBLISHABLE_KEY || "").length > 20;
  let clientPromise;
  const client = () => clientPromise || (clientPromise = import(`https://cdn.jsdelivr.net/npm/@supabase/supabase-js@${cfg.SUPABASE_JS_VERSION || "2.57.4"}/+esm`)
    .then(m => m.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })));
  const ok = r => { if (r.error) throw new Error(r.error.message || "Request failed"); return r.data || []; };
  const today = () => new Date().toISOString().slice(0, 10);
  const day = v => (v ? String(v).slice(0, 10) : "");
  const cache = new Map();
  const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn().catch(e => { cache.delete(key); throw e; })); return cache.get(key); };

  const NOTICE_COLS = "id,title,slug,excerpt,content,category,featured_image,attachment_url,attachment_name,is_pinned,notify,published_at,expiry_date";
  const EVENT_COLS = "id,title,slug,description,details,category,event_date,start_time,end_time,location,featured_image,registration_url,is_featured";

  const fetchers = {
    "data/notices.json": async () => {
      const db = await client();
      const [pub, priv] = await Promise.all([
        db.from("notices").select(NOTICE_COLS).eq("status", "published").eq("visibility", "public").lte("published_at", new Date().toISOString())
          .or(`expiry_date.is.null,expiry_date.gte.${today()}`).order("is_pinned", { ascending: false }).order("published_at", { ascending: false }).limit(200).then(ok),
        db.rpc("list_private_notices").then(ok).catch(() => [])
      ]);
      return [
        ...pub.map(n => ({ id: n.slug, title: n.title, summary: n.excerpt || "", content: n.content || "", date: day(n.published_at), category: n.category, attachment: n.attachment_url || "", image: n.featured_image || "", notify: n.notify, pinned: n.is_pinned, private: false })),
        ...priv.map(n => ({ id: n.slug, title: n.title, summary: "", date: day(n.published_at), category: n.category, notify: true, pinned: false, private: true }))
      ];
    },
    "data/events.json": async (o = {}) => {
      const db = await client();
      let q = db.from("events").select(EVENT_COLS).eq("status", "published");
      if (o.scope === "upcoming") q = q.gte("event_date", today()).order("event_date", { ascending: true });
      else if (o.scope === "past") q = q.lt("event_date", today()).order("event_date", { ascending: false });
      else q = q.order("event_date", { ascending: true });
      return (await q.limit(o.limit || 100).then(ok)).map(e => ({ id: e.slug, title: e.title, date: e.event_date, category: e.category || "Event", image: e.featured_image || "", description: e.description || "", details: e.details || e.description || "", venue: e.location || "", startTime: (e.start_time || "").slice(0, 5), endTime: (e.end_time || "").slice(0, 5), registration: e.registration_url || "" }));
    },
    "data/achievements.json": async (o = {}) => {
      const db = await client();
      return (await db.from("achievements").select("id,title,description,details,achievement_date,category,featured_image,is_featured").eq("status", "published").order("achievement_date", { ascending: false }).limit(o.limit || 100).then(ok))
        .map(a => ({ id: a.id, title: a.title, date: a.achievement_date, year: day(a.achievement_date).slice(0, 4), category: a.category || "Achievement", image: a.featured_image || "", description: a.description || "", details: a.details || a.description || "" }));
    },
    "data/activities.json": async (o = {}) => {
      const db = await client();
      return (await db.from("activities").select("id,title,description,details,activity_date,location,featured_image").eq("status", "published").order("activity_date", { ascending: false }).limit(o.limit || 100).then(ok))
        .map(a => ({ id: a.id, title: a.title, date: a.activity_date, year: day(a.activity_date).slice(0, 4), category: "Activity", image: a.featured_image || "", description: a.description || "", details: a.details || a.description || "", venue: a.location || "" }));
    },
    "data/executive-members.json": async () => {
      const db = await client();
      const rows = await db.from("executive_members").select("id,name,position,year,session,department,bio,photo_url,facebook_url,instagram_url,linkedin_url,sort_order").eq("status", "published")
        .order("year", { ascending: false }).order("sort_order", { ascending: true }).limit(500).then(ok);
      const groups = new Map();
      for (const m of rows) {
        if (!groups.has(m.year)) groups.set(m.year, { year: m.year, members: [] });
        const social = {}; if (m.facebook_url) social.facebook = m.facebook_url; if (m.instagram_url) social.instagram = m.instagram_url; if (m.linkedin_url) social.linkedin = m.linkedin_url;
        groups.get(m.year).members.push({ id: m.id, name: m.name, position: m.position, photo: m.photo_url || "", session: m.session || "", department: m.department || "", bio: m.bio || "", social });
      }
      return [...groups.values()];
    },
    "data/gallery.json": async (o = {}) => {
      const db = await client();
      let q = db.from("gallery").select("id,title,description,image_url,category,event_date,is_featured,sort_order").eq("status", "published");
      q = o.highlights ? q.order("is_featured", { ascending: false }).order("event_date", { ascending: false, nullsFirst: false }) : q.order("event_date", { ascending: false, nullsFirst: false }).order("sort_order", { ascending: true });
      return (await q.limit(o.limit || 300).then(ok)).map(g => ({ id: g.id, title: g.title || "HACDC moment", category: (g.category || "events").toLowerCase(), year: day(g.event_date).slice(0, 4), type: "image", src: g.image_url, thumbnail: g.image_url, alt: g.description || g.title || "HACDC gallery photo", caption: g.title || "", featured: g.is_featured }));
    },
    "data/tournaments.json": async () => {
      const db = await client();
      const ts = await db.from("tournaments").select("id,name,slug,description,category,start_date,end_date,stage,status,points_win,points_draw,points_loss,bye_counts_as_win,rank_by,cover_url,champion_team_id,runner_up_team_id")
        .eq("status", "published").order("start_date", { ascending: false, nullsFirst: false }).limit(100).then(ok);
      if (!ts.length) return [];
      const ids = ts.map(t => t.id);
      const [teams, matches] = await Promise.all([
        db.from("tournament_teams").select("id,tournament_id,name,logo_url,group_name,sort_order,is_semifinalist,is_finalist").in("tournament_id", ids).order("sort_order").limit(3000).then(ok),
        db.from("tournament_matches").select("id,tournament_id,round_name,round_no,match_type,match_no,team_a_id,team_b_id,is_bye,scheduled_at,venue,team_a_marks,team_b_marks,status,result,winner_id").in("tournament_id", ids).order("round_no").limit(6000).then(ok)
      ]);
      return ts.map(t => ({ ...t, teams: teams.filter(x => x.tournament_id === t.id), matches: matches.filter(x => x.tournament_id === t.id) }));
    },
    "data/member-experiences.json": async () => {
      const db = await client();
      return (await db.from("testimonials").select("name,designation,content,is_featured").eq("status", "published").eq("approval", "approved").order("is_featured", { ascending: false }).limit(20).then(ok))
        .map(t => ({ name: t.name, role: t.designation || "", quote: t.content }));
    }
  };

  async function settings() {
    return memo("settings", async () => {
      const db = await client();
      const rows = await db.from("website_settings").select("setting_key,setting_value").in("setting_key", ["settings", "social", "hero_slides", "branding"]).then(ok);
      return Object.fromEntries(rows.map(r => [r.setting_key, r.setting_value]));
    });
  }

  window.HACDC = {
    enabled,
    siteUrl: cfg.SITE_URL || location.origin,
    handles: path => enabled && Object.prototype.hasOwnProperty.call(fetchers, path),
    load: (path, opts) => memo(path + JSON.stringify(opts || {}), () => fetchers[path](opts)),
    settings,
    /** Private notice: the password is verified INSIDE the database. Returns the notice, or null when the password is wrong. */
    async unlockNotice(slug, password) {
      const db = await client();
      const { data, error } = await db.rpc("get_private_notice", { p_slug: slug, p_password: password });
      if (error) throw new Error(error.message);
      const n = data && data[0]; if (!n) return null;
      return { id: n.slug, title: n.title, summary: n.excerpt || "", content: n.content || "", date: day(n.published_at), category: n.category, private: true };
    },
    /** Apply admin-managed overrides (social links, hero images) to home.json data. */
    async applyHome(home) {
      try {
        const s = await settings();
        const social = s.social || {};
        const labels = { facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", linkedin: "LinkedIn" };
        const links = Object.keys(labels).filter(k => social[k] && social[k].enabled && /^https?:\/\//.test(social[k].url || "")).map(k => ({ platform: k, label: labels[k], url: social[k].url }));
        if (links.length) home.hero = { ...home.hero, social: links };
        const slides = (Array.isArray(s.hero_slides) ? s.hero_slides : []).filter(x => x.page === "home" && x.enabled && x.desktopImage && /^https?:\/\//.test(x.desktopImage)).sort((a, b) => (a.order || 0) - (b.order || 0));
        if (slides.length) home.hero = { ...home.hero, images: slides.map(x => x.desktopImage) };
      } catch (e) { console.warn("Could not apply admin overrides", e); }
      return home;
    },
    /** Logo chosen in Admin > Logo & Branding (header + footer). Cached so the logo does not flicker on the next visit. */
    async applyBranding() {
      const KEY = "hacdc-logo";
      const apply = url => {
        if (!/^https?:\/\//.test(url || "")) return;
        document.querySelectorAll(".brand-logo img").forEach(img => { if (!img.dataset.def) img.dataset.def = img.getAttribute("src"); if (img.src !== url) { img.onerror = () => { img.onerror = null; img.src = img.dataset.def; }; img.removeAttribute("srcset"); img.src = url; } });
      };
      try { apply(localStorage.getItem(KEY)); } catch (e) {}
      try {
        const b = (await settings()).branding || {};
        const url = /^https?:\/\//.test(b.logoOnDark || "") ? b.logoOnDark : "";
        try { url ? localStorage.setItem(KEY, url) : localStorage.removeItem(KEY); } catch (e) {}
        if (url) apply(url);
        else document.querySelectorAll(".brand-logo img").forEach(img => { if (img.dataset.def) img.src = img.dataset.def; });
        if (b.alt) document.querySelectorAll(".brand-logo img").forEach(img => { img.alt = b.alt; });
      } catch (e) { /* keep default logo */ }
    },
    /** Maintenance message from Admin > Settings (shown as a banner, the site stays usable). */
    async maintenance() { try { const s = (await settings()).settings; return s && s.maintenance ? String(s.maintenanceMessage || "") : ""; } catch (e) { return ""; } }
  };
})();
