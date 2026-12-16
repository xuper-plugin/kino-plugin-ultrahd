// The TV tabs with Kino's focusDetails (src/tvView.js): focus slots, titleCards with focusData, «Ver más» as each row's last card.
import { test } from "node:test";
import assert from "node:assert/strict";
globalThis.kino = { lang: "es", config: {}, storage: { get: () => null, set: () => {} } };
const { browseView } = await import("../src/screenView.js");
const all = (n, p, o = []) => { if (Array.isArray(n)) { n.forEach((x) => all(x, p, o)); return o; } if (!n || typeof n !== "object") return o; if (p(n)) o.push(n); Object.values(n).forEach((v) => v && typeof v === "object" && all(v, p, o)); return o; };
const card = (i, r) => ({ id: `m${r}-${i}`, ref: `vod:${r}-${i}`, title: "T" + i, kind: "movie", poster: "https://img.test/p.jpg", ...(i % 2 ? { backdrop: "https://img.test/b.jpg" } : {}), year: "2024" });
const data = { slides: [{ id: "s1", ref: "vod:s1", kind: "movie", title: "Uno", image: "https://img.test/s.jpg", text: "x" }],
  rails: [0, 1, 2].map((r) => ({ id: "c" + r, title: "Fila " + r, ref: "cat:" + r, items: [0, 1, 2, 3, 3].map((i) => card(i, r)) })), langs: [], cats: [] };
const view = (o) => browseView({ tab: "home", data, recent: [], country: [], loading: false, failed: false, ...o });

test("TV + focusDetails: three focus slots, titleCards with focusData (no titleRail), «Ver más» last, unique keys", () => {
  const t = view({ device: "tv", caps: ["focusDetails"] });
  assert.deepEqual(all(t, (n) => n.focusSlot).map((n) => n.focusSlot).sort(), ["backdrop", "subtitle", "title"]);
  assert.equal(all(t, (n) => n.type === "titleRail").length, 0);
  for (const c of all(t, (n) => n.type === "titleCard" && !n.key.endsWith("-more"))) assert.equal(c.focusData.ref, c.item.ref);
  const rows = all(t, (n) => n.type === "SingleChildScrollView" && /^tvRail-c\d-row$/.test(n.key));
  assert.equal(rows.length, 3);
  for (const r of rows) { const last = r.children[r.children.length - 1]; assert.equal(last.type, "titleCard"); assert.ok(last.onTap.go.browse.ref); assert.match(last.item.backdrop, /assets\/more-backdrop\.png$/); }
  const keys = all(t, (n) => n.key).map((n) => n.key);
  assert.equal(new Set(keys).size, keys.length, "a title listed twice in a row is one card");
});

test("the phone, a TV without focusDetails and the Live tab keep the list", () => {
  for (const o of [{ device: "phone", caps: ["focusDetails"] }, { device: "tv", caps: [] }, { device: "tv", caps: ["focusDetails"], tab: "live" }]) {
    assert.equal(all(view(o), (n) => n.focusSlot).length, 0, JSON.stringify(o));
  }
});

test("phone + immersive: full screen like MegaVideo (hero 480 edge to edge, floating pill with the menu sheet, Live and Search); without it, the bar as before", () => {
  const t = view({ device: "phone", caps: ["immersive"], insets: { top: 24, bottom: 16, left: 0, right: 0 } });
  assert.equal(t.immersive, true);
  assert.equal(t.appBar, undefined);
  const hero = all(t, (n) => n.key === "slide-s1")[0];
  assert.equal(hero.h, 480);
  assert.equal(all(t, (n) => n.key === "menuPill")[0].positioned.top, 32);
  const menu = all(t, (n) => n.key === "menuSheet")[0];
  assert.deepEqual(all(menu, (n) => n.type === "ListTile").map((n) => n.key), ["menu-home", "menu-movies", "menu-series", "menu-live", "menu-server", "menu-settings"]);
  assert.equal(all(menu, (n) => n.key === "menu-home")[0].selected, true);
  assert.ok(all(t, (n) => n.key === "searchButton").length === 1 && all(t, (n) => n.key === "liveButton").length === 1);
  assert.equal(all(t, (n) => n.type === "heroCard").length, 0, "the old 200 dp hero card is gone");
  const keys = all(t, (n) => n.key).map((n) => n.key);
  assert.equal(new Set(keys).size, keys.length);
  const old = view({ device: "phone", caps: [] });
  assert.ok(old.appBar && !old.immersive && all(old, (n) => n.type === "heroCard").length === 1);
});
