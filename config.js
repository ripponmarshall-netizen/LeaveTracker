/* config.js — the only file to edit when setting the app up.
   Leave supabaseUrl and supabaseKey empty to run the on-device demo.
   Both values come from Supabase → Project Settings → API Keys (Data API
   for the URL). The publishable ("anon") key is meant to be public: the
   database rules in supabase/schema.sql are what keep records safe. Never
   put the secret / service_role key here. */
window.LT_CONFIG = {
  supabaseUrl: "", // e.g. "https://abcdefghijk.supabase.co"
  supabaseKey: "", // the publishable key: "sb_publishable_…" (or the legacy anon key)

  // Who members should speak to about their record (shown on every record).
  contact: "the Divisional leave officer",

  // true: the employment-number box opens the number pad on phones.
  // JFB is shown in front of the box, so only the digits are typed.
  numericKeypad: true,
};
