# Leave Tracker · Portland Division, JFB

A small web app for tracking **sick leave** and **departmental leave** in the Portland Division of the Jamaica Fire Brigade.

- **Members** type their employment number and see their own record: days allowed, taken and left for each kind of leave, every spell of leave with its dates, and **the date and time the record was last updated**.
- **The leave officer** (one account) signs in to add members, set each year's allowances and record leave. Every change moves the "updated" date the member sees.

It uses the same theme and motion as the [Night Shift Calculator](https://github.com/ripponmarshall-netizen/night-shift-calculator) (dark and light themes, spring animations, pull-down sheets), but not its loading-screen animation. There's no build step: the files in this repo are the site.

---

## Try it first (demo mode)

With `config.js` left empty the app runs a **demo** on your own device: five made-up members, saved in the browser only. Look up **1001**, or open **Leave officer** (the lock, top right) and sign in with any email and the password **demo**. A banner says it's a demo until Supabase is connected.

---

## Set it up for real (about 15 minutes, all from a phone)

Menu names below are from the Supabase dashboard as of late 2026; they move around, so look for the nearest match.

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (the free plan is enough). Pick the region closest to Jamaica (US East).
2. **Create the tables and rules.** SQL Editor → New query → paste all of [`supabase/schema.sql`](supabase/schema.sql) → Run. It's safe to run again later.
3. **Create the leave officer's login.** Authentication → Users → Add user → Create new user. Use their email and a strong password, and tick **Auto Confirm User**.
4. **Make that login the leave officer.** SQL Editor → New query, change the email and run:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'officer@example.com';
   ```
5. **Stop anyone else signing up.** Authentication → Sign In / Providers → turn off **Allow new users to sign up**. (Even if someone did sign up, they couldn't change anything; this just keeps the user list clean.)
6. **Connect the app.** Project Settings → API Keys: copy the **publishable** key (`sb_publishable_…`, or the legacy `anon` key). The project URL is under Data API (or the **Connect** button). In this repo, open `config.js` → pencil icon → paste both → commit.
   - Never paste the **secret** / `service_role` key. The publishable key is meant to be public; the database rules are what protect the records.
7. **Publish the site.** Repo → Settings → Pages → Deploy from a branch → `main`, `/ (root)` → Save. It appears at `https://ripponmarshall-netizen.github.io/LeaveTracker/` after a minute or two.
8. **Add to Home Screen** on an iPhone (Share → Add to Home Screen) for an app icon with the Brigade crest.

### Loading every member at once

Typing a whole division in one at a time is slow. In Supabase: Table Editor → `employees` → Insert → **Import data from CSV**, with the columns `emp_no, full_name, rank, station`. Employment numbers must be upper-case letters, digits or dashes. Then, in the app, **Set allowances** gives everyone the same allowance for a year in one go.

### Each new year

Leave officer → **Set allowances** → pick the year → enter the sick and departmental days → **Set**. It only fills in members who don't have that year yet (switch on **Replace** to overwrite). Change anyone with carried-forward departmental days one by one (open them → **Allowance**; **Copy 2026** fills in last year's numbers).

---

## How the numbers work

- **Leave counts toward the year it starts in.** A spell from 30 Dec to 2 Jan counts in full in the earlier year.
- **Days** fill in as calendar days, first and last day both counted (5–7 March is 3 days). The officer can type a different number, in whole or half days, for days that don't count or half days.
- **Left = allowed − taken.** If no allowance is set for a year, the member sees days taken and "No allowance set". Over the allowance shows in amber.
- **Updated** is the last time anything about that person changed: details, an allowance, a leave entry, or a leave entry being deleted. It's shown in Jamaica time. After 45 days without a change the dot turns amber and says recent leave may not be on it yet.
- Members switched off as **Inactive** (transferred, retired) can't be looked up, but their history is kept. **Delete** removes a member and all their leave for good.

---

## Privacy and security: read before going live

1. **An employment number is an identifier, not a password.** Anyone who knows or guesses someone's number can see that person's leave, sick leave included. Sick leave is health-related information, which Jamaica's Data Protection Act 2020 treats as sensitive. Before launch, decide with the Division whether that's acceptable. If it isn't, the usual fix is a short PIN per member, checked by the database alongside the number (a small change to `lookup_leave` and the lookup form).
2. **What the public can do:** call one database function, `lookup_leave`, with one number, and get back that one active member's record. They can't list members or read the tables. **What the officer can do:** everything, after signing in. **Anyone else who signs in:** nothing extra. These rules live in `supabase/schema.sql` and are tested on every push (see Tests).
3. The site asks search engines not to index it (`noindex`).
4. **Free Supabase projects pause after about a week with no activity** (check the current policy). A paused project makes every lookup fail until someone restores it from the dashboard. If the Division relies on this, keep an eye on it or move to a paid plan.
5. **Backups:** check what your Supabase plan backs up. Exporting the three tables as CSV from the Table Editor once a month is a cheap safety net.

---

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page: applies the saved theme before first paint, loads `config.js` and `app.js` |
| `config.js` | **The only file to edit:** Supabase URL and publishable key, who members should contact, number-pad setting |
| `app.js` | The screens: lookup, a member's record, and the leave officer's area (members, allowances, leave) |
| `ui.js` | Shared pieces ported from the Night Shift Calculator: cards, segmented control, counting numbers, dialogs, pull-down sheets, toasts |
| `data.js` | Talks to Supabase, or runs the on-device demo when `config.js` is empty |
| `logic.js` | Dates, day counts, balances and wording (no screen, no network) |
| `styles.css` | Theme tokens (dark and light), spring easings and all styles |
| `supabase/schema.sql` | Tables, the "last updated" triggers, row-level security and the `lookup_leave` function |
| `supabase/test/` | A stand-in for Supabase's roles plus checks of every rule above (tests only; never run on Supabase) |
| `vendor/` | Preact + htm (rendering without a build step) and supabase-js, kept in the repo so the site doesn't depend on a CDN. MIT licensed. |
| `assets/` | The JFB logo and crest |

## Tests

GitHub Actions runs both on every push (`.github/workflows/ci.yml`):

- `node logic.test.js`: day counts, year rules, balances, Jamaica-time dates, wording.
- The database rules: `supabase/schema.sql` run twice against Postgres 16, then `supabase/test/rules.sql` checks that the public can't list or change anything, that only the officer can write, that "updated" moves on every change (deletes included), and that bad data is refused.

---

Built for the Portland Division by L/Cpl. R. Marshall · Workflow Coaching and Optimisation. The Jamaica Fire Brigade name, crest and logo belong to the Brigade.
