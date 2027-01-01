# Overtone — GTR-7 (v0.7.0)

Personal guitar fluency trainer for Max's MySpace ecosystem. This release adds XP, levels, achievements, daily challenges, daily study goals, streaks and expanded activity statistics. All rewards are derived from saved practice and review events; existing historical practice and reviews contribute automatically. Overtone uses the approved Analog Studio dark clay/cream palette, connected-notes identity, a 24-fret standard-tuning default, daily goal of 10 minutes, silent practice, and local-first architecture with cloud deferred.

## Install on GitHub Pages
1. Create a new, empty GitHub repository named overtone (do not use an existing app repository). Extract this full ZIP and copy the contents of its overtone/ folder into the repository root, including hidden .github/ files.
2. Commit/push. Enable Pages for the root of the intended branch (e.g. main). This code has no data, tokens or dependencies to configure.
3. Open the published Pages URL, wait for “Offline shell ready”, open Settings, adjust a preference and refresh. Check it persists. Install on iPhone from Safari Share → Add to Home Screen. Follow TESTING.md before treating the build as verified.
4. In MySpace Settings → General → Registered apps, register ID overtone and the actual HTTPS base URL of your deployed repo, then select it for an app tile. Use a trusted same-origin GitHub Pages site for embedded mode.
5. Practice widgets are deliberately disabled in this release (widget snapshots are not implemented yet). No Dashboard, Stubs, Money Map or Calendar updates required.

## Local preview and checks
From the repository root, use Node 22+; no install required:
- npm run check
- npm test
- python -m http.server 8000

Open http://localhost:8000/. To simulate the deployed subpath, serve the parent directory and visit /overtone/. Do not open index.html directly from disk. Run npm run build after editing runtime assets, then check and test again. Commit generated files. Core 1.0.0 is a pinned vendored dependency, unchanged.

## Architecture
- app.json: stable app ID, identity and manifest capabilities; generated js/config.js and css/identity.css.
- index.html, css/app.css: responsive home and five navigable destinations, semantic tokens, settings dialog, light/dark/system, abstract CSS artwork (not final photographic art). System fonts for this foundation, no external dependencies.
- js/router.js: allowlisted hash routing; js/ui.js: safe DOM creation and icons; js/app.js: controller.
- js/explorer/: pure explorer view model, reusable accessible fretboard renderer and UI controller. See docs/GTR-4.md.
- js/engagement/: read-only activity aggregation, deterministic reward rules, local-calendar challenges, goals and progress UI. See docs/GTR-7.md.
- js/learning/: pure review scheduler and mastery rules, idempotent learning projection, flashcard UI and personalised recommendations. See docs/GTR-6.md.
- js/practice/: deterministic question generator, pure session state machine, atomic session/attempt storage and Train/Progress controller. See docs/GTR-5.md.
- js/theory/: pure note, interval, scale, chord, harmony and guitar-position engine (public API: js/theory/index.js). See docs/GTR-3.md for conventions and examples.
- js/model.js: settings validation and pure transitions. js/storage.js: app-specific IndexedDB database myspace-app-overtone with separate stores for settings, recovery, sessions, attempts and reviews. Atomic current-state preference writes; broadcasts and focus reloads; no other app data touched.
- js/viewer.js: template v1 exact origin, frame source and session handshake; widget capability false, no snapshots. Same-origin storage is not a security boundary.
- tools/build.mjs: deterministic PWA assets, connected-note icon PNGs, scoped offline shell; tools/sw-runtime.js retains template cache allowlist and app-scope cleanup. A new service worker waits for older documents to close. No authenticated/private data in Cache Storage.
- tests/: settings, adapter doubles, backup and viewer tests plus service-worker doubles. GitHub Actions checks generated assets and Node tests.
- STANDARDS.md and AGENTS.md: inherited MySpace platform requirements. Never rename the live app ID casually.

## Data and limitations
This release records preferences, practice sessions, attempts, flashcard schedules and immutable self-rating events locally. Newly rated reviews include optional measured time. XP, streaks and achievements are derived rather than persisted as separate balances. Export/import currently covers preferences only; it does not back up practice or review data. Clearing browser data may erase all local data. No accounts, automatic cloud backup, guided lessons or widgets yet.

The automated checks passed, including GTR-5/6 compatibility, reward deduplication, calendar boundaries, timed-item caps, challenge/mastery distinction, source validation and offline shell allowlist. Real-device testing, visual inspection, embed and actual offline reload remain pending because the Chromium executable was unavailable. No database version or settings migration is needed. Apply the GTR-7 changes-only ZIP over your GTR-6 repository, retaining folder structure. Close older app tabs and reopen after publishing so the new worker can activate.
