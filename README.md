# Overtone — XP for finishing (v1.24.0)

v1.24.0 pays 5 XP for every finished game, flashcard round, Guitar time, listening round, custom quiz and read-only lesson, on top of the XP for individual answers. No fact IDs or saved formats changed. See docs/REWARDS.md. Apply over v1.16.0 or later.

# Overtone — better questions (v1.23.0)

v1.23.0 stops asking for open string names, strumming directions and the order of the progressions, and a game or set of flashcards you pick yourself now ends on "play again" instead of the next lesson. No fact IDs or saved formats changed. See docs/BETTER-QUESTIONS.md. Apply over v1.16.0 or later.

# Overtone — clearer phone menus (v1.21.0)

v1.21.0 rebuilds the Path, Play and Fretboard screens for a phone. No lessons, fact IDs or saved formats changed. See docs/PHONE-MENUS.md. Apply over v1.16.0 or later.

# Overtone — advanced guitar practice (v1.20.0)

v1.20.0 gives Units 9 to 11 something to play. Guitar time adds Barre chords, Arpeggios and Modes, each appearing once its lessons are learned. No fact IDs, lesson order or saved formats changed. See docs/ADVANCED-PRACTICE.md. Apply over v1.16.0 or later.

# Overtone — learner audit (v1.17.0)

v1.17.0 fixes what a real-browser audit of every lesson found: one missed review no longer sends the learner back to an old lesson or hides Guitar time parts, flashcards answer the question they ask, barre and seventh chords show their fingering, and Guitar time fits on the screen. No fact IDs, lesson order or saved formats changed. See docs/LEARNER-AUDIT.md. Apply over v1.16.0.

v1.16.0 is Batch 7, a refinement and reliability release. It keeps the guided Path separate from optional practice, improves phone layout and keyboard/diagram accessibility, fixes delayed completion and practice audio lifecycle, and strengthens offline update and MySpace widget handling. No curriculum IDs, lesson order or storage formats changed. See docs/FINAL-AUDIT.md. Apply over v1.15.0.

v1.15.0 combines batches 5 and 6: First solo (two A minor pentatonic boxes and optional original practice beat), then guided CAGED, barre chords, arpeggios, seventh chords, seven modes and optional ear training. Advanced guided units unlock after First solo; listening after the advanced lessons. See docs/FIRST-SOLO.md and docs/ADVANCED-PATH.md. Apply the changes-only release over v1.13.0.

v1.13.0 adds movable two-note power chords to Unit 4 and practical scale and triad loops to Unit 7. Guitar time offers the latest learned focus, with earlier routines selectable. See docs/POWER-AND-KEYS.md. Apply the changes-only release over v1.12.0.

v1.12.0 adds Unit 3: C, G, Dm, reading guitar tab, a six-strum pattern and a G–D–Em–C progression. The progression can be played with simple downstrums or the new pattern; the earlier A progression remains available. See docs/EIGHT-CHORDS.md. Apply the changes-only release over v1.11.0.

v1.11.0 adds Unit 2 (D, A, E, counting beats, up strums and an A–D–E–A progression), between First sounds and fretboard units. Guitar time uses the learned chords and rhythm skills. See docs/FIRST-CHANGES.md. Apply the changes-only release over v1.10.0.

v1.10.0 starts beginner guitar: a new Unit 1 (tuning, chord boxes, E minor, A minor) and Guitar time. See docs/FIRST-SOUNDS.md. Applies over v1.2.0 or later.

v1.9.1 added button press sounds.

Today is three steps (lesson, flashcards, Name That Note), every activity shares one XP counter and finish screen, answers make sound, and Settings is a page. See docs/PLAY.md. Applies over v1.2.0 or later.

Unit 4 (v1.8.0) teaches the major scale in one shape and the chords in C and G. See docs/UNITS.md. Applies over v1.2.0 or later.

Lessons and games now earn XP and count towards streaks. See docs/REWARDS.md. Applies over v1.2.0 or later.

v1.4.0 cuts five tabs to three (Today, Path, Fretboard), adds a daily session with one Start button, and runs every lesson full screen. See docs/SESSION.md. v1.3.0 added the C major fretboard lesson; see docs/LESSON-1.md. This release includes v1.3.0 and applies over v1.2.0 or v1.3.0. No saved data format changes.

Personal guitar fluency trainer for Max's MySpace ecosystem. REF-5/6/7 expands the Studio Modern curriculum to 57 micro-lessons and 179 individual facts, introduces interactive fret and theory diagrams, five teaching games, and adaptive curriculum flashcards with a shared saved schedule. Existing theory, exploration, practice, games, reviews, library, backup, ear training and optional sync remain. Default standard 24-fret guitar, and ten-minute goal are unchanged; sound is on from v1.9.0.

## Install on GitHub Pages
1. For this changes-only release, extract the ZIP into your existing Overtone v1.16.0 repository and replace the included files. For a fresh install use a complete repository release.
2. Commit/push. Enable Pages for the root of the intended branch (e.g. main). This code has no data, tokens or dependencies to configure.
3. Open the published Pages URL, wait for “Offline shell ready”, open Settings, adjust a preference and refresh. Check it persists. Install on iPhone from Safari Share → Add to Home Screen. Follow TESTING.md before treating the build as verified.
4. In MySpace Settings → General → Registered apps, register ID overtone and the actual HTTPS base URL of your deployed repo, then select it for an app tile. Use a trusted same-origin GitHub Pages site for embedded mode.
5. Optional MySpace widgets: enable the individual summaries in Overtone Settings, then refresh the registered app manifest and opt into private widget visibility in MySpace. Same-origin/trusted browser storage is required. No sibling app files change.

## Local preview and checks
From the repository root, use Node 22+; no install required:
- npm run check
- npm test
- python -m http.server 8000

Open http://localhost:8000/. To simulate the deployed subpath, serve the parent directory and visit /overtone/. Do not open index.html directly from disk. Run npm run build after editing runtime assets, then check and test again. Commit generated files. Core 1.0.0 is a pinned vendored dependency, unchanged.

## Architecture
- app.json: stable app ID, identity and manifest capabilities; generated js/config.js and css/identity.css.
- index.html, css/app.css, css/studio.css: Studio Modern layout, Today, Learn, Practice (five dedicated activity views), Explore and Progress, semantic dark/light/system tokens, quiet surfaces, lesson diagrams. Uses system fonts to keep the PWA self-contained; no external font downloads.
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
- js/viewer.js: template v1 exact origin, frame source and session handshake; widget capability enabled, private snapshots opt-in. Same-origin storage is not a security boundary.
- tools/build.mjs: deterministic PWA assets, connected-note icon PNGs, scoped offline shell; tools/sw-runtime.js retains template cache allowlist and app-scope cleanup. A new service worker waits for older documents to close. No authenticated/private data in Cache Storage.
- tests/: settings, adapter doubles, backup and viewer tests plus service-worker doubles. GitHub Actions checks generated assets and Node tests.
- STANDARDS.md and AGENTS.md: inherited MySpace platform requirements. Never rename the live app ID casually.

- js/session/: daily session plan, one-fact cards and the full-screen player. See docs/SESSION.md.
- js/lessons/: full-screen fretboard lessons that record to the curriculum. See docs/LESSON-1.md.
- js/curriculum/: stable theory-derived starter facts, progressive stages, per-item spaced retention, local study time and transactional persistence. See docs/REF-3-4.md.
- js/release/: isolated educational audio, ear history, full backup validation, private widget publisher and authenticated manual snapshot transfers.

## Data and limitations
Existing settings, sessions, attempts, reviews and custom library data retain their formats. The additive listening and curriculum records live in the settings store. No database version migration is required. Full backup export/restore includes these authoritative records and all curriculum progress; recovery copies are retained locally, while credentials, device-only widget choices and disposable caches are not exported. Legacy preferences-only backups still work. Clearing browser data can erase all local data.

Phone and PC sync is optional: sign in once per device and progress is combined automatically, including offline practice. See docs/SYNC.md.

Apply the REF-3/4 changes-only ZIP over GTR-11–14 v1.0.0, retaining folder structure. Automated checks passed; browser/iPhone, real sound playback, Dashboard integration and live Supabase testing remain pending because the environment lacks a working Chromium executable and no cloud project was configured. Close old tabs before updating or restoring. No live data or deployment was changed.


REF-5/6 will expand guided exercises and replace the fixed quiz-style mini-games with true teaching games. REF-7 will integrate curriculum facts into visual flashcards; REF-8 will align XP, challenges and mastery across activities. The current curriculum already schedules its own fact-level reviews and includes lesson time in the daily study goal. Existing quiz/flashcard XP and streak semantics remain unchanged.

## v1.19.0: make it stick
Lessons now ask three older questions before "from memory", and missed questions come back later. See docs/MAKE-IT-STICK.md. Applies over v1.16.0 or later.

## v1.18.0: one practice home
Play now holds everything: Guitar time, flashcards, the four neck games, ear training and Custom quiz. The old Extra tools page and its second sets of flashcards, games and listening drills are gone. See docs/ONE-PRACTICE-HOME.md.
