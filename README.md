# PADELETO / IEEE GUC Student Branch

Mobile-first tournament website · 11 December 2026 · Cairo · two courts.
Vanilla HTML, CSS and JavaScript, no build pipeline or external image assets. Google Fonts supplies Anton, Space Grotesk and DM Mono; fallback fonts are available if those requests fail.

## 1. Open the site locally

Extract this ZIP. Open a terminal **inside the extracted `padeleto` folder** (the folder with `index.html`).

```sh
python -m http.server 8000
```

Go to `http://localhost:8000`. Python 3 is the only requirement for local hosting. The JS modules should be served via HTTP instead of double-clicking `index.html`. A standalone offline preview is provided separately. The local version uses `localStorage` for the nickname accounts and picks and `sessionStorage` for sign-in. It is not a shared backend; clear the site's browser storage to reset it. The seed includes Q1's example 6–3 result as requested. The remaining future matches can be predicted before their scheduled start. The live Sheet starts without that example result, so it won't show a fictional result at the actual tournament.

## 2. Google Sheets + Apps Script (one-time setup)

1. Create a **new private Google Sheet** (e.g. `PADELETO 2026`). Keep access restricted to tournament organizers; the public only uses the web app.
2. In the Sheet, open **Extensions → Apps Script**. Replace the contents of `Code.gs` with the entire provided `backend/Code.gs`. Do not paste `server-part.js` separately; it is only a source used to generate Code.gs.
3. Save. In the function dropdown choose **setupTournament**, click Run and authorize access. This creates the four tabs, adds placeholder team names/players and a starting fixture schedule, sets the Sheet time zone to Africa/Cairo and creates the private signing key. It preserves existing rows. Reload the Sheet to see the PADELETO organizer menu.
4. In Apps Script choose **Deploy → New deployment → Web app**. Set Execute as **Me**, and Who has access **Anyone** (anonymous access, not just Google account holders). If your Workspace admin disallows anonymous apps, use an eligible account with permission to create one. Approve the deployment and copy the URL ending `/exec`, not `/dev`.
5. Test `/exec` in a private browser window. It should return JSON with `ok:true`. The website uses a simple text/plain POST (no authorization header) and follows Google's redirect. Verify actual browser access from the published site before the event; public deployments and cross-origin responses can depend on account policies.
6. Open `js/config.js` and set `mock: false` and `apiUrl: 'YOUR_EXEC_URL'`. The local sample and real accounts are separate. In live mode, a network failure is shown as an error; it never quietly switches to local predictions.
7. After any Apps Script code change, choose **Deploy → Manage deployments → Edit → New version → Deploy**. Keep the same URL. Ordinary Sheet changes need no deployment.

Official instructions: [Apps Script Web Apps](https://developers.google.com/apps-script/guides/web), [Content Service](https://developers.google.com/apps-script/guides/content), [Manage deployments](https://developers.google.com/apps-script/concepts/deployments).

## 3. What organizers change in the Sheet

`Teams` and `Matches` are the daily controls; the other two tabs are managed by the app. Do not rename headers or tabs. Team IDs must be unique and permanent; use T1, T2, etc. Seed is the draw order. Team names and player fields are editable, but IDs and seed order must be frozen **before** predictions open. The number of valid team rows determines the entire draw. For 2, 4, 8, 16, 32 teams, every slot is filled. For other even sizes (e.g. 6, 10, 12), the draw expands to the next power of two and distributes automatic byes. Byes don't count as wins and cannot be predicted. At least two teams required.

**Change number of teams before opening the tournament:** edit Teams, clear old Matches data rows (keep header), then choose **PADELETO → Sync match rows**. It generates exactly the required match IDs, with default alternating courts 1 and 2. Enter dates and times for all rounds. Sync only adds missing rows, so it is safe to repeat, and ignores extra rows in the UI. Do not change the draw once predictions exist. If you do need to restart a tournament, archive a copy of the Sheet and deliberately clear Matches, Users and Predictions data rows, then sync. Do not clear real user data without approval.

**Update a match:**

- Enter `court` (1 or 2) and `start` as an ISO timestamp, e.g. `2026-12-11T10:00:00+02:00`. Alternatively enter a real Sheets datetime with Cairo as the spreadsheet timezone. Blank start displays TBD and keeps predictions closed. Schedule every match before asking spectators to predict it. Dates are shown in Cairo time.
- Set `status` to `live` when the match begins. For a completed match, fill `scoreA`, `scoreB` with the scores for the two displayed teams in order, and set `status` to `completed`. Only a non-tied, non-negative integer final score advances the winner. Edit both score cells first and status last.
- Round IDs are `R32-1`, `R16-1`, `Q1`, `S1`, `F1`, etc. A semifinal or final automatically fills its team slots when preceding results are completed. Do not manually type the teams in the Matches tab.
- Results, team stats, odds and standings refresh every 25 seconds while the site is visible. If a match is delayed, update its start before it begins. If a result is corrected, downstream completed scores may become invalid: **clear downstream scores and set those rows to upcoming before correcting the earlier result**. The app refunds picks whose participants change. A score correction can also recalculate prior payouts, so avoid changing settled results after later predictions open.

### Exact Sheet columns

| Tab | Header row, in order | Who edits |
|---|---|---|
| Teams | `id, seed, name, player1, committee1, player2, committee2` | Organizer |
| Matches | `id, court, start, status, scoreA, scoreB` | Organizer |
| Users | `id, nickname, salt, pinHash` | App only |
| Predictions | `userId, matchId, teamId, teamA, teamB, stake, multiplier, createdAt` | App only |

No separate balance field or leaderboard sheet: balance is calculated from the prediction ledger. It begins at 1,000 RP, subtracts stakes, and credits the rounded-down total return on wins. Void picks refund automatically. This prevents accidental double payouts from repeated refreshes. The signed-in state returns only that user's picks and public ranking nicknames, not PIN hashes. Scores are interpreted as the aggregate match score entered by organizers (e.g. games won); no set-by-set tracking.

### Odds and safety

Crowd multiplier = `(total picks + 4) / (picks for team + 2)`, rounded to two decimals, capped at ×5 and floored at ×1.15. Initial odds are ×2 each; every confirmed pick changes the public crowd odds. A pick locks the offered multiplier. One pick per person per matchup. The backend verifies identity, participants, stake, odds, time and balance while holding a script lock. The server uses its own clock. A correct pick returns stake × multiplier, not stake plus multiplier. RP cannot be purchased, exchanged, transferred, or redeemed; do not link them to money or prizes of value. The app uses a salted keyed PIN hash and a signed token, with basic nickname-based failed-login throttling. A four-digit PIN plus nickname is lightweight event access, **not strong authentication**; it cannot prevent multiple nicknames or a determined attacker. Do not reuse an important PIN or store personal information. Public leaderboard nicknames are visible to all spectators. This setup is appropriate for a small, low-stakes event, not high-security or high-volume use. Google Apps Script quotas apply.

## 4. GitHub Pages deployment

1. Make a repository named `padeleto` on GitHub.
2. Upload the contents of the extracted folder to the repository root (not the outer folder). Include `.nojekyll` and the `js` folder. You may omit `backend/` and `tests/` from the public repository if you prefer; never upload actual Sheet data, PINs or signing keys.
3. In repository **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/(root)`, Save. GitHub publishes the site at `https://YOUR_USERNAME.github.io/padeleto/`.
4. Share that URL. For a specific page, append `#bracket`, `#predict`, `#teams`, `#matches`, `#rankings` or `#arena`.
5. Use an actual phone to test the published site: navigate, scroll the bracket, register with a test nickname, make a prediction on an upcoming match, update that match in the Sheet, and verify the account RP. Remove test Users/Predictions rows before the event. Never change the real draw after real picks.

Official guide: [GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## 5. File map / modifications

- `index.html` — shell, navigation, accessibility, external fonts.
- `style.css` — poster visual system, mobile-first breakpoints, touch targets, reduced-motion rules, paper grain and court geometry.
- `js/config.js` — mock switch, API endpoint, event start, timezone and refresh cadence.
- `js/seed.js` — example local team/fixture data (also used to seed a new Sheet).
- `js/engine.js` — shared draw, scores, odds, standings and ledger calculation. Change rules here; run `node backend/build.mjs` and paste the regenerated Code.gs into Apps Script, redeploy. The initial RP constant is in engine.js; update the display config and rule text if changing it.
- `js/api.js` — local storage + Apps Script requests.
- `js/art.js` — deterministic mirrored pixel emblems and original SVG artwork.
- `js/app.js` — views, routing, bracket line drawing, account and prediction UI.
- `backend/Code.gs` — complete paste-ready server implementation.
- `backend/server-part.js`, `backend/build.mjs` — source and generator for the paste-ready Code.gs.
- `tests/engine.test.js` — pure-rule tests. Run `npm test` using Node 20+ (no install needed).

## 6. Verification status

Node tests cover 2–32 teams, non-power-of-two byes, score progression, wins, odds, locked matches, duplicate picks, settlement, and voids. JS and generated Apps Script syntax checks pass. The environment's Chromium policy blocked browser navigation, so the responsive layout has been designed and reviewed in source but **not visually validated in a real browser here**. The actual Google deployment needs credentials and has not been performed or end-to-end tested. Before the event, verify 320/360/390/430px phone widths, touch scrolling, no clipping, sign-in, and predictions on the real `/exec` endpoint.
