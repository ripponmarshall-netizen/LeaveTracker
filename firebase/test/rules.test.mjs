/* Checks firebase/firestore.rules against the Firestore emulator.
   Run (needs Java 21 and Node 22):
     npm i --no-save firebase-tools@15.38.1 firebase@13.4.0 @firebase/rules-unit-testing@6.0.0
     npx firebase emulators:exec --only firestore --project demo-leave-tracker "node firebase/test/rules.test.mjs"
   CI does this on every push (.github/workflows/ci.yml). */
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import {
  doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where,
  writeBatch, runTransaction, serverTimestamp, deleteField, FieldPath, Timestamp, setLogLevel,
} from "firebase/firestore";

setLogLevel("error");
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080").split(":");
const env = await initializeTestEnvironment({
  projectId: "demo-leave-tracker",
  firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"), host, port: +port },
});

const OFFICER = "officer-uid", OTHER = "someone-uid";
const past = Timestamp.fromDate(new Date("2026-01-05T12:00:00Z"));
const member = (emp_no, over = {}) => ({
  emp_no, full_name: "Kerry-Ann Brown", rank: "Firefighter", station: "Port Antonio", active: true,
  created_at: past, updated_at: past,
  entitlements: { 2026: { sick_days: 10, dept_days: 20, vac_days: 15 } },
  entries: { a1: { kind: "sick", start_date: "2026-03-05", end_date: "2026-03-07", days: 3, certified: true, note: null } },
  ...over,
});
// What the app writes: updated_at is always the server's time.
const fresh = (emp_no, over = {}) => member(emp_no, { created_at: serverTimestamp(), updated_at: serverTimestamp(), ...over });

await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, "admins", OFFICER), { note: "leave officer" });
  await setDoc(doc(db, "members", "JFB14027"), member("JFB14027"));
  await setDoc(doc(db, "members", "JFB18007"), member("JFB18007", { full_name: "Moved Away", active: false }));
});

let n = 0;
const t = async (name, fn) => {
  try {
    await fn();
    n++;
  } catch (e) {
    console.error("✗", name);
    throw e;
  }
};

const pub = env.unauthenticatedContext().firestore();
const other = env.authenticatedContext(OTHER).firestore();
const officer = env.authenticatedContext(OFFICER).firestore();

await t("the public can read one active member by number", async () => {
  const snap = await assertSucceeds(getDoc(doc(pub, "members", "JFB14027")));
  assert.equal(snap.data().full_name, "Kerry-Ann Brown");
  assert.equal(snap.data().entries.a1.kind, "sick");
});

await t("the public can't read inactive or unknown numbers, list, or write", async () => {
  await assertFails(getDoc(doc(pub, "members", "JFB18007")));
  await assertFails(getDoc(doc(pub, "members", "JFB99999")));
  await assertFails(getDocs(collection(pub, "members")));
  await assertFails(getDocs(query(collection(pub, "members"), where("active", "==", true))));
  await assertFails(setDoc(doc(pub, "members", "JFB10001"), fresh("JFB10001")));
  await assertFails(updateDoc(doc(pub, "members", "JFB14027"), { full_name: "x", updated_at: serverTimestamp() }));
  await assertFails(deleteDoc(doc(pub, "members", "JFB14027")));
  await assertFails(getDoc(doc(pub, "admins", OFFICER)));
});

await t("anyone else who signs in gets nothing more", async () => {
  const me = await assertSucceeds(getDoc(doc(other, "admins", OTHER)));
  assert.equal(me.exists(), false);
  await assertFails(getDoc(doc(other, "admins", OFFICER)));
  await assertFails(getDocs(collection(other, "admins")));
  await assertFails(setDoc(doc(other, "admins", OTHER), { note: "let me in" }));
  await assertFails(getDocs(collection(other, "members")));
  await assertFails(getDoc(doc(other, "members", "JFB18007")));
  await assertFails(updateDoc(doc(other, "members", "JFB14027"), { full_name: "x", updated_at: serverTimestamp() }));
  await assertFails(setDoc(doc(other, "members", "JFB10002"), fresh("JFB10002")));
});

await t("the officer can list, read inactive members and add members", async () => {
  const me = await assertSucceeds(getDoc(doc(officer, "admins", OFFICER)));
  assert.equal(me.exists(), true);
  const all = await assertSucceeds(getDocs(collection(officer, "members")));
  assert.equal(all.size, 2);
  await assertSucceeds(getDoc(doc(officer, "members", "JFB18007")));
  await assertSucceeds(setDoc(doc(officer, "members", "JFB21056"), fresh("JFB21056", { rank: null, station: null, entitlements: {}, entries: {} })));
});

await t("employment numbers must be JFB and exactly 5 digits, matching the document", async () => {
  for (const bad of ["JFB1402", "JFB140271", "jfb14029", "14029", "ABC14029"])
    await assertFails(setDoc(doc(officer, "members", bad), fresh(bad)));
  await assertFails(setDoc(doc(officer, "members", "JFB14029"), fresh("JFB14030")));
});

await t("a member's outline is checked", async () => {
  await assertFails(setDoc(doc(officer, "members", "JFB14031"), fresh("JFB14031", { updated_at: past })));
  await assertFails(setDoc(doc(officer, "members", "JFB14031"), fresh("JFB14031", { full_name: "   " })));
  await assertFails(setDoc(doc(officer, "members", "JFB14031"), fresh("JFB14031", { full_name: "x".repeat(121) })));
  await assertFails(setDoc(doc(officer, "members", "JFB14031"), fresh("JFB14031", { rank: "x".repeat(61) })));
  await assertFails(setDoc(doc(officer, "members", "JFB14031"), fresh("JFB14031", { active: "yes" })));
  await assertFails(setDoc(doc(officer, "members", "JFB14031"), fresh("JFB14031", { entries: [] })));
  await assertFails(setDoc(doc(officer, "members", "JFB14031"), fresh("JFB14031", { pin: "1234" })));
  const { entries, ...noEntries } = fresh("JFB14031");
  await assertFails(setDoc(doc(officer, "members", "JFB14031"), noEntries));
});

await t("every change must move updated_at", async () => {
  const ref = doc(officer, "members", "JFB14027");
  const row = { kind: "vacation", start_date: "2026-08-03", end_date: "2026-08-14", days: 10, certified: false, note: null };
  await assertFails(updateDoc(ref, new FieldPath("entries", "b2"), row));
  await assertSucceeds(updateDoc(ref, new FieldPath("entries", "b2"), row, "updated_at", serverTimestamp()));
  await assertSucceeds(updateDoc(ref, new FieldPath("entitlements", "2027"), { sick_days: 10, dept_days: null, vac_days: 18 }, "updated_at", serverTimestamp()));
  await assertSucceeds(updateDoc(ref, new FieldPath("entries", "a1"), deleteField(), "updated_at", serverTimestamp()));
  await assertFails(updateDoc(ref, { created_at: serverTimestamp(), updated_at: serverTimestamp() }));
  const snap = await getDoc(ref);
  assert.deepEqual(Object.keys(snap.data().entries), ["b2"]);
  assert.equal(snap.data().entitlements["2027"].vac_days, 18);
  assert.ok(snap.data().updated_at.toMillis() > past.toMillis());
});

await t("allowances for many members in one batch", async () => {
  const b = writeBatch(officer);
  for (const id of ["JFB14027", "JFB21056"])
    b.update(doc(officer, "members", id), new FieldPath("entitlements", "2026"), { sick_days: 10, dept_days: 20, vac_days: 15 }, "updated_at", serverTimestamp());
  await assertSucceeds(b.commit());
});

await t("renumbering moves the whole record", async () => {
  await assertSucceeds(
    runTransaction(officer, async (tx) => {
      const old = await tx.get(doc(officer, "members", "JFB14027"));
      const clash = await tx.get(doc(officer, "members", "JFB14028"));
      assert.equal(clash.exists(), false);
      tx.set(doc(officer, "members", "JFB14028"), { ...old.data(), emp_no: "JFB14028", updated_at: serverTimestamp() });
      tx.delete(doc(officer, "members", "JFB14027"));
    }),
  );
  const moved = await getDoc(doc(pub, "members", "JFB14028"));
  assert.ok(moved.data().entries.b2);
  await assertFails(getDoc(doc(pub, "members", "JFB14027")));
});

await t("the officer can delete members but not change who is an officer", async () => {
  await assertSucceeds(deleteDoc(doc(officer, "members", "JFB21056")));
  await assertFails(setDoc(doc(officer, "admins", OTHER), { note: "promoted" }));
  await assertFails(deleteDoc(doc(officer, "admins", OFFICER)));
  await assertFails(getDocs(collection(officer, "admins")));
});

await t("only the officer can read or change each rank's allowance", async () => {
  const table = { ffr: { sick_days: 10, dept_days: 20, vac_days: 15 }, sgt: { sick_days: 10, dept_days: 24, vac_days: 25 } };
  await assertFails(setDoc(doc(pub, "settings", "allowances"), { ranks: table, updated_at: serverTimestamp() }));
  await assertFails(setDoc(doc(other, "settings", "allowances"), { ranks: table, updated_at: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(officer, "settings", "allowances"), { ranks: table, updated_at: serverTimestamp() }));
  const snap = await assertSucceeds(getDoc(doc(officer, "settings", "allowances")));
  assert.equal(snap.data().ranks.sgt.vac_days, 25);
  await assertFails(getDoc(doc(pub, "settings", "allowances")));
  await assertFails(getDoc(doc(other, "settings", "allowances")));
  await assertFails(setDoc(doc(officer, "settings", "allowances"), { ranks: table, updated_at: past }));
  await assertFails(setDoc(doc(officer, "settings", "allowances"), { ranks: table, updated_at: serverTimestamp(), note: "x" }));
  await assertFails(setDoc(doc(officer, "settings", "allowances"), { ranks: [], updated_at: serverTimestamp() }));
  await assertFails(deleteDoc(doc(officer, "settings", "allowances")));
  await assertFails(setDoc(doc(officer, "settings", "other"), { ranks: table, updated_at: serverTimestamp() }));
  // The table and the members who follow it, in one batch.
  const b = writeBatch(officer);
  b.set(doc(officer, "settings", "allowances"), { ranks: { ...table, ffr: { sick_days: 10, dept_days: 20, vac_days: 18 } }, updated_at: serverTimestamp() });
  b.update(doc(officer, "members", "JFB14028"), new FieldPath("entitlements", "2026"), { sick_days: 10, dept_days: 20, vac_days: 18 }, "updated_at", serverTimestamp());
  await assertSucceeds(b.commit());
});

await env.clearFirestore();
await env.cleanup();
console.log(`✓ Firestore rules: ${n} groups passed`);
