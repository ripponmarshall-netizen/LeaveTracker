# Portland Division Leave Tracker

A small web app for tracking **sick** and **departmental leave** in the Portland Division. It works on a phone and on a computer.

- **Members** type their employment number (JFB and the digits after it) and see their own record: days allowed, taken and left for each kind of leave, every spell of leave with its dates, and **the date and time the record was last updated**. On a shared computer the number isn't remembered unless they switch **Remember my number** on.
- **The leave officer** (one account) signs in to add members, set each year's allowances and record leave. Every change moves the "updated" date the member sees.
- **Assistant Superintendents** (one account each) sign in to grant departmental leave. A grant waits until the leave officer approves it; only then is it on the member's record.
- **The Superintendent** signs in to an overview of the whole Division: everyone's sick and departmental leave for a year, sorted any way, by station or by rank. They can grant departmental leave to anyone in the Division too, and it waits for the leave officer in the same way.
- **Remarks:** staff can leave remarks on a member's page, on any spell of leave and on any grant. Members never see them.

The look rests on one idea: **one dot is one day**. A filled dot is leave taken, a striped one is waiting for the leave officer, and a soft band joins the days of one spell. The same dot turns up in the strip of days at the top of a record, in the month, in the year and in an allowance, and going from the month to the year each day flies to its new place. A small sun stands as high as the share of an allowance that's left, under an arc with a dot for every day allowed. Around that: a near-white page, white tiles, near-black for what you press, and headings that run from light to bold in one typeface (Urbanist, kept in the repo). Colour is kept for meaning: orange for sick leave, blue for departmental, amber for anything over or out of date, green for up to date. There are dark and light themes, and anyone who has **Reduce Motion** switched on gets none of the movement. Several of the motions (sliding tabs, numbers settling, words changing in place, pages turning, rows leaving) are adapted from the free set at [transitions.dev](https://transitions.dev) by Jakub Antalik, credited beside each in the code. The pull-down sheets come from the [Night Shift Calculator](https://github.com/ripponmarshall-netizen/night-shift-calculator). There's no build step: the files in this repo are the site.

A few things worth knowing:

- **On a phone, a dock** sits at the foot of each staff screen. Leave officer: Find, Approvals (with how many are waiting), Log, Add. Assistant Superintendent: Members, Your grants. Superintendent: Members, Totals, Waiting, Grant.
- **On a member's record**, the top has a strip of days around today (tap one to see what it holds), and says if they're on leave now or when the next leave starts. Tapping a spell of leave picks it out on the calendar, which shows a **Month** or the whole **Year**; tapping a kind of leave opens its allowance as days to count. Leave that runs over New Year shows on both years' calendars, with a line saying which year it counts in.
- **Search** takes numbers as the roll writes them (`JFB 14027`, `ENO/5682`) and words in any order (`brown port antonio`).

---

## Try it first (demo mode)

With `config.js` left empty the app runs a **demo** on your own device: five made-up members, saved in the browser only. Look up **JFB12034** (type `12034`; JFB is already there), or open **Staff sign in** (top right) with the password **demo** and the email **officer@demo** (leave officer), **asp@demo** (an Assistant Superintendent) or **supt@demo** (the Superintendent). A banner says it's a demo until the API address is in `config.js`.

---

## Set it up for real (all from a phone)

It runs on **Neon** (Postgres), free plan: the project `flat-hall-77771182`, branch `production`, US East (closest to Jamaica). The site stays on GitHub Pages and talks only to a small **API** (`neon/api.mjs`, a Neon Function next to the database). The leave officer signs in through that API; nobody reaches the database from the browser. Menu names below are from the Neon console as of December 2026; they move around, so look for the nearest match.

1. **The tables.** Already done for this project. For a fresh one: [console.neon.tech](https://console.neon.tech) → the project → **SQL Editor** → paste all of [`neon/schema.sql`](neon/schema.sql) → Run. It's safe to run again; it only adds what's missing.
2. **The leave officer's login.** SQL Editor → run, with their email (lower case) and a long password used nowhere else:
   ```sql
   insert into officers (email, pass_hash, role)
   values ('officer@example.com', crypt('a long password', gen_salt('bf', 12)), 'officer');
   ```
   Only a scrambled (bcrypt) copy of the password is stored. If the editor keeps that query in its **History**, delete it there. The other staff accounts are under [Staff accounts](#staff-accounts) below.
3. **Let GitHub deploy the API.** Neon console → your organisation's settings → **API keys** → create one, copy it. Then this repo → Settings → Secrets and variables → Actions → **New repository secret** → name `NEON_API_KEY`, paste the key → Add. Never paste it anywhere else.
4. **Deploy.** Every push to `main` runs the tests, then (with that secret) deploys the API. Actions → the latest **CI** run → **deploy-api** → its summary shows the **API address**, like `https://br-soft-cloud-bet06gzh-api.compute….neon.tech`. To run it again without a change: Actions → CI → Re-run all jobs.
5. **Point the site at it.** Open `config.js` → pencil icon → put that address in `api: ""` → commit. That's not a secret. Never put a database connection string (anything starting `postgres://`) in this repo; the tests fail if one appears.
6. **Publish the site.** Repo → Settings → Pages → Deploy from a branch → `main`, `/ (root)` → Save. It appears at `https://ripponmarshall-netizen.github.io/LeaveTracker/` after a minute or two.
7. **Add to Home Screen** on an iPhone (Share → Add to Home Screen) for the app icon: circles in yellow, indigo and coral on peach. A phone that already has it keeps the old icon until it's removed and added again.

**Changing a password:** anyone signed in taps **Change password** (on a phone, in the menu beside the title; at least 10 characters). That signs them out on every other device. **A forgotten password or a lost phone:** SQL Editor →
`update officers set pass_hash = crypt('new long password', gen_salt('bf', 12)) where email = 'officer@example.com';`
which also signs them out everywhere. A sign-in otherwise lasts 12 hours. After five wrong passwords, sign-in for that email waits 15 minutes.

To check it: sign in as the leave officer, add yourself, then look yourself up from the front page.

### Staff accounts

Four kinds of people use the app, and the API checks which one on every request (the role is read from the database each time, so a change takes effect at once):

| Who | Signs in? | Can |
| --- | --- | --- |
| Members | No | See their own record, by employment number |
| **Leave officer** (`officer`) | Yes | Everything: members, allowances, leave, import, download, change log, **approving grants** |
| **Assistant Superintendent** (`asupt`) | Yes | Grant departmental leave to any active member, for the leave officer to approve; see their own grants and what happened to them; withdraw one still waiting; read remarks (not those on sick leave); remark on their own grants |
| **Superintendent** (`supt`) | Yes | See every member's sick and departmental leave, the grants, the change log, a spreadsheet download. Grant departmental leave to any active member, for the leave officer to approve, and withdraw one still waiting (v4.1). Add remarks. They can't approve a grant, their own included, or change a record |

**Adding an account** (only once v2.7 or later is live: open the API address in a browser; it should say `"version":"2.7"` or higher. Before v2.7, the API treated any account as the leave officer). SQL Editor → run, with their email in lower case, their role, and how their name shows in the app:
```sql
insert into officers (email, pass_hash, role, name)
values ('first.last@example.com', crypt('a long password', gen_salt('bf', 12)), 'asupt', 'Asst. Supt. F. Last');
```
Use `'supt'` for the Superintendent. The role must be given; an account without one isn't saved. Give each person their password privately and ask them to change it the first time they sign in (**Change password**, under their name). Delete the query from the editor's **History** afterwards.

**Removing one** (retired, transferred): `delete from officers where email = 'first.last@example.com';` Their grants stay, with their name. **A new Assistant Superintendent in the same post** gets their own account; don't share one.

**Granting departmental leave.** An Assistant Superintendent signs in, picks a member, chooses the dates (tap the first day and the last on the calendar, or type them; the days fill in, and can be changed for half days) and an optional note for the leave officer, then **Send to the leave officer**. They see the member's departmental days left (counting anything still waiting) and are asked before sending leave that overlaps or goes over. They never see sick leave or the leave officer's notes.

**The Superintendent grants the same way** (v4.1): **Grant leave** (on a phone, **Grant** in the dock) and pick a member, or open a member and tap **Grant departmental leave**. It waits under **Waiting for the leave officer**, where they can withdraw their own, and what the leave officer decided, with any reason, shows under **Your grants, decided**. Only the leave officer can approve; the API refuses it from any other account. No database change is needed, and no new account: it works for the Superintendent's account as it is.

**Approving.** When grants are waiting, the leave officer sees **N grants of leave to approve** near the top of their page, the first one open to decide there and then; tapping that line, or **Approvals**, opens the full list. Each shows the days asked for, who granted it, the note, the member's balance before and after, and any leave it overlaps. **Approve** puts it on the member's record at once, noted "Granted by Asst. Supt. …"; **Don't approve** needs a reason, which whoever granted it sees. **Decided** lists the last 100 decisions. Every step (sent, withdrawn, approved, not approved) is in the change log with who did it.

**The Superintendent's overview.** Totals for the year (sick and departmental days and spells, grants waiting), the year month by month (tap a month for its figures; a spell counts in the month it starts), then every active member with sick days and spells, departmental days, spells and days left, and the total. Sort by any column heading (click again to reverse), or with the sort menu on a phone; filter by station; search. **By station** / **By rank** adds up each group, with the average per member, which is the fairer comparison between stations of different sizes. Tap a member for their full record. **Download as a spreadsheet** saves what's on screen, in that order.

### Remarks

A remark is a short note from staff: who wrote it, their role and when are shown with it. **Members never see remarks**; they aren't in the lookup, whatever the member's number.

- **On a member's page** (about them as a whole): open a member → **Remarks on …** at the bottom of the Leave tab (the Superintendent: tap a member in the overview). An Assistant Superintendent sees them above the grant form, so they're read before granting.
- **On a spell of leave:** under each spell, **Add a remark** (or **2 remarks** to read them).
- **On a grant:** under each grant, for the leave officer in **Approvals**, the Assistant Superintendent under **Your grants** and the Superintendent under **Waiting for the leave officer**. When a grant is approved its remarks move with it onto the leave, and a remark added to that leave later shows on the grant too, so whoever granted it sees what was said.

| Who | Reads | Adds |
| --- | --- | --- |
| Leave officer | All | Anywhere |
| Superintendent | All | Anywhere |
| Assistant Superintendent | On a member's page, on their departmental leave and on their own grants. Never those on sick leave | On their own grants |

Remarks can't be edited. Only whoever wrote one can delete it, and the change log keeps the text of every remark added or deleted. Deleting a spell of leave deletes its remarks; deleting a member deletes all of theirs. Adding a remark doesn't change the member's "updated" date. Remarks are in **Backup of everything** (v2.10); see Backups.

### Employment numbers

**JFB**, the two-digit year the member joined, then three more digits: `JFB14027` joined in 2014. It's always exactly five digits after JFB. The app shows JFB in front of the box, so members type only the digits on the number pad, and shows "Joined 2014" on the record. Civilian staff have **ENO** and four digits instead (the roll writes `ENO/5682`, stored as `ENO5682`): they tap JFB in front of the box to switch it to ENO, and their job title (Secretary, Cook, Attendant, Part-time Cook, Part-time Attendant) takes the place of a rank, with its own allowance. The database refuses any other format.

### Loading every member at once

Leave officer → **Import members** → choose a CSV file, or copy the rows from a spreadsheet (Numbers, Excel, Google Sheets) and paste them. Columns: employment number, full name, rank, station; a heading row is fine, and with headings the columns can be in any order. With headings, a **No.** (or **Roll**) column sets each member's place on the nominal roll. Ranks can be short (`F/Fr.`) or in full (`Firefighter`); a line with any other rank is listed as a problem and not added. It shows what it will add, who's already there and any lines it can't read, before anything is saved.

### The nominal roll's order

The officer's list follows the Division's nominal roll: No. 1 (the Superintendent) at the top, down to the newest firefighter. Each member's place is under **Details** → **Place on the nominal roll**; anyone without one comes after, A–Z. On a computer, the **No.** column heading puts the list back in roll order after sorting by another column. When the roll changes (promotions, transfers, a new intake), update the places under Details, or set them all at once in the Neon SQL Editor.

### Ranks

Lowest first: **F/Fr.** Firefighter, **L/Cpl.** Lance Corporal, **Cpl.** Corporal, **Sgt.** Sergeant, **D/O.** District Officer, **Asst. Supt.** Assistant Superintendent, **Supt.** Superintendent (the highest in the Division). The leave officer picks one under a member's **Details**; nobody else can change a rank. To add a rank, add a line to `RANKS` in `logic.js`, in its place in the order.

### Allowances by rank

On a phone, **Rank allowances**, **Import members** and **Download** are in the menu beside the title; on a computer they're down the left.

Leave officer → **Rank allowances**: one row per rank, with the days of sick and departmental leave a year. Change them whenever the allotment changes, then **Save rank allowances**.

- **Changing a rank's figures** moves everyone of that rank who's on the old figures to the new ones, for this year and any later year already given out. Anyone with their own figures (days carried forward, say) is left alone, and past years never change. It tells you how many before you save.
- **Each new year:** under **Give them out for**, pick the year → **Give N members their 2027 allowance**. It only fills in what members don't have yet, so carried-forward days already entered are kept.
- **New members and promotions:** after adding someone, or saving a new rank under Details, their Allowance tab offers **Use the Sgt. allowance** (one tap). Add any days carried forward, then save.
- **One member different:** open them → **Allowance** → type their figures → Save. From then on they count as having their own figures.
- Members with no rank, or one not on the list, are given theirs one by one.

### On a computer

The same site works in any desktop browser; nothing to install.

- **Members:** the record shows the balance and the leave list side by side.
- **Leave officer:** totals and buttons sit in a column on the left, members in a table on the right. Click a column heading (Member, Rank, Station, Sick left, Dept. left, Updated) to sort; click again to reverse. Press **/** to jump to the search box. A member opens in a panel on the right, so the list stays in view.
- Number boxes ignore the mouse wheel, so scrolling past one won't change an allowance by accident.

### Backups

Leave officer → **Download** → **Backup of everything** saves one file with every member, allowance, leave entry and remark, and the rank allowances. Do it monthly and keep it in Files or iCloud Drive. To restore, choose that file under **Import members**: anyone missing is put back with their leave and remarks, and the rank allowances too if none are set.

Remarks in a backup:

- **In it:** remarks on each member's page and on their leave, including those from a grant that was approved.
- **Not in it:** remarks only on a grant still waiting or turned down. Grants aren't in the backup either.
- **Restoring** puts a member's remarks back only with that member, as with their leave. A remark deleted from someone still on the list doesn't come back.
- **Who wrote it and when** are kept as the file says. Each restored remark is marked **restored from a backup**, and the change log notes who restored it and what it said. The file can be edited before it's restored, so the mark matters. Whoever wrote a remark can still delete it if their account is still here.
- **A backup made before v2.10** has no remarks. It restores as before. **All leave as a spreadsheet** gives one row per spell of leave for Numbers, Excel or Google Sheets. Under **One month's leave**, pick a month and year for just the leave that starts in that month (a spell that runs on into the next month counts in full in the month it starts, as with years), for the monthly report. All of these include sick leave, and the backup has remarks too, so keep them as carefully as the paper records.

### Change log

Every change the leave officer makes is recorded: what changed, whose record, which officer (by sign-in email) and when. So is every grant: sent and withdrawn by an Assistant Superintendent or the Superintendent, approved or not by the leave officer. So is every remark added or deleted, with its text. The Superintendent can read the log too. Leave officer → **Change log** shows them all, newest first; a member's own changes are under **History** in their record. A member's history follows them to a new number, and changes to someone who is later deleted stay in the full log. Changes are kept from v2.4 on; nothing before that was recorded. The log is written in the same step as the change, so a change can't be saved without it. Nobody can edit or clear it from the app.

On the live database the API adds the change-log table itself the first time the leave officer signs in after v2.4 (it's also in [`neon/schema.sql`](neon/schema.sql)). If the leave officer's area ever says the change log couldn't be set up, run `neon/schema.sql` in the Neon SQL Editor.

### Upgrading from v1 (vacation leave removed)

v2.0 tracks sick and departmental leave only. Nothing is deleted: the API simply stops reading the old vacation columns and entries, so the live database keeps working without any SQL. If you want the vacation history, **Download → Backup of everything** before merging: backups made after the upgrade leave vacation out. Once you're sure you don't need it, the optional clean-up is at the bottom of [`neon/schema.sql`](neon/schema.sql). Importing an old backup puts members and their sick and departmental leave back and says how many vacation entries it left out.

---

## How the numbers work

- **Leave counts toward the year it starts in.** A spell from 30 Dec to 2 Jan counts in full in the earlier year.
- **Days** fill in as calendar days, first and last day both counted (5–7 March is 3 days). The officer can type a smaller number, in whole or half days, for days that don't count or half days, but never more days than the dates cover. Leave saved that way before v2.6 is kept (and restores from a backup), but has to be put right before it can be edited.
- **Overlapping leave:** saving leave on days the member already has leave asks first, since it's usually the same leave entered twice.
- **Two kinds of leave:** sick (coral) and departmental (indigo), each with its own allowance per year.
- **Left = allowed − taken.** If no allowance of a kind is set for a year, the member sees days taken and "No allowance set" for that kind. Over the allowance shows in amber.
- **Updated** is the last time anything about that person changed: details, an allowance, a leave entry, or a leave entry being deleted. It's shown in Jamaica time. After 45 days without a change the dot turns amber and says recent leave may not be on it yet.
- Members switched off as **Inactive** (transferred, retired) can't be looked up, but their history is kept. **Delete** removes a member and all their leave for good.

---

## Privacy and security: read before going live

1. **Members look up their leave by number alone, with no PIN: a decision, not an oversight.** Leave isn't treated as confidential, so anyone who knows or guesses a number can see that member's leave, sick leave included, and a script could collect them all. The lookup shows days, dates, whether a medical certificate was seen, and the note on each spell of leave. So never put a diagnosis, a reason or anything private in a leave note. Remarks, sick leave's included, are never in the lookup. If that decision changes, the fix is a short PIN per member, stored hashed like staff passwords and checked by the API, plus a limit on lookups.
2. **What the public can do:** ask the API for one active member's record by its number. They can't list members, see inactive members, see the rank allowances or change anything. **The officer:** everything, after signing in. **Assistant Superintendents:** active members' names, ranks, stations and departmental leave, their own grants, and the remarks on a member's page and on departmental leave; no sick leave (or remarks on it), no notes, nothing saved to a record without the officer. **The Superintendent:** reads everything, sick leave included, and can add remarks and grants (which wait for the leave officer), so their password matters as much as the officer's. **Remarks** are for staff only. They often touch on health or conduct, so write them as you would in a personnel file: facts, not opinions, and nothing you wouldn't want the member to read if they asked under the Data Protection Act. Remarks on a member's page are read by the Assistant Superintendents too, so keep health details on the sick leave itself. This is all in [`neon/api.mjs`](neon/api.mjs) and tested on every push (see Tests). Everything on a member's record is shown to that member, so never add officer-only notes to it.
3. **The API and the database both check what's saved:** the JFB number, names, dates in order, days in halves, allowances between 0 and 366. The officer's password is what protects the data: make it long and used nowhere else.
4. **Only the API can reach the tables.** Its connection string never leaves Neon (the Function is given it directly), and the key that signs sign-ins is made inside the database. Nothing secret is in this repo or the site.
   - **Neon's Data API and Neon Auth** were switched on for this project when it was set up in the Neon console. The app uses neither. Together they gave anyone who signed up on Neon Auth read and write access to every table, password hashes and the signing key included. A check on 16 Dec 2026 found that nobody had ever signed up. The hole was closed that day.
   - **The API now locks it down every time it starts** (v2.11, `LOCKDOWN` in [`neon/api.mjs`](neon/api.mjs), also in `neon/schema.sql`). It takes every table away from the Data API's roles (`anonymous`, `authenticated`), including tables made later, and turns on row-level security as a backstop. The API's own role owns the tables, so it isn't affected. This is tested on every push.
   - **Better still, turn both off:** Neon console → the project → **Data API**, and **Auth**.
5. **The accounts that control everything:** the Neon account (the database), the GitHub account (the site and the API's code), and the `NEON_API_KEY` secret in the repo (it deploys the API). Turn on two-factor sign-in for Neon and GitHub. If the key may have leaked, make a new one in Neon and replace the secret.
6. The site asks search engines not to index it (`noindex`).
7. **Free plan limits:** the database sleeps when idle, so the first lookup after a quiet spell can take a few seconds. Monthly compute and storage limits apply; check Neon's current figures. A leave tracker for one Division is far inside them. Neon's free plan can only wind the database back about 6 hours, so the monthly **Backup of everything** is the real backup.

---

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page: applies the saved theme before first paint, loads `config.js` and `app.js`. The `?v=` on each file is the app's version, so a browser never mixes old and new files after an update; when `VERSION` in `app.js` changes, change these too (`logic.test.js` checks) |
| `config.js` | **The only file to edit:** the API address, who members should contact, number-pad setting |
| `app.js` | The screens: lookup, a member's record, the leave officer's area (members, rank allowances, leave, import, download, change log, approvals), an Assistant Superintendent's grants, the Superintendent's overview, remarks, and Change password |
| `ui.js` | Shared pieces ported from the Night Shift Calculator: sections, segmented control, dialogs, pull-down sheets, toasts, the phone's dock, icons and the app's mark |
| `data.js` | Talks to the API, or runs the on-device demo when `config.js` is empty |
| `logic.js` | The ranks, dates, day counts, balances, allowances by rank, the overview's totals and sorting, password rules, CSV and wording, including the change log's (no screen, no network) |
| `styles.css` | Theme tokens (dark and light) and all styles |
| `fonts/` | Urbanist (SIL Open Font License), cut down to the characters used, so no font is fetched from Google |
| `neon/schema.sql` | The database tables. Run in Neon's SQL Editor |
| `neon/api.mjs` | The API: lookups, staff sign-in and roles, every change, grants and approvals, remarks. Deployed to Neon by GitHub Actions |
| `neon/test/` | Checks of the API, and of the app in a browser, against a local Postgres (tests only) |
| `neon.ts`, `package.json` | What gets deployed to Neon, and the API's packages (not used by the site itself) |
| `vendor/` | Preact + htm (rendering without a build step, MIT), kept in the repo so the site doesn't depend on a CDN |
| `icon-*.png`, `apple-touch-icon.png`, `favicon.png` | The app icon: the circles on a peach tile, the same drawing as `MarkIcon` in `ui.js` |

## Tests

GitHub Actions runs these on every push (`.github/workflows/ci.yml`):

- `node logic.test.js`: employment numbers, day counts, year rules, balances for both kinds, ranks, allowances by rank (giving out a year, changes following), CSV import, backups (remarks included), Jamaica-time dates, wording, balances counting grants still waiting, password rules, the overview's totals, sorting and groups, remarks (who may remark where, tidying, grouping, wording).
- `neon/test/api.test.mjs`: the API against Postgres with `neon/schema.sql`. Nothing but the API reaching the tables (the Data API's roles locked out, even if given access again), sign-in, forged and expired tokens, the public seeing one active member and nothing else, numbers, renumbering, rank allowances saved all together or not at all, import all or nothing, the change log (who, whose, what, when; following a new number; nothing logged when nothing changed or a change is refused; adding the table to an older database), a new password signing out everywhere, the sign-in lockout, each role kept to its own part (and an account without a role refused), grants from sending to approval, rejection or withdrawal, remarks (who may add or read them where, carried over on approval, deleted only by their writer, never public, in the backup and restored with their member, marked), changing your own password.
- `neon/test/app.test.mjs`: the app's own `data.js` and screens in Chromium against that API. Signing in, adding, renumbering, rank allowances, a promotion, leave, import, backup and restore, the change log and a member's history, one month's leave as a spreadsheet, as the officer and the public, on a phone-sized and a computer-sized screen. Then the other staff: an Assistant Superintendent granting leave, the leave officer approving it, the Superintendent sorting and downloading the overview, and granting leave that only the leave officer can approve, Change password, and remarks from each role, including what an Assistant Superintendent can and can't read, and a backup with remarks restored. Then a lost connection while signing in, a browser that blocks storage, years beyond the last four, no sideways scrolling on a small phone, the dock and its count, a spell picked out on the planner, the overview's months adding up, and reduced motion.

Then, on `main` only, **deploy-api** puts the API live (see setup step 4).

---

Built for the Portland Division by L/Cpl. R. Marshall · Workflow Coaching and Optimisation.
