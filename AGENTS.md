# Postmortem: rules for every agent

Zachary owns this project: a post-match Deadlock stats site, in-game panel and Windows companion app.

## Read first
Vault (project notes): C:\Users\zacha\OneDrive\Desktop\Deadlock Mods\Vault
Read in order: 00 Start here.md, Decisions.md (newest rule wins), Roadmap.md, Working with Zachary.md, Handoffs.md and the newest related file in Handoffs.
If the vault has a newer project fact than this file, use it and tell him. The approval, privacy and safety rules below always apply.

## Approval
- Do nothing he has not approved. Explain the plan in plain words, then wait for his yes. One yes covers one step. A brief that says its plan is approved covers only that brief.
- Never slip in your own changes. Suggest extras, do not make them.
- Never merge a pull request, push to main or deploy. Push the branch; he presses Create pull request and merges.
- Never buy, sign up or start a trial. Flag any cost first.
- Back up before changing anything. Hide or move files, never delete them.
- Commit with explicit file paths, never add everything. Push to a backup remote only when he says.

## Privacy
- Never send Steam IDs, account IDs or secrets to OpenAI (prompts, pasted text, files you open).
- Redact logs before reading them: make a clean copy and read only that.
- If you are Codex: do not open raw logs, captures, config.toml, docs\audit logs or Working with Zachary.md. Some source files contain account IDs; never repeat them.

## Valve safety
- Never read game memory during a match.
- Never bypass or weaken anti-cheat or antivirus. On any warning: stop, quote it exactly, wait.
- Never copy Deadlock+ code (GPL licence).
- Valve fonts are allowed on the website only. No Valve audio or logos.
- Panorama (in-game interface) mods stay optional. The product must work with them off.
- Post-match only. No live lobby scouting or in-match tools.

## Every job
- State "done means X" before starting. End with proof: test output, log excerpts, or screenshots (visuals at full size and at 110 px wide). Say what you could not check.
- He is the art director. In an approved design brief, run the rounds it asks for. Otherwise: one change, a screenshot, an honest assessment, stop.
- Look up anything that changes (tools, versions, prices, Valve policy).
- Finish with a handoff note in Vault\Handoffs and save new decisions to the vault.

## How to write to him
- Plain words. No em dashes. Explain jargon once. Give exact Windows paths.
- Gather everything a job needs into one folder.
- Questions: numbered, options A to D, exactly one marked (rec), asked together.

## This folder: website and in-game panel (MinnyPrivate/deadlock-compare)
- Plain HTML, CSS and JavaScript, served by Cloudflare. companion\worker.mjs is the server part. Style guide: DESIGN.md. Details: README.md.
- Live site: https://deadlock-compare.minnymods.workers.dev. Pushing to main deploys it.
- After any deploy, check the companion pilot switch (PILOT_ENABLED) is still on.
- The website works for everyone without the app or a mod. Design is app first.
- .assetsignore is an allowlist: a new site file is not published until it has its own "!" line.
- Local preview: python -m http.server, then open index.html?match=136014932&src=test/match_136014932.json on the address it prints.
- Quick tests: node --test test\score_test.js test\summary.test.js test\app-download.test.mjs
- test\prelaunch-audit.test.js is the browser test. app-download-route.integration.mjs needs a local Wrangler server.
- The companion app lives in C:\Users\zacha\postmortem-companion.
