# Chrome Web Store — Listing & Review Pack

Everything needed to submit Job Quest and pass review. Based on the current
[Program Policies](https://developer.chrome.com/docs/webstore/program-policies) and
[Best Practices](https://developer.chrome.com/docs/webstore/program-policies/best-practices).

---

## Single purpose (required statement)

> Job Quest has one purpose: to motivate job seekers by turning job applications into a
> game — awarding XP, levels, daily-goal progress, and streaks when the user applies to a
> job on supported job boards, and showing a local history of those applications.

This is a single, narrow purpose (Google's Single Purpose Policy). No unrelated features.

---

## Store listing copy

**Name (≤ 75 chars):**
`Job Quest — Gamify Your Job Search`

**Summary / short description (≤ 132 chars):**
`Earn XP, levels and daily streaks every time you apply to a job. Make the job hunt fun and stay consistent.`

**Category:** Productivity

**Detailed description:**
```
Job hunting is repetitive and draining — and consistency is what actually lands offers.
Job Quest turns it into a game.

Every time you click "Apply" on LinkedIn, Upwork, Indeed, or Arc.dev, you earn XP, level
up, and build a daily streak. A daily mission keeps you on target, achievement badges
reward milestones, and a private log shows everything you've applied to.

★ Earn XP and level up as you apply
★ Set a daily application goal and watch your progress bar fill
★ Build streaks — apply every day to keep the fire going
★ Unlock achievement badges (10, 50, 100 applications; 3/7/30-day streaks; weekend warrior)
★ Private application log — see your recent applications at a glance
★ Share a weekly summary card with one click

100% private: all data stays on your device. No accounts, no tracking, no servers.
Nothing you do is ever sent anywhere.

Supported sites: LinkedIn, Upwork, Indeed, Arc.dev
```

---

## Permissions justification (paste into the dashboard fields)

| Item | Why it's needed |
|------|-----------------|
| `storage` | Save your XP, level, streak, daily goal, and application log locally (and sync across your own devices via Chrome). No remote storage. |
| Host access: `linkedin.com`, `upwork.com`, `indeed.com`, `arc.dev` | The content script must run on these job boards to detect when you click an "Apply" button and to read the job's visible title for your history. These are the only sites the extension runs on. |

**Not requested (deliberately minimal):** no `tabs`, `activeTab`, `scripting`, `<all_urls>`,
no remote code, no external network requests. This is the narrowest permission set that
delivers the feature — exactly what the minimum-permissions policy asks for.

---

## Data usage disclosure (Privacy practices tab)

- **Does the item collect user data?** → The extension stores data **locally only**; it
  does not transmit any data. Declare no data as *collected* (sent off-device). See
  [PRIVACY.md](./PRIVACY.md).
- **Privacy policy URL:** host `PRIVACY.md` (e.g. as a public GitHub Pages / repo URL) and
  paste that link.
- Certify: does not sell data, does not use data for unrelated purposes, does not transfer
  data for creditworthiness/lending. (All true — no data leaves the device.)

---

## Graphics assets

| Asset | Size | Status |
|-------|------|--------|
| Store icon | 128×128 | ✅ `icons/icon128.png` |
| Small promo tile | 440×280 | ✅ `icons/promo-440x280.png` |
| Screenshots | 1280×800 or 640×400 (1–5) | ⬜ capture the popup (see below) |
| Marquee promo (optional) | 1400×560 | ✅ `icons/marquee-1400x560.png` |

**Screenshots to capture (open the popup after a few applies):**
1. Popup with level bar, daily mission progress, XP/streak.
2. Popup scrolled to the Achievements row (some badges unlocked).
3. Popup showing the Recent applications log.
4. The shared weekly card (`job-quest-week.png` produced by the Share button).

Tip: right-click the toolbar icon → Inspect popup, or screenshot at 2× for crispness,
then crop/pad to 1280×800.

---

## Pre-submission checklist

- [x] Manifest V3, version bumped
- [x] Icons 16/48/128 present and referenced
- [x] Minimal permissions (`storage` + 4 specific hosts only)
- [x] No remote code / no `eval` / no external requests (MV3-compliant, default CSP)
- [x] Content script does not inject untrusted HTML (uses `textContent`); ignores
      synthetic (`!isTrusted`) clicks; only opens/stores `http(s)` URLs
- [x] Privacy policy matches actual behavior (reads job title, stores locally, never sends)
- [ ] Screenshots uploaded
- [ ] Privacy policy hosted at a public URL and linked in the dashboard
- [ ] Single-purpose statement + permission justifications pasted into the dashboard
- [ ] $5 one-time developer registration paid
