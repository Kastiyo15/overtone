# XP and streaks (v1.7.0)

Lessons and games now earn XP and count towards streaks. Quiz and quiz-card XP is calculated as before, so nothing already earned changes.

- Saved in `settings/rewards:v1`, written in the same transaction as lesson progress. Rules: `js/rewards/model.js`.
- The first ledger credits facts already learned (10 each, 15 per completed review).
- Lesson days from before this version count towards a streak if they had 10 or more saved steps.
- Full backups now include the ledger and game bests. Versions before 1.7.0 cannot import a backup that contains them.

## Finishing a round (v1.24.0)
Every finished game, flashcard round, Guitar time, listening round, custom quiz and read-only lesson pays `XP.round` (5), every time, outside the daily game cap. It is stored as a `p:round:<kind>:<time>` mark in the day's `done` list and does not count towards a streak. A Fret Hunt that was shown, a Name That Note round with nothing answered and a quiz ended early pay nothing extra.

The older limits still apply to individual answers: each note, card or chord pays once a day, all games and practice cards share 60 XP a day, Fret Hunt pays only with five misses or fewer, and Shape Builder and Closest Chord pay only for a first-try chord.
