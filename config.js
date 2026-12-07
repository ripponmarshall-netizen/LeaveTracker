/* config.js — the only file to edit when setting the app up.
   Leave api empty to run the on-device demo.
   api is the Leave Tracker API's address (the Neon Function "api"), e.g.
   "https://br-…-api.compute.c-9.us-east-2.aws.neon.tech". It's meant to be
   public: the function itself checks the officer's sign-in. Never put a
   database connection string here. */
window.LT_CONFIG = {
  api: "https://br-soft-cloud-bet06gzh-api.compute.c-9.us-east-2.aws.neon.tech",

  // Who members should speak to about their record (shown on every record).
  contact: "the Divisional leave officer",

  // true: the employment-number box opens the number pad on phones.
  // JFB is shown in front of the box, so only the digits are typed.
  numericKeypad: true,
};
