# GTR-8 — games and personal practice library (0.8.0)

## Mini-games
Four ten-question games reuse generator version 1 and the same exact scoring and board engine:
- Note Rush: identify a marked fret with one tap.
- Fret Hunt: tap any correct fret position in the visible window.
- Interval Relay: answer interval recognition in one tap.
- Triad Builder: select exactly three pitches and submit the major/minor triad.

The first three lock the answer immediately; Triad Builder uses exact-set scoring. No timer, hints or audio; every response has feedback and Next. Incorrect or skipped answers reset a combo. Each independent correct answer earns 100 game points plus 25 per previous consecutive correct answer, bonus capped at 100; a perfect round earns 1,750 points. Game points are distinct from the existing daily XP. Personal best is computed from completed games only. Early-ended games retain normal practice attempts, but do not improve the best score. Games pause/resume and retain actual practice, XP, mastery, challenges and review behavior as normal sessions. Fixed configurations keep best scores comparable; current guitar fret count affects only the board model, games use frets 0–12.

## Personal library
Train saves the current exercise settings as a named preset, including topic, difficulty, question count, strings and fret range. Loading or editing adapts a copy to the current fret count. Routines use ordered snapshots of 1–12 saved exercises, editable with up/down/remove. Starting a routine saves a run snapshot, then each completed practice session advances one step. An ended or unfinished session does not count as a completed step. Step progress is derived from session history after refresh. Preset/routine edits or deletions do not change an ongoing run. No session is discarded automatically, and stale routine step launches are rejected transactionally.

Learn collections group existing flashcards into named folders (maximum 500 memberships per collection). Search by prompt/topic, filter members, add/remove and inspect the answer without grading. Review due cards with the chosen collection filter; all collections share the same underlying card schedule. Removing membership or deleting a collection never deletes cards. An in-flight review batch retains its queue snapshot; new batches reflect current membership. This is a collection of learned/generated flashcards, not arbitrary user-authored card content.

## Storage & compatibility
No DB version change. A versioned `toolbox:v1` record in the existing settings store contains presets (max 100), routines (max 50), collections (max 50) and one optional routine run. Revision-checked transactions protect library edits. Routine starts read the active session, current library and relevant completed history in one transaction. Optional `game` and `routine` metadata on practice configurations is validated, but does not change generator version 1 or old question streams. XP, mastery and review history remain source-derived. The package makes no network requests, adds no MySpace widget and does not alter existing settings or previous attempts.

Backup still exports preferences only; library and practice data remain browser-local. Routines require each step to be started manually and use the same active-session slot as ordinary practice. No separate real-time timed games or user-authored flashcard editor yet.

## Verification
64 automated tests passed, including GTR-5/6/7 tests, fixed game rounds and combos, backward-compatible seeded questions, library revisions, quota failure, collection membership, routine snapshots, stale next-step prevention, DOM ID wiring and offline shell allowlist. Actual live browser/iPhone/embedded acceptance pending because the Chromium binary was unavailable. See TESTING.md.
