# The Little Christmas Grand Prix

A mobile-first Christmas advent calendar with a storybook racing theme.

## Files
- `index.html` — public app
- `style.css` — design and animations
- `app.js` — calendar logic and date locking
- `surprises.js` — all 24 surprise entries
- `atelier.html` — private local editor (do not upload this file to the public repository)
- `assets/photos/` — your photos
- `assets/audio/` — your voice recordings

## Dates
The calendar is configured for December 1–24, 2026. Each date unlocks at local midnight on that date. Opened doors are remembered in the same browser using localStorage.

## Customize
1. Open `atelier.html` in a browser.
2. Edit the 24 days.
3. Click **Descarcă surprises.js**.
4. Replace the repository's `surprises.js` with the downloaded file.
5. Upload any photos/audio to the matching `assets` folders and use those relative paths in the editor.

The public deployment should contain only:
- `index.html`
- `style.css`
- `app.js`
- `surprises.js`
- `assets/`

Do not upload `atelier.html` to the public repository.

## GitHub Pages
Repository Settings → Pages → Deploy from a branch → `main` → `/(root)` → Save.

## Notes
This is a static site. Unlocking is based on the visitor's device date, and opened-state is stored locally in that browser. It is not tamper-proof and does not sync progress between devices.
