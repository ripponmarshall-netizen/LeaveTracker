/* config.js — the only file to edit when setting the app up.
   Leave apiKey empty to run the on-device demo.
   The values come from Firebase console → Project settings → General →
   Your apps → (the web app) → SDK setup and configuration → Config. They're
   meant to be public: the security rules in firebase/firestore.rules are
   what keep records safe. Never put a service-account key here. */
window.LT_CONFIG = {
  firebase: {
    apiKey: "", // "AIza…"
    authDomain: "", // "your-project.firebaseapp.com"
    projectId: "", // "your-project"
    appId: "", // "1:…:web:…"
  },

  // Who members should speak to about their record (shown on every record).
  contact: "the Divisional leave officer",

  // true: the employment-number box opens the number pad on phones.
  // JFB is shown in front of the box, so only the digits are typed.
  numericKeypad: true,
};
