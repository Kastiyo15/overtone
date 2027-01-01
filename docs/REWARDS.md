# XP and streaks (v1.7.0)

Lessons and games now earn XP and count towards streaks. Quiz and quiz-card XP is calculated as before, so nothing already earned changes.

- Saved in `settings/rewards:v1`, written in the same transaction as lesson progress. Rules: `js/rewards/model.js`.
- The first ledger credits facts already learned (10 each, 15 per completed review).
- Lesson days from before this version count towards a streak if they had 10 or more saved steps.
- Full backups now include the ledger and game bests. Versions before 1.7.0 cannot import a backup that contains them.
