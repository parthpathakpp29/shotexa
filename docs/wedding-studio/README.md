# Wedding Studio

28 original editable templates share one browser-local renderer and export pipeline across:

- `/wedding-invitation-maker`
- `/haldi-invitation-maker`
- `/mehndi-invitation-maker`
- `/wedding-welcome-poster-maker`

Hindi and English wording, optional raster photos with independent crop controls, and PNG/JPG/flattened print-size PDF exports are supported. Photos and invitation fields remain in memory in the active tab. Reloading or leaving discards the draft. Generated demo images are optional and replaceable. Font licensing is retained with the source asset; demo provenance is in `photo-refinement/ASSETS.json` and gallery preview hashes in `ui-review/preview-assets.json`.

Preview builds use the existing `VERCEL_ENV=preview` SEO policy: noindex metadata and robots disallow, with production canonicals and production sitemap URLs retained for release. Production domains and project settings must remain unchanged during Preview review.

Run unit checks with `npm test` and local browser checks with `npx playwright test --config=playwright.wedding.config.ts`. Hosted checks use `playwright.wedding-preview.config.ts` with an exact `E2E_BASE_URL`, through the feature-branch push or manually dispatched `Wedding Studio exact Preview verification` workflow on `codex/wedding-studio-v1`. The workflow checks the requested full commit SHA before testing and uses the existing repository Preview access secret without exposing it.

PDF exports are flattened RGB at the selected physical page size, without bleed, crop marks, CMYK or editable text. Physical phone, messaging recompression and printer checks remain separate. Large local review screenshots, downloaded files, logs and scratch scripts are intentionally retained outside the commit.

