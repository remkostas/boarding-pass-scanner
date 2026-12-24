# Changelog

## v1.1.0 (2026-12-24)

- Fixed: check-in status 1 was shown as "not checked in"; it means checked in. Codes 5, 6, 7, 9 and A are now named too
- Fixed: text from a barcode was inserted into the page as HTML, so a crafted barcode could inject content
- Fixed: short or unrelated barcodes starting with "M" are no longer shown as boarding passes
- Added: Content Security Policy that blocks all network requests
- Added: parser tests and a GitHub Actions run
- Updated: zxing-wasm 3.1.0 to 3.1.9
- Changed: LICENSE holds only the MIT text, so GitHub recognises it; the engine credits stay in THIRD-PARTY-NOTICES.md

## v1.0 (2026-06-07)

- First version
