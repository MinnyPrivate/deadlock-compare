# Highlights reveal timing and rarity calibration

November 28, 2026 · `codex/reveal-timing`

## Where it stands

- The local branch starts at `8fa88e8`, with the Highlights hand from `bae53a2`. Against the local `origin/main` at `ecfe11f`, it is eight commits ahead and ten behind, with `9612368` as the common ancestor. The branch carries the simple card component and the first Highlights hand and animation. Main carries duration-aware comparison data, Valve score display updates, image-handler cleanup, and shared agent rules.
- The Highlights hand reveals after a real deal finishes. Clicking or tapping the hand or using the focused card-area button advances one card. Reveal all finishes the current hand. Skip animation stays set in the browser. Reduced motion uses fades. Larger hands keep the per-card timing and wrap in place when needed.
- The experiment in `deal/rarity-calibration.js` is off. The combined cutoffs closely approach the card targets at the cost of changing the locked ladder and making 95.49% of hands four cards. The report has the complete counts and rule changes. [Rarity calibration](../rarity-calibration.md)
- Three local Chrome checks and 50 dealer and asset checks passed. Full-size and 110 px frames have timestamps. Live Deadlock, the companion, and broad audit fixtures were outside verification. [Verification](../reveal-proof/README.md)
- The pre-edit copy of touched files is `pm-reveal-backup-8fa88e8.zip`. No commit, push, merge, or deployment occurred.

## How Zachary wants to work

Read the newest handoff and Vault Decisions. Give a short plan and wait for an explicit yes unless the brief already approves it. Let Zachary make architecture and taste decisions. Present design choices as numbered A to D options with one marked (rec). Use plain words and no em dashes. Flag blockers and costs immediately. Keep proofs local and keep identities out of output. Follow the brief's Git permissions. This brief authorizes no commits, pushes, or merges.
