The two chart fixtures in this folder are CC0 test charts from https://heic.fyi/heic-sample-files (checked 11 October 2026).

- `basic-8bit-srgb.heic`: 1600 × 1200, SHA-256 `3fe7d32e5568f8bfd6b5d3290e61ac9b964d08464d388fa064f69cdddfee82c`.
- `orientation-6.heic`: displays at 1200 × 800 after HEIF orientation, SHA-256 `80b615ae433d7ec53e9aaaeee081ecd11c0d9931350da13d6ce4e2b363d12c12`.

The images are synthetic charts and contain no personal data.

`locked.pdf` is a blank 100 × 100 pt page encrypted with pypdf 6.19.0 for the password-error browser test.

`iphone-11-pro-structure.heic` (SHA-256 `20ba8cc4cd7d77958be00f156e025e5c062f96bb1f2ff6f866b528b43b687a85`) is the container header of `heic/IMG_2927.HEIC` from https://github.com/drewnoakes/metadata-extractor-images, whose README says the files are free to use however you wish (checked 24 December 2026). The picture, Exif and XMP data were removed, so it cannot be displayed. It checks the layout a real iPhone writes: 48 tiles with an embedded Display P3 profile.
