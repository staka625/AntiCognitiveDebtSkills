/* ===== MD3 core runtime: theme, Mermaid (themed by MD3 tokens), zoom/pan viewer, snackbar ===== */
import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
// Stop Mermaid's own on-load pass: it would render hidden diagrams (text measured as 0) with the default theme.
mermaid.initialize({ startOnLoad: false });

const root = document.documentElement;

/* ---- Icons: inline SVG from MD_ICONS (no icon font needed). Write <span class="md-icon">name</span>. ---- */
function icon(name) {
  const d = MD_ICONS[name];
  return d ? `<svg viewBox="0 -960 960 960" aria-hidden="true" focusable="false"><path d="${d}"/></svg>` : "";
}
function hydrateIcons(scope = document) {
  const els = scope.nodeType === 1 && scope.matches?.(".md-icon") ? [scope] : [...(scope.querySelectorAll?.(".md-icon") ?? [])];
  for (const el of els) {
    const name = el.textContent.trim();
    if (!name || el.querySelector("svg")) continue;
    if (!MD_ICONS[name]) { console.warn(`md-icon: unknown icon "${name}"`); continue; }
    el.dataset.icon = name; el.innerHTML = icon(name);
    if (!el.hasAttribute("aria-label")) el.setAttribute("aria-hidden", "true");
  }
}
hydrateIcons();
new MutationObserver((ms) => { for (const m of ms) { hydrateIcons(m.target); m.addedNodes.forEach((n) => n.nodeType === 1 && hydrateIcons(n)); } })
  .observe(document.documentElement, { childList: true, subtree: true });
root.dataset.theme = localStorage.getItem("md3-theme")
  || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

const css = (n) => getComputedStyle(root).getPropertyValue(n).trim();
function mermaidConfig() {
  return {
    startOnLoad: false, securityLevel: "strict", theme: "base",
    fontFamily: "Roboto, 'Noto Sans JP', sans-serif",
    flowchart: { htmlLabels: true, curve: "basis" },
    themeVariables: {
      darkMode: root.dataset.theme === "dark",
      background: css("--md-sys-color-surface-container-low"),
      primaryColor: css("--md-sys-color-primary-container"),
      primaryTextColor: css("--md-sys-color-on-primary-container"),
      primaryBorderColor: css("--md-sys-color-primary"),
      secondaryColor: css("--md-sys-color-secondary-container"),
      tertiaryColor: css("--md-sys-color-tertiary-container"),
      lineColor: css("--md-sys-color-outline"),
      textColor: css("--md-sys-color-on-surface"),
      mainBkg: css("--md-sys-color-primary-container"),
      nodeBorder: css("--md-sys-color-primary"),
      clusterBkg: css("--md-sys-color-surface-container-high"),
      clusterBorder: css("--md-sys-color-outline-variant"),
      edgeLabelBackground: css("--md-sys-color-surface-container-highest"),
      noteBkgColor: css("--md-sys-color-tertiary-container"),
      noteTextColor: css("--md-sys-color-on-tertiary-container"),
      actorBkg: css("--md-sys-color-primary-container"),
      actorBorder: css("--md-sys-color-primary"),
      actorTextColor: css("--md-sys-color-on-primary-container"),
      signalColor: css("--md-sys-color-on-surface"),
      signalTextColor: css("--md-sys-color-on-surface"),
      fontSize: "14px",
    },
  };
}

/** Markup for one zoomable diagram (used by data-driven pages). */
function diagramHTML(src, caption = "") {
  const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  return `<figure class="diagram">
  <div class="diagram-toolbar">
    <span class="caption md-title-small">${esc(caption)}</span>
    <button class="md-icon-button md-state" data-action="zoom-out" aria-label="縮小" title="縮小 (-)"><span class="md-icon">zoom_out</span></button>
    <span class="zoom-level md-label-medium">100%</span>
    <button class="md-icon-button md-state" data-action="zoom-in" aria-label="拡大" title="拡大 (+)"><span class="md-icon">zoom_in</span></button>
    <button class="md-icon-button md-state" data-action="fit" aria-label="全体表示" title="全体表示 (0)"><span class="md-icon">fit_screen</span></button>
    <button class="md-icon-button md-state" data-action="fullscreen" aria-label="全画面" title="全画面"><span class="md-icon">fullscreen</span></button>
  </div>
  <div class="diagram-viewport" tabindex="0" aria-label="図: ドラッグで移動、ホイール/ピンチで拡大縮小、ダブルクリックで全体表示">
    <div class="diagram-stage"><pre class="mermaid">${esc(src)}</pre></div>
  </div>
</figure>`;
}

class DiagramViewer {
  constructor(fig) {
    this.fig = fig; this.vp = fig.querySelector(".diagram-viewport"); this.stage = fig.querySelector(".diagram-stage");
    this.label = fig.querySelector(".zoom-level"); this.s = 1; this.x = 0; this.y = 0; this.min = 0.1; this.max = 8;
    this.pointers = new Map();
    fig.querySelectorAll("[data-action]").forEach((b) => b.addEventListener("click", () => this.action(b.dataset.action)));
    this.vp.addEventListener("wheel", (e) => {
      e.preventDefault(); const r = this.vp.getBoundingClientRect();
      this.zoomAt(this.s * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    this.vp.addEventListener("pointerdown", (e) => { this.vp.setPointerCapture(e.pointerId); this.pointers.set(e.pointerId, e); this.vp.classList.add("dragging"); });
    this.vp.addEventListener("pointermove", (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const prev = this.pointers.get(e.pointerId);
      if (this.pointers.size === 2) {
        const other = [...this.pointers.values()].find((p) => p.pointerId !== e.pointerId);
        const d0 = Math.hypot(prev.clientX - other.clientX, prev.clientY - other.clientY);
        const d1 = Math.hypot(e.clientX - other.clientX, e.clientY - other.clientY);
        const r = this.vp.getBoundingClientRect();
        if (d0 > 0) this.zoomAt(this.s * d1 / d0, (e.clientX + other.clientX) / 2 - r.left, (e.clientY + other.clientY) / 2 - r.top);
      } else { this.x += e.clientX - prev.clientX; this.y += e.clientY - prev.clientY; this.apply(); }
      this.pointers.set(e.pointerId, e);
    });
    const end = (e) => { this.pointers.delete(e.pointerId); if (!this.pointers.size) this.vp.classList.remove("dragging"); };
    this.vp.addEventListener("pointerup", end); this.vp.addEventListener("pointercancel", end);
    this.vp.addEventListener("dblclick", () => this.fit());
    this.vp.addEventListener("keydown", (e) => {
      const map = { "+": "zoom-in", "=": "zoom-in", "-": "zoom-out", "0": "fit" };
      if (map[e.key]) { e.preventDefault(); this.action(map[e.key]); }
      const st = 40, arrows = { ArrowLeft: [st, 0], ArrowRight: [-st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] };
      if (arrows[e.key]) { e.preventDefault(); this.x += arrows[e.key][0]; this.y += arrows[e.key][1]; this.apply(); }
    });
    fig.addEventListener("fullscreenchange", () => setTimeout(() => this.fit(), 50));
  }
  action(a) {
    const w = this.vp.clientWidth / 2, h = this.vp.clientHeight / 2;
    if (a === "zoom-in") this.zoomAt(this.s * 1.25, w, h);
    if (a === "zoom-out") this.zoomAt(this.s / 1.25, w, h);
    if (a === "fit") this.fit();
    if (a === "fullscreen") document.fullscreenElement ? document.exitFullscreen() : this.fig.requestFullscreen?.();
  }
  zoomAt(ns, cx, cy) {
    ns = Math.min(this.max, Math.max(this.min, ns));
    this.x = cx - (cx - this.x) * (ns / this.s); this.y = cy - (cy - this.y) * (ns / this.s); this.s = ns; this.apply();
  }
  fit() {
    const svg = this.stage.querySelector("svg"); if (!svg || !this.vp.clientWidth) return;
    const r = svg.getBoundingClientRect(), bw = r.width / this.s, bh = r.height / this.s;
    if (!bw || !bh) return;
    const pad = 32, vw = this.vp.clientWidth, vh = this.vp.clientHeight;
    this.s = Math.min(this.max, Math.max(this.min, Math.min((vw - pad) / bw, (vh - pad) / bh, 2)));
    this.x = (vw - bw * this.s) / 2; this.y = (vh - bh * this.s) / 2; this.apply();
  }
  apply() { this.stage.style.transform = `translate(${this.x}px, ${this.y}px) scale(${this.s})`; this.label.textContent = Math.round(this.s * 100) + "%"; }
}

const viewers = new WeakMap();
/** Render every not-yet-rendered Mermaid block inside `scope` (must be visible) and attach viewers. */
async function renderDiagrams(scope = document) {
  const pending = [...scope.querySelectorAll("pre.mermaid")].filter((el) => {
    if (el.dataset.src === undefined) el.dataset.src = el.textContent;
    return !el.querySelector("svg") && el.offsetParent !== null;
  });
  if (pending.length) {
    mermaid.initialize(mermaidConfig());
    for (const el of pending) { el.removeAttribute("data-processed"); el.textContent = el.dataset.src; }
    try { await mermaid.run({ nodes: pending }); } catch (e) { console.error(e); }
    // Pin each SVG to its intrinsic (viewBox) size so zoom/fit math is exact.
    for (const el of pending) {
      const svg = el.querySelector("svg"); const vb = svg?.viewBox?.baseVal; if (!vb?.width) continue;
      svg.removeAttribute("width"); svg.removeAttribute("height");
      Object.assign(svg.style, { width: `${vb.width}px`, height: `${vb.height}px`, maxWidth: "none" });
    }
  }
  scope.querySelectorAll(".diagram").forEach((fig) => {
    if (!viewers.has(fig)) viewers.set(fig, new DiagramViewer(fig));
    if (fig.offsetParent !== null) viewers.get(fig).fit();
  });
}
/** Drop rendered SVGs (e.g. after theme change) and re-render the visible ones. */
async function rerenderDiagrams() {
  document.querySelectorAll("pre.mermaid").forEach((el) => { if (el.dataset.src !== undefined) el.textContent = el.dataset.src; });
  await renderDiagrams();
}

function snackbar(msg) {
  const s = document.getElementById("snackbar"); if (!s) return;
  s.textContent = msg; s.classList.add("show");
  clearTimeout(snackbar.t); snackbar.t = setTimeout(() => s.classList.remove("show"), 2400);
}

const themeToggle = document.getElementById("themeToggle");
const syncThemeIcon = () => { if (themeToggle) themeToggle.firstElementChild.textContent = root.dataset.theme === "dark" ? "light_mode" : "dark_mode"; };
syncThemeIcon();
themeToggle?.addEventListener("click", async () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("md3-theme", root.dataset.theme); syncThemeIcon();
  await rerenderDiagrams();
  snackbar(root.dataset.theme === "dark" ? "ダークテーマ" : "ライトテーマ");
});

const appBar = document.getElementById("appBar");
addEventListener("scroll", () => appBar?.classList.toggle("scrolled", scrollY > 0), { passive: true });
