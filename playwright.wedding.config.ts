import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig({
 ...base,
 testMatch: /wedding-(studio|premium|modern|modern-six|ux-review|polish)\.spec\.ts/,
 projects: base.projects?.map(project=>({ ...project,testMatch:/wedding-(studio|premium|modern|modern-six|ux-review|polish)\.spec\.ts/ })),
 outputDir: "test-results/wedding",
});

