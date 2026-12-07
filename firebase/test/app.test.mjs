/* The app's own data layer (data.js, Firebase backend) in a real browser,
   against the Auth and Firestore emulators running firebase/firestore.rules:
   every call the app makes, as the officer, another account and the public,
   then a quick look at the lookup and officer screens.
   Run inside the emulators (see .github/workflows/ci.yml):
     npx firebase emulators:exec --only auth,firestore --project demo-leave-tracker "node firebase/test/app.test.mjs"
   Needs Playwright with Chromium. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = process.env.SHOTS || ""; // a folder, to also save screenshots
const PROJECT = 'demo-leave-tracker';
const types = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.png':'image/png', '.json':'application/json' };
const CONFIG = `window.LT_CONFIG = { firebase: { apiKey: "demo-key", authDomain: "${PROJECT}.firebaseapp.com", projectId: "${PROJECT}", appId: "1:1:web:1" }, emulatorHost: "127.0.0.1", contact: "the Divisional leave officer", numericKeypad: true };`;
const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  if (p === '/config.js') { res.setHeader('content-type', 'text/javascript'); return res.end(CONFIG); }
  const f = path.join(root, p); if (!fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res); }).listen(8769);
const signUp = async (email) => {
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key',
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'secret123', returnSecureToken: true }) });
  return (await r.json()).localId;
};
(async () => {
  // Start from nothing: no members, no accounts.
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
  const officer = await signUp('officer@example.com');
  await signUp('someone@example.com');
  const r = await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/admins?documentId=${officer}`,
    { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { note: { stringValue: 'leave officer' } } }) });
  if (!r.ok) throw new Error('seed admin: ' + r.status + ' ' + await r.text());

  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, colorScheme: 'dark' });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await pg.goto('http://localhost:8769/');
  await pg.waitForSelector('#emp');

  const results = await pg.evaluate(async () => {
    const { api } = await import('/data.js');
    const L = await import('/logic.js');
    const out = [];
    const ok = (cond, msg) => { if (!cond) throw new Error('FAILED: ' + msg); out.push('✓ ' + msg); };
    const fails = async (p, re, msg) => { try { await p; } catch (e) { ok(re.test(e.message), `${msg} (“${e.message}”)`); return; } throw new Error('FAILED (no error): ' + msg); };
    const ff = { full_name: 'Kerry-Ann Brown', rank: 'F/Fr.', station: 'Port Antonio', active: true };

    ok((await api.lookup('14027')) === null, 'public: unknown number is "no record"');
    await fails(api.signIn('officer@example.com', 'wrong'), /Wrong email or password/, 'wrong password is refused kindly');
    await api.signIn('officer@example.com', 'secret123');
    ok((await api.getUser())?.email === 'officer@example.com', 'officer signed in');
    ok((await api.isAdmin()) === true, 'officer is admin');
    ok((await api.listMembers()).length === 0, 'starts empty');

    ok((await api.saveMember(null, { emp_no: '14027', ...ff })) === 'JFB14027', 'add member (JFB added to digits)');
    await fails(api.saveMember(null, { emp_no: 'JFB14027', ...ff }), /already in use/, 'same number twice is refused');
    await api.saveAllowance('JFB14027', 2026, { sick_days: 10, dept_days: 20, vac_days: 15 });
    await api.saveAllowance('JFB14027', 2025, { sick_days: 10, dept_days: null, vac_days: null });
    await api.saveEntry('JFB14027', { kind: 'vacation', start_date: '2026-08-03', end_date: '2026-08-07', days: 5, certified: true, note: ' Approved ' });
    await api.saveEntry('JFB14027', { kind: 'sick', start_date: '2026-03-05', end_date: '2026-03-06', days: 2, certified: true, note: '' });
    let m = await api.getMember('JFB14027');
    const t0 = m.updated_at;
    ok(m.entries.length === 2 && m.entitlements.length === 2, 'allowances and leave saved');
    const vac = m.entries.find((e) => e.kind === 'vacation');
    ok(vac.certified === false && vac.note === 'Approved', 'medical cert only kept for sick leave; note trimmed');
    ok(m.entitlements.find((e) => e.year === 2025).dept_days === null, 'unset allowance stays unset');
    const sick = m.entries.find((e) => e.kind === 'sick');
    await new Promise((r) => setTimeout(r, 20));
    await api.saveEntry('JFB14027', { ...sick, days: 1.5 });
    m = await api.getMember('JFB14027');
    ok(m.entries.find((e) => e.id === sick.id).days === 1.5 && m.entries.length === 2, 'edit leave in place');
    await api.deleteEntry('JFB14027', sick.id);
    m = await api.getMember('JFB14027');
    ok(m.entries.length === 1 && m.updated_at > t0, 'delete leave moves "updated"');
    const s = L.summarise(m, 2026);
    ok(s.vacation.left === 10 && s.sick.taken === 0, 'balances: 10 vacation days left');

    ok((await api.importMembers([
      { emp_no: 'JFB18007', full_name: 'Damion Campbell', rank: 'firefighter', station: 'Buff Bay', active: true },
      { emp_no: 'JFB09115', full_name: 'Andre Clarke', rank: 'Sgt.', station: '', active: true },
    ])) === 2, 'import two members');
    await fails(api.importMembers([{ emp_no: 'JFB18007', full_name: 'Again', rank: '', station: '', active: true }]), /already in use/, 'importing an existing number is refused');
    let all = await api.listMembers();
    ok(all.length === 3 && all[0].full_name === 'Andre Clarke', 'list members, A–Z');

    ok(Object.keys(await api.getRankAllowances()).length === 0, 'no rank allowances yet');
    const table = { ffr: { sick_days: null, dept_days: null, vac_days: 18 } };
    await api.saveRankAllowances(table);
    ok(L.sameAllowance((await api.getRankAllowances()).ffr, table.ffr), 'rank allowances saved');
    const fill = L.fillRows(all.filter((x) => x.active), await api.getRankAllowances(), 2026);
    ok(fill.rows.length === 1 && fill.rows[0].emp_no === 'JFB18007' && fill.noAllowance.length === 1,
      'give out by rank: only the F/Fr. without vacation ("firefighter" counts); no Sgt. allowance yet');
    await api.bulkAllowance(fill.rows);
    ok((await api.getMember('JFB18007')).entitlements[0].vac_days === 18, 'bulk allowance saved');
    ok((await api.getMember('JFB14027')).entitlements.find((e) => e.year === 2026).vac_days === 15, "others' allowance kept");
    const raised = { ffr: { sick_days: null, dept_days: null, vac_days: 20 } };
    const fo = L.followRows((await api.listMembers()).filter((x) => x.active), 'ffr', table.ffr, raised.ffr, 2026);
    ok(fo.rows.length === 1 && fo.rows[0].emp_no === 'JFB18007' && fo.kept.length === 1, 'raising F/Fr.: the one on the old figures follows, the other keeps theirs');
    await api.saveRankAllowances(raised, fo.rows);
    ok((await api.getMember('JFB18007')).entitlements[0].vac_days === 20 && (await api.getRankAllowances()).ffr.vac_days === 20, 'table and followers saved together');
    ok((await api.getMember('JFB14027')).entitlements.find((e) => e.year === 2026).vac_days === 15, 'own figures untouched');

    ok((await api.saveMember('JFB09115', { emp_no: '09116', full_name: 'Andre Clarke', rank: 'Sgt.', station: 'Buff Bay', active: true })) === 'JFB09116', 'renumber');
    ok((await api.getMember('JFB09115')) === null && (await api.getMember('JFB09116')).station === 'Buff Bay', 'record moved to the new number');
    await fails(api.saveMember('JFB09116', { emp_no: '14027', full_name: 'Andre Clarke', rank: 'Sgt.', station: '', active: true }), /already in use/, "can't renumber onto someone else");
    await api.saveMember('JFB18007', { emp_no: '18007', full_name: 'Damion Campbell', rank: 'F/Fr.', station: 'Buff Bay', active: false });

    const backup = JSON.stringify({ rank_allowances: await api.getRankAllowances(), members: await api.listMembers() });
    await api.deleteMember('JFB14027');
    ok((await api.getMember('JFB14027')) === null, 'delete member');
    const res = L.membersFromBackup(backup, (await api.listMembers()).map((x) => x.emp_no));
    ok(res.add.length === 1 && res.skipped === 2 && !res.problems.length && res.rankAllowances.ffr.vac_days === 20, 'backup: one member to restore, and the rank allowances');
    await api.importMembers(res.add);
    m = await api.getMember('JFB14027');
    ok(m.entries.length === 1 && m.entries[0].kind === 'vacation' && m.entitlements.length === 2, 'restored with leave and allowances');
    // For the promotion check below: a Sgt. allowance.
    await api.saveRankAllowances({ ...raised, sgt: { sick_days: 12, dept_days: 20, vac_days: 21 } });

    await api.signOut();
    ok((await api.getUser()) === null, 'signed out');
    const rec = await api.lookup(' jfb 14027 ');
    ok(rec?.full_name === 'Kerry-Ann Brown' && rec.entries.length === 1 && rec.updated_at, 'public: look up an active member');
    ok((await api.lookup('18007')) === null, 'public: inactive member is "no record"');
    ok((await api.lookup('99999')) === null && (await api.lookup('123')) === null, 'public: unknown and malformed numbers');
    await fails(api.saveAllowance('JFB14027', 2026, { sick_days: 99, dept_days: 99, vac_days: 99 }), /can't make changes/, 'public: writes refused');
    await fails(api.listMembers(), /can't make changes/, 'public: listing refused');
    await fails(api.getRankAllowances(), /can't make changes/, 'public: rank allowances refused');

    await api.signIn('someone@example.com', 'secret123');
    ok((await api.isAdmin()) === false, 'another account is not admin');
    await fails(api.listMembers(), /can't make changes/, 'another account: listing refused');
    await fails(api.deleteMember('JFB14027'), /can't make changes/, 'another account: delete refused');
    await fails(api.saveRankAllowances({}), /can't make changes/, 'another account: rank allowances refused');
    await api.signOut();
    return out;
  }).catch((e) => { throw e; });
  console.log(results.join('\n'));

  // Stored shape, read past the rules.
  const raw = await (await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/members/JFB14027`, { headers: { authorization: 'Bearer owner' } })).json();
  const fields = Object.keys(raw.fields).sort().join(',');
  if (fields !== 'active,created_at,emp_no,entitlements,entries,full_name,rank,station,updated_at' || !raw.fields.updated_at.timestampValue
      || Object.keys(raw.fields.entitlements.mapValue.fields).join() !== '2025,2026') throw new Error('stored shape: ' + JSON.stringify(raw.fields));
  console.log('✓ stored as one document per member, allowances keyed by year');

  // UI: public lookup, then the officer's list.
  await pg.goto('http://localhost:8769/'); await pg.waitForSelector('#emp');
  await pg.fill('#emp', '14027'); await pg.click('button[type=submit]');
  await pg.waitForSelector('.lt-balances'); await pg.waitForTimeout(1200);
  if (out) await pg.screenshot({ path: `${out}/E1-public-record.png` });
  const name = await pg.textContent('.lt-name');
  if (name !== 'Kerry-Ann Brown') throw new Error('UI record shows ' + name);
  console.log('✓ UI: lookup shows the record');
  await pg.goto('http://localhost:8769/'); await pg.waitForSelector('#emp');
  await pg.fill('#emp', '18007'); await pg.click('button[type=submit]'); await pg.waitForSelector('#emp-error');
  if (!/No record found for JFB18007/.test(await pg.textContent('#emp-error'))) throw new Error('UI: inactive member was shown');
  console.log('✓ UI: inactive member is not found');
  await pg.goto('http://localhost:8769/#admin');
  await pg.fill('input[type=email]', 'officer@example.com'); await pg.fill('input[type=password]', 'secret123');
  await pg.click('button[type=submit]'); await pg.waitForSelector('.lt-member'); await pg.waitForTimeout(800);
  const names = await pg.$$eval('.lt-member-name', els => els.map(e => e.textContent));
  if (names.join() !== 'Andre Clarke,Damion Campbell,Kerry-Ann Brown') throw new Error('UI admin list: ' + names);
  console.log('✓ UI: officer sees every member');
  await pg.reload(); await pg.waitForSelector('.lt-member', { timeout: 15000 });
  console.log('✓ UI: officer stays signed in after a reload');
  if (out) await pg.screenshot({ path: `${out}/E2-admin.png` });

  // UI: promoting someone takes the officer to the new rank's allowance.
  const cy = await pg.evaluate(async () => (await import('/logic.js')).currentYear());
  const stored = async (emp) => (await (await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/${emp}`, { headers: { authorization: 'Bearer owner' } })).json()).fields;
  const num = (v) => Number(v.integerValue ?? v.doubleValue);
  const days = (map) => ['sick_days', 'dept_days', 'vac_days'].map((c) => num(map.mapValue.fields[c])).join('/');
  await pg.getByText('Kerry-Ann Brown', { exact: true }).click();
  const sheet = pg.locator('[aria-modal=true]');
  await sheet.getByRole('radio', { name: 'Details' }).click();
  await sheet.getByLabel('Rank').selectOption('Sgt.');
  await sheet.getByText(`New rank: saving takes you to their ${cy} allowance.`).waitFor();
  await sheet.getByRole('button', { name: 'Save details' }).click();
  await sheet.locator('.lt-promo').waitFor();
  if (await sheet.getByRole('radio', { name: 'Allowance' }).getAttribute('aria-checked') !== 'true') throw new Error('UI: promotion did not open Allowance');
  if (await sheet.getByRole('radio', { name: String(cy) }).getAttribute('aria-checked') !== 'true') throw new Error('UI: promotion did not pick this year');
  const chip = sheet.locator('.lt-chip-btn');
  const chipText = (await chip.textContent()).replace(/\s+/g, ' ');
  if (!chipText.includes('Use the Sgt. allowance: S 12 · D 20 · V 21')) throw new Error('UI promotion chip: ' + chipText);
  await pg.waitForTimeout(500);
  if (out) await pg.screenshot({ path: `${out}/E3-promotion.png` });
  await chip.click();
  await sheet.getByRole('button', { name: `Save ${cy} allowance` }).click();
  await sheet.locator('.lt-promo').waitFor({ state: 'detached' });
  let kab = await stored('members/JFB14027');
  if (kab.rank.stringValue !== 'Sgt.' || days(kab.entitlements.mapValue.fields[String(cy)]) !== '12/20/21')
    throw new Error('UI promotion saved: ' + JSON.stringify(kab));
  console.log("✓ UI: a promotion offers the new rank's allowance, and saves it");
  await sheet.getByRole('button', { name: 'Close' }).first().click();
  await sheet.waitFor({ state: 'detached' });

  // UI: Rank allowances. Raising Sgt. moves the Sgt. on the old figures; then give out this year.
  await pg.getByRole('button', { name: 'Rank allowances' }).click();
  const dlg = pg.locator('[aria-modal=true]');
  const vacBox = (rank) => dlg.getByLabel(`${rank}, Vacation leave (days)`);
  if (await vacBox('Firefighter').inputValue() !== '20' || await vacBox('Sergeant').inputValue() !== '21') throw new Error('UI rank table did not load');
  await vacBox('Sergeant').fill('22');
  await dlg.getByText('Saving moves 1 member on the old figures to the new ones').waitFor();
  if (out) { await pg.waitForTimeout(700); await pg.screenshot({ path: `${out}/E4-rank-allowances.png` }); }
  await dlg.getByRole('button', { name: 'Save rank allowances' }).click();
  await dlg.getByRole('button', { name: `Give 1 member their ${cy} allowance` }).click();
  await dlg.getByText(`Every active member with a rank allowance has their ${cy} allowance.`).waitFor();
  const settings = await stored('settings/allowances');
  kab = await stored('members/JFB14027');
  const andre = await stored('members/JFB09116');
  if (days(settings.ranks.mapValue.fields.sgt) !== '12/20/22' || days(kab.entitlements.mapValue.fields[String(cy)]) !== '12/20/22'
      || days(andre.entitlements.mapValue.fields[String(cy)]) !== '12/20/22') throw new Error('UI rank allowances saved: ' + JSON.stringify({ settings, kab, andre }));
  console.log('✓ UI: changing a rank allowance moves those on it, and gives it out for the year');
  if (errs.length) throw new Error('page errors: ' + JSON.stringify(errs));
  await b.close(); srv.close();
  console.log('✓ App against the emulators: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });
