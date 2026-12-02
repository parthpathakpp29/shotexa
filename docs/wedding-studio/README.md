# Wedding Studio

28 original editable templates share one browser-local renderer and export pipeline across:

- `/wedding-invitation-maker`
- `/haldi-invitation-maker`
- `/mehndi-invitation-maker`
- `/wedding-welcome-poster-maker`

Hindi and English wording, optional raster photos with independent crop controls, and PNG/JPG/flattened print-size PDF exports are supported. Photos and invitation fields remain in memory in the active tab. Reloading or leaving discards the draft. Generated demo images are optional and replaceable. Font licensing is retained with the source asset; demo provenance is in `photo-refinement/ASSETS.json` and gallery preview hashes in `ui-review/preview-assets.json`.

Preview builds use the existing `VERCEL_ENV=preview` SEO policy: noindex metadata and robots disallow, with production canonicals and production sitemap URLs retained for release. Production domains and project settings must remain unchanged during Preview review.

Run unit checks with `npm test` and local browser checks with `npx playwright test --config=playwright.wedding.config.ts`. Hosted checks use `playwright.wedding-preview.config.ts` with an exact `E2E_BASE_URL`, through the manually dispatched `Wedding Studio exact Preview verification` workflow on `codex/wedding-studio-v1`. The workflow checks the requested full commit SHA before testing and uses the existing repository Preview access secret without exposing it.

PDF exports are flattened RGB at the selected physical page size, without bleed, crop marks, CMYK or editable text. Physical phone, messaging recompression and printer checks remain separate. Large local review screenshots, downloaded files, logs and scratch scripts are intentionally retained outside the commit.


For a protected Preview, the harness accepts a short-lived same-project identity in `SHOTEXA_PREVIEW_OIDC_TOKEN`. It sends that header only to the exact Preview origin and refuses redirects. Local verification can use this identity directly with Vercel, with no transfer to another service. The workflow remains manual so missing credentials do not start unauthenticated browser runs. Set `WEDDING_EVIDENCE_DIR` to keep hosted captures separate from prior local evidence.

Hosted privacy checks record the exact public Vercel review-toolbar bootstrap GET separately from application requests. Session opt-out suppresses toolbar interaction; the recorded bootstrap must have no body and no Preview identity header. Invitation uploads and unknown external requests remain rejected. Authentication errors are redacted before reporting. No production setting changes are needed.
