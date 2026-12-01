"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const scoring = require("../scoring.js");
const table = require("../tools/data/hero_table.json");

const player = { player_slot: 1, team: 0, hero_id: 3, pregame_hero_id: 50, kills: 14, assists: 16, deaths: 5,
  net_worth: 45498, stats: [{ player_damage: 48968, boss_damage: 11437 }], accolades: [] };
const match = { duration_s: 2290, match_mode: 4, players: [player] };

test("the recorded pregame hero supplies the award reference after the patch", () => {
  const start = table.postPatch.startTime;
  for (const start_time of [start, new Date(start * 1000).toISOString()]) {
    const [row] = scoring.scoreMatch({ ...match, start_time }, table).players;
    assert.equal(row.hero_id, 3);
    assert.equal(row.graded_hero, 50);
    assert.equal(row.recordedPregame, true);
    assert.deepEqual(row.flatMeans, table.postPatch.heroes[50].mean);
    assert.ok(Math.abs(row.flatScore - row.flatPoints.reduce((sum, points) => sum + points, row.flatOffset)) < 1e-12);
  }
});

test("legacy dates retain their award norms and missing swap metadata keeps a known played hero", () => {
  const start = table.postPatch.startTime;
  const [legacy] = scoring.scoreMatch({ ...match, start_time: start - 1 }, table).players;
  assert.deepEqual(legacy.flatMeans, table.heroes[50].mean);
  const players = [{ ...player, pregame_hero_id: null }];
  const [current] = scoring.scoreMatch({ ...match, players, start_time: start, match_mode: 1 }, table).players;
  assert.equal(current.graded_hero, 3);
  assert.equal(current.recordedPregame, false);
  assert.deepEqual(current.flatMeans, table.postPatch.heroes[3].mean);
});

test("missing Ranked metadata needs a unique, strong tier match to change the reference", () => {
  const swap_accolade_ids = [1, 2, 3, 4, 5, 6];
  const thresholds = cuts => ({ thr: Object.fromEntries(swap_accolade_ids.map(id => [id, cuts])) });
  const own = thresholds([30, 40, 50]);
  const possible = thresholds([10, 40, 50]);
  const norm = { swap_accolade_ids, swapMismatches: 0, heroes: { 3: own, 50: possible } };
  const accolades = swap_accolade_ids.map(accolade_id => ({
    accolade_id, accolade_stat_value: 20, accolade_threshold_achieved: 0,
  }));
  const unknown = { hero_id: 3, accolades };
  assert.equal(scoring.awardReference(unknown, norm, 4), "50");
  assert.equal(scoring.awardReference(unknown, norm, 1), "3");
  assert.equal(scoring.awardReference(unknown, { ...norm, heroes: { ...norm.heroes, 13: possible } }, 4), "3");
});
