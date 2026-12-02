import { defineConfig } from "@playwright/test";
import wedding from "./playwright.wedding.config";
import preview from "./playwright.preview.config";

export default defineConfig({
  ...wedding,
  webServer: undefined,
  globalSetup: preview.globalSetup,
  expect: preview.expect,
  use: { ...wedding.use, ...preview.use },
  outputDir: "test-results/wedding-preview",
});
