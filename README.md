# Overtone — GTR-9/10 (v0.10.0)

Personal guitar fluency trainer for Max's MySpace ecosystem. This combined release adds Shape Lab (movable CAGED major forms, connected pentatonic and three-note-per-string positions, triad inversions and ascending arpeggio routes), eight guided learning lessons, and an interactive theory workspace with circle of fifths, diatonic harmony, secondary dominants, borrowed chords, progressions and formula reference. Overtone uses the approved Analog Studio dark clay/cream palette, connected-notes identity, a 24-fret standard-tuning default, daily goal of 10 minutes, silent practice, and local-first architecture with cloud deferred.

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
- js/workspace/: Shape Lab board model/controller, interactive theory reference, and guided lessons. See docs/GTR-9.md and docs/GTR-10.md.
- js/theory/shapes.js, js/theory/reference.js: pure location and written-harmony calculations, exposed through the theory barrel.
- js/toolbox/: versioned presets, collections, routine definitions/runs, and UI. See docs/GTR-8.md.
- js/practice/game.js: mini-game rules, fixed configurations and derived scores.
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
This release reads existing preferences and topic mastery, but adds no new saved-data schema or new quiz generator version. Existing practice sessions, game records, flashcards, reviews, collections, presets and routine history are preserved. Export/import still covers preferences only; it does not back up practice, review or library data. Clearing browser data may erase all local data. Guided lessons do not independently mark mastery; their related-practice buttons use the existing exercises. Shape diagrams are verified note locations, not imposed physical fingerings. Audio, cloud sync and live widgets remain deferred.

All automated checks passed, including existing practice/storage behavior, 12-pitch-class shape coverage, exact pitch/interval sequences, fret bounds, enharmonic signatures, advanced harmony fixtures and offline shell allowlist. Real-device testing, visual inspection, embed and actual offline reload remain pending because the Chromium executable was unavailable. No migration is needed. Apply the combined GTR-9/10 changes-only ZIP over your GTR-8 repository, retaining folder structure. Close older app tabs before reopening after publishing.
