import { defineConfig } from "@neon/config/v1";

// What `neon deploy` sets up on the Neon project. The site itself stays on
// GitHub Pages; it only talks to the `api` function below.
export default defineConfig({
  // Neon Auth was switched on when the project was set up. The app doesn't
  // use it (the officer signs in through the API), but it stays declared so
  // a deploy never tries to remove it.
  auth: true,
  functions: {
    api: { name: "Leave Tracker API", source: "./neon/api.mjs" },
  },
  // Branch policy: new non-default branches expire after a week.
  branch: (branch) => {
    if (!branch.isDefault && !branch.exists) return { ttl: "7d" };
    return {};
  },
});
