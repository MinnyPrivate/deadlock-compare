# Postmortem rarity calibration

November 28, 2026 · `codex/reveal-timing` · Dealer norms `2026-11-26.2`

**Keep the experiment off.** It moves Common from 4.89% to 64.13% and Epic from 41.65% to 6.57%. It also changes locked rarity cutoffs and raises the share of four-card hands from 25.25% to 95.49%.

## Dealt cards

All dealt cards count, including both sides, the Crown, Jokers, and Middle filler. Cards shown only as other achievements are outside the dealt hand. Off uses the current rules. On uses the proposed cutoffs.

| Rarity | Target | Off (32,707 cards) | On (24,748 cards) | On minus target |
|---|---:|---:|---:|---:|
| Common | 65.00% | 4.89% (1,600) | 64.13% (15,870) | −0.87 pp |
| Rare | 25.00% | 49.19% (16,088) | 24.93% (6,169) | −0.07 pp |
| Epic | 6.50% | 41.65% (13,623) | 6.57% (1,626) | +0.07 pp |
| Legendary | 2.90% | 3.15% (1,031) | 2.88% (713) | −0.02 pp |
| Mythical | 0.60% | 0.42% (137) | 0.57% (140) | −0.03 pp |
| Middle | 0.00% implied | 0.70% (228) | 0.93% (230) | +0.93 pp |

## Dealt hands

Each of the 6,096 hands counts once per row if it has at least one qualifying card. The brief sets card targets. The reference column converts them to the chance of at least one such card over five independent draws, using `1 - (1 - share)^5`. Real hands vary in size and the dealer picks related cards together, so the reference is illustrative.

| At least one card of this rarity | Five-draw reference | Off | On |
|---|---:|---:|---:|
| Epic or better | 40.95% | 90.26% (5,502) | 29.95% (1,826) |
| Legendary or better | 16.32% | 15.62% (952) | 11.83% (721) |
| Mythical | 2.96% | 1.67% (102) | 1.72% (105) |

Mean hand size drops from 5.37 to 4.06 cards. The largest hand drops from 13 to 9. With the current rules, Commons tend to fill the minimum hand or provide one good card in a bad game. Rares and Epics fill most other slots. Moving many of those cards to Common reduces hand strength against the stored comparison tables, and the dealer issues fewer extra slots.

## Proposed cutoffs and locked rules

| Rule | Off | On |
|---|---:|---:|
| Stat earns Rare in the top or bottom | 25% | 4% |
| Stat earns Epic in the top or bottom | 10% | 1.76% |
| Stat earns Legendary in the top or bottom | 1% | 0.75% |
| Event or Joker qualifies for Epic at a frequency below | 10% | 2.5% |

The experiment breaks the locked Nov 25 stat rarity ladder for Rare, Epic, and Legendary, on both the good and bad sides. It also breaks the dealer's matching frequency ladder for events and Jokers. For example, First Blood moves from Epic to Rare. Stat Common stays at 40% and Mythical at 0.1%. The Crown still uses the stored score margins. Family, Joker, and minimum-hand rules still run. Rules that look for Rare or better, such as the support guard, apply the new meaning of Rare.

**The current rules cannot produce the target on this sample.** They give the Off column for these matches and stored comparison tables. The proposed cutoffs miss the exact mix across all dealt cards because 230 Middle cards still fill hands and count toward the total. With these cutoffs, hitting all five targets exactly would also require resolving that Middle share. The four-card concentration is a separate reason to leave the switch off.

Change only `enabled` in [`deal/rarity-calibration.js`](../deal/rarity-calibration.js) to try the experiment in a local site. The file ships with `enabled: false`. The replay runs both settings in memory.

## Sample and reproduction

- The supplied folder contained 516 distinct cleaned matches, including a 500-match ranked sample and 16 owner captures. The sample is about 97% ranked, and the 16 captures are a convenience sample. It gives little evidence about unranked play and cannot establish rates for future patches. Overlap with the matches used to build the stored norms could not be verified.
- The replay called the site dealer for every player slot. It attempted 6,160 players. The dealer declined 64 slots from eight Street Brawl matches and dealt 6,096 hands from 508 standard matches in each run. That includes 22 players who left. The dealer used individual ranks for 5,519 hands, lobby ranks for 481, and all ranks for 96.
- The replay used the cleaned metadata and the site's stored norms and score table. Player history was unavailable, as it is in the current site hand. The Crown margin uses the site's estimated score. Events that need missing match fields can only fire when their inputs are present.

```powershell
node tools/rarity_calibration.mjs 'C:\Users\zacha\pm-jobs\reveal\matches'
```

[Aggregate replay output](reveal-proof/calibration-counts.json) · [Dealer and asset test output](reveal-proof/dealer-tests.txt)
