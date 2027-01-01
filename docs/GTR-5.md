# GTR-5 — active recall and practice engine (0.5.0)

## Release scope
- Train: seven exercise categories (identify notes, locate notes, intervals, scales, keys/harmony, triads/inversions, arpeggios), mixed practice, three difficulty tiers and 5/10/15/20-question sessions.
- Standard tuning and the configured fret count/handedness. Fretboard questions honor the chosen string group and fret range, showing a compact window of at most five frets. Foundation prefers natural notes where possible; narrow regions can require accidentals.
- Choice, exact-set multiple choice, and position answers. All equivalent pitch locations within the window count as correct. Hints, skip, answer feedback, explanations, review missed answers and pause/resume.
- Recent five completed or ended sessions on Progress. Accuracy excludes skips, and is unavailable if no questions were answered. Timing measures visible question time in the current app session; unsubmitted time and selections may be lost on reload. No audio.
- No new libraries, schema migration, cloud connection, widgets or MySpace changes.

## Internal contracts
`questions.js` uses versioned seeded generation; a session stores the seed, config and generator version. Version 1 must remain reproducible if later question banks evolve. Generating very narrow requests may necessarily repeat questions. `session.js` implements immutable validated transitions with revision checks. `store.js` uses the existing IndexedDB sessions and attempts stores: active session key, immutable attempt keys sessionID:index, terminal history keys with ISO timestamps. A single transaction commits an attempt and its updated session; completed/ended sessions move to history atomically. No destructive fallback for bad stored data. The storage API supports future review, mastery and challenge engines. Preserve history across subsequent updates.

The answer timer pauses when hidden, navigating away or saving. Local practice data is intentionally omitted from the existing settings-only export until a future validated practice backup design. No cross-app data access, no remote calls, no attempt data cached in the offline shell.

## Verification
41 automated tests passed, including 19,200 generated questions across topics, difficulty tiers, seed values and wide/narrow regions; exact scoring, board concealment, state transitions, transactional failure simulation, offline shell allowlist and static controller wiring. Browser/iPhone/embedded acceptance remains to be performed per TESTING.md. Next: review scheduling and mastery/learning progression, using the attempt data from this phase.
