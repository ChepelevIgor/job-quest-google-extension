# Job Quest — Roadmap & Growth Research

## Market insight (why this can work)

The job-search Chrome extension market is **saturated with trackers** — Teal, Jobscan,
Simplify, Eztrackr, JobWizard all compete on organization (kanban boards, autofill,
resume match, contact tracking). Research turned up **no popular extension that gamifies
the process** with XP / streaks / missions.

That's the wedge. But pure vanity XP won't retain users — every popular extension in
this space delivers *real utility*. The defensible position is **gamification layered on
top of real tracking**, not instead of it. The counter must become something the user can
actually see and use.

Sources:
- https://www.jobpilotapp.com/blog/best-chrome-extensions-job-seekers
- https://www.tealhq.com/tool/job-search-chrome-extension
- https://www.eztrackr.app/

---

## Product roadmap

### v1.1 — Make it work (DONE)
- Fixed daily-goal counter (was cumulative → never reset).
- Fixed streak (never started; off-by-one).
- Removed dead MutationObserver + fixed click throttle that dropped legit applies.
- Reduced false positives ("Apply filters", "Save") in button detection.
- Removed unused `activeTab` / `scripting` permissions (trust/review win).
- Added icons + privacy policy → now publishable to the Chrome Web Store.

### v1.2 — Application log (DONE)
Each detected apply is now a visible record: role/company (best-effort from the page
`<h1>` / title), source site, and time-ago, shown as a scrollable history in the popup.
Clicking an entry re-opens the job. Log is capped at 100 entries in `chrome.storage.local`
(keeps counters in `sync` small). **This is what converts a toy into a tool.**

### v1.3 — Achievements & levels (DONE)
XP-based levels with a gradient progress bar (each level needs +50 XP more than the last;
L2 = 10 applies, L3 = 25, …). Eight badges computed from stats — application milestones
(1/10/50/100), streak milestones (3/7/30-day, tracked via new `bestStreak`), and a
Weekend Warrior badge derived from the log. Locked badges show greyed-out with a tooltip.

### v1.4 — Weekly stats & shareable card (DONE)
A "This week" summary in the popup (applications in the last 7 days, current streak,
level). A "📸 Share my week" button renders a 600×315 gradient card on `<canvas>`,
downloads it as PNG, and best-effort copies it to the clipboard. Social sharing = free
top-of-funnel growth.

### v1.4.1 — Hardening & optimization (DONE)
- **No lost increments:** apply handling is serialized through a promise queue in the
  service worker, so simultaneous applies from multiple tabs can't clobber each other's
  read-modify-write.
- **No double counting:** same job URL within a 5-min window is treated as one
  application — fixes multi-step flows (LinkedIn Easy Apply → Submit) counting twice.
- **No stale UI:** `UPDATE_UI` is sent only after both `sync` (counters) and `local`
  (log) writes complete, and only when an apply is actually counted.
- **Faster popup:** `refresh()` reads both stores in parallel via `Promise.all`.
- Verified by running the real `background.js` in a mocked-`chrome` harness (distinct
  applies, duplicate suppression, concurrent applies, notify count).

### v1.4.2 — Security & Chrome Web Store readiness (DONE)
- **Privacy policy fixed** to match real behavior: reads the job title + URL and stores
  them locally, never transmits. (Old text wrongly claimed no page data was read — a
  review-rejection risk.)
- **XP integrity:** content script ignores synthetic clicks (`!event.isTrusted`), so a
  malicious page can't inflate XP via `dispatchEvent`.
- **URL safety:** only `http(s)` URLs are stored and opened (`javascript:`/`data:`/`file:`
  rejected) — verified with a unit test.
- **Minimal permissions confirmed:** `storage` + 4 specific hosts only; no `tabs`,
  `activeTab`, `scripting`, `<all_urls>`, no remote code, no network requests.
- **Constants extracted** to shared `config.js` (site list, XP, default goal), loaded by
  the content script and the service worker (`importScripts`) — single source of truth.
- **Configurable daily goal** (1–50) in the popup, persisted to `storage.sync`.
- Publication pack written: `STORE_LISTING.md` (single-purpose statement, listing copy,
  permission justifications, data disclosure, checklist) + `icons/promo-440x280.png`.

### v1.5 — Optional leaderboard (needs a backend — decide later)
Anonymous opt-in leaderboard. Powerful for virality but adds a server, privacy surface,
and moderation. Only build once retention is proven.

---

## Growth / "get popular" plan

The Chrome Web Store ranking algorithm weights **review velocity** and **install
velocity** heavily, and weights them *more* for young extensions. The first ~50 reviews
are disproportionately powerful. Concretely:

1. **Ship v1.1 to the Store now.** You can't rank if you're not listed. (Needs: icons ✅,
   privacy policy ✅, 1–2 screenshots, a 128px promo tile.)
2. **Nail the listing (Store SEO):** put the primary keyword in the name
   ("Job Quest — Gamify Your Job Search" ✅), keyword-rich description, clear screenshots.
3. **Get the first 50 reviews fast, from a warm audience:** post to r/jobs,
   r/cscareerquestions, r/recruitinghell, Product Hunt, indie-hacker / job-seeker Discords.
   Ask directly for honest reviews — young-extension review weighting rewards this most.
4. **Engineer review velocity:** after a user hits a milestone (first 7-day streak, level
   up), show a gentle "enjoying Job Quest? leave a review" prompt. Never nag mid-task.
5. **Keep the star rating ≥ 4.5.** A 4.8 with 50 reviews can outrank a 4.6 with 500. This
   means: no false XP (erodes trust in the game), fast bug fixes, respond to every review.
6. **Content loop:** the shareable weekly card (v1.4) turns users into a distribution
   channel — every share is a free impression to other job seekers.

Sources:
- https://extensionbooster.net/blog/chrome-extension-reviews-ratings-growth-strategy-guide/
- https://www.extensionradar.com/blog/how-to-get-more-chrome-extension-users
- https://www.extensionfast.com/blog/chrome-web-store-seo-complete-ranking-guide-for-2025

---

## Known limitations (accepted, not bugs)

Click detection is heuristic — it will occasionally miss or double-count an apply,
especially on multi-step flows (LinkedIn Easy Apply). Perfect detection isn't worth
chasing; tightening keywords + a cooldown is enough. Watch for self-gaming (users
clicking to farm XP) if a leaderboard is ever added.
