/* vendor/firebase-entry.mjs — the parts of the Firebase JS SDK the app uses,
   bundled into vendor/firebase.js so the site needs no build step and no CDN.
   Firestore "lite" is used: plain reads and writes, no live updates or
   offline cache, which keeps the file small.

   Only needed again to update Firebase. From a computer with Node:
     npm i --no-save firebase@13.4.0 esbuild@0.28.2
     npx esbuild vendor/firebase-entry.mjs --bundle --format=esm --minify \
       --target=es2020 --legal-comments=eof --outfile=vendor/firebase.js
*/
export { initializeApp } from "firebase/app";
export {
  initializeAuth,
  browserLocalPersistence,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  connectAuthEmulator,
} from "firebase/auth";
export {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
  writeBatch,
  serverTimestamp,
  deleteField,
  FieldPath,
} from "firebase/firestore/lite";
