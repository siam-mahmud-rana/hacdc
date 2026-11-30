/* HACDC — single global JavaScript entry (v1.2: JSON-driven pages, eLEARNING-style animations, frosted glass) */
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

  /* ---------- page-ready queue (animations start after the preloader) ---------- */
  let pageReady = false; const readyQueue = [];
  const onReady = fn => pageReady ? fn() : readyQueue.push(fn);

  async function getJSON(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Unable to load ${path}`);
    return response.json();
  }
  const tryJSON = async (path, fallback) => { try { return await getJSON(path); } catch (e) { console.warn(e); return fallback; } };

  async function loadComponent(target, path) {
    const mount = $(target); if (!mount) return;
    try { const response = await fetch(path); if (!response.ok) throw new Error(response.status); mount.innerHTML = await response.text(); }
    catch (error) { console.warn(`Could not load ${path}. Run the site through a local web server.`, error); }
  }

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

  /* ---------- preloader ---------- */
  function initPreloader() {
    const loader = $("#sitePreloader");
    const hide = () => {
      if (pageReady) return; pageReady = true;
      document.body.classList.add("page-ready");
      if (loader) { loader.classList.add("is-hidden"); setTimeout(() => loader.remove(), 750); }
      readyQueue.splice(0).forEach(fn => fn());
    };
    if (document.readyState === "complete") hide(); else window.addEventListener("load", hide, { once: true });
    setTimeout(hide, 4500);
  }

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

  /* ---------- shared card builders ---------- */
  const memberCard = (m, i) => {
    const s = m.social && typeof m.social === "object" ? m.social : null;
    const map = { facebook: "f", instagram: "ig", linkedin: "in", twitter: "x", email: "@" };
    const links = s ? Object.keys(map).filter(k => s[k]).map(k => `<a class="social-btn" href="${k === "email" ? "mailto:" + safeText(s[k]) : safeUrl(s[k])}" target="_blank" rel="noopener" aria-label="${k}">${map[k]}</a>`).join("") : "";
    return `<article class="member-card team-item" ${wow("fadeInUp", stagger(i))}><div class="team-img"><img src="${safeText(m.photo || "assets/images/team-1.jpg")}" alt="${safeText(m.name || "Committee member")}" loading="lazy"></div>${links ? `<div class="team-social"><div>${links}</div></div>` : ""}<div class="member-info"><h4>${safeText(m.name || "Name to be added")}</h4><p>${safeText(m.position || "Member")}</p></div></article>`;
  };
  const sectionHead = (s, delay = 0.1) => `<div class="section-head" ${wow("fadeInUp", delay)}><h6 class="section-title"><span>${safeText(s.label)}</span></h6><h2>${rich(s.title)}</h2>${s.text ? `<p>${safeText(s.text)}</p>` : ""}</div>`;
  const moreLink = s => s.linkText ? `<p class="home-more-link" ${wow("fadeInUp", 0.1)}><a class="text-link" href="${safeUrl(s.linkHref)}">${safeText(s.linkText)}</a></p>` : "";
  const emptyBox = msg => `<div class="empty-state">${msg}</div>`;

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

  /* ---------- Home (all copy from data/home.json) ---------- */
  async function initHome() {
    const root = $("#homeRoot"); if (!root) return;
    const [home, ach, ev, mem, exe, gal] = await Promise.all([
      tryJSON("data/home.json", null), tryJSON("data/achievements.json", []), tryJSON("data/events.json", []),
      tryJSON("data/member-experiences.json", []), tryJSON("data/executive-members.json", []), tryJSON("data/gallery.json", [])
    ]);
    if (!home) { root.innerHTML = `<div class="container section">${emptyBox("Home content could not be loaded. Check <code>data/home.json</code> and run the site through a local web server.")}</div>`; return; }
    const sec = home.sections || {};
    const btn = (b, cls) => b && b.text ? `<a class="button ${cls}" href="${safeUrl(b.href)}">${safeText(b.text)}</a>` : "";
    const h = home.hero || {}, imgs = h.images && h.images.length ? h.images : FALLBACK_IMAGES.slice(0, 3);
    const hero = `<section class="hero-section hero-slider" aria-label="HACDC introduction"><div class="hero-slides" aria-hidden="true">${imgs.map((src, i) => `<div class="hero-slide${i === 0 ? " active" : ""}" style="background-image:url('${safeText(src)}')"></div>`).join("")}</div><div class="hero-overlay"></div><div class="container hero-content hero-content-centered"><div class="hero-copy hero-copy-centered"><h1>${rich(h.title)}</h1>${(h.typed || []).length ? `<p class="hero-typed-line"><span id="heroTypedText" data-typed="${safeText(h.typed.join("|"))}">${safeText(h.typed[0])}</span><span class="typed-cursor" aria-hidden="true">|</span></p>` : ""}<div class="hero-actions">${btn(h.primary, "button-primary")}${btn(h.secondary, "button-ghost")}</div></div></div>${imgs.length > 1 ? `<div class="hero-slider-controls" aria-label="Hero image indicators"><div class="hero-dots" id="heroDots">${imgs.map((_, i) => `<button type="button" class="${i === 0 ? "active" : ""}" aria-label="Show image ${i + 1}"></button>`).join("")}</div></div>` : ""}</section>`;
    const a = home.about;
    const about = a ? `<section class="section container"><div class="about-grid"><div class="about-image" ${wow("fadeInUp", 0.1)}><img src="${safeText(a.image)}" alt="${safeText(a.imageAlt || "")}" loading="lazy"><div class="image-caption glass-card">${rich(a.caption)}</div></div><div class="about-copy" ${wow("fadeInUp", 0.3)}><h6 class="section-title section-title-left"><span>${safeText(a.label)}</span></h6><h2>${rich(a.title)}</h2><p class="lead">${safeText(a.lead)}</p>${(a.paragraphs || []).map(p => `<p>${safeText(p)}</p>`).join("")}<ul class="check-grid">${(a.checks || []).map(c => `<li><span>✓</span>${safeText(c)}</li>`).join("")}</ul><div class="hero-actions left">${btn(a.primary, "button-primary", "")}${btn(a.secondary, "button-ghost", "")}</div></div></div></section>` : "";
    const achCards = ach.slice(0, 3).map((x, i) => `<article class="cat-card" ${wow("zoomIn", stagger(i))}><div class="cat-media"><img src="${safeText(x.image || FALLBACK_IMAGES[i % FALLBACK_IMAGES.length])}" alt="" loading="lazy"><div class="cat-tag"><h5>${safeText(x.year || x.category || "Achievement")}</h5><small>${safeText(x.year && x.category ? x.category : "HACDC")}</small></div></div><div class="cat-body"><h3>${safeText(x.title)}</h3><p>${safeText(x.description)}</p></div></article>`).join("");
    const achievements = `<section class="section section-muted"><div class="container">${sectionHead(sec.achievements || { label: "Our Progress", title: "Achievements" })}<div class="home-data-grid">${achCards || emptyBox("Achievements will appear here once verified records are added to data/achievements.json.")}</div>${moreLink(sec.achievements || {})}</div></section>`;
    const today = new Date(new Date().toDateString());
    const upcoming = ev.filter(x => !x.date || new Date(x.date) >= today).slice(0, 3);
    const evCards = upcoming.map((x, i) => {
      const d = x.date ? new Date(x.date) : null;
      const dt = d && !isNaN(d) ? d.toLocaleDateString("en", { day: "2-digit", month: "short", year: "numeric" }) : "Upcoming";
      return `<article class="course-card" ${wow("fadeInUp", stagger(i))}><div class="course-media"><img src="${safeText(x.image || FALLBACK_IMAGES[(i + 1) % 3])}" alt="" loading="lazy"><div class="course-actions"><a class="pill-btn" href="notices.html">Read More</a></div></div><div class="course-body"><div class="course-top"><h3>${safeText(dt)}</h3><span class="home-card-meta">${safeText(x.category || "Event")}</span></div><h5>${safeText(x.title)}</h5><p>${safeText(x.description || "")}</p></div><div class="course-foot"><span>${safeText(x.venue || "Venue to be announced")}</span></div></article>`;
    }).join("");
    const events = `<section class="section container">${sectionHead(sec.events || { label: "What’s Next", title: "Upcoming events" })}<div class="home-data-grid">${evCards || emptyBox("Upcoming events will appear here once published in data/events.json.")}</div></section>`;
    const group = Array.isArray(exe) ? [...exe].sort((p, q) => Number(q.year) - Number(p.year))[0] : null;
    const team = group?.members?.length ? group.members.slice(0, 4).map(memberCard).join("") : emptyBox("Executive members will appear here when records are added to data/executive-members.json.");
    const executives = `<section class="section section-muted"><div class="container">${sectionHead(sec.executives || { label: "Leadership", title: "Executive board" })}<div class="member-grid home-member-grid">${team}</div>${moreLink(sec.executives || {})}</div></section>`;
    const galCards = gal.slice(0, 4).map((x, i) => `<a class="home-gallery-item" href="gallery.html" ${wow("zoomIn", stagger(i, 0.2))}><img src="${safeText(x.thumbnail || x.src || "")}" alt="${safeText(x.alt || x.title || "HACDC gallery")}" loading="lazy"><span>${safeText(x.title || "HACDC moment")}</span></a>`).join("");
    const gallery = `<section class="section container">${sectionHead(sec.gallery || { label: "Gallery", title: "Highlights" })}<div class="home-gallery-grid">${galCards || emptyBox("Gallery highlights will appear here when approved photos are added to data/gallery.json.")}</div>${moreLink(sec.gallery || {})}</section>`;
    const quotes = mem.slice(0, 8).map(x => `<div class="testimonial-item"><div class="avatar">${safeText((x.name || "H").trim().charAt(0).toUpperCase())}</div><h5>${safeText(x.name || "HACDC Member")}</h5><p class="role">${safeText(x.role || x.batch || "")}</p><div class="testimonial-text"><p>“${safeText(x.quote || x.experience || "")}”</p></div></div>`).join("");
    const exp = `<section class="section section-muted"><div class="container">${sectionHead(sec.experiences || { label: "Voices", title: "Member experiences" })}${quotes ? `<div class="testimonial-carousel" id="expCarousel" ${wow("fadeInUp", 0.1)}><div class="carousel-viewport"><div class="carousel-track">${quotes}</div></div><div class="carousel-dots" id="expDots">${mem.slice(0, 8).map((_, i) => `<button type="button" aria-label="Show experience ${i + 1}"></button>`).join("")}</div></div>` : emptyBox("Member experiences will appear here when approved testimonials are added to data/member-experiences.json.")}</div></section>`;
    const c = home.cta;
    const cta = c ? `<section class="closing-cta"><div class="container"><div class="cta-inner" ${wow("fadeIn", 0.1)}><div><h6 class="section-title section-title-left"><span>${safeText(c.label)}</span></h6><h2>${rich(c.title)}</h2></div><a class="button button-light" href="${safeUrl(c.button?.href)}">${safeText(c.button?.text)}</a></div></div></section>` : "";
    root.innerHTML = hero + about + achievements + events + executives + gallery + exp + cta;

    initHero();
    const ec = $("#expCarousel");
    if (ec && mem.length) makeCarousel(ec, { autoplay: 3500, speed: 1000, center: true, gap: 24, visible: () => window.innerWidth < 900 ? 1 : 3, dots: $("#expDots") });
    observeWow(root);
  }

  /* ---------- About / History (copy from data/about.json and data/history.json) ---------- */
  function applyPageMeta(d) {
    if (d.seo?.title) document.title = d.seo.title;
    if (d.hero?.title && $("#pageHeroTitle")) $("#pageHeroTitle").textContent = d.hero.title;
    if (d.hero?.text && $("#pageHeroText")) $("#pageHeroText").textContent = d.hero.text;
  }
  async function initAbout() {
    const root = $("#aboutRoot"); if (!root) return;
    const d = await tryJSON("data/about.json", null);
    if (!d) { root.innerHTML = `<div class="container section">${emptyBox("About content could not be loaded. Check <code>data/about.json</code>.")}</div>`; return; }
    applyPageMeta(d);
    const i = d.intro || {}, j = d.journey || {}, q = d.quote || {};
    root.innerHTML = `<section class="section container"><div class="content-narrow" ${wow("fadeInUp", 0.1)}><h6 class="section-title"><span>${safeText(i.label)}</span></h6><h2>${rich(i.title)}</h2><p class="lead">${safeText(i.lead)}</p><p>${safeText(i.text)}</p></div><div class="about-cards">${(d.cards || []).map((c, n) => `<article class="glass-panel" ${wow("fadeInUp", (0.1 + n * 0.2).toFixed(1))}><span>${safeText(c.label)}</span><h3>${safeText(c.title)}</h3><p>${safeText(c.text)}</p></article>`).join("")}</div></section><section class="section section-muted"><div class="container split-section"><div class="split-copy" ${wow("fadeInLeft", 0.1)}><h6 class="section-title section-title-left"><span>${safeText(j.label)}</span></h6><h2>${rich(j.title)}</h2><p>${safeText(j.text)}</p>${j.link ? `<a class="text-link" href="${safeUrl(j.link.href)}">${safeText(j.link.text)}</a>` : ""}</div><div class="glass-panel quote-panel" ${wow("fadeInRight", 0.3)}><span class="quote-mark">“</span><p>${safeText(q.text)}</p><small>${safeText(q.label)}</small></div></div></section>`;
    observeWow(root);
  }
  async function initHistory() {
    const root = $("#historyRoot"); if (!root) return;
    const d = await tryJSON("data/history.json", null);
    if (!d) { root.innerHTML = `<div class="container section">${emptyBox("History content could not be loaded. Check <code>data/history.json</code>.")}</div>`; return; }
    applyPageMeta(d);
    const i = d.intro || {};
    root.innerHTML = `<section class="section container"><div class="content-narrow" ${wow("fadeInUp", 0.1)}><h6 class="section-title"><span>${safeText(i.label)}</span></h6><h2>${rich(i.title)}</h2><p class="lead">${safeText(i.lead)}</p><p>${safeText(i.text)}</p></div><div class="timeline">${(d.timeline || []).map((t, n) => `<article class="timeline-item" ${wow(n % 2 ? "fadeInRight" : "fadeInLeft", 0.1)}><span class="timeline-dot"></span><span class="timeline-label">${safeText(t.date ? `${t.date} · ${t.label}` : t.label)}</span><div class="glass-panel"><h3>${safeText(t.title)}</h3><p>${safeText(t.text)}</p></div></article>`).join("") || emptyBox("Timeline entries will appear here when added to data/history.json.")}</div></section>`;
    observeWow(root);
  }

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

    const page = document.body.dataset.page;
    $$("[data-nav]").forEach(a => { if (a.dataset.nav === page) a.classList.add("active"); });
    if (moreBtn && ["history", "executive", "notices"].includes(page)) moreBtn.classList.add("active");
    $$("a[data-nav]", $("#bottomNav") || document.createElement("div")).forEach(a => { if (a.dataset.nav === page) a.setAttribute("aria-current", "page"); });
    const header = $("#siteHeader"), top = $(".back-to-top");
    const onScroll = () => { const y = window.scrollY; header?.classList.toggle("is-stuck", y > 300); top?.classList.toggle("visible", y > 300); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    top?.addEventListener("click", () => scrollToTopSmooth(1500));
    const year = $("[data-year]"); if (year) year.textContent = new Date().getFullYear();
  }

  /* ---------- Gallery ---------- */
  async function initGallery() {
    const grid = $("#galleryGrid"); if (!grid) return;
    let items = [];
    try { items = await getJSON("data/gallery.json"); if (!Array.isArray(items)) throw new Error("Gallery JSON must be an array"); }
    catch (e) { grid.innerHTML = '<div class="empty-state">Gallery data could not be loaded. Check <code>data/gallery.json</code>.</div>'; return; }
    const lightbox = $("#galleryLightbox"), content = $(".lightbox-content", lightbox), caption = $(".lightbox-caption", lightbox);
    let visible = items.slice(), current = 0;
    /* Puzzle layout: every tile gets a column/row span so each 4-column block (desktop/tablet)
       and 2-column block (mobile) is filled with no gaps. Spans: [cols, rows]. */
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
    function render() {
      if (!visible.length) { grid.innerHTML = '<div class="empty-state">No gallery items yet. Add verified photos or videos to <code>data/gallery.json</code>.</div>'; return; }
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
    filters?.addEventListener("click", e => { const btn = e.target.closest("[data-filter]"); if (!btn) return; $$("button", filters).forEach(b => b.classList.toggle("active", b === btn)); const f = btn.dataset.filter; visible = f === "all" ? items : items.filter(x => (x.category || "").toLowerCase() === f); render(); });
    render();
  }

  /* ---------- Executive members ---------- */
  async function initExecutives() {
    const root = $("#executiveArchive"); if (!root) return;
    try {
      const data = await getJSON("data/executive-members.json");
      if (!Array.isArray(data) || !data.length) { root.innerHTML = '<div class="empty-state">Executive committee records have not been added yet. Add year-wise records to <code>data/executive-members.json</code>.</div>'; return; }
      data.sort((a, b) => Number(b.year) - Number(a.year));
      root.innerHTML = data.map(group => `<section class="year-section"><h3 ${wow("fadeInUp", 0.1)}>Executive Members of ${safeText(group.year)}</h3><div class="member-grid">${(group.members || []).map(memberCard).join("") || '<div class="empty-state">Member details for this year have not been added.</div>'}</div></section>`).join("");
      observeWow(root);
    } catch (e) { root.innerHTML = '<div class="empty-state">Could not load committee data. Check <code>data/executive-members.json</code>.</div>'; }
  }

  /* ---------- Notices ---------- */
  /* =========================================
     SECTION: NOTICE MODAL ACCESSIBILITY
  ========================================= */
  async function initNotices() {
    const root = $("#noticeList"); if (!root) return;
    let notices = [];
    try { notices = await getJSON("data/notices.json"); if (!Array.isArray(notices)) throw new Error("Notices JSON must be an array"); }
    catch (e) { root.innerHTML = '<div class="empty-state">Notice data could not be loaded. Check <code>data/notices.json</code>.</div>'; return; }
    notices.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    const modal = $("#noticeModal"), form = $("#noticeUnlockForm"), feedback = $("#noticeFeedback");
    if (!modal || !form) return;
    let pending = null;
    let lastFocusedElement = null;

    function showNotice(n, i) {
      const date = n.date ? new Date(n.date) : null, valid = date && !Number.isNaN(date.getTime());
      const isPrivate = Boolean(n.password);
      return `<article class="notice-card" ${wow("fadeInUp", stagger(i, 0.1))}><div class="notice-date">${valid ? date.getDate() : "—"}<small>${valid ? date.toLocaleDateString("en", { month: "short", year: "numeric" }) : "DATE"}</small></div><div class="notice-info"><h3>${safeText(n.title || "Untitled notice")}</h3><p>${safeText(n.summary || "Open this notice for details.")}</p></div><span class="notice-tag">${isPrivate ? "Private" : "Public"}</span><button class="notice-open" type="button" data-notice="${safeText(n.id)}">${isPrivate ? "Unlock" : "View notice"} ↗</button></article>`;
    }
    function render(list) {
      root.innerHTML = list.length ? list.map(showNotice).join("") : '<div class="empty-state">There are no notices at the moment.</div>';
      observeWow(root);
    }
    function openModal() {
      lastFocusedElement = document.activeElement;
      modal.inert = false;
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      requestAnimationFrame(() => $("#noticePassword")?.focus());
    }
    function closeModal() {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      modal.inert = true;
      pending = null;
      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus();
      lastFocusedElement = null;
    }
    function openNotice(n) {
      if (n.password) {
        pending = n;
        $("#noticeId").value = n.id;
        $("#noticePassword").value = "";
        feedback.textContent = "";
        openModal();
        return;
      }
      displayNotice(n);
    }
    function displayNotice(n) {
      const body = safeText(n.content || n.summary || "No additional details.");
      const attachment = n.attachment ? `<p><a class="text-link" href="${safeText(n.attachment)}" target="_blank" rel="noopener">Open attachment ↗</a></p>` : "";
      const w = window.open("", "_blank");
      if (!w) { alert(`${n.title}\n\n${n.content || n.summary || ""}`); return; }
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${safeText(n.title)}</title><style>body{font:16px/1.7 Arial;background:#101b2d;color:#edf2f8;padding:35px;max-width:760px;margin:auto}h1{color:#ffd17a}a{color:#ffd17a}</style></head><body><h1>${safeText(n.title)}</h1><p>${body}</p>${attachment}</body></html>`);
      w.document.close();
    }

    root.addEventListener("click", e => {
      const button = e.target.closest("[data-notice]");
      if (!button) return;
      const notice = notices.find(item => String(item.id) === button.dataset.notice);
      if (notice) openNotice(notice);
    });
    $(".modal-close", modal)?.addEventListener("click", closeModal);
    $(".modal-backdrop", modal)?.addEventListener("click", closeModal);

    document.addEventListener("keydown", e => {
      if (!modal.classList.contains("open")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key !== "Tab") return;
      const focusable = $$('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])', modal)
        .filter(el => !el.hidden && el.getAttribute("aria-hidden") !== "true");
      if (!focusable.length) {
        e.preventDefault();
        modal.focus();
        return;
      }
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!pending) return;
      if ($("#noticePassword").value === pending.password) {
        const unlockedNotice = pending;
        closeModal();
        displayNotice(unlockedNotice);
      } else {
        feedback.textContent = "Incorrect password. Please try again.";
        $("#noticePassword").setAttribute("aria-invalid", "true");
        $("#noticePassword").focus();
      }
    });
    $("#noticePassword")?.addEventListener("input", e => e.currentTarget.removeAttribute("aria-invalid"));
    $("#noticeSearch")?.addEventListener("input", e => {
      const query = e.target.value.toLowerCase();
      render(notices.filter(n => `${n.title || ""} ${n.summary || ""} ${n.category || ""}`.toLowerCase().includes(query)));
    });
    render(notices);
  }
  /* =========================================
     END SECTION: NOTICE MODAL ACCESSIBILITY
  ========================================= */

  /* ---------- Notifications ---------- */
  async function initNotifications() {
    const root = $("#notificationList"); if (!root) return;
    let items = [];
    try { items = await getJSON("data/notifications.json"); if (!Array.isArray(items)) throw new Error("Notifications JSON must be an array"); }
    catch (e) { root.innerHTML = '<div class="empty-state">Notifications could not be loaded. Check <code>data/notifications.json</code>.</div>'; return; }
    items.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    if (!items.length) { root.innerHTML = '<div class="empty-state">You have no notifications right now. Check the <a class="text-link" href="notices.html">Notice Board</a> for announcements.</div>'; return; }
    root.innerHTML = items.map((n, i) => {
      const date = n.date ? new Date(n.date) : null, valid = date && !Number.isNaN(date.getTime());
      const link = n.link ? `<a class="notice-open" href="${safeUrl(n.link)}">${safeText(n.linkText || "Open")} ↗</a>` : "";
      return `<article class="notice-card" ${wow("fadeInUp", stagger(i, 0.1))}><div class="notice-date">${valid ? date.getDate() : "—"}<small>${valid ? date.toLocaleDateString("en", { month: "short", year: "numeric" }) : "DATE"}</small></div><div class="notice-info"><h3>${safeText(n.title || "Notification")}</h3><p>${safeText(n.message || "")}</p></div>${link}</article>`;
    }).join("");
    observeWow(root);
  }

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

  async function boot() {
    await Promise.all([loadComponent("#navbarMount", "components/navbar.html"), loadComponent("#footerMount", "components/footer.html")]);
    initPreloader(); initNavigation(); observeWow();
    initHome(); initAbout(); initHistory(); initGallery(); initExecutives(); initNotices(); initNotifications(); initContact();
    if ("serviceWorker" in navigator && location.protocol !== "file:") { navigator.serviceWorker.register("service-worker.js").catch(err => console.warn("PWA service worker registration failed", err)); }
  }
  document.addEventListener("DOMContentLoaded", boot);
})();
