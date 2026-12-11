// Step 8: Playwright's settings. The API's address is written here, in one place only.
import { defineConfig } from "@playwright/test";

const CI = !!process.env.CI;   // added in episode 6: GitHub Actions sets CI=true on its computers

export default defineConfig({
  testDir: "./api-tests",
  forbidOnly: CI,              // in CI, a forgotten test.only fails the run instead of skipping every other test
  reporter: CI
    ? [["list"], ["github"], ["html", { open: "never" }], ["json", { outputFile: "test-results/results.json" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "https://petstore3.swagger.io/api/v3/",   // must end with a slash
    extraHTTPHeaders: { Accept: "application/json" },
  },
});
