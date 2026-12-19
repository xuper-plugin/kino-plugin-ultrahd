// The Telegram welcome and floating button (src/telegram.js, golden copy in _standard/src/std) behind the owner's switch: the
// welcome opens once on a plain opening once a server is chosen; the button rides the main screen only.
import test from "node:test";
import assert from "node:assert/strict";
import { installKino, res, fresh } from "./helpers/fake-kino.mjs";
import { checkScreenTree, checkScreenAnswer } from "../sdk/screen.mjs";

const CONFIG = "https://raw.githubusercontent.com/xuper-plugin/kino-assets/main/config.json";
const TG = "https://t.me/Kinoapptv";
const ON = { enabled: true, welcome: true, button: true, welcomeVersion: 1, url: TG,
  imageTv: "https://raw.githubusercontent.com/xuper-plugin/kino-assets/main/telegram/welcome-tv.jpg",
  imagePhone: "https://raw.githubusercontent.com/xuper-plugin/kino-assets/main/telegram/welcome-phone.jpg", exclude: [] };
const main = { name: "main", params: {} };

async function world(telegram = ON, { chosen = true } = {}) {
  installKino({ storage: chosen ? { "srvChosen:v1": "1" } : {},
    routes: [(url) => (url === CONFIG ? (telegram ? res(200, { telegram }) : res(503, "no")) : undefined)] });
  return fresh("screen.js");
}
const nodes = (t, out = []) => {
  if (Array.isArray(t)) { for (const x of t) nodes(x, out); return out; }
  if (!t || typeof t !== "object") return out;
  if (typeof t.type === "string") out.push(t);
  for (const v of Object.values(t)) if (v && typeof v === "object") nodes(v, out);
  return out;
};
const opens = (a) => !!(a && a.state && a.state.tg && a.state.tg.welcome === true);
const hasTg = (t) => nodes(t).some((n) => n.type === "FloatingActionButton" || n.key === "tgWelcome");

test("a server is chosen: the welcome IS the main screen until Close, then the FAB; join opens the group", async () => {
  const S = await world();
  const a = await S.screenEvent({ name: "open", state: {}, device: "phone", route: main });
  assert.ok(opens(a));
  assert.equal(a.ui, undefined, "no pop-up open");
  const w = await S.screen({ state: a.state, device: "phone", route: main });
  assert.equal(w.body.key, "tgWelcome");
  assert.ok(!nodes(w).some((n) => n.type === "FloatingActionButton"));
  assert.deepEqual(checkScreenTree(JSON.parse(JSON.stringify(w)), "es", undefined, { apiVersion: 35 }).dropped, []);
  assert.ok(opens(await S.screenEvent({ name: "open", state: {}, device: "phone", route: main })), "not marked seen at open");
  const c = await S.screenEvent({ name: "tgJoin", arg: "close", state: a.state, device: "phone", route: main });
  assert.equal(c.state.tg.welcome, false);
  assert.ok(globalThis.kino.storage.get("tgSeen"), "tgSeen stored on close");
  const tree = await S.screen({ state: { ...a.state, ...c.state }, device: "phone", route: main });
  assert.equal(nodes(tree).find((n) => n.type === "FloatingActionButton").key, "tgFab");
  assert.ok(!opens(await S.screenEvent({ name: "open", state: {}, device: "phone", route: main })), "never again");
  const j = await S.screenEvent({ name: "tgJoin", arg: "join", state: c.state, device: "phone", route: main });
  assert.deepEqual(j.go, { url: { href: TG, title: "Vas a salir al grupo de Telegram oficial de Kino" } });
  assert.deepEqual(checkScreenAnswer(JSON.parse(JSON.stringify(j)), "es", {}).dropped, []);
});

test("TV: 16:9 picture with only Continuar", async () => {
  const S = await world();
  const a = await S.screenEvent({ name: "open", state: {}, device: "tv", route: main });
  const w = nodes(await S.screen({ state: a.state, device: "tv", route: main })).find((n) => n.key === "tgWelcome");
  assert.equal(nodes(w).find((n) => n.type === "Image").aspect, "16:9");
  assert.ok(!nodes(w).some((n) => n.label === "Unirme"));
});

test("first run (no server chosen yet): no welcome; settings and search never get the button", async () => {
  const S = await world(ON, { chosen: false });
  assert.ok(!opens(await S.screenEvent({ name: "open", state: {}, device: "phone", route: main })));
  const T = await world();
  const a = await T.screenEvent({ name: "open", state: {}, device: "phone", route: main });
  for (const name of ["settings", "search", "live"]) assert.ok(!hasTg(await T.screen({ state: a.state, device: "phone", route: { name, params: {} } })), name);
});

test("switch off or never read: nothing", async () => {
  for (const telegram of [{ ...ON, enabled: false }, null]) {
    const S = await world(telegram);
    const a = await S.screenEvent({ name: "open", state: {}, device: "phone", route: main });
    assert.ok(!opens(a));
    assert.ok(!hasTg(await S.screen({ state: a.state, device: "phone", route: main })));
  }
});
