// Replay every player in the cleaned match directory and print aggregate counts only.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { loadNorms, loadScore } from "./deal_lib.mjs";
import calibration from "../deal/rarity-calibration.js";
import engine from "../deal/engine.js";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node tools/rarity_calibration.mjs <cleaned match directory>");
const norms = loadNorms();
const score = loadScore();
const tiers = ["middle", "common", "rare", "epic", "legendary", "mythical"];
const counts = keys => Object.fromEntries(keys.map(key => [key, 0]));
const add = (object, key) => { object[key] = (object[key] || 0) + 1; };
const rounds = [false, true].map(enabled => ({ enabled, hands: 0, cards: 0, notDealt: {}, ranks: {}, sizes: {},
  tiers: counts(tiers), handTiers: counts(tiers.slice(3)), byKind: {}, left: 0 }));
const ids = new Set();
const sample = { matches: 0, distinctMatches: 0, players: 0, matchModes: {}, gameModes: {} };

for (const file of readdirSync(dir, { withFileTypes: true })) {
  if (!file.isFile() || !file.name.endsWith(".json")) continue;
  sample.matches++;
  let match;
  try { match = JSON.parse(readFileSync(join(dir, file.name), "utf8")); }
  catch { throw new Error(`Could not read cleaned record ${sample.matches}`); }
  const info = match.match_info;
  if (!Array.isArray(info?.players)) throw new Error(`Missing player list in cleaned record ${sample.matches}`);
  ids.add(info.match_id);
  add(sample.matchModes, info.match_mode ?? "missing");
  add(sample.gameModes, info.game_mode ?? "missing");
  sample.players += info.players.length;
  for (const player of info.players) {
    for (const round of rounds) {
      calibration.enabled = round.enabled;
      const hand = engine.dealMatch(match, player.player_slot, norms, { score });
      if (hand.status !== "dealt") { add(round.notDealt, hand.reason); continue; }
      if (!hand.cards.length) throw new Error("Dealer returned an empty dealt hand");
      round.hands++;
      round.cards += hand.cards.length;
      if (!hand.can_set_records) round.left++;
      add(round.ranks, hand.rank.source);
      add(round.sizes, hand.cards.length);
      let highest = 0;
      for (const card of hand.cards) {
        highest = Math.max(highest, tiers.indexOf(card.tier));
        add(round.tiers, card.tier);
        add(round.byKind[card.kind] ??= counts(tiers), card.tier);
      }
      for (const tier of tiers.slice(3, highest + 1)) add(round.handTiers, tier);
    }
  }
}

sample.distinctMatches = ids.size;
const { statShares, eventEpicShare } = calibration;
console.log(JSON.stringify({ sample, normVersion: norms.index.norm_version, experiment: { statShares, eventEpicShare }, rounds }, null, 2));
