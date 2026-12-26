import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173/MeLuvRecipes/";

export default defineConfig({
  testDir: "./tests",
  webServer: {
    command: `node scripts/serve-dist.mjs ${baseURL}`,
    url: baseURL,
  },
  use: { baseURL },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
  ],
});
