# Habit Tracker

A personal habit tracker based on *Atomic Habits*. It is an installable web app (PWA): your data stays on the device, in the browser's IndexedDB.
Requirements and decisions are in [DESIGN.md](DESIGN.md).

## Develop

Requires Node 22.12 or newer (Node 26 LTS recommended).

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (streaks, schedules, backup)
npm run check    # type-check
npm run build    # production build in dist/
```

## Deploy to GitHub Pages

1. Create a GitHub repository and push this folder to its `main` branch.
2. In the repository, go to **Settings → Pages → Source** and choose **GitHub Actions**.
3. Each push to `main` runs the tests, builds the app and publishes it at `https://<user>.github.io/<repo>/`.

## Install on Android

Open the Pages URL in Chrome, then use the menu: **Add to Home screen / Install app**. The app then works offline.
Back up regularly from **Settings → Download backup**. Clearing the browser's data deletes your habits.
