"use strict";

const assert = require("node:assert/strict");
const { mkdir, readFile, readdir, writeFile } = require("node:fs/promises");
const { join } = require("node:path");
const { test } = require("node:test");
const { setTimeout: delay } = require("node:timers/promises");

const cards = "#highlightsHandCards";
const hand = "#highlightsHand";
const advance = "#highlightsDealAdvance";
const all = "#highlightsDealAll";
const skip = "#highlightsDealSkip";
const replay = "#highlightsDealReplay";
const stage = `document.querySelector('${cards}').dataset.dealStage`;
const faces = "dealProbe.faces.length";
const high = tier => tier === "legendary" || tier === "mythical";

function instrument() {
  if (!new URLSearchParams(location.search).has("dealQa")) return;
  const probe = window.dealProbe = { start: null, settled: null, faces: [], motion: [], stages: [] };
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (frames, timing) {
    if (this.matches(".hl-deal-slot, .hl-deal-visual")) {
      probe.motion.push({ transform: "transform" in frames[0], opacity: "opacity" in frames[0] });
    }
    return animate.call(this, frames, timing);
  };
  new MutationObserver(records => {
    for (const { attributeName, target } of records) {
      const now = performance.now();
      if (attributeName === "data-deal-stage") {
        const stage = target.dataset.dealStage;
        if (stage === "stack") probe.start = now;
        if (stage === "settled") probe.settled = now;
        if (stage) probe.stages.push(stage);
      } else if (target.dataset.face === "front") {
        const tier = target.querySelector("button").getAttribute("aria-label").split(". ")[1];
        probe.faces.push({ tier, time: now - probe.start });
      }
    }
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-deal-stage", "data-face"] });
}

async function pickFixtures(dir) {
  const { loadNorms, loadScore } = await import("../../tools/deal_lib.mjs");
  const { dealMatch } = require("../../deal/engine");
  const norms = loadNorms(), score = loadScore();
  const fixtures = {};
  for (const file of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!file.isFile() || !file.name.endsWith(".json")) continue;
    const match = JSON.parse(await readFile(join(dir, file.name), "utf8"));
    const { match_id: id, players } = match.match_info;
    for (const player of players) {
      const slot = player.player_slot;
      const hand = dealMatch(match, slot, norms, { score });
      if (hand.status !== "dealt") continue;
      const fixture = { match, id, slot, hand };
      const highs = hand.cards.filter(card => high(card.tier));
      if (!fixtures.five && hand.cards.length === 5 && highs.length === 1 && highs[0].tier === "legendary") fixtures.five = fixture;
      if (!fixtures.long && hand.cards.length >= 10 && highs.length >= 2) fixtures.long = fixture;
    }
    if (fixtures.five && fixtures.long) return fixtures;
  }
  throw new Error("The cleaned sample needs a five-card hand with a Legendary and a long hand with two high tiers");
}

module.exports = ({ site, routes, json, page, navigate, waitPage, send }) => {
  const dir = process.env.PM_REVEAL_MATCHES;
  const evidence = process.env.PM_REVEAL_EVIDENCE === "1" ? join(site, "docs", "reveal-proof") : null;
  const selector = id => `document.querySelector('${id}')`;
  const route = ({ id }) => `/v1/matches/${id}/metadata`;

  async function prepare(t) {
    const fixtures = await pickFixtures(dir);
    const added = [
      ["/api/v1/companion/session", res => json(res, { state: "paused" })],
      ["/v1/assets/heroes", res => json(res, [])],
      ["/v1/players/steam", res => json(res, [])],
      ...Object.values(fixtures).map(fixture => [route(fixture), res => json(res, fixture.match)]),
    ];
    for (const [pathname, respond] of added) routes.set(pathname, respond);
    const script = await send("Page.addScriptToEvaluateOnNewDocument", { source: `(${instrument})();` });
    t.after(async () => {
      await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: script.identifier });
      await send("Emulation.setEmulatedMedia", { features: [] });
      await fit(1440, 900);
      for (const [pathname] of added) routes.delete(pathname);
    });
    return fixtures;
  }

  async function reset() {
    const origin = await page("location.origin");
    if (origin !== "null") await send("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage" });
  }

  function entry({ id, slot }) {
    return `/index.html?match=${id}&tab=summary&pick=${slot}&dealQa=1`;
  }

  async function fit(width, height) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 400 });
  }

  async function point(target) {
    return page(`(() => {
      const box = ${selector(target)}.getBoundingClientRect();
      const x = Math.round((box.left + box.right) / 2), y = Math.round((box.top + box.bottom) / 2);
      if (!document.elementFromPoint(x, y)?.closest(${JSON.stringify(target)})) throw Error('Test target is covered');
      return { x, y };
    })()`);
  }

  async function click(target) {
    const coords = await point(target);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, ...coords });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, ...coords });
  }

  async function capture(width, label) {
    if (!evidence) return;
    const at = () => page("Math.round(performance.now() - dealProbe.start)");
    const before = await at();
    const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 91, captureBeyondViewport: false });
    const after = await at();
    const file = `${width}-${Math.round((before + after) / 2)}ms-${label}.jpg`;
    await mkdir(evidence, { recursive: true });
    await writeFile(join(evidence, file), Buffer.from(data, "base64"));
  }

  async function geometry() {
    return page(`(() => {
      const first = document.querySelector('.hl-deal-slot').getBoundingClientRect();
      const last = document.querySelector('.hl-deal-slot:last-child').getBoundingClientRect();
      const view = document.querySelector('#summaryView').getBoundingClientRect();
      return { width: first.width, viewWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth,
        cardLeft: Math.min(first.left, last.left), cardRight: Math.max(first.right, last.right),
        viewLeft: view.left, viewRight: view.right };
    })()`);
  }

  function almost(value, min, max, label) {
    assert.ok(value >= min && value <= max, `${label}: ${value.toFixed(0)} ms, expected ${min} to ${max}`);
  }

  test("reveal timing: five cards fit at full size and at 110 px with automatic pacing and clean layout",
    { skip: !dir, timeout: 50_000 }, async t => {
      const { five } = await prepare(t);
      for (const [width, height, cardWidth] of [[1920, 1080, 186], [276, 1080, 110]]) {
        await reset();
        await fit(width, height);
        await navigate(entry(five));
        await waitPage(`${stage} === 'stack'`);
        assert.equal(await page(`document.querySelectorAll('${cards} [data-face="back"]').length`), 5);
        assert.equal(await page(`!${selector(all)}.hidden && ${selector(cards)}.inert`), true);
        await capture(width, "backs");
        await waitPage(`${faces} === 2`, 5000);
        await delay(175);
        await capture(width, "two-faces");
        await waitPage(`${faces} === 5`, 5500);
        await delay(175);
        await capture(width, "legendary-face");
        await waitPage(`${stage} === 'settled'`, 3500);
        await capture(width, "settled");
        const logged = await page("dealProbe");
        const total = logged.settled - logged.start;
        almost(total, 6000, 8000, "Five-card total");
        const gaps = logged.faces.slice(1).map((face, i) => face.time - logged.faces[i].time);
        gaps.forEach((ms, i) => high(logged.faces[i + 1].tier) ? almost(ms, 1190, 1600, "Legendary gap")
          : almost(ms, 600, 900, "Normal gap"));
        assert.equal(logged.motion.some(motion => motion.transform), true);
        assert.equal(logged.motion.some(motion => motion.opacity), false);
        const sizes = await geometry();
        assert.ok(Math.abs(sizes.width - cardWidth) < 1, `Card width is ${sizes.width} px`);
        assert.equal(sizes.viewWidth, width);
        assert.ok(sizes.scrollWidth <= sizes.viewWidth);
        assert.ok(sizes.cardLeft >= sizes.viewLeft && sizes.cardRight <= sizes.viewRight);
        const expected = five.hand.cards.map(card => card.title);
        assert.deepEqual(await page("[...document.querySelectorAll('.hl-deal-slot button')].map(button => button.getAttribute('aria-label').split('. ')[0])"), expected);
        assert.deepEqual(await page("auditErrors"), []);
        t.diagnostic(`${width}x${height}, ${sizes.width.toFixed(1)} px cards, ${Math.round(total)} ms total, face gaps ${gaps.map(Math.round).join(", ")} ms`);
      }
    });

  test("reveal timing: mouse, touch and keyboard advance one card, Reveal all completes, and Skip animation persists",
    { skip: !dir, timeout: 35_000 }, async t => {
      const { five, long } = await prepare(t);
      await reset();
      await navigate(entry(five));
      await waitPage(`${stage} === 'stack'`);
      await click(advance);
      assert.equal(await page(faces), 1);
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", text: "\r", windowsVirtualKeyCode: 13 });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
      assert.equal(await page(faces), 2);
      await click(all);
      assert.equal(await page(stage), "settled");
      assert.ok(await page(`!${selector(cards)}.inert && ${selector(advance)}.hidden && document.activeElement === ${selector(replay)}`));
      await click(".hl-deal-slot:first-child button");
      assert.equal(await page("document.querySelector('#highlightsCardDialog').open"), true);
      await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      await waitPage("!document.querySelector('#highlightsCardDialog').open");

      await fit(276, 1080);
      await send("Emulation.setTouchEmulationEnabled", { enabled: true });
      t.after(() => send("Emulation.setTouchEmulationEnabled", { enabled: false }));
      await click(replay);
      await waitPage(`${stage} === 'stack'`);
      await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await point(advance)] });
      await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await waitPage(`${faces} === 3`);
      await click(skip);
      assert.equal(await page(stage), "settled");
      assert.equal(await page("localStorage.getItem('pm.deal.skip')"), "on");
      await navigate(entry(long));
      await waitPage(`${stage} === 'settled'`);
      assert.deepEqual(await page("dealProbe.stages"), ["settled"]);
      assert.equal(await page(`${selector(skip)}.getAttribute('aria-pressed')`), "true");
      assert.equal(await page(`${selector(replay)}.hidden`), true);
      await navigate(entry(long));
      await waitPage(`${stage} === 'settled'`);
      assert.equal(await page(`${selector(skip)}.getAttribute('aria-pressed')`), "true");
      await click(skip);
      assert.equal(await page("localStorage.getItem('pm.deal.skip')"), "off");
      await click(replay);
      await waitPage(`${stage} === 'stack'`);
      await click(all);
      assert.equal(await page(stage), "settled");
      assert.deepEqual(await page("auditErrors"), []);
    });

  test("reveal timing: match processing stays still, reduced motion uses fades, and a larger hand keeps card pacing",
    { skip: !dir, timeout: 38_000 }, async t => {
      const { five, long } = await prepare(t);
      await reset();
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      let release;
      routes.set(route(five), res => { release = () => json(res, five.match); });
      await navigate(entry(five));
      for (let i = 0; i < 100 && !release; i++) await delay(30);
      assert.equal(typeof release, "function");
      assert.equal(await page(`${selector(hand)}.hidden && !dealProbe.start`), true);
      assert.deepEqual(await page("dealProbe.motion"), []);
      release();
      await waitPage(`${faces} === 1`, 5500);
      let motion = await page("dealProbe.motion");
      assert.ok(motion.length >= 2 && motion.every(item => item.opacity && !item.transform));
      await click(all);
      assert.equal(await page(stage), "settled");

      await send("Emulation.setEmulatedMedia", { features: [] });
      await navigate(entry(long));
      await waitPage(`${stage} === 'settled'`, 21_000);
      const logged = await page("dealProbe");
      const total = logged.settled - logged.start;
      assert.equal(logged.faces.length, long.hand.cards.length);
      const expected = 1810 + logged.faces.reduce((ms, face) => ms + (high(face.tier) ? 1320 : 800), 0);
      almost(total, expected - 120, expected + 400, "Larger hand total");
      assert.deepEqual(await page("auditErrors"), []);
      t.diagnostic(`${logged.faces.length} cards, ${Math.round(total)} ms total, ${logged.faces.filter(face => high(face.tier)).length} high-tier cards`);
    });
};
