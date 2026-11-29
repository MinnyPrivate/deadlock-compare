"use strict";

// Experimental percentile and event frequency cutoffs. See docs/rarity-calibration.md.
const PM_RARITY_CALIBRATION = {
  enabled: false,
  statShares: { common: .40, rare: .04, epic: .0176, legendary: .0075, mythical: .001 },
  eventEpicShare: .025,
};
if (typeof module === "object" && module.exports) module.exports = PM_RARITY_CALIBRATION;
