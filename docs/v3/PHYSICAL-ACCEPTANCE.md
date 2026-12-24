# Shotexa V3 physical-device acceptance checklist

Updated 24 December 2026. **Every item is open.** No physical-device evidence exists yet.

Desktop Playwright WebKit is not Safari, a synthetic camera stream is not a camera, and decoding an exported image is not a printed scan. None of those can close an item here.

**Before starting:** the owner must authorise a protected HTTPS review URL with noindex, built from the exact candidate commit. Use synthetic files only. For each row record the device, OS and browser versions, commit, date, tester, result and evidence.

## 1. Native HEIC conversion

Run on **iPhone Safari**, **iPad Safari** and **macOS Safari**. Pick the originals through Files or Finder, because the photo picker can convert them first. Fixtures are in `src/tests/fixtures/conversion/`.

| # | Check | Pass |
| --- | --- | --- |
| 1.1 | The compatibility note is visible beside the picker before converting | ☐ |
| 1.2 | `basic-8bit-srgb.heic` converts to JPEG and PNG at 1600 × 1200. WebP is not offered in Safari, and a note says why | ☐ |
| 1.3 | `orientation-6.heic` converts at 1200 × 800 with the chart corners in the right order | ☐ |
| 1.4 | Colours match the original in Photos or Preview, and the shown byte size matches the saved file | ☐ |
| 1.5 | A batch of both files downloads as a working ZIP | ☐ |
| 1.6 | An original iPhone photo with location on (12 MP, and 24 MP on iPhone 15 or later) converts. The output has no location metadata | ☐ |
| 1.7 | A sequence, damaged or 48 MP file shows a clear error and no download. A normal iPhone photo taken with HDR on converts | ☐ |
| 1.8 | A colourful iPhone photo keeps its colours: the saved JPEG matches the original side by side in Photos or Preview, its profile is Display P3, and no “converted to sRGB” note appears | ☐ |
| 1.9 | Three 24 MP photos in one batch convert on the oldest available iPhone without the page reloading | ☐ |

## 2. Camera and QR scanner

Run on **iPhone Safari** and **Android Chrome** with permissions reset.

| # | Check | Pass |
| --- | --- | --- |
| 2.1 | Loading the page shows no prompt and no camera indicator | ☐ |
| 2.2 | Denying permission shows a message, and scanning an image still works | ☐ |
| 2.3 | Allowing permission shows the rear camera and reads the exact text | ☐ |
| 2.4 | Cancelling while the prompt is open leaves the camera off | ☐ |
| 2.5 | Stop, a successful scan, and leaving the page each turn the indicator off | ☐ |
| 2.6 | Locking or backgrounding the browser and returning leaves no stuck or duplicate stream | ☐ |
| 2.7 | A decoded link never opens by itself | ☐ |

## 3. Printed QR codes

Print the single PDF and a bulk sheet at 100% scale. Also place the PNG and SVG at the smallest size you intend to use. Include a default square code, the densest code, a rounded code with the approved logo, and a coloured code. Do not use real payment details.

| # | Check | Pass |
| --- | --- | --- |
| 3.1 | The blank border is at least four modules wide on every side | ☐ |
| 3.2 | iPhone Camera reads each sample correctly three times in a row | ☐ |
| 3.3 | Android Camera or Lens reads each sample correctly three times in a row | ☐ |
| 3.4 | Shotexa's scanner reads each sample on both phones | ☐ |

## 4. Touch and real downloads

Run on the smallest supported iPhone and Android phone.

| # | Check | Pass |
| --- | --- | --- |
| 4.1 | Rotate and reorder two JPG to PDF pages with the buttons, and the export matches | ☐ |
| 4.2 | A mixed valid and invalid selection names the bad file, keeps existing pages, and a corrected selection works | ☐ |
| 4.3 | A maximum of `0.0005` KB is refused beside the field, and the on-screen keyboard offers a decimal key | ☐ |
| 4.4 | An image resized under 20 KB is under 20,000 bytes once saved | ☐ |
| 4.5 | JPEG, PDF and ZIP downloads open from the browser's download list with the right contents | ☐ |
| 4.6 | "View results" appears after a job and scrolls to the output | ☐ |

## 5. VoiceOver and TalkBack

| # | Check | Pass |
| --- | --- | --- |
| 5.1 | Picker, fields, page order and download controls have clear names and a logical order | ☐ |
| 5.2 | Size errors are announced and tied to their field | ☐ |
| 5.3 | Batch rejection announces the file and that nothing was added | ☐ |
| 5.4 | Completion announces how many outputs are ready and any missed size limit | ☐ |
| 5.5 | The mobile menu opens, closes and returns focus without trapping it | ☐ |

**Sign-off:** all rows pass on the named devices, or the owner records an explicit exception for each open row.
