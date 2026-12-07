# Leave Tracker · Portland Division, JFB

A small web app for tracking **sick**, **departmental** and **vacation leave** in the Portland Division of the Jamaica Fire Brigade.

- **Members** type their employment number (JFB and the digits after it) and see their own record: days allowed, taken and left for each kind of leave, every spell of leave with its dates, and **the date and time the record was last updated**.
- **The leave officer** (one account) signs in to add members, set each year's allowances and record leave. Every change moves the "updated" date the member sees.

It uses the same theme and motion as the [Night Shift Calculator](https://github.com/ripponmarshall-netizen/night-shift-calculator) (dark and light themes, spring animations, pull-down sheets), but not its loading-screen animation. There's no build step: the files in this repo are the site.

---

## Try it first (demo mode)

With `config.js` left empty the app runs a **demo** on your own device: five made-up members, saved in the browser only. Look up **JFB12034** (type `12034`; JFB is already there), or open **Leave officer** (the lock, top right) and sign in with any email and the password **demo**. A banner says it's a demo until Firebase is connected.

---

## Set it up for real (about 20 minutes, all from a phone)

It runs on **Firebase** (Google), free Spark plan, no card needed. Menu names below are from the Firebase console as of late 2026; they move around, so look for the nearest match.

1. **Create a project** at [console.firebase.google.com](https://console.firebase.google.com) → Create a project. Google Analytics isn't needed; switch it off.
2. **Add a web app.** Project overview → Add app → Web (`</>`) → nickname "Leave Tracker" → Register (leave Firebase Hosting unticked). It shows a `firebaseConfig` with `apiKey`, `authDomain`, `projectId` and `appId`. In this repo, open `config.js` → pencil icon → paste those four values → commit. They're meant to be public; the rules are what protect the records.
3. **Create the database.** Build → Firestore Database → Create database → Standard edition if asked → a **US East** location (closest to Jamaica; it can't be changed later) → **production mode**.
4. **Paste the rules.** Firestore Database → Rules → delete what's there → paste all of [`firebase/firestore.rules`](firebase/firestore.rules) → **Publish**. Do this again whenever that file changes in an update; if **Rank allowances** says it couldn't load, this is why.
5. **Turn on email sign-in.** Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save.
6. **Create the leave officer's login.** Authentication → Users → Add user → their email and a strong password. Copy the **User UID** from the list.
7. **Make that login the leave officer.** Firestore Database → Data → Start collection → Collection ID `admins` → Document ID: paste the UID → one field: `note`, string, `leave officer` → Save.
8. **Stop anyone else signing up.** Authentication → Settings → User actions → untick **Enable create (sign-up)** → Save. (Someone who did sign up still couldn't see or change anything; this keeps the user list clean.)
9. **Allow the site's address.** Authentication → Settings → Authorized domains → Add domain → `ripponmarshall-netizen.github.io`.
10. **Publish the site.** Repo → Settings → Pages → Deploy from a branch → `main`, `/ (root)` → Save. It appears at `https://ripponmarshall-netizen.github.io/LeaveTracker/` after a minute or two.
11. **Add to Home Screen** on an iPhone (Share → Add to Home Screen) for an app icon with the Brigade crest.

To check it: sign in as the leave officer, add yourself, then look yourself up from the front page.

### Employment numbers

**JFB**, the two-digit year the member joined, then three more digits: `JFB14027` joined in 2014. It's always exactly five digits after JFB. The app shows JFB in front of the box, so members type only the digits on the number pad, and shows "Joined 2014" on the record. The rules refuse any other format.

### Loading every member at once

Leave officer → **Import members** → choose a CSV file, or copy the rows from a spreadsheet (Numbers, Excel, Google Sheets) and paste them. Columns: employment number, full name, rank, station; a heading row is fine, and with headings the columns can be in any order. Ranks can be short (`F/Fr.`) or in full (`Firefighter`); a line with any other rank is listed as a problem and not added. It shows what it will add, who's already there and any lines it can't read, before anything is saved.

### Ranks

Lowest first: **F/Fr.** Firefighter, **L/Cpl.** Lance Corporal, **Cpl.** Corporal, **Sgt.** Sergeant, **D/O.** District Officer, **Asst. Supt.** Assistant Superintendent, **Supt.** Superintendent (the highest in the Division). The leave officer picks one under a member's **Details**; nobody else can change a rank. To add a rank, add a line to `RANKS` in `logic.js`, in its place in the order.

### Allowances by rank

Leave officer → **Rank allowances**: one row per rank, with the days of sick, departmental and vacation leave a year. Change them whenever the allotment changes, then **Save rank allowances**.

- **Changing a rank's figures** moves everyone of that rank who's on the old figures to the new ones, for this year and any later year already given out. Anyone with their own figures (days carried forward, say) is left alone, and past years never change. It tells you how many before you save.
- **Each new year:** under **Give them out for**, pick the year → **Give N members their 2027 allowance**. It only fills in what members don't have yet, so carried-forward days already entered are kept.
- **New members and promotions:** after adding someone, or saving a new rank under Details, their Allowance tab offers **Use the Sgt. allowance** (one tap). Add any days carried forward, then save.
- **One member different:** open them → **Allowance** → type their figures → Save. From then on they count as having their own figures.
- Members with no rank, or one not on the list, are given theirs one by one.

### Backups

Leave officer → **Download** → **Backup of everything** saves one file with every member, allowance and leave entry, and the rank allowances. Do it monthly and keep it in Files or iCloud Drive. To restore, choose that file under **Import members**: anyone missing is put back with their leave, and the rank allowances too if none are set. **All leave as a spreadsheet** gives one row per spell of leave for Numbers, Excel or Google Sheets. Both include sick leave, so keep them as carefully as the paper records.

---

## How the numbers work

- **Leave counts toward the year it starts in.** A spell from 30 Dec to 2 Jan counts in full in the earlier year.
- **Days** fill in as calendar days, first and last day both counted (5–7 March is 3 days). The officer can type a different number, in whole or half days, for days that don't count or half days.
- **Three kinds of leave:** sick (red), departmental (blue) and vacation (purple), each with its own allowance per year.
- **Left = allowed − taken.** If no allowance of a kind is set for a year, the member sees days taken and "No allowance set" for that kind. Over the allowance shows in amber.
- **Updated** is the last time anything about that person changed: details, an allowance, a leave entry, or a leave entry being deleted. It's shown in Jamaica time. After 45 days without a change the dot turns amber and says recent leave may not be on it yet.
- Members switched off as **Inactive** (transferred, retired) can't be looked up, but their history is kept. **Delete** removes a member and all their leave for good.

---

## Privacy and security: read before going live

1. **An employment number is an identifier, not a password, and JFB numbers are easy to guess.** Anyone who knows or guesses someone's number can see that person's leave, sick leave included. With a fixed pattern (JFB, a year, three digits) there are only about a thousand numbers per intake year, so a short script could try every number and collect the whole Division's records in minutes. Sick leave is health-related information, which Jamaica's Data Protection Act 2020 treats as sensitive. Before launch, decide with the Division whether that's acceptable. If it isn't, the usual fix is a short PIN per member; with Firestore that means filing each record under a scrambled (hashed) mix of number and PIN, a moderate change to `data.js` and the rules.
2. **What the public can do:** read one active member's record by its number. They can't list members, see inactive members, see the rank allowances or change anything. **The officer:** everything, after signing in. **Anyone else who signs in:** nothing extra. This is all in [`firebase/firestore.rules`](firebase/firestore.rules) and tested on every push (see Tests). Everything on a member's record is shown to that member, so never add officer-only notes to it.
3. **The rules check who may write and the outline of each record** (the JFB number, name, that "updated" moves). Each leave entry and allowance is checked by the app before saving, not by the rules, so the officer's account is what protects the data: give it a strong password used nowhere else.
4. The site asks search engines not to index it (`noindex`).
5. **Free plan limits:** the Spark plan doesn't pause when idle, but has daily limits (around 50,000 reads and 20,000 writes a day; check the current figures). A lookup is one read; opening the officer's list reads one per member. If a limit is hit the app says so, and it resets the next day.
6. Optional: restrict the API key to the site. Google Cloud console → APIs & Services → Credentials → the browser key → Website restrictions → `https://ripponmarshall-netizen.github.io/*`.

---

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page: applies the saved theme before first paint, loads `config.js` and `app.js` |
| `config.js` | **The only file to edit:** the Firebase web config, who members should contact, number-pad setting |
| `app.js` | The screens: lookup, a member's record, and the leave officer's area (members, rank allowances, leave, import, download) |
| `ui.js` | Shared pieces ported from the Night Shift Calculator: cards, segmented control, counting numbers, dialogs, pull-down sheets, toasts |
| `data.js` | Talks to Firebase, or runs the on-device demo when `config.js` is empty |
| `logic.js` | The ranks, dates, day counts, balances, allowances by rank, CSV and wording (no screen, no network) |
| `styles.css` | Theme tokens (dark and light), spring easings and all styles |
| `firebase/firestore.rules` | Who can read and change what. Paste into the Firebase console |
| `firebase/test/` | Checks of the rules, and of the app's data layer, against the Firebase emulators (tests only) |
| `firebase.json` | Settings for those emulators (not used by the live site) |
| `vendor/` | Preact + htm (rendering without a build step, MIT) and the Firebase SDK (`firebase.js`, Apache 2.0, built from `firebase-entry.mjs`), kept in the repo so the site doesn't depend on a CDN |
| `assets/` | The JFB logo and crest |

## Tests

GitHub Actions runs these on every push (`.github/workflows/ci.yml`):

- `node logic.test.js`: employment numbers, day counts, year rules, balances for all three kinds, ranks, allowances by rank (giving out a year, changes following), CSV import, backups, Jamaica-time dates, wording.
- `firebase/test/rules.test.mjs`: the rules in the Firestore emulator. The public can read one active member and nothing else; only the officer can list or write, or see the rank allowances; numbers must be JFB and five digits; "updated" must move on every change.
- `firebase/test/app.test.mjs`: the app's own `data.js` in Chromium against the Auth and Firestore emulators. Signing in, adding, renumbering, rank allowances, a promotion, leave, import, backup and restore, as the officer, another account and the public.

---

Built for the Portland Division by L/Cpl. R. Marshall · Workflow Coaching and Optimisation. The Jamaica Fire Brigade name, crest and logo belong to the Brigade.
