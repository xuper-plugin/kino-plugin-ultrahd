// tvView.js — the Home, Películas and Series tabs on a TV, as MegaVideo, Oleada and Xuper draw theirs: the focused title's
// backdrop full screen, its name and line top left, and the rows below as sideways scrolls of Kino's `titleCard`, each with
// its `focusData`. With Kino's `focusDetails` (screen caps) the backdrop, name and line are SLOTS Kino fills from the
// focused card's focusData, with no call to the plugin (a titleRail's items are no nodes and carry no focusData).
// «Ver más» is the LAST card of a row: a remote reaches it with the right arrow. It is a titleCard with its own art, so it
// takes the size and shape of its neighbours (poster or landscape, as the person chose in Ajustes › Inicio). PURE.
import { SCRIM_DOWN, SCRIM_RIGHT } from "./tvArt.js";
import { twin } from "./i18n.js";

const ART = "https://raw.githubusercontent.com/xuper-plugin/kino-plugin-ultrahd/main/assets/";
const MORE_POSTER = ART + "more-poster.png", MORE_BACKDROP = ART + "more-backdrop.png";
export const TV_INFO_H = 240; // dp: the block top left (the title and its line)
const NAV_CLEAR = 24; // dp: under the app bar
const NODE_BUDGET = 520; // Kino drops a tree past 600 nodes (the app bar and the sheets take the rest): the last rows go first
const FILL = { top: 0, left: 0, right: 0, bottom: 0 };
const HTTPS = /^https:\/\//;
const KIND = { movie: ["Película", "Movie"], series: ["Serie", "Series"] };

const slug = (id) => String(id).replace(/[^A-Za-z0-9_-]/g, "_");
const count = (n) => (Array.isArray(n) ? n.reduce((a, x) => a + count(x), 0)
  : n && typeof n === "object" ? (n.type ? 1 : 0) + Object.values(n).reduce((a, x) => a + count(x), 0) : 0);

/** The line under the focused title: "<kind> · <year> · ★ <score>", each part only when there is one. */
export function tvLine(c) {
  const [kes, ken] = KIND[c.kind] || KIND.movie;
  const score = Number(c.rating) > 0 ? "★ " + Number(c.rating).toFixed(1) : "";
  const year = /^\d{4}$/.test(String(c.year || "")) ? String(c.year) : "";
  return [[kes, year, score].filter(Boolean).join(" · "), [ken, year, score].filter(Boolean).join(" · ")];
}

/** What Kino shows when [c] has the focus: its landscape art (else its poster), name, line and what it opens. */
export function tvFocusData(c) {
  const [es, en] = tvLine(c);
  const backdrop = [c.backdrop, c.image, c.poster].find((u) => typeof u === "string" && HTTPS.test(u));
  return { ...(backdrop ? { backdrop } : {}), title: c.title, titleEn: c.title, subtitle: es, subtitleEn: en, ref: c.ref, kind: c.kind, id: c.id };
}

/** A card without its synopsis (Kino's card shows none; it only weighs the tree). */
const slim = ({ overview, ...rest }) => rest;
/** A hero slide as a card item (its art is landscape: poster and backdrop alike). */
const slideItem = (s) => ({ id: s.id, ref: s.ref, kind: s.kind, title: s.title, ...(s.image ? { poster: s.image, backdrop: s.image } : {}) });

const moreCard = (key, r) => ({ type: "titleCard", key: key + "-more", size: "medium", onTap: { go: { browse: { ref: r.ref, title: r.title, titleEn: r.title } } },
  item: { id: key + "-more", ref: key + "-more", title: "Ver más", kind: "movie", poster: MORE_POSTER, backdrop: MORE_BACKDROP } });

function rowNode(key, heading, items, focusOf, { size = "medium", more = null } = {}) {
  const seen = new Set();
  const cards = items.filter((it) => it && it.id && it.ref && !seen.has(it.id) && seen.add(it.id)); // one card per title: unique keys
  if (!cards.length) return null;
  return { type: "Column", key, gap: 8, children: [
    { type: "Text", key: key + "-title", style: "h5", bold: true, ...heading },
    { type: "SingleChildScrollView", key: key + "-row", direction: "horizontal", gap: 12, children: [
      ...cards.map((it) => ({ type: "titleCard", key: key + "-" + slug(it.id), item: slim(it), size, focusData: focusOf(it) })),
      ...(more ? [more] : []),
    ] },
  ] };
}

/**
 * The tab's body on a TV (a Stack's children) for `data` ({ slides, rails }), `recent` (Continuar viendo) and `tail` (nodes
 * after the rows: channels, «Cargar más categorías», a warning). Null when there is no title to draw (the caller keeps its list).
 */
export function tvBody({ data, recent = [], tail = [] }) {
  const slides = (data && data.slides) || [];
  const rails = ((data && data.rails) || []).filter((r) => r && Array.isArray(r.items) && r.items.length);
  const lead = slides[0] || recent[0] || (rails[0] && rails[0].items[0]) || null;
  if (!lead) return null;
  const f = tvFocusData(lead.image ? slideItem(lead) : lead);
  const back = [
    ...(f.backdrop ? [{ type: "Image", key: "tvBackdrop", url: f.backdrop, fit: "cover", alt: f.title, altEn: f.title, positioned: FILL, focusSlot: "backdrop" }] : []),
    { type: "Image", key: "tvScrimRight", url: SCRIM_RIGHT, fit: "cover", alt: "", altEn: "", positioned: FILL },
    { type: "Image", key: "tvScrimDown", url: SCRIM_DOWN, fit: "cover", h: 320, alt: "", altEn: "", positioned: { left: 0, right: 0, bottom: 0, height: 320 } },
  ];
  const head = { type: "Column", key: "tvHead", padding: { top: 0, bottom: 0, start: 48, end: 0 }, positioned: { top: 0, left: 0, right: 0, height: TV_INFO_H }, children: [
    { type: "Spacer", key: "tvHeadTop", h: NAV_CLEAR },
    { type: "Column", key: "tvHeadText", w: 560, gap: 8, children: [
      { type: "Text", key: "tvName", style: "h1", bold: true, maxLines: 1, text: f.title, textEn: f.title, focusSlot: "title" },
      { type: "Text", key: "tvSub", style: "caption", color: "muted", maxLines: 2, text: f.subtitle, textEn: f.subtitleEn, focusSlot: "subtitle" },
    ] },
  ] };
  const rows = [
    slides.length ? rowNode("tvRail-hero", twin("featured"), slides.map(slideItem), tvFocusData, { size: "large" }) : null,
    recent.length ? rowNode("tvRail-recent", twin("recent"), recent, tvFocusData) : null,
    ...rails.map((r) => { const key = "tvRail-" + slug(r.id); return rowNode(key, { text: r.title, textEn: r.title }, r.items, tvFocusData, { more: r.ref ? moreCard(key, r) : null }); }),
  ].filter(Boolean);
  const build = (n) => [...back, head, { type: "SingleChildScrollView", key: "tvRows", gap: 24, padding: { top: 0, bottom: 24, start: 48, end: 16 },
    positioned: { top: TV_INFO_H, left: 0, right: 0, bottom: 0 }, children: [...rows.slice(0, n), ...tail] }];
  let n = rows.length, out = build(n);
  while (n > 1 && count(out) > NODE_BUDGET) out = build(--n);
  return out;
}
