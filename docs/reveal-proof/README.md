# Hand reveal proof

Local Chrome ran the Highlights page against cleaned match metadata. Both viewport sizes used the same five-card hand. Times in frame filenames are milliseconds since the backs appeared, measured around each screenshot call. The test output records the measured total and the intervals between card faces.

| Stage | 1920 × 1080, 186 px cards | 276 × 1080, 110 px cards |
|---|---|---|
| Backs | [478 ms](1920-478ms-backs.jpg) | [121 ms](276-121ms-backs.jpg) |
| Two faces | [2,909 ms](1920-2909ms-two-faces.jpg) | [2,808 ms](276-2808ms-two-faces.jpg) |
| Legendary face | [5,656 ms](1920-5656ms-legendary-face.jpg) | [5,599 ms](276-5599ms-legendary-face.jpg) |
| Hand settled | [6,678 ms](1920-6678ms-settled.jpg) | [6,624 ms](276-6624ms-settled.jpg) |

Chrome measured 6.566 s and 6.562 s from start to settle. Normal face gaps were 0.798 to 0.804 s. The gap before the Legendary was 1.194 to 1.196 s. Captures taken after a stage add the test's wait and screenshot overhead.

The automated checks covered mouse, touch and keyboard advance, Reveal all, card inspection, remembered Skip animation across matches and reloads, no reveal before metadata arrived, and opacity-only card fades under reduced motion. The sampled 12-card hand took 12.460 s with two high-tier cards.

Each larger hand keeps the 0.80 s ordinary and 1.32 s Legendary or Mythical card windows. A larger hand adds roughly 1.81 s for the opening and finish. Wrapped hands flip in place so each row remains visible. Tapping the hand advances one card and Reveal all completes the sequence immediately.

[Browser tests](browser-tests.txt) · [Dealer and asset tests](dealer-tests.txt) · [Calibration report](../rarity-calibration.md)

## Reproduce

```powershell
$env:PM_REVEAL_MATCHES = 'C:\Users\zacha\pm-jobs\reveal\matches'
$env:PM_REVEAL_EVIDENCE = '1'
node --test --test-reporter tap test/prelaunch-audit.test.js
```

The restricted Windows runner needed the harness's `PM_AUDIT_CHROME_NO_SANDBOX=1` setting to start Chrome. It used a fresh temporary browser profile, a loopback server, local site files, and blocked external HTTPS. The test selected its matches from the supplied directory only. Remove `PM_REVEAL_EVIDENCE` to rerun without writing frames. Live Deadlock, the companion, and the broader audit suite were outside these checks.
