/* ==========================================================================
   HACDC — single global JavaScript entry (v2.0)
   Sections (each one is marked with START SECTION / END SECTION):
     1  Core helpers & data loading     8  Home page
     2  Scroll animations (WOW)         9  About page (history merged in)
     3  Preloader                      10  Navigation & header
     4  Carousel                       11  Gallery page
     5  Icons                          12  Executive members page
     6  Shared helpers                 13  Notices, Notifications, Contact
     7  Cards, popup, member card      14  Boot
   ========================================================================== */
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const safeText = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  /* *word* -> <em>word</em>, \n -> <br> (safe: input is escaped first) */
  const rich = t => safeText(t).replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
  const safeUrl = u => /^(https?:|mailto:|assets\/|[\w./#-]+$)/i.test(String(u || "")) ? safeText(u) : "#";
  const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FALLBACK_IMAGES = ["assets/images/carousel-1.jpg", "assets/images/carousel-2.jpg", "assets/images/about.jpg", "assets/images/team-1.jpg", "assets/images/team-2.jpg", "assets/images/team-3.jpg"];

  /* ===================================================================
     START SECTION: CORE HELPERS & DATA LOADING
     =================================================================== */
  /* ---------- page-ready queue (animations start after the preloader) ---------- */
  let pageReady = false; const readyQueue = [];
  const onReady = fn => pageReady ? fn() : readyQueue.push(fn);

  /* Content comes from Supabase (assets/js/hacdc-data.js) when configured; otherwise from the static /data files (local preview). */
  async function getJSON(path, opts) {
    if (window.HACDC && window.HACDC.handles(path)) return window.HACDC.load(path, opts);
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Unable to load ${path}`);
    return response.json();
  }
  const tryJSON = async (path, fallback, opts) => { try { return await getJSON(path, opts); } catch (e) { console.warn(e); return fallback; } };

  async function loadComponent(target, path) {
    const mount = $(target); if (!mount) return;
    try { const response = await fetch(path); if (!response.ok) throw new Error(response.status); mount.innerHTML = await response.text(); }
    catch (error) { console.warn(`Could not load ${path}. Run the site through a local web server.`, error); }
  }

  /* =================================================================
     END SECTION: CORE HELPERS & DATA LOADING
     ================================================================= */

  /* ===================================================================
     START SECTION: SCROLL ANIMATIONS (WOW)
     =================================================================== */
  /* ---------- WOW-style scroll animations (animate.css keyframes live in main.css) ---------- */
  let wowObserver;
  function playWow(el) {
    const name = el.dataset.wow || "fadeInUp";
    el.style.animationDelay = el.dataset.wowDelay || "0s";
    el.classList.add("animated", name);
    const done = e => { if (e.target !== el) return; el.removeEventListener("animationend", done); el.classList.remove("animated", name); el.classList.add("wow-done"); el.style.animationDelay = ""; };
    el.addEventListener("animationend", done);
  }
  function observeWow(root = document) {
    const nodes = $$("[data-wow]:not([data-wow-seen]),.reveal:not([data-wow-seen])", root);
    if (!nodes.length) return;
    nodes.forEach(n => n.setAttribute("data-wow-seen", "1"));
    onReady(() => {
      if (!("IntersectionObserver" in window) || reduceMotion) { nodes.forEach(n => n.classList.add("wow-done")); return; }
      wowObserver = wowObserver || new IntersectionObserver(entries => entries.forEach(e => { if (!e.isIntersecting) return; wowObserver.unobserve(e.target); playWow(e.target); }));
      nodes.forEach(n => wowObserver.observe(n));
    });
  }
  const wow = (name, delay) => `data-wow="${name}" data-wow-delay="${delay}s"`;
  const stagger = (i, step = 0.2, start = 0.1) => (start + (i % 4) * step).toFixed(1);

  /* =================================================================
     END SECTION: SCROLL ANIMATIONS (WOW)
     ================================================================= */

  /* ===================================================================
     START SECTION: PRELOADER
     =================================================================== */
  /* ---------- preloader (cinematic torch ignition) ---------- */
  function initPreloader() {
    const loader = $("#sitePreloader");
    const KEY = "hacdcTorchLit";
    const returning = !!loader && loader.classList.contains("is-return");
    /* first visit lets the ignition finish; later pages in the same session stay brief */
    const minShow = reduceMotion ? 500 : (returning ? 900 : 2900);
    let loaded = false, minDone = false, started = false;

    /* missing torch artwork: fall back to the full icon, then to text + line only */
    if (loader) {
      const layers = $$(".torch-layer", loader), full = $(".torch-full", loader);
      const useFallback = () => {
        if (loader.classList.contains("is-fallback")) return;
        loader.classList.add("is-fallback");
        if (full) {
          full.addEventListener("error", () => loader.classList.add("is-failed"), { once: true });
          full.src = full.dataset.src || "";
        } else loader.classList.add("is-failed");
      };
      layers.forEach(img => {
        img.addEventListener("error", useFallback, { once: true });
        if (img.complete && img.naturalWidth === 0) useFallback();
      });
    }

    const hide = () => {
      if (started) return; started = true; pageReady = true;
      try { sessionStorage.setItem(KEY, "1"); } catch (e) { /* storage unavailable */ }
      document.body.classList.add("page-ready");
      if (loader) {
        loader.setAttribute("aria-busy", "false");
        loader.classList.add("is-hidden");
        setTimeout(() => loader.remove(), 1000);
      }
      readyQueue.splice(0).forEach(fn => fn());
    };
    const tryHide = () => { if (loaded && minDone) hide(); };

    /* the minimum display time counts from when the page started loading */
    const elapsed = window.performance && performance.now ? performance.now() : 0;
    setTimeout(() => { minDone = true; tryHide(); }, Math.max(0, minShow - elapsed));
    if (document.readyState === "complete") { loaded = true; tryHide(); }
    else window.addEventListener("load", () => { loaded = true; tryHide(); }, { once: true });
    setTimeout(hide, 6500); /* never keep the preloader up indefinitely */
  }

  /* =================================================================
     END SECTION: PRELOADER
     ================================================================= */

  /* ===================================================================
     START SECTION: CAROUSEL
     =================================================================== */
  /* ---------- generic looping carousel (owl-carousel-like: slide, clones, dots, swipe, center mode) ---------- */
  function makeCarousel(root, opts) {
    const o = Object.assign({ autoplay: 5000, speed: 1000, center: false, gap: 0, visible: () => 1, dots: null, prev: null, next: null }, opts);
    const viewport = $(".carousel-viewport", root), track = $(".carousel-track", root);
    if (!viewport || !track) return;
    const items = [...track.children], n = items.length; if (!n) return;
    items.forEach((el, i) => { el.dataset.i = i; });
    const dots = o.dots ? $$("button", o.dots) : [];
    let cur = 0, k = 0, vis = 1, busy = false, timer = null;
    const kids = () => [...track.children];
    function build() {
      $$(".is-clone", track).forEach(c => c.remove());
      vis = o.visible();
      k = n > 1 ? Math.min(n, vis + 1) : 0;
      if (k) {
        const mk = el => { const c = el.cloneNode(true); c.classList.add("is-clone"); c.setAttribute("aria-hidden", "true"); c.setAttribute("inert", ""); return c; };
        track.prepend(...items.slice(n - k).map(mk)); track.append(...items.slice(0, k).map(mk));
      }
    }
    function place(animate) {
      const vw = viewport.clientWidth, w = (vw - o.gap * (vis - 1)) / vis, pos = k + cur;
      kids().forEach(el => { el.style.flex = `0 0 ${w}px`; el.style.marginRight = o.gap + "px"; });
      const x = o.center ? vw / 2 - (pos * (w + o.gap) + w / 2) : -(pos * (w + o.gap));
      track.style.transition = animate && !reduceMotion ? `transform ${o.speed}ms ease` : "none";
      track.style.transform = `translate3d(${x}px,0,0)`;
    }
    function mark() {
      const li = ((cur % n) + n) % n;
      kids().forEach((el, idx) => { el.classList.toggle("active", Number(el.dataset.i) === li); el.classList.toggle("is-center", o.center && idx === k + cur); });
      dots.forEach((d, i) => d.classList.toggle("active", i === li));
    }
    function go(i) {
      if (busy || n < 2) return; busy = true; cur = i; place(true); mark();
      setTimeout(() => { if (cur < 0) cur += n; else if (cur >= n) cur -= n; place(false); mark(); busy = false; }, reduceMotion ? 0 : o.speed + 40);
    }
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => { stop(); if (o.autoplay && n > 1 && !reduceMotion) timer = setInterval(() => go(cur + 1), o.autoplay); };
    const user = fn => () => { fn(); start(); };
    o.prev?.addEventListener("click", user(() => go(cur - 1)));
    o.next?.addEventListener("click", user(() => go(cur + 1)));
    dots.forEach((d, i) => d.addEventListener("click", user(() => go(i))));
    let sx = null;
    viewport.addEventListener("pointerdown", e => { sx = e.clientX; });
    viewport.addEventListener("pointerup", e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) { dx < 0 ? go(cur + 1) : go(cur - 1); start(); } });
    viewport.addEventListener("pointercancel", () => { sx = null; });
    let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { build(); place(false); mark(); }, 120); });
    build(); place(false); mark(); start();
  }

  /* =================================================================
     END SECTION: CAROUSEL
     ================================================================= */

  /* ===================================================================
     START SECTION: ICONS (inline SVG, no external library)
     =================================================================== */
  const svg = inner => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">${inner}</svg>`;
  const STROKE = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    facebook: svg('<path fill="currentColor" d="M14.2 21v-8h2.7l.4-3.2h-3.1V7.8c0-.9.3-1.5 1.6-1.5h1.7V3.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.4H8.4V13h2.7v8z"/>'),
    instagram: svg(`<rect x="3.5" y="3.5" width="17" height="17" rx="5" ${STROKE}/><circle cx="12" cy="12" r="4" ${STROKE}/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor"/>`),
    youtube: svg(`<rect x="2.8" y="5.5" width="18.4" height="13" rx="4" ${STROKE}/><path d="m10.2 9.2 4.6 2.8-4.6 2.8z" fill="currentColor"/>`),
    linkedin: svg('<path fill="currentColor" d="M5.2 9.2h3v9.6h-3zM6.7 4.5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zM10.2 9.2h2.9v1.3c.5-.9 1.6-1.6 3.1-1.6 3 0 3.6 2 3.6 4.5v5.4h-3v-4.8c0-1.2 0-2.6-1.6-2.6s-1.8 1.2-1.8 2.5v4.9h-3z"/>'),
    twitter: svg('<path fill="currentColor" d="M4 4h4.2l4.1 5.6L17.2 4H20l-6.4 7.4L20.4 20h-4.2l-4.4-6-5.2 6H3.8l6.9-7.9z"/>'),
    email: svg(`<rect x="3" y="5.5" width="18" height="13" rx="3" ${STROKE}/><path d="m4 8 8 5.5L20 8" ${STROKE}/>`),
    calendar: svg(`<rect x="3.5" y="5" width="17" height="15.5" rx="3" ${STROKE}/><path d="M8 3v4M16 3v4M3.5 10h17" ${STROKE}/>`),
    pin: svg(`<path d="M12 21s7-5.6 7-11a7 7 0 0 0-14 0c0 5.4 7 11 7 11z" ${STROKE}/><circle cx="12" cy="10" r="2.5" ${STROKE}/>`),
    arrow: svg('<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')
  };
  const SOCIAL_LABELS = { facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", linkedin: "LinkedIn", twitter: "X (Twitter)", email: "Email" };

  /* Accepts {facebook:"url"} or [{platform,url,label}] and returns <a> icon buttons */
  function socialLinks(social, cls = "social-btn") {
    let list = [];
    if (Array.isArray(social)) list = social.map(s => ({ key: s.platform, url: s.url, label: s.label }));
    else if (social && typeof social === "object") list = Object.keys(social).map(k => ({ key: k, url: social[k] }));
    return list.filter(s => s.url && ICONS[s.key]).map(s => {
      const label = s.label || SOCIAL_LABELS[s.key] || s.key;
      const href = s.key === "email" ? "mailto:" + safeText(s.url) : safeUrl(s.url);
      return `<a class="${cls}" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${safeText(label)}" title="${safeText(label)}">${ICONS[s.key]}</a>`;
    }).join("");
  }
  /* =================================================================
     END SECTION: ICONS
     ================================================================= */

  /* ===================================================================
     START SECTION: SHARED HELPERS (buttons, dates, section headings)
     =================================================================== */
  const cleanLabel = t => String(t || "").replace(/\s*[↗→]\s*$/, "");
  /* Professional button: label + animated arrow icon */
  const button = (b, cls = "button-primary") => b && b.text ? `<a class="button ${cls}" href="${safeUrl(b.href)}"><span>${safeText(cleanLabel(b.text))}</span>${ICONS.arrow}</a>` : "";
  const formatDate = (iso, fallback = "") => { const d = iso ? new Date(iso) : null; return d && !isNaN(d) ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : fallback; };
  /* Cut a long paragraph at a word boundary and add an ellipsis */
  const truncate = (text, max) => { const t = String(text || "").trim(); if (t.length <= max) return t; return t.slice(0, max).replace(/\s+\S*$/, "").replace(/[.,;:!?\s]+$/, "") + "…"; };
  const sectionHead = (s, delay = 0.1) => `<div class="section-head" ${wow("fadeInUp", delay)}><h6 class="section-title"><span>${safeText(s.label)}</span></h6><h2>${rich(s.title)}</h2>${s.text ? `<p>${safeText(s.text)}</p>` : ""}</div>`;
  const moreLink = s => s.linkText ? `<div class="section-action" ${wow("fadeInUp", 0.1)}>${button({ text: s.linkText, href: s.linkHref }, "button-ghost")}</div>` : "";
  const emptyBox = msg => `<div class="empty-state">${msg}</div>`;

  /* Puzzle (masonry) layout helpers: every block of tiles fills a 4-column (desktop) or 2-column (mobile) grid with no gaps. Spans = [cols, rows] */
  const DESK_FULL = [[2,2],[1,1],[1,2],[1,1],[1,2],[2,1],[1,2],[2,1]];
  const DESK_TAIL = { 1:[[4,2]], 2:[[2,2],[2,2]], 3:[[2,2],[2,1],[2,1]], 4:[[2,2],[1,1],[1,1],[2,1]], 5:[[2,2],[1,1],[1,1],[1,1],[1,1]], 6:[[2,2],[1,1],[1,2],[1,1],[2,1],[2,1]], 7:[[2,2],[1,1],[1,2],[1,1],[1,1],[1,1],[2,1]] };
  const MOB_FULL = [[2,2],[1,1],[1,2],[1,1],[2,1]];
  const MOB_TAIL = { 1:[[2,2]], 2:[[1,2],[1,2]], 3:[[2,1],[1,1],[1,1]], 4:[[2,1],[1,2],[1,1],[1,1]] };
  function spans(n, full, tail) {
    const out = [], blocks = Math.floor(n / full.length), rest = n % full.length;
    for (let b = 0; b < blocks; b++) out.push(...full);
    if (rest) out.push(...(tail[rest] || []));
    while (out.length < n) out.push([1, 1]);
    return out;
  }
  /* =================================================================
     END SECTION: SHARED HELPERS
     ================================================================= */

  /* ===================================================================
     START SECTION: INFO CARD (Achievements + Events) AND DETAIL POPUP
     Card = image, name, date, short description, "Read More" button.
     "Read More" opens a popup with the full description.
     =================================================================== */
  const detailStore = { achievement: [], event: [] };
  let detailModal = null, detailLastFocus = null;

  const infoCard = (x, i, kind) => {
    const dateText = formatDate(x.date, x.year ? String(x.year) : "");
    const img = x.image || FALLBACK_IMAGES[i % FALLBACK_IMAGES.length];
    const place = (kind === "event" || kind === "activity") && x.venue ? `<span class="info-venue">${ICONS.pin}<span>${safeText(x.venue)}</span></span>` : "<span></span>";
    return `<article class="info-card" ${wow("fadeInUp", stagger(i, 0.15))}>
      <div class="info-card-media"><img src="${safeText(img)}" alt="${safeText(x.title || "")}" loading="lazy"><span class="info-chip">${safeText(x.category || (kind === "event" ? "Event" : "Achievement"))}</span></div>
      <div class="info-card-body">${dateText ? `<time class="info-date">${ICONS.calendar}<span>${safeText(dateText)}</span></time>` : ""}<h3>${safeText(x.title)}</h3><p>${safeText(x.description || "")}</p></div>
      <div class="info-card-foot">${place}<button type="button" class="button button-outline btn-sm" data-detail="${kind}" data-index="${i}" aria-haspopup="dialog">Read More${ICONS.arrow}</button></div>
    </article>`;
  };

  function ensureDetailModal() {
    if (detailModal) return detailModal;
    detailModal = document.createElement("div");
    detailModal.className = "detail-modal";
    detailModal.id = "detailModal";
    detailModal.setAttribute("role", "dialog");
    detailModal.setAttribute("aria-modal", "true");
    detailModal.setAttribute("aria-labelledby", "detailTitle");
    detailModal.setAttribute("aria-hidden", "true");
    detailModal.inert = true;
    detailModal.innerHTML = `<div class="detail-backdrop" data-close></div><div class="detail-card" tabindex="-1"><button type="button" class="detail-close" aria-label="Close details" data-close>×</button><div class="detail-media"><img alt=""></div><div class="detail-content"><div class="detail-meta"></div><h3 id="detailTitle"></h3><div class="detail-text"></div><div class="detail-extra"></div></div></div>`;
    document.body.appendChild(detailModal);
    detailModal.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeDetail(); });
    /* keyboard: Escape closes, Tab stays inside the popup */
    document.addEventListener("keydown", e => {
      if (!detailModal.classList.contains("open")) return;
      if (e.key === "Escape") { e.preventDefault(); closeDetail(); return; }
      if (e.key !== "Tab") return;
      const focusable = $$("button, a[href]", detailModal);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    return detailModal;
  }
  function openDetail(kind, index) {
    const x = (detailStore[kind] || [])[index]; if (!x) return;
    const m = ensureDetailModal();
    detailLastFocus = document.activeElement;
    const img = $(".detail-media img", m);
    img.src = x.image || FALLBACK_IMAGES[index % FALLBACK_IMAGES.length]; img.alt = x.title || "";
    const dateText = formatDate(x.date, x.year ? String(x.year) : "");
    $(".detail-meta", m).innerHTML = `<span class="info-chip static">${safeText(x.category || (kind === "event" ? "Event" : kind === "activity" ? "Activity" : "Achievement"))}</span>${dateText ? `<time class="info-date">${ICONS.calendar}<span>${safeText(dateText)}</span></time>` : ""}`;
    $("#detailTitle", m).textContent = x.title || "";
    $(".detail-text", m).innerHTML = String(x.details || x.description || "").split(/\n{2,}/).filter(Boolean).map(p => `<p>${safeText(p).replace(/\n/g, "<br>")}</p>`).join("");
    $(".detail-extra", m).innerHTML = (kind === "event" || kind === "activity") && x.venue ? `<span class="info-venue">${ICONS.pin}<span>${safeText(x.venue)}</span></span>` : "";
    if (kind === "event" && x.registration) $(".detail-extra", m).innerHTML += `<a class="button button-primary btn-sm" href="${safeUrl(x.registration)}" target="_blank" rel="noopener">Register ↗</a>`;
    if (kind === "event" && (x.startTime || x.endTime)) $(".detail-meta", m).insertAdjacentHTML("beforeend", `<span class="info-date"><span>${safeText([x.startTime, x.endTime].filter(Boolean).join(" – "))}</span></span>`);
    m.inert = false; m.classList.add("open"); m.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    $(".detail-card", m).scrollTop = 0;
    requestAnimationFrame(() => $(".detail-close", m)?.focus());
  }
  function closeDetail() {
    if (!detailModal) return;
    detailModal.classList.remove("open"); detailModal.setAttribute("aria-hidden", "true"); detailModal.inert = true;
    document.body.style.overflow = "";
    if (detailLastFocus && typeof detailLastFocus.focus === "function") detailLastFocus.focus();
    detailLastFocus = null;
  }
  /* One click listener per container (event delegation) */
  function bindDetailButtons(root) {
    root.addEventListener("click", e => { const b = e.target.closest("[data-detail]"); if (b) openDetail(b.dataset.detail, Number(b.dataset.index)); });
  }
  /* =================================================================
     END SECTION: INFO CARD AND DETAIL POPUP
     ================================================================= */

  /* ===================================================================
     START SECTION: MEMBER CARD (Executive board)
     Card = image, name, position, social links.
     The President card gets a different (featured) design.
     =================================================================== */
  const rankOf = pos => {
    const p = String(pos || "").trim().toLowerCase();
    if (p === "president") return 0;
    if (/(co[- ]?president|vice[- ]?president)/.test(p)) return 1;
    if (/general secretary/.test(p)) return 2;
    if (/secretary/.test(p)) return 3;
    if (/treasurer/.test(p)) return 4;
    return 9;
  };
  const isPresident = m => rankOf(m.position) === 0;
  /* President first, then Co/Vice President, Secretary, Treasurer, then file order */
  const sortMembers = list => list.map((m, i) => ({ m, i })).sort((a, b) => rankOf(a.m.position) - rankOf(b.m.position) || a.i - b.i).map(o => o.m);

  const memberCard = (m, i = 0, featured = false) => {
    const president = isPresident(m);
    const links = socialLinks(m.social);
    const cls = ["member-card", president ? "is-president" : "", featured ? "is-featured" : ""].filter(Boolean).join(" ");
    return `<article class="${cls}" ${wow("fadeInUp", stagger(i, 0.15))}>
      <div class="member-photo"><img src="${safeText(m.photo || "assets/images/team-1.jpg")}" alt="${safeText(m.name || "Committee member")}" loading="lazy">${president ? `<span class="member-badge">★ President</span>` : ""}</div>
      <div class="member-info"><h4>${safeText(m.name || "Name to be added")}</h4><p class="member-role">${safeText(m.position || "Member")}</p>${links ? `<div class="member-social">${links}</div>` : ""}</div>
    </article>`;
  };
  /* =================================================================
     END SECTION: MEMBER CARD
     ================================================================= */


  /* ===================================================================
     START SECTION: HERO SLIDER + TYPING LINE
     =================================================================== */
  /* ---------- original hero: crossfade background slider + typing line ---------- */
  function initHero() {
    const slides = $$(".hero-slide"); if (!slides.length) return;
    const dots = $$("#heroDots button"); let index = 0, timer;
    const show = n => { index = (n + slides.length) % slides.length; slides.forEach((el, i) => el.classList.toggle("active", i === index)); dots.forEach((el, i) => el.classList.toggle("active", i === index)); };
    const next = () => show(index + 1);
    const start = () => { timer = setInterval(next, 5500); }, restart = () => { clearInterval(timer); start(); };
    dots.forEach((d, i) => d.addEventListener("click", () => { show(i); restart(); }));
    if (slides.length > 1) start();
    const typed = $("#heroTypedText");
    if (typed) { const phrases = (typed.dataset.typed || "").split("|").filter(Boolean); let pi = 0, ci = phrases[0]?.length || 0, deleting = true;
      const tick = () => { if (!phrases.length) return; const word = phrases[pi]; ci += deleting ? -1 : 1; typed.textContent = word.slice(0, Math.max(0, ci)); let delay = deleting ? 48 : 82;
        if (!deleting && ci >= word.length) { deleting = true; delay = 1500; } else if (deleting && ci <= 0) { deleting = false; pi = (pi + 1) % phrases.length; delay = 350; }
        setTimeout(tick, delay); };
      setTimeout(tick, 1700); }
  }

  /* =================================================================
     END SECTION: HERO SLIDER + TYPING LINE
     ================================================================= */

  /* ===================================================================
     START SECTION: HOME PAGE (content from data/home.json + other data files)
     Order: Hero > About preview > Achievements > Events > Executive board
            > Gallery highlights > Member testimonials > Call to action
     =================================================================== */
  async function initHome() {
    const root = $("#homeRoot"); if (!root) return;
    const [home, ach, ev, mem, exe, gal] = await Promise.all([
      tryJSON("data/home.json", null), tryJSON("data/achievements.json", [], { limit: 6 }), tryJSON("data/events.json", [], { scope: "upcoming", limit: 6 }),
      tryJSON("data/member-experiences.json", []), tryJSON("data/executive-members.json", []), tryJSON("data/gallery.json", [], { highlights: true, limit: 8 })
    ]);
    const act = window.HACDC && window.HACDC.enabled ? await tryJSON("data/activities.json", [], { limit: 3 }) : [];
    if (home && window.HACDC && window.HACDC.enabled) await window.HACDC.applyHome(home);
    if (!home) { root.innerHTML = `<div class="container section">${emptyBox("This page could not be loaded right now. Please refresh or try again later.")}</div>`; return; }
    const sec = home.sections || {};

    /* ---- START: HERO ---- */
    const h = home.hero || {}, imgs = h.images && h.images.length ? h.images : FALLBACK_IMAGES.slice(0, 3);
    const social = socialLinks(h.social, "hero-social-link");
    const hero = `<section class="hero-section hero-slider" aria-label="HACDC introduction">
      <div class="hero-slides" aria-hidden="true">${imgs.map((src, i) => `<div class="hero-slide${i === 0 ? " active" : ""}" style="background-image:url('${safeText(src)}')"></div>`).join("")}</div>
      <div class="hero-overlay"></div>
      <div class="container hero-content hero-content-centered"><div class="hero-copy hero-copy-centered">
        <h1>${rich(h.title)}</h1>
        ${(h.typed || []).length ? `<p class="hero-typed-line"><span id="heroTypedText" data-typed="${safeText(h.typed.join("|"))}">${safeText(h.typed[0])}</span><span class="typed-cursor" aria-hidden="true">|</span></p>` : ""}
        <div class="hero-actions">${button(h.primary, "button-primary")}${button(h.secondary, "button-ghost")}</div>
        ${social ? `<div class="hero-social" aria-label="Follow HACDC on social media">${social}</div>` : ""}
      </div></div>
      ${imgs.length > 1 ? `<div class="hero-slider-controls" aria-label="Hero image indicators"><div class="hero-dots" id="heroDots">${imgs.map((_, i) => `<button type="button" class="${i === 0 ? "active" : ""}" aria-label="Show image ${i + 1}"></button>`).join("")}</div></div>` : ""}
    </section>`;
    /* ---- END: HERO ---- */

    /* ---- START: ABOUT PREVIEW (one paragraph only + Read More) ---- */
    const a = home.about;
    const about = a ? `<section class="section container" id="aboutPreview"><div class="about-grid">
      <div class="about-image" ${wow("fadeInUp", 0.1)}><img src="${safeText(a.image)}" alt="${safeText(a.imageAlt || "")}" loading="lazy"><div class="image-caption glass-card">${rich(a.caption)}</div></div>
      <div class="about-copy" ${wow("fadeInUp", 0.3)}><h6 class="section-title section-title-left"><span>${safeText(a.label)}</span></h6><h2>${rich(a.title)}</h2>
        <p class="about-preview-text">${safeText(truncate(a.text, a.previewChars || 380))}</p>
        <div class="about-actions">${button(a.button || { text: "Read More", href: "about.html" }, "button-primary")}</div>
      </div></div></section>` : "";
    /* ---- END: ABOUT PREVIEW ---- */

    /* ---- START: ACHIEVEMENTS (1 card / row on mobile, 2 on tablet, 3 on desktop) ---- */
    const sa = sec.achievements || { label: "Our Progress", title: "Achievements" };
    const achList = ach.slice(0, sa.limit || 6);
    detailStore.achievement = achList;
    const achievements = `<section class="section section-muted" id="achievements"><div class="container">${sectionHead(sa)}<div class="card-grid" id="achievementGrid">${achList.map((x, i) => infoCard(x, i, "achievement")).join("") || emptyBox("Achievements will be shared here soon.")}</div>${moreLink(sa)}</div></section>`;
    /* ---- END: ACHIEVEMENTS ---- */

    /* ---- START: EVENTS (same responsive card grid) ---- */
    const se = Object.assign({ linkText: window.HACDC && window.HACDC.enabled ? "All events" : "", linkHref: "events.html" }, sec.events || { label: "What’s Next", title: "Upcoming events" });
    const today = new Date(new Date().toDateString());
    const upcoming = ev.filter(x => !x.date || new Date(x.date) >= today).slice(0, se.limit || 6);
    detailStore.event = upcoming;
    const events = `<section class="section container" id="events">${sectionHead(se)}<div class="card-grid" id="eventGrid">${upcoming.map((x, i) => infoCard(x, i, "event")).join("") || emptyBox("Upcoming events will be announced here soon.")}</div>${moreLink(se)}</section>`;
    /* ---- START: ACTIVITIES (only shown when there is at least one published activity) ---- */
    const sac = Object.assign({ label: "What We Do", title: "Club *activities*", linkText: "All activities", linkHref: "activities.html" }, sec.activities || {});
    detailStore.activity = act;
    const activities = act.length ? `<section class="section section-muted" id="activities"><div class="container">${sectionHead(sac)}<div class="card-grid" id="activityGrid">${act.map((x, i) => infoCard(x, i, "activity")).join("")}</div>${moreLink(sac)}</div></section>` : "";
    /* ---- END: ACTIVITIES ---- */
    /* ---- END: EVENTS ---- */

    /* ---- START: EXECUTIVE BOARD PREVIEW (only the 3 main members of the current year) ---- */
    const group = Array.isArray(exe) ? [...exe].sort((p, q) => Number(q.year) - Number(p.year))[0] : null;
    const top3 = group?.members?.length ? sortMembers(group.members).slice(0, 3) : [];
    const sx = sec.executives || { label: "Leadership", title: "Executive board" };
    const executives = `<section class="section section-muted" id="executives"><div class="container">${sectionHead(sx)}<div class="member-grid">${top3.map((m, i) => memberCard(m, i)).join("") || emptyBox("Our executive board will be introduced here soon.")}</div>${moreLink(sx)}</div></section>`;
    /* ---- END: EXECUTIVE BOARD PREVIEW ---- */

    /* ---- START: GALLERY HIGHLIGHTS (puzzle layout) ---- */
    const sg = sec.gallery || { label: "Gallery", title: "Highlights" };
    const gItems = gal.slice(0, sg.limit || 8);
    const dS = spans(gItems.length, DESK_FULL, DESK_TAIL), mS = spans(gItems.length, MOB_FULL, MOB_TAIL);
    const galCards = gItems.map((x, i) => `<a class="gallery-card" href="gallery.html" style="--dc:${dS[i][0]};--dr:${dS[i][1]};--mc:${mS[i][0]};--mr:${mS[i][1]}" ${wow("zoomIn", stagger(i, 0.15))}><img src="${safeText(x.thumbnail || x.src || "")}" alt="${safeText(x.alt || x.title || "HACDC gallery")}" loading="lazy"><div class="gallery-card-info"><strong>${safeText(x.title || "HACDC moment")}</strong><span>${safeText(x.category || "Gallery")}${x.year ? " · " + safeText(x.year) : ""}</span></div></a>`).join("");
    const gallery = `<section class="section container" id="galleryHighlights">${sectionHead(sg)}<div class="gallery-grid home-puzzle">${galCards || emptyBox("Photos will be added to the gallery soon.")}</div>${moreLink(sg)}</section>`;
    /* ---- END: GALLERY HIGHLIGHTS ---- */

    /* ---- START: MEMBER TESTIMONIALS ---- */
    const quotes = mem.slice(0, 8).map(x => `<div class="testimonial-item"><div class="avatar">${safeText((x.name || "H").trim().charAt(0).toUpperCase())}</div><h5>${safeText(x.name || "HACDC Member")}</h5><p class="role">${safeText(x.role || x.batch || "")}</p><div class="testimonial-text"><p>“${safeText(x.quote || x.experience || "")}”</p></div></div>`).join("");
    const exp = `<section class="section section-muted" id="testimonials"><div class="container">${sectionHead(sec.experiences || { label: "Voices", title: "Member experiences" })}${quotes ? `<div class="testimonial-carousel" id="expCarousel" ${wow("fadeInUp", 0.1)}><div class="carousel-viewport"><div class="carousel-track">${quotes}</div></div><div class="carousel-dots" id="expDots">${mem.slice(0, 8).map((_, i) => `<button type="button" aria-label="Show experience ${i + 1}"></button>`).join("")}</div></div>` : emptyBox("Member experiences will be shared here soon.")}</div></section>`;
    /* ---- END: MEMBER TESTIMONIALS ---- */

    /* ---- START: CALL TO ACTION ---- */
    const c = home.cta;
    const cta = c ? `<section class="closing-cta"><div class="container"><div class="cta-inner" ${wow("fadeIn", 0.1)}><div><h6 class="section-title section-title-left"><span>${safeText(c.label)}</span></h6><h2>${rich(c.title)}</h2></div>${button(c.button, "button-light")}</div></div></section>` : "";
    /* ---- END: CALL TO ACTION ---- */

    root.innerHTML = hero + about + achievements + events + activities + executives + gallery + exp + cta;

    initHero();
    bindDetailButtons(root);
    const ec = $("#expCarousel");
    if (ec && mem.length) makeCarousel(ec, { autoplay: 3500, speed: 1000, center: true, gap: 24, visible: () => window.innerWidth < 900 ? 1 : 3, dots: $("#expDots") });
    observeWow(root);
  }
  /* =================================================================
     END SECTION: HOME PAGE
     ================================================================= */

  /* ===================================================================
     START SECTION: ABOUT PAGE (about + history merged, paragraphs only)
     Content from data/about.json. Images sit inside the text and the
     paragraphs wrap around them.
     =================================================================== */
  function applyPageMeta(d) {
    if (d.seo?.title) document.title = d.seo.title;
    if (d.hero?.title && $("#pageHeroTitle")) $("#pageHeroTitle").textContent = d.hero.title;
    if (d.hero?.text && $("#pageHeroText")) $("#pageHeroText").textContent = d.hero.text;
  }
  async function initAbout() {
    const root = $("#aboutRoot"); if (!root) return;
    const d = await tryJSON("data/about.json", null);
    if (!d || !(d.en || d.bn)) { root.innerHTML = `<div class="container section">${emptyBox("This page could not be loaded right now. Please refresh or try again later.")}</div>`; return; }

    /* ---- language: ?lang=bn  >  saved choice  >  defaultLang ---- */
    const LANGS = ["en", "bn"].filter(l => d[l]);
    let saved = null; try { saved = localStorage.getItem("hacdc-about-lang"); } catch (_) { /* storage blocked */ }
    const fromUrl = new URLSearchParams(location.search).get("lang");
    let lang = [fromUrl, saved, d.defaultLang, "en"].find(l => LANGS.includes(l));

    const paras = list => (list || []).map(p => `<p>${safeText(p)}</p>`).join("");
    function render() {
      const c = d[lang];
      document.documentElement.lang = lang;
      document.body.dataset.lang = lang;
      root.setAttribute("lang", lang);
      applyPageMeta(c);
      const desc = document.querySelector('meta[name="description"]');
      if (desc && c.seo?.description) desc.setAttribute("content", c.seo.description);
      const q = c.quote || {};
      const blocks = (c.sections || []).map((s, n) => {
        const left = s.imageSide === "left";
        const fig = s.image ? `<figure class="prose-figure ${left ? "is-left" : "is-right"}" ${wow(left ? "fadeInLeft" : "fadeInRight", 0.1)}><img src="${safeText(s.image.src)}" alt="${safeText(s.image.alt || "")}" loading="lazy">${s.image.caption ? `<figcaption>${safeText(s.image.caption)}</figcaption>` : ""}</figure>` : "";
        const chips = s.chips?.length ? `<ul class="about-chips" role="list">${s.chips.map(t => `<li>${safeText(t)}</li>`).join("")}</ul>` : "";
        const items = s.items?.length ? `<div class="about-items">${s.items.map((it, i) => `<article class="glass-panel about-item" ${wow("fadeInUp", 0.1 + i * 0.1)}><h3>${safeText(it.title)}</h3>${it.meta ? `<small>${safeText(it.meta)}</small>` : ""}<p>${safeText(it.text)}</p></article>`).join("")}</div>` : "";
        return `<!-- START: ${safeText(s.id)} -->
      <section class="section about-section${n % 2 ? " section-muted" : ""}" id="${safeText(s.id)}"><div class="container"><div class="about-article">
        <div class="about-head" ${wow("fadeInUp", 0.1)}><h6 class="section-title section-title-left"><span>${safeText(s.label)}</span></h6><h2>${rich(s.title)}</h2></div>
        <div class="prose-block">${fig}${paras(s.paragraphs)}${chips}${paras(s.after)}</div>
        ${items}
      </div></div></section>
      <!-- END: ${safeText(s.id)} -->`;
      }).join("");
      const quote = q.text ? `<section class="section"><div class="container"><div class="glass-panel quote-panel about-quote" ${wow("fadeInUp", 0.1)}><span class="quote-mark">“</span><p>${safeText(q.text)}</p><small>${safeText(q.label)}</small></div></div></section>` : "";
      root.innerHTML = blocks + quote;
      observeWow(root);
      $$(".lang-switch button").forEach(b => { const on = b.dataset.lang === lang; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
    }

    /* ---- language switch (inside the page hero) ---- */
    const heroBox = $(".page-hero-content");
    if (heroBox && LANGS.length > 1) {
      const sw = document.createElement("div");
      sw.className = "lang-switch"; sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "Language / ভাষা");
      sw.innerHTML = `<button type="button" data-lang="en" lang="en">English</button><button type="button" data-lang="bn" lang="bn">বাংলা</button>`;
      heroBox.appendChild(sw);
      sw.addEventListener("click", e => {
        const b = e.target.closest("button[data-lang]"); if (!b || b.dataset.lang === lang) return;
        lang = b.dataset.lang;
        try { localStorage.setItem("hacdc-about-lang", lang); } catch (_) { /* ignore */ }
        render();
      });
    }
    render();
    /* jump to #history (or any #section) once the content exists */
    if (location.hash.length > 1) requestAnimationFrame(() => { try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch (_) { /* ignore bad hash */ } });
  }
  /* =================================================================
     END SECTION: ABOUT PAGE
     ================================================================= */


  /* ===================================================================
     START SECTION: NAVIGATION, STICKY HEADER, BACK-TO-TOP
     =================================================================== */
  /* ---------- navigation, sticky header, back-to-top ---------- */
  function scrollToTopSmooth(duration = 1500) {
    const start = window.scrollY, html = document.documentElement;
    if (reduceMotion || !start) { window.scrollTo(0, 0); return; }
    const ease = t => t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
    html.style.scrollBehavior = "auto"; const t0 = performance.now();
    const step = now => { const p = Math.min((now - t0) / duration, 1); window.scrollTo(0, start * (1 - ease(p))); if (p < 1) requestAnimationFrame(step); else html.style.scrollBehavior = ""; };
    requestAnimationFrame(step);
  }
  function initNavigation() {
    const moreBtn = $("#bottomNavMore"), moreLabel = moreBtn ? $(".more-label", moreBtn) : null;
    const menu = $("#moreMenu"), scrim = $("#moreScrim"), bottomNav = $("#bottomNav");

    /* Bottom-nav 3-bar icon <-> X, with the option list popping up above that icon */
    const place = () => {
      if (!moreBtn || !menu) return;
      const b = moreBtn.getBoundingClientRect(), n = (bottomNav || moreBtn).getBoundingClientRect(), de = document.documentElement;
      menu.style.right = Math.max(8, de.clientWidth - b.right) + "px";
      menu.style.bottom = (de.clientHeight - n.top + 12) + "px";
    };
    const setMore = open => {
      if (!moreBtn || !menu) return;
      if (open) place();
      menu.classList.toggle("open", open);
      menu.inert = !open;
      scrim?.classList.toggle("visible", open);
      moreBtn.classList.toggle("is-open", open);
      moreBtn.setAttribute("aria-expanded", String(open));
      moreBtn.setAttribute("aria-label", open ? "Close more menu" : "Open more menu");
      if (moreLabel) moreLabel.textContent = open ? "Close" : "More";
    };
    const isOpen = () => Boolean(menu && menu.classList.contains("open"));
    moreBtn?.addEventListener("click", () => setMore(!isOpen()));
    scrim?.addEventListener("click", () => setMore(false));
    $$(".more-action").forEach(a => a.addEventListener("click", () => setMore(false)));
    document.addEventListener("keydown", e => { if (e.key === "Escape") setMore(false); });
    window.addEventListener("resize", () => { if (isOpen()) place(); }, { passive: true });
    /* the bottom bar only exists below 768px: close its popup if the screen grows past that */
    const desktopMQ = window.matchMedia("(min-width: 768px)");
    const onBreakpoint = e => { if (e.matches) setMore(false); };
    desktopMQ.addEventListener ? desktopMQ.addEventListener("change", onBreakpoint) : desktopMQ.addListener(onBreakpoint);

    const page = document.body.dataset.page;
    $$("[data-nav]").forEach(a => { if (a.dataset.nav === page) a.classList.add("active"); });
    if (moreBtn && ["executive", "notices"].includes(page)) moreBtn.classList.add("active");
    $$("a[data-nav]", $("#bottomNav") || document.createElement("div")).forEach(a => { if (a.dataset.nav === page) a.setAttribute("aria-current", "page"); });
    const header = $("#siteHeader"), top = $(".back-to-top");
    const onScroll = () => { const y = window.scrollY; header?.classList.toggle("is-stuck", y > 300); top?.classList.toggle("visible", y > 300); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    top?.addEventListener("click", () => scrollToTopSmooth(1500));
    const year = $("[data-year]"); if (year) year.textContent = new Date().getFullYear();
  }

  /* =================================================================
     END SECTION: NAVIGATION, STICKY HEADER, BACK-TO-TOP
     ================================================================= */

  /* ===================================================================
     START SECTION: GALLERY PAGE
     =================================================================== */
  /* ---------- Gallery ---------- */
  async function initGallery() {
    const grid = $("#galleryGrid"); if (!grid) return;
    let items = [];
    try { items = await getJSON("data/gallery.json", { limit: 300 }); if (!Array.isArray(items)) throw new Error("Gallery JSON must be an array"); }
    catch (e) { grid.innerHTML = '<div class="empty-state">The gallery could not be loaded right now. Please try again later.</div>'; return; }
    const lightbox = $("#galleryLightbox"), content = $(".lightbox-content", lightbox), caption = $(".lightbox-caption", lightbox);
    let visible = items.slice(), current = 0;
    function render() {
      if (!visible.length) { grid.innerHTML = '<div class="empty-state">Photos will be added to the gallery soon.</div>'; return; }
      const dSpan = spans(visible.length, DESK_FULL, DESK_TAIL), mSpan = spans(visible.length, MOB_FULL, MOB_TAIL);
      grid.innerHTML = visible.map((item, i) => `<article class="gallery-card" data-index="${i}" tabindex="0" style="--dc:${dSpan[i][0]};--dr:${dSpan[i][1]};--mc:${mSpan[i][0]};--mr:${mSpan[i][1]}" ${wow("zoomIn", stagger(i, 0.2))}><img src="${safeText(item.thumbnail || item.src)}" alt="${safeText(item.alt || item.title || "HACDC gallery item")}" loading="lazy"><div class="gallery-card-info"><strong>${safeText(item.title || "HACDC moment")}</strong><span>${safeText(item.category || "Gallery")} · ${safeText(item.year || "")}</span></div></article>`).join("");
      $$(".gallery-card", grid).forEach(card => { const open = () => { current = Number(card.dataset.index); show(); }; card.addEventListener("click", open); card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } }); });
      observeWow(grid);
    }
    function show() { const item = visible[current]; if (!item) return; content.innerHTML = item.type === "video" ? `<video controls autoplay playsinline src="${safeText(item.src)}"></video>` : `<img src="${safeText(item.src)}" alt="${safeText(item.alt || item.title || "Gallery image")}">`; caption.textContent = item.caption || item.title || ""; lightbox.classList.add("open"); lightbox.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; }
    function close() { lightbox.classList.remove("open"); lightbox.setAttribute("aria-hidden", "true"); content.innerHTML = ""; document.body.style.overflow = ""; }
    $(".lightbox-close", lightbox).addEventListener("click", close);
    $(".lightbox-prev", lightbox).addEventListener("click", () => { current = (current - 1 + visible.length) % visible.length; show(); });
    $(".lightbox-next", lightbox).addEventListener("click", () => { current = (current + 1) % visible.length; show(); });
    lightbox.addEventListener("click", e => { if (e.target === lightbox) close(); });
    document.addEventListener("keydown", e => { if (!lightbox.classList.contains("open")) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") $(".lightbox-prev", lightbox).click(); if (e.key === "ArrowRight") $(".lightbox-next", lightbox).click(); });
    const filters = $("#galleryFilters");
    if (filters && window.HACDC && window.HACDC.enabled) { /* build filter buttons from the categories in use (same markup as before) */
      const cats = [...new Set(items.map(x => (x.category || "").toLowerCase()).filter(Boolean))];
      const nice = c => c.charAt(0).toUpperCase() + c.slice(1);
      filters.innerHTML = `<button class="filter-button active" data-filter="all">All</button>` + cats.map(c => `<button class="filter-button" data-filter="${safeText(c)}">${safeText(nice(c))}</button>`).join("");
    }
    filters?.addEventListener("click", e => { const btn = e.target.closest("[data-filter]"); if (!btn) return; $$("button", filters).forEach(b => b.classList.toggle("active", b === btn)); const f = btn.dataset.filter; visible = f === "all" ? items : items.filter(x => (x.category || "").toLowerCase() === f); render(); });
    render();
  }

  /* =================================================================
     END SECTION: GALLERY PAGE
     ================================================================= */

  /* ===================================================================
     START SECTION: EXECUTIVE MEMBERS PAGE
     Each year: the President as a large featured card, then everyone
     else in a responsive grid (1 / 2 / 3 cards per row).
     =================================================================== */
  async function initExecutives() {
    const root = $("#executiveArchive"); if (!root) return;
    const data = await tryJSON("data/executive-members.json", null);
    if (!Array.isArray(data) || !data.length) { root.innerHTML = emptyBox("Our executive committees will be introduced here soon."); return; }
    data.sort((a, b) => Number(b.year) - Number(a.year));
    root.innerHTML = data.map(group => {
      const members = sortMembers(group.members || []);
      const pres = members.find(isPresident);
      const rest = members.filter(m => m !== pres);
      return `<section class="year-section"><h3 ${wow("fadeInUp", 0.1)}>Executive Members of ${safeText(group.year)}</h3>
        ${pres ? `<div class="president-feature">${memberCard(pres, 0, true)}</div>` : ""}
        <div class="member-grid">${rest.map((m, i) => memberCard(m, i)).join("") || (pres ? "" : emptyBox("Member details for this year will be added soon."))}</div>
      </section>`;
    }).join("");
    observeWow(root);
  }
  /* =================================================================
     END SECTION: EXECUTIVE MEMBERS PAGE
     ================================================================= */

  /* ===================================================================
     START SECTION: NOTICES PAGE
     =================================================================== */
  /* ---------- Notices ---------- */
  /* =========================================
     SECTION: NOTICE MODAL ACCESSIBILITY
  ========================================= */
  /* ---------- Shared notice helpers (list page, detail page, bell dropdown) ---------- */
  let noticesPromise;
  const loadNotices = () => noticesPromise || (noticesPromise = getJSON("data/notices.json").then(list => {
    if (!Array.isArray(list)) throw new Error("Notices data must be an array");
    return list.map(n => ({ ...n, private: n.private ?? Boolean(n.password) })).sort((x, y) => (Number(Boolean(y.pinned)) - Number(Boolean(x.pinned))) || (new Date(y.date || 0) - new Date(x.date || 0)));
  }));
  const noticeLink = n => `notice.html?id=${encodeURIComponent(String(n.id))}`;
  const parseDate = v => { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d : null; };
  const longDate = d => d ? d.toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "";
  const shortDate = d => d ? d.toLocaleDateString("en", { day: "numeric", month: "short", timeZone: "UTC" }) : "";
  const noticeCard = (n, i) => {
    const d = parseDate(n.date), isPrivate = Boolean(n.private);
    return `<article class="notice-card" ${wow("fadeInUp", stagger(i, 0.1))}><div class="notice-date">${d ? d.getUTCDate() : "—"}<small>${d ? d.toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" }) : "DATE"}</small></div><div class="notice-info"><h3>${safeText(n.title || "Untitled notice")}</h3><p>${safeText(n.summary || "Open this notice for details.")}</p></div><span class="notice-tag">${isPrivate ? "Private" : "Public"}</span><a class="notice-open" href="${noticeLink(n)}">${isPrivate ? "Unlock" : "View notice"} ↗</a></article>`;
  };

  /* ---------- SEO helpers: canonical + Open Graph, updated per page / per record ---------- */
  function setMeta(description, image) {
    const put = (sel, make, attr, val) => { let el = $(sel); if (!el) { el = document.createElement(make); const [k, v] = sel.replace(/^\w+\[|\]$/g, "").split("="); el.setAttribute(k, v.replace(/"/g, "")); document.head.append(el); } el.setAttribute(attr, val); };
    const base = (window.HACDC && window.HACDC.siteUrl) || location.origin;
    let origin = location.origin; try { origin = new URL(base).origin; } catch (e) {}
    const url = origin + location.pathname.replace(/index\.html$/, "") + location.search; /* SITE_URL may include a sub-path (…/hacdc), pathname already has it */
    put('link[rel="canonical"]', "link", "href", url);
    put('meta[property="og:title"]', "meta", "content", document.title);
    put('meta[property="og:type"]', "meta", "content", "website");
    put('meta[property="og:url"]', "meta", "content", url);
    if (description) { put('meta[name="description"]', "meta", "content", String(description).slice(0, 200)); put('meta[property="og:description"]', "meta", "content", String(description).slice(0, 200)); }
    if (image) put('meta[property="og:image"]', "meta", "content", image);
  }
  const pageMeta = () => setMeta($('meta[name="description"]') ? $('meta[name="description"]').content : "", "");

  /* ---------- Events page (upcoming + past) and Activities page: same cards + popup as the home page ---------- */
  async function initEvents() {
    const up = $("#eventsUpcoming"), past = $("#eventsPast"); if (!up || !past) return;
    try {
      const all = (await Promise.all([getJSON("data/events.json", { scope: "upcoming", limit: 60 }), getJSON("data/events.json", { scope: "past", limit: 60 })])).flat();
      const t = new Date().toISOString().slice(0, 10), seen = new Set();
      const uniq = all.filter(x => { const k = x.id || x.title + x.date; if (seen.has(k)) return false; seen.add(k); return true; });
      const u = uniq.filter(x => !x.date || x.date >= t).sort((a, b) => String(a.date).localeCompare(String(b.date)));
      const p = uniq.filter(x => x.date && x.date < t).sort((a, b) => String(b.date).localeCompare(String(a.date)));
      detailStore.event = u; up.innerHTML = u.map((x, i) => infoCard(x, i, "event")).join("") || emptyBox("No upcoming events right now. Please check back soon.");
      const offset = u.length; detailStore.event = u.concat(p);
      past.innerHTML = p.map((x, i) => infoCard(x, offset + i, "event")).join("") || emptyBox("Past events will appear here.");
      bindDetailButtons(up.closest("main")); observeWow(up.closest("main"));
    } catch (e) { up.innerHTML = emptyBox("Events could not be loaded right now. Please try again later."); past.innerHTML = ""; }
  }
  async function initActivities() {
    const grid = $("#activityList"); if (!grid) return;
    try {
      const list = await getJSON("data/activities.json", { limit: 60 }); detailStore.activity = list;
      grid.innerHTML = list.map((x, i) => infoCard(x, i, "activity")).join("") || emptyBox("Activities will be shared here soon.");
      bindDetailButtons(grid.closest("main")); observeWow(grid.closest("main"));
    } catch (e) { grid.innerHTML = emptyBox("Activities could not be loaded right now. Please try again later."); }
  }
  async function initMaintenanceBanner() {
    if (!(window.HACDC && window.HACDC.enabled)) return;
    const msg = await window.HACDC.maintenance(); if (!msg) return;
    const bar = document.createElement("div"); bar.className = "maintenance-bar"; bar.setAttribute("role", "status"); bar.textContent = msg; document.body.prepend(bar);
  }

  /* ---------- Notice Board (list) ---------- */
  async function initNotices() {
    const root = $("#noticeList"); if (!root) return;
    let notices = [];
    try { notices = await loadNotices(); }
    catch (e) { root.innerHTML = '<div class="empty-state">Notices could not be loaded right now. Please try again later.</div>'; return; }
    const render = list => { root.innerHTML = list.length ? list.map(noticeCard).join("") : '<div class="empty-state">There are no notices at the moment.</div>'; observeWow(root); };
    $("#noticeSearch")?.addEventListener("input", e => {
      const q = e.target.value.toLowerCase();
      render(notices.filter(n => `${n.title || ""} ${n.summary || ""} ${n.category || ""}`.toLowerCase().includes(q)));
    });
    render(notices);
  }

  /* ---------- Notice detail page (notice.html?id=...) — one default layout for every notice ---------- */
  async function initNoticeDetail() {
    const root = $("#noticeDetail"); if (!root) return;
    const heroTitle = $("#noticeHeroTitle"), more = $("#noticeMore");
    const id = new URLSearchParams(location.search).get("id");
    let notices = [];
    try { notices = await loadNotices(); }
    catch (e) { root.innerHTML = '<div class="empty-state">This notice could not be loaded right now. Please try again later.</div>'; return; }
    const n = notices.find(x => String(x.id) === id);
    if (!n) {
      if (heroTitle) heroTitle.textContent = "Notice not found";
      document.title = "Notice not found | HACDC";
      root.innerHTML = '<div class="empty-state">We could not find that notice. It may have been removed. <a class="text-link" href="notices.html">Open the Notice Board ↗</a></div>';
      return;
    }
    if (heroTitle) heroTitle.textContent = n.title || "Notice";
    document.title = `${n.title || "Notice"} | HACDC`; setMeta(n.private ? "Private notice from Hatem Ali College Debating Club." : n.summary || n.title, !n.private && n.image ? n.image : "");
    const unlockKey = `hacdc-unlocked-${n.id}`;
    let unlocked = null; /* private notice text, kept in memory only after the server accepted the password */
    const d = parseDate(n.date);
    const meta = `<div class="notice-article-meta"><span class="notice-tag">${safeText(n.category || "General")}</span><span class="notice-tag">${n.private ? "Private" : "Public"}</span>${d ? `<time datetime="${safeText(n.date)}">${longDate(d)}</time>` : ""}</div>`;

    function showLocked() {
      root.innerHTML = `<article class="notice-article notice-locked">${meta}<h2>This notice is private</h2><p>Enter the password to read it.</p><form class="notice-unlock" id="noticeUnlock"><input id="noticePass" type="password" autocomplete="current-password" placeholder="Enter password" required aria-describedby="noticePassMsg"><button class="button button-primary" type="submit">Unlock notice ↗</button></form><p class="form-feedback" id="noticePassMsg" role="alert"></p></article>`;
      $("#noticeUnlock").addEventListener("submit", async e => {
        e.preventDefault();
        const input = $("#noticePass"), msg = $("#noticePassMsg");
        msg.textContent = "Checking…";
        try {
          const full = window.HACDC && window.HACDC.enabled ? await window.HACDC.unlockNotice(n.id, input.value) : (n.password && input.value === n.password ? n : null); /* static preview only */
          if (full) { unlocked = full; Object.assign(n, full); showArticle(); }
          else { msg.textContent = "Incorrect password. Please try again."; input.setAttribute("aria-invalid", "true"); input.focus(); }
        } catch (err) { msg.textContent = /too many/i.test(err.message) ? "Too many incorrect attempts. Please wait a few minutes." : "Could not check the password right now. Please try again."; }
      });
    }
    function showArticle() {
      const paragraphs = String(n.content || n.summary || "No additional details.").split(/\n{2,}/).map(t => `<p>${safeText(t.trim()).replace(/\n/g, "<br>")}</p>`).join("");
      const lead = n.summary && n.content ? `<p class="notice-lead">${safeText(n.summary)}</p>` : "";
      const attachment = n.attachment && !n.private ? `<a class="button button-primary notice-attachment" href="${safeUrl(n.attachment)}" target="_blank" rel="noopener">Open attachment ↗</a>` : "";
      root.innerHTML = `<article class="notice-article">${meta}${lead}<div class="notice-body">${paragraphs}</div>${attachment}<div class="notice-article-foot"><a class="text-link" href="notices.html">← All notices</a><button class="notice-copy" type="button" id="noticeCopy">Copy link</button></div></article>`;
      $("#noticeCopy").addEventListener("click", async e => {
        const btn = e.currentTarget;
        try { await navigator.clipboard.writeText(location.href); btn.textContent = "Link copied ✓"; } catch (err) { btn.textContent = "Press Ctrl+C to copy the address"; }
        setTimeout(() => { btn.textContent = "Copy link"; }, 2200);
      });
    }
    n.private && !unlocked ? showLocked() : showArticle();

    const others = notices.filter(x => x !== n).slice(0, 3);
    if (more && others.length) { more.innerHTML = `<div class="notice-more-head"><span class="eyebrow">KEEP READING</span><h3>More notices</h3></div><div class="notice-list">${others.map(noticeCard).join("")}</div>`; observeWow(more); }
  }
  /* =========================================
     END SECTION: NOTICE DETAIL
  ========================================= */

  /* =================================================================
     END SECTION: NOTICES PAGE
     ================================================================= */

  /* ===================================================================
     START SECTION: NOTIFICATION DROPDOWN (bell in the header)
     =================================================================== */
  /* Shows the latest notices. Each one has a short description and a "See more" link to its own notice page.
     Add  "notify": false  to a notice in data/notices.json to keep it out of the dropdown. */
  async function initNotifications() {
    const bell = $("#notifBell"), panel = $("#notifPanel"), list = $("#notifList"), badge = $("#notifBadge");
    if (!bell || !panel || !list) return;
    let items = [];
    try { items = (await loadNotices()).filter(n => n.notify !== false).slice(0, 8); }
    catch (e) { list.innerHTML = '<li class="notif-empty">Notifications could not be loaded right now.</li>'; }
    const KEY = "hacdc-seen-notices";
    const readSeen = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch (e) { return new Set(); } };
    const saveSeen = ids => { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) {} };
    let seen = readSeen();
    const unread = () => items.filter(n => !seen.has(String(n.id))).length;
    function paintBadge() {
      const count = unread();
      badge.hidden = !count; badge.textContent = count > 9 ? "9+" : String(count);
      bell.setAttribute("aria-label", count ? `Notifications, ${count} new` : "Notifications");
    }
    function render() {
      if (!items.length) { list.innerHTML = '<li class="notif-empty">You have no notifications right now.</li>'; return; }
      list.innerHTML = items.map(n => {
        const d = parseDate(n.date), isNew = !seen.has(String(n.id)), isPrivate = Boolean(n.private);
        const text = isPrivate ? "This notice is password-protected." : (n.summary || "Open this notice for details.");
        return `<li><a class="notif-item${isNew ? " is-new" : ""}" href="${noticeLink(n)}"><span class="notif-dot" aria-hidden="true"></span><span class="notif-body"><span class="notif-meta">${safeText(n.category || "General")}${d ? " · " + shortDate(d) : ""}${isNew ? " · New" : ""}</span><strong>${safeText(n.title || "Untitled notice")}</strong><span class="notif-text">${safeText(text)}</span><span class="notif-more">See more →</span></span></a></li>`;
      }).join("");
    }
    const isOpen = () => panel.classList.contains("open");
    function setOpen(open) {
      panel.classList.toggle("open", open);
      bell.classList.toggle("active", open);
      bell.setAttribute("aria-expanded", String(open));
      if (open) { render(); seen = new Set(items.map(n => String(n.id))); saveSeen([...seen]); paintBadge(); }
    }
    bell.addEventListener("click", e => { e.stopPropagation(); setOpen(!isOpen()); });
    document.addEventListener("click", e => { if (isOpen() && !panel.contains(e.target) && !bell.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && isOpen()) { setOpen(false); bell.focus(); } });
    paintBadge();
  }

  /* =================================================================
     END SECTION: NOTIFICATION DROPDOWN
     ================================================================= */

  /* ===================================================================
     START SECTION: CONTACT PAGE
     =================================================================== */
  /* ---------- Contact ---------- */
  /* =========================================
     SECTION: CONTACT FORM — FORMSPREE
  ========================================= */
  function initContact() {
    const form = $("#contactForm");
    if (!form) return;
    const feedback = $("#contactFeedback");
    const button = $('button[type="submit"]', form);
    const defaultButtonHTML = button ? button.innerHTML : "";

    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (button) {
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
        button.textContent = "Sending…";
      }
      form.setAttribute("aria-busy", "true");
      if (feedback) feedback.textContent = "Sending your message…";

      try {
        const response = await fetch(form.action, {
          method: "POST",
          body: new FormData(form),
          headers: { Accept: "application/json" }
        });
        let result = {};
        try { result = await response.json(); } catch (_) { /* Formspree may return an empty response. */ }
        if (!response.ok) {
          const detail = Array.isArray(result.errors) ? result.errors.map(error => error.message).join(" ") : "";
          throw new Error(detail || "Your message could not be sent. Please check your details and try again.");
        }
        form.reset();
        if (feedback) feedback.textContent = "Thank you. Your message has been sent successfully.";
      } catch (error) {
        if (feedback) feedback.textContent = error.message || "Your message could not be sent. Please try again later.";
      } finally {
        form.removeAttribute("aria-busy");
        if (button) {
          button.disabled = false;
          button.removeAttribute("aria-busy");
          button.innerHTML = defaultButtonHTML;
        }
      }
    });
  }
  /* =========================================
     END SECTION: CONTACT FORM — FORMSPREE
  ========================================= */

  /* =================================================================
     END SECTION: CONTACT PAGE
     ================================================================= */

  /* ===== START SECTION: TOURNAMENT PAGE (live from Supabase) ===== */
  async function initTournament() {
    const top = $("#tourTop"), detail = $("#tourDetail"); if (!top || !detail) return;
    const C = window.HACDC_TCALC, st = { list: [], cat: "all", slug: "", mf: "all" };
    const initials = n => String(n || "?").split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
    const logo = (t, cls = "") => t && t.logo_url ? `<img class="t-logo ${cls}" src="${safeUrl(t.logo_url)}" alt="" loading="lazy" width="40" height="40">` : `<span class="t-logo t-logo-ph ${cls}" aria-hidden="true">${safeText(initials(t && t.name))}</span>`;
    const stageLabel = { upcoming: "Upcoming", ongoing: "Ongoing", completed: "Completed" };
    const fmtDay = v => formatDate(v, "");
    const fmtWhen = v => { const d = v ? new Date(v) : null; return d && !isNaN(d) ? d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Date to be announced"; };
    const typeLabel = { league: "", quarter_final: "Quarter-final", semi_final: "Semi-final", final: "Final" };
    const dates = t => t.start_date ? fmtDay(t.start_date) + (t.end_date && t.end_date !== t.start_date ? " – " + fmtDay(t.end_date) : "") : "Dates to be announced";
    const statBox = (n, l) => `<div class="t-stat"><strong>${n}</strong><span>${safeText(l)}</span></div>`;

    if (!(window.HACDC && window.HACDC.enabled)) { top.innerHTML = emptyBox("Tournament data is not connected yet. Please check back soon."); return; }
    try { st.list = await getJSON("data/tournaments.json"); } catch (e) { console.warn(e); top.innerHTML = emptyBox("Tournaments could not be loaded right now. Please try again later."); return; }
    if (!st.list.length) { top.innerHTML = emptyBox("No tournaments have been published yet."); return; }
    st.slug = new URLSearchParams(location.search).get("t") || "";

    const visible = () => st.list.filter(t => st.cat === "all" || t.category === st.cat);
    function drawTop() {
      const cats = [...new Set(st.list.map(t => t.category).filter(Boolean))].sort();
      const v = visible();
      const teams = v.reduce((n, t) => n + t.teams.length, 0), matches = v.reduce((n, t) => n + t.matches.length, 0);
      top.innerHTML = `<div class="notice-top"><div><span class="eyebrow">COMPETE</span><h2>HACDC <em>tournaments.</em></h2></div></div>
        <div class="t-stats" aria-label="Tournament statistics">${statBox(teams, "Total teams")}${statBox(cats.length, "Categories")}${statBox(matches, "Matches")}${statBox(v.length, "Tournaments")}</div>
        <div class="gallery-filters t-filters" id="tCats" role="group" aria-label="Filter tournaments by category"><button class="filter-button ${st.cat === "all" ? "active" : ""}" data-cat="all">All</button>${cats.map(c => `<button class="filter-button ${st.cat === c ? "active" : ""}" data-cat="${safeText(c)}">${safeText(c)}</button>`).join("")}</div>
        <div class="t-picker" id="tPicker">${v.map(t => `<button type="button" class="t-pick ${t.slug === st.slug ? "active" : ""}" data-slug="${safeText(t.slug)}"><span class="t-badge t-${safeText(t.stage)}">${safeText(stageLabel[t.stage] || t.stage)}</span><strong>${safeText(t.name)}</strong><small>${safeText(t.category)} · ${safeText(dates(t))}</small></button>`).join("") || emptyBox("No tournaments in this category.")}</div>`;
    }
    function matchCard(m, T, byId) {
      const a = byId.get(m.team_a_id), b = m.team_b_id ? byId.get(m.team_b_id) : null, res = C.resultOf(m);
      const label = typeLabel[m.match_type] ? `<span class="t-mtype">${typeLabel[m.match_type]}</span>` : "";
      if (m.is_bye || !m.team_b_id) return `<article class="t-match t-bye">${label}<div class="t-side is-winner">${logo(a)}<span>${safeText(a && a.name)}</span></div><div class="t-mid"><span class="t-byeTag">BYE</span><small>${safeText(a && a.name)} advances without playing</small></div><div class="t-side t-side-empty"></div></article>`;
      const side = (tm, win, marks) => `<div class="t-side ${win ? "is-winner" : ""}">${logo(tm)}<span>${safeText(tm && tm.name)}</span>${win ? '<em class="t-win">Winner</em>' : ""}${res ? `<b class="t-marks">${safeText(marks)}</b>` : ""}</div>`;
      const mid = res ? `<div class="t-mid"><span class="t-score">${safeText(m.team_a_marks)} – ${safeText(m.team_b_marks)}</span><small>${res === "draw" ? "Match drawn" : safeText((res === "team_a" ? a : b).name) + " won"}</small></div>` : `<div class="t-mid"><span class="t-vs">VS</span><small>${safeText(fmtWhen(m.scheduled_at))}${m.venue ? " · " + safeText(m.venue) : ""}</small></div>`;
      return `<article class="t-match ${res ? "is-done" : "is-upcoming"}">${label}${side(a, res === "team_a", m.team_a_marks)}${mid}${side(b, res === "team_b", m.team_b_marks)}${res ? `<p class="t-when">${safeText(fmtWhen(m.scheduled_at))}${m.venue ? " · " + safeText(m.venue) : ""}</p>` : ""}</article>`;
    }
    const tableHTML = (rows) => `<div class="t-table-wrap"><table class="t-table"><thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col" title="Played">P</th><th scope="col" title="Won">W</th><th scope="col" title="Lost">L</th><th scope="col" title="Draw">D</th><th scope="col" title="Points">Pts</th><th scope="col" title="Total marks">Marks</th></tr></thead><tbody>${rows.map(r => `<tr class="${r.rank === 1 && r.played ? "is-top" : ""}"><td>${r.rank}</td><th scope="row"><span class="t-team">${logo(r.team, "t-logo-sm")}${safeText(r.team.name)}</span></th><td>${r.played}</td><td>${r.won}</td><td>${r.lost}</td><td>${r.draw}</td><td><b>${r.pts}</b></td><td>${r.total}</td></tr>`).join("")}</tbody></table></div>`;

    function drawDetail() {
      const T = st.list.find(t => t.slug === st.slug);
      if (!T) { detail.innerHTML = ""; return; }
      const teams = T.teams, matches = T.matches, byId = new Map(teams.map(x => [x.id, x]));
      const S = C.standings(T, teams, matches), stats = C.stats(teams, matches), Q = C.qualifiers(teams, matches), F = C.finalResult(T, teams, matches);
      let h = `<section class="t-block t-overview wow" aria-labelledby="tTitle"><div class="t-head"><span class="t-badge t-${safeText(T.stage)}">${safeText(stageLabel[T.stage] || T.stage)}</span><span class="t-cat">${safeText(T.category)}</span></div>
        <h2 id="tTitle">${safeText(T.name)}</h2><p class="t-dates">${safeText(dates(T))}</p>${T.description ? `<p class="t-desc">${safeText(T.description).replace(/\n+/g, "<br>")}</p>` : ""}
        <div class="t-stats t-stats-sm">${statBox(stats.teams, "Teams")}${statBox(stats.groups || "–", "Groups")}${statBox(stats.matches, "Matches")}${statBox(stats.played, "Played")}${statBox(stats.upcoming, "Upcoming")}</div></section>`;
      if (F.champion) h += `<section class="t-block t-champ" aria-label="Champion"><div class="t-podium"><div class="t-pod gold">${logo(F.champion, "t-logo-lg")}<small>Champion</small><strong>${safeText(F.champion.name)}</strong></div>${F.runnerUp ? `<div class="t-pod silver">${logo(F.runnerUp, "t-logo-lg")}<small>Runner-up</small><strong>${safeText(F.runnerUp.name)}</strong></div>` : ""}</div></section>`;
      if (!teams.length) h += `<section class="t-block">${emptyBox("Teams will be announced soon.")}</section>`;
      else {
        h += `<section class="t-block" aria-labelledby="tPts"><h3 id="tPts">${S.grouped ? "Group-wise point tables" : "Point table & team ranking"}</h3><p class="t-note">Ranking by ${T.rank_by === "marks" ? "total marks, then points" : "points, then total marks"}. P = played, W = won, L = lost, D = draw.</p>${S.groups.map(g => `<div class="t-group">${g.name ? `<h4>${/^group/i.test(g.name) ? "" : "Group "}${safeText(g.name)}</h4>` : ""}${tableHTML(g.rows)}</div>`).join("")}</section>`;
        if (S.grouped) h += `<section class="t-block" aria-labelledby="tRank"><h3 id="tRank">Overall team ranking</h3>${tableHTML(S.overall)}</section>`;
      }
      const fm = f => matches.filter(m => f === "all" ? true : f === "upcoming" ? !C.resultOf(m) : !!C.resultOf(m));
      const rounds = C.rounds(fm(st.mf));
      h += `<section class="t-block" aria-labelledby="tSch"><div class="t-sch-head"><h3 id="tSch">Match schedule</h3><div class="t-mf" id="tMf" role="group" aria-label="Filter matches">${[["all", "All"], ["upcoming", "Upcoming"], ["completed", "Completed"]].map(([k, l]) => `<button type="button" class="filter-button ${st.mf === k ? "active" : ""}" data-mf="${k}">${l}</button>`).join("")}</div></div>
        ${rounds.map(r => `<div class="t-round"><h4>${safeText(r.name)}</h4><div class="t-matches">${r.matches.map(m => matchCard(m, T, byId)).join("")}</div></div>`).join("") || emptyBox(st.mf === "all" ? "The match schedule will be published soon." : `No ${st.mf} matches.`)}</section>`;
      const li = arr => arr.length ? `<ul class="t-quals">${arr.map(x => `<li>${logo(x.team, "t-logo-sm")}<span>${safeText(x.team.name)}</span>${x.manual ? '<em class="t-tag">Selected by admin</em>' : ""}</li>`).join("")}</ul>` : '<p class="t-muted">To be decided.</p>';
      if (teams.length) h += `<section class="t-block" aria-labelledby="tQ"><h3 id="tQ">Qualifiers</h3><div class="t-qgrid"><div><h4>Semi-finalists</h4>${li(Q.semifinalists)}</div><div><h4>Finalists</h4>${li(Q.finalists)}</div></div>${Q.manual.length ? `<p class="t-note">Teams marked “Selected by admin” were qualified manually by the organisers.</p>` : ""}</section>`;
      if (F.match) h += `<section class="t-block" aria-labelledby="tF"><h3 id="tF">Final</h3><div class="t-matches">${matchCard(F.match, T, byId)}</div></section>`;
      detail.innerHTML = h; observeWow(detail);
    }
    drawTop(); if (st.slug && st.list.some(t => t.slug === st.slug)) drawDetail(); else if (visible().length === 1) { st.slug = visible()[0].slug; drawTop(); drawDetail(); }
    top.addEventListener("click", e => {
      const c = e.target.closest("[data-cat]"), p = e.target.closest("[data-slug]");
      if (c) { st.cat = c.dataset.cat; if (st.slug && !visible().some(t => t.slug === st.slug)) { st.slug = ""; detail.innerHTML = ""; } drawTop(); }
      if (p) { st.slug = p.dataset.slug; st.mf = "all"; history.replaceState(null, "", "?t=" + encodeURIComponent(st.slug)); const T = st.list.find(t => t.slug === st.slug); document.title = `${T.name} | HACDC`; drawTop(); drawDetail(); detail.scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
    detail.addEventListener("click", e => { const b = e.target.closest("[data-mf]"); if (b) { st.mf = b.dataset.mf; drawDetail(); } });
  }
  /* ===== END SECTION: TOURNAMENT PAGE ===== */

  /* ===== START SECTION: BOOT ===== */
  async function boot() {
    await Promise.all([loadComponent("#navbarMount", "components/navbar.html"), loadComponent("#footerMount", "components/footer.html")]);
    initPreloader(); initNavigation(); observeWow(); if (window.HACDC && window.HACDC.enabled) window.HACDC.applyBranding();
    initHome(); initAbout(); initGallery(); initExecutives(); initNotices(); initNoticeDetail(); initNotifications(); initContact(); initEvents(); initActivities(); initTournament(); initMaintenanceBanner(); pageMeta();
    if ("serviceWorker" in navigator && location.protocol !== "file:") { navigator.serviceWorker.register("service-worker.js").catch(err => console.warn("PWA service worker registration failed", err)); }
  }
  document.addEventListener("DOMContentLoaded", boot);
  /* ===== END SECTION: BOOT ===== */
})();
