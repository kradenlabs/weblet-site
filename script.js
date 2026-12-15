/* Weblet site — the hero browser is a live, working miniature of Weblet. */
(function () {
  "use strict";
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));

  /* ── Toast ── */
  const toast = $("#toast"); let toastTimer;
  function showToast(msg) {
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  /* ── Nav ── */
  const navToggle = $("#navToggle"), navLinks = $("#navLinks");
  navToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  $$("a", navLinks).forEach(a => a.addEventListener("click", () => navLinks.classList.remove("open")));
  $("#year").textContent = new Date().getFullYear();

  /* ── Reveal on scroll ── */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  $$(".reveal").forEach(el => io.observe(el));

  /* ═══════════ The browser miniature ═══════════ */
  const browser = $("#browser");
  const pages = { newtab: $("#viewport .page-newtab"), article: $("#viewport .page-article"),
                  split: $("#viewport .page-split"), settings: $("#viewport .page-settings"),
                  search: $("#viewport .page-search") };
  const addrInput = $("#addressInput");
  const backBtn = $("#backBtn"), fwdBtn = $("#fwdBtn");

  const siteMeta = {
    newtab:   { url: "weblet://new-tab",        title: "New tab" },
    article:  { url: "thequietweb.example/story", title: "The quiet web" },
    settings: { url: "weblet://settings",       title: "Settings" },
    split:    { url: "thequietweb.example/story · split", title: "The quiet web" }
  };

  /* Tiny history stack, like a real browser */
  let history = [{ view: "newtab" }], hIndex = 0, currentView = "newtab";

  function render(view, title, url, query) {
    Object.values(pages).forEach(p => p.classList.remove("active"));
    pages[view].classList.add("active");
    currentView = view;
    const activeTab = view === "split" ? "article" : view === "search" ? "newtab" : view;
    $$("[data-tab]").forEach(t => {
      const on = t.dataset.tab === activeTab;
      t.classList.toggle("active", on);
      if (t.getAttribute("role") === "tab") t.setAttribute("aria-selected", String(on));
    });
    $$("[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === view));
    if (document.activeElement !== addrInput) addrInput.value = url || siteMeta[view].url;
    const titleEl = $(`[data-tab="${activeTab}"] .tab-title`) || $(`[data-tab="${activeTab}"]`);
    if (titleEl && title) titleEl.textContent = title;
    if (view === "search" && query) renderResults(query);
    backBtn.disabled = hIndex <= 0;
    fwdBtn.disabled = hIndex >= history.length - 1;
  }
  function navigate(view, opts = {}) {
    history = history.slice(0, hIndex + 1);
    history.push({ view, title: opts.title, url: opts.url, query: opts.query });
    hIndex++;
    render(view, opts.title, opts.url, opts.query);
    pages[view].scrollTop = 0;
  }
  backBtn.addEventListener("click", () => { if (hIndex > 0) { hIndex--; const h = history[hIndex]; render(h.view, h.title, h.url, h.query); } });
  fwdBtn.addEventListener("click", () => { if (hIndex < history.length - 1) { hIndex++; const h = history[hIndex]; render(h.view, h.title, h.url, h.query); } });
  $("#reloadBtn").addEventListener("click", function () {
    this.classList.remove("spinning"); void this.offsetWidth; this.classList.add("spinning");
    const p = pages[currentView]; p.style.opacity = ".35";
    setTimeout(() => { p.style.opacity = ""; }, 350);
  });
  $("#homeBtn").addEventListener("click", () => navigate("newtab"));
  $("#newTabBtn").addEventListener("click", () => navigate("newtab"));
  const railNew = $("#railNewBtn"); if (railNew) railNew.addEventListener("click", () => navigate("newtab"));

  /* Tabs + view segment sync */
  $$("[data-tab]").forEach(t => t.addEventListener("click", () => {
    if (t.dataset.tab !== currentView) navigate(t.dataset.tab);
  }));
  $$("[data-view]").forEach(b => b.addEventListener("click", () => navigate(b.dataset.view)));

  /* Layout: top ↔ side tabs */
  function setLayout(layout) {
    browser.dataset.layout = layout;
    $$("[data-layout-btn]").forEach(b => b.classList.toggle("active", b.dataset.layoutBtn === layout));
    $$("[data-set-layout]").forEach(b => b.classList.toggle("active", b.dataset.setLayout === layout));
  }
  $$("[data-layout-btn]").forEach(b => b.addEventListener("click", () => setLayout(b.dataset.layoutBtn)));
  $$("[data-set-layout]").forEach(b => b.addEventListener("click", () => setLayout(b.dataset.setLayout)));

  /* ── Address bar + new-tab search ── */
  const knownSites = [
    { keys: ["quiet", "article", "story", "thequietweb"], view: "article", title: "The quiet web", url: "thequietweb.example/story" },
    { keys: ["settings", "preferences", "weblet://settings"], view: "settings", title: "Settings", url: "weblet://settings" },
    { keys: ["new", "weblet://new-tab", "home", "start"], view: "newtab", title: "New tab", url: "weblet://new-tab" }
  ];
  function goTo(raw) {
    const q = raw.trim().toLowerCase();
    if (!q) return;
    /* Only route to a known page for address-like input; anything else is a search. */
    const addressLike = q.includes("://") || /\.\w+(\/|$)/.test(q) || !/\s/.test(q);
    const hit = addressLike ? knownSites.find(s => s.keys.some(k => q.includes(k))) : null;
    if (hit) navigate(hit.view, { title: hit.title, url: hit.url });
    else navigate("search", { title: q, url: "weblet://search?q=" + encodeURIComponent(raw.trim()), query: raw.trim() });
  }
  $("#addressForm").addEventListener("submit", e => { e.preventDefault(); goTo(addrInput.value); addrInput.blur(); });
  addrInput.addEventListener("focus", () => addrInput.select());
  $("#ntpSearch").addEventListener("submit", e => { e.preventDefault(); goTo($("#ntpInput").value); });

  function renderResults(query) {
    $("#srQuery").textContent = `About 3 results for “${query}”`;
    const results = [
      { h: `${query} — a good pocket guide`, u: `${query.replace(/\s+/g, "")}.example/guide`, p: "Everything worth knowing, in the order you'd actually read it. No pop-ups were harmed." },
      { h: `Why ${query} feels calmer on Weblet`, u: "thequietweb.example/story", p: "Split view, sleep tabs, and a toolbar that disappears. Software that respects your attention." },
      { h: `${query}: notes from a quiet browser`, u: "weblet.example/notes", p: "Shortcuts, customizable shortcuts on the new tab page, and chrome tinted from your wallpaper." }
    ];
    $("#srList").innerHTML = results.map((r, i) =>
      `<button class="sr-item" data-result="${i}"><p class="sr-url">${r.u}</p><h5>${r.h}</h5><p>${r.p}</p></button>`).join("");
    $$(".sr-item").forEach(el => el.addEventListener("click", () =>
      navigate("article", { title: "The quiet web", url: "thequietweb.example/story" })));
  }

  /* Star toggle */
  const starBtn = $("#starBtn");
  starBtn.addEventListener("click", () => {
    const on = starBtn.classList.toggle("starred");
    starBtn.querySelector("path").setAttribute("fill", on ? "currentColor" : "none");
    showToast(on ? "Bookmarked in this preview tab." : "Bookmark removed.");
  });

  /* ── New-tab clock + greeting (like Drift's, live) ── */
  let greetingMode = "time";
  function tickClock() {
    const now = new Date();
    const dateStr = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    const timeStr = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    $("#ntpDate").textContent = dateStr;
    $("#ntpTime").textContent = timeStr;
    $("#spClock").textContent = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, "");
    const h = now.getHours();
    const greet = h < 12 ? "Good morning." : h < 18 ? "Good afternoon." : "Good evening.";
    const text = greetingMode === "wordmark" ? "Weblet." : greet;
    $("#ntpGreeting").textContent = text;
    $("#spGreeting").textContent = text;
  }
  tickClock(); setInterval(tickClock, 1000);
  $$("[data-greet]").forEach(b => b.addEventListener("click", () => {
    greetingMode = b.dataset.greet;
    $$("[data-greet]").forEach(x => x.classList.toggle("active", x === b));
    tickClock();
  }));

  /* ── Shortcuts on the new-tab page (hover → ×, like Drift) ── */
  const shortcutPool = [
    { name: "GitHub",     letter: "G", color: "#24292f" },
    { name: "YouTube",    letter: "▶", color: "#c4302b" },
    { name: "Wikipedia",  letter: "W", color: "#54595d" },
    { name: "MDN",        letter: "M", color: "#1b1b1b" },
    { name: "Apple",      letter: "",  color: "#555555", glyph: "" },
    { name: "Are.na",     letter: "A", color: "#8a6d3b" }
  ];
  let shortcuts = shortcutPool.slice(0, 4);
  const scRow = $("#shortcutRow");
  function renderShortcuts() {
    scRow.innerHTML = shortcuts.map((s, i) =>
      `<span class="sc" data-i="${i}" tabindex="0" role="button" aria-label="Open ${s.name}">
         <span class="sc-fav" style="background:${s.color}">${s.letter}<span class="sc-x" data-remove="${i}" title="Remove shortcut">×</span></span>${s.name}
       </span>`).join("") +
      `<button class="sc sc-add" id="scAdd" aria-label="Add shortcut" title="Add shortcut">+</button>`;
    $$(".sc[data-i]").forEach(el => {
      el.addEventListener("click", e => {
        if (e.target.dataset.remove !== undefined) {
          shortcuts = shortcuts.filter((_, j) => j !== +e.target.dataset.remove);
          renderShortcuts(); showToast("Shortcut removed."); return;
        }
        const s = shortcuts[+el.dataset.i];
        navigate("article", { title: s.name, url: s.name.toLowerCase().replace(/\s+/g, "") + ".example" });
      });
    });
    const add = $("#scAdd");
    if (add) add.addEventListener("click", () => {
      const next = shortcutPool.find(s => !shortcuts.some(x => x.name === s.name));
      if (!next) { showToast("That’s every shortcut in the pool — nicely done."); return; }
      shortcuts.push(next); renderShortcuts();
    });
  }
  renderShortcuts();

  /* ═══════════ Wallpaper tint — Drift's tintPalette, faithfully ported ═══════════ */
  const anchors = {
    frame:   [[32, 34, 37], 0.30], canvas:  [[23, 25, 27], 0.22],
    control: [[40, 42, 46], 0.26], raised:  [[52, 55, 59], 0.26],
    edge:    [[58, 61, 66], 0.24], hover:   [[41, 44, 48], 0.26]
  };
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
    else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function hslToRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; } else { r = c; g = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }
  function clampDominant([r, g, b]) {
    const [h, s, l] = rgbToHsl(r, g, b);
    return hslToRgb(h, Math.min(s, 0.55), Math.min(0.42, Math.max(0.18, l)));
  }
  const mix = (anchor, col, amt) => anchor.map((a, i) => Math.round(a + (col[i] - a) * amt));
  const toHex = ([r, g, b]) => "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("").toUpperCase();

  const tintPresets = [
    { name: "Dawn",     dom: [217, 140, 70],  wp: ["#8a5a34", "#4a423c", "#17191b"] },
    { name: "Slate",    dom: [96, 125, 180],  wp: ["#3d4f73", "#2c3138", "#17191b"] },
    { name: "Moss",     dom: [110, 150, 110], wp: ["#4d633f", "#33383a", "#17191b"] },
    { name: "Rose",     dom: [200, 110, 130], wp: ["#7c4453", "#3a3438", "#17191b"] },
    { name: "Graphite", dom: [128, 132, 138], wp: ["#5a5e63", "#35383c", "#17191b"] }
  ];

  function applyTint(preset, btn) {
    const col = clampDominant(preset.dom);
    Object.entries(anchors).forEach(([key, [anchor, amt]]) =>
      browser.style.setProperty("--" + key, toHex(mix(anchor, col, amt))));
    browser.style.setProperty("--wp1", preset.wp[0]);
    browser.style.setProperty("--wp2", preset.wp[1]);
    browser.style.setProperty("--wp3", preset.wp[2]);
    const frameHex = toHex(mix(anchors.frame[0], col, anchors.frame[1]));
    $("#tintHex").textContent = frameHex;
    const msHex = $("#msHex"); if (msHex) msHex.textContent = frameHex;
    $$(".tint-sw").forEach(b => b.classList.toggle("active", b.dataset.name === preset.name));
  }

  function buildSwatches(container) {
    if (!container) return;
    tintPresets.forEach(p => {
      const b = document.createElement("button");
      b.className = "tint-sw"; b.dataset.name = p.name;
      b.style.setProperty("--sw", p.wp[0]); b.title = p.name + " wallpaper tint";
      b.setAttribute("aria-label", p.name + " wallpaper tint");
      b.addEventListener("click", () => applyTint(p, b));
      container.appendChild(b);
    });
  }
  buildSwatches($("#tintSwatches"));
  buildSwatches($("#msSwatches"));
  applyTint(tintPresets[0]);

  render("newtab");
})();
