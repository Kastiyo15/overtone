# Batch 7 — final audit (v1.16.0)

This release refines the existing curriculum, rather than adding another unit or changing saved data. Apply its changes-only archive to v1.15.0.

## Path and phone layout

- Today always has the same three steps: lesson or quick recall, flashcards, then Guitar time or silent play. After the guided course, review becomes the default rather than introducing unrelated lessons.
- Path has one prominent continuation action. The original supplemental lessons and theory guides remain available under More practice and reference. Previously studied supplemental facts still come back for spaced review.
- General flashcards introduce new facts only from the current guided lesson. Topic decks remain exploratory. Finish results report actual completed cards and first unaided grades, not every taught card as a correct answer.
- Fretboard diagrams use the real number of fret columns, including narrow shape windows. Wider interactive boards scroll rather than wrapping or shrinking the targets excessively. Static boards have a readable accessible description and no tab stops; interactive boards use arrow-key navigation.
- Consistent four-tab navigation, safe-area spacing, compact headers, reduced-motion support and more room for short screens. Verify the visual changes on physical devices.

## Reliability and data

- Dismissing the finish dialog no longer cancels completion of an activity whose data is still saving. Delayed XP callbacks cannot inflate the next activity's counter.
- Waiting screen wake-lock requests are released if the timer stops first. Scheduled beat clicks and tuning notes are cancelled on stop, mute, change of string, or leaving Guitar time. Backgrounding a running exercise resets the timer; it never rewards an unfinished round.
- PWA registration reports a waiting update and lets the user close all tabs to activate the complete new shell. No forced reload in a lesson.
- MySpace embedded navigation requires the trusted same-origin parent, validated session and allowlisted internal route. Stale widget publication is invalidated when the opt-in or storage state changes. Full restore refreshes the local bests cache from its restored ledger.
- No data migration. All 335 facts and 101 lesson definitions are unchanged, including order. Backup schema, IndexedDB keys, and reward ledger format remain unchanged.

## Verification

Run `npm run build`, `npm run check` and `npm test` using Node 22+. Automated regressions cover path selection, exact fret windows, static and interactive diagram semantics, pending wake lock, delayed reward completion, service-worker registration and viewer-message validation, in addition to the existing curriculum, backup, audio, storage and offline tests.

The real iPhone and live MySpace dashboard must still be checked by the owner. See the Batch 7 section of TESTING.md. Automated DOM/audio stubs and static asset tests cannot establish physical touch, VoiceOver, speaker/silent-switch behavior, real metronome timing, wake lock, Safari offline installation, or actual embedding and private widget visibility.
