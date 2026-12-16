// phoneView.js — Ultra Hd's phone frame when Kino can draw full screen (screen caps "immersive", apiVersion 35), as MegaVideo
// draws its own: no bar; the featured carousel edge to edge with its scrim, label, title, line and "Ver ahora" / "Más info";
// a floating "Ultra Hd ▾" pill top-left opens the menu (the tabs, the server and the settings); Live and Search float
// top-right, left of Kino's own floating Close (the plugin never draws a Close here). The rows are the tab's as before. PURE.
import { twin } from "./i18n.js";
import { LOGO_DATA } from "./logo.js";
import { SCRIM_DOWN } from "./tvArt.js";

export const HERO_H = 480; // dp, on Kino's size scale
const PILL_TOP = 8; // dp under the status bar
const PILL_H = 48;
const SEARCH_RIGHT = 56; // Kino's 40 dp Close sits at the corner; Search to its left, Live left of Search
const FILL = { top: 0, left: 0, right: 0, bottom: 0 };
const SIZES = [16, 24, 32, 40, 48, 64, 80, 96, 120, 160, 200, 240, 320, 400, 480, 560, 640];
const SPACES = [0, 4, 8, 12, 16, 24, 32, 48];
const snap = (n) => SIZES.find((x) => x >= n) || SIZES[SIZES.length - 1];
const sp = (n) => { const v = SPACES.find((x) => x >= n); return v === undefined ? 48 : v; };
const KIND = { movie: ["Película", "Movie"], series: ["Serie", "Series"] };
const TABS = [["home", "home"], ["movies", "movie"], ["series", "play"], ["live", "tv"]]; // Kino's icon set has no live_tv
const TAB_KEYS = { home: "tabHome", movies: "tabMovies", series: "tabSeries", live: "tabLive" };

const dp = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 400) : 0; };
/** `{ immersive, insets }` of a screen context (missing or bad = false / 0). */
export function phoneCaps(caps, insets) {
  const i = insets && typeof insets === "object" ? insets : {};
  return { immersive: Array.isArray(caps) && caps.includes("immersive"), insets: { top: dp(i.top), bottom: dp(i.bottom), left: dp(i.left), right: dp(i.right) } };
}

const titleGo = (s) => ({ ref: s.ref, kind: s.kind, id: s.id, title: s.title });
/** "Película · 2024 · ★ 7.1" of a slide, from its card in the rows (a slide carries neither year nor score). */
function lineOf(s, rails) {
  const card = rails.flatMap((r) => r.items || []).find((c) => c && c.id === s.id) || s;
  const [kes, ken] = KIND[s.kind] || KIND.movie;
  const year = /^\d{4}$/.test(String(card.year || "")) ? String(card.year) : "";
  const score = Number(card.rating) > 0 ? "★ " + Number(card.rating).toFixed(1) : "";
  return [[kes, year, score].filter(Boolean).join(" · "), [ken, year, score].filter(Boolean).join(" · ")];
}

function slide(s, i, rails, insets) {
  const [sub, subEn] = lineOf(s, rails);
  return { type: "Stack", key: "slide-" + s.id, h: HERO_H, onTap: { go: { title: titleGo(s) } }, children: [
    { type: "Image", key: "slideImage-" + s.id, url: s.image, fit: "cover", h: HERO_H, alt: s.title, altEn: s.title, positioned: FILL },
    { type: "Image", key: "slideScrim-" + s.id, url: SCRIM_DOWN, fit: "cover", h: 240, alt: "", altEn: "", positioned: { left: 0, right: 0, bottom: 0, height: 240 } },
    { type: "Column", key: "slideText-" + s.id, gap: 12, positioned: { left: 20 + insets.left, right: 20 + insets.right, bottom: 16 }, children: [
      { type: "Row", key: "slideTagBox-" + s.id, alignSelf: "start", padding: { x: 8, y: 4 }, radius: "small", background: "primary", children: [
        { type: "Text", key: "slideTag-" + s.id, style: "label", bold: true, text: `DESTACADO #${i + 1}`, textEn: `FEATURED #${i + 1}` }] },
      { type: "Text", key: "slideTitle-" + s.id, style: "h1", bold: true, maxLines: 2, text: s.title, textEn: s.title },
      ...(sub ? [{ type: "Text", key: "slideSub-" + s.id, style: "caption", color: "muted", maxLines: 1, text: sub, textEn: subEn }] : []),
      { type: "Row", key: "slideButtons-" + s.id, gap: 8, crossAxisAlignment: "center", children: [
        { type: "ElevatedButton", key: "watch-" + s.id, flex: 1, icon: "play", ...twin("watch", "labelText"), onPressed: { go: { play: titleGo(s) } } },
        { type: "TextButton", key: "info-" + s.id, ...twin("info", "labelText"), onPressed: { go: { title: titleGo(s) } } },
      ] },
    ] },
  ] };
}

/** The edge-to-edge hero for [slides]: one slide alone, else a pager (its key carries the count: Kino keeps its first one). */
export function phoneHero(slides, rails, insets) {
  const nodes = slides.map((s, i) => slide(s, i, rails, insets));
  return nodes.length === 1 ? nodes[0] : { type: "PageView", key: "hero" + nodes.length, autoPlayMs: 6000, h: HERO_H, children: nodes };
}

const holder = (key, top, right, button) => ({ type: "Stack", key, w: PILL_H, h: PILL_H, radius: "full", background: "surface", positioned: { top, right }, children: [button] });
const iconBtn = (key, icon, labelKey, onPressed) => ({ type: "IconButton", key, icon, ...twin(labelKey, "labelText"), ...twin(labelKey, "tooltip"), onPressed });

/** The menu sheet the pill opens: the four tabs (the active one checked), the server picker and the settings. */
function menuSheet(active) {
  const close = [{ close: "menuSheet" }];
  const tile = (key, icon, title, onTap, here) => ({ type: "ListTile", key, leading: { type: "Icon", key: key + "-icon", name: icon }, ...title, onTap,
    ...(here ? { selected: true, trailing: { type: "Icon", key: key + "-here", name: "check" } } : {}) });
  return { type: "BottomSheet", key: "menuSheet", text: "Ultra Hd", textEn: "Ultra Hd", children: [{ type: "ListView", key: "menuList", items: [
    ...TABS.map(([id, icon]) => tile("menu-" + id, icon, twin(TAB_KEYS[id], "title"), { ui: close, event: "tab", arg: id }, id === active)),
    tile("menu-server", "language", twin("setPick", "title"), { ui: close, event: "openServers" }, false),
    tile("menu-settings", "settings", twin("settings", "title"), { ui: close, event: "go", arg: "settings" }, false),
  ] }] };
}

/**
 * The full-screen phone Scaffold: `hero` (or null: a gap clears the pill), `rows` (the tab's nodes: chips, rows, banners,
 * sheets) under it, the floating pill, Live and Search over it. `root` adds root fields (the timer).
 */
export function phoneShell({ active, hero, rows, insets, search, root = {} }) {
  const top = insets.top + PILL_TOP;
  const content = { type: "SingleChildScrollView", key: "browse-" + active, positioned: FILL, children: [
    hero || { type: "Spacer", key: "heroGap", h: snap(top + PILL_H + PILL_TOP) },
    { type: "Column", key: "phoneRows", gap: 16, padding: { top: 16, bottom: 0, start: sp(12 + insets.left), end: sp(12 + insets.right) }, children: rows },
    { type: "Spacer", key: "phoneEnd", h: snap(insets.bottom + 16) },
  ] };
  const pill = { type: "Row", key: "menuPill", gap: 8, crossAxisAlignment: "center", padding: { top: 0, bottom: 0, start: 12, end: 8 }, h: PILL_H,
    radius: "full", background: "surface", onTap: { ui: [{ open: "menuSheet" }] }, ...twin("menu", "tooltip"), positioned: { top, left: insets.left + 12 },
    children: [
      { type: "Image", key: "pillLogo", url: LOGO_DATA, aspect: "1:1", fit: "contain", h: 32, alt: "Ultra Hd", altEn: "Ultra Hd" },
      { type: "Text", key: "pillText", style: "label", bold: true, text: "Ultra Hd", textEn: "Ultra Hd" },
      { type: "Icon", key: "pillChevron", name: "expand_more" },
    ] };
  return { type: "Scaffold", immersive: true, ...root, body: { type: "Stack", key: "ultra", children: [
    content,
    pill,
    holder("liveHolder", top, insets.right + SEARCH_RIGHT + PILL_H + 8, iconBtn("liveButton", "tv", "live", { event: "go", arg: "live" })),
    holder("searchHolder", top, insets.right + SEARCH_RIGHT, iconBtn("searchButton", "search", "search", search)),
    menuSheet(active),
  ] } };
}
