# GTR-7 — engagement and gamification (0.7.0)

## Reward rules
XP is a deterministic read model of committed practice attempts and immutable review events. For a distinct recall task per local day, only the best quiz score counts: correct without hints = 10 XP, correct with hints = 5 XP, incorrect = 2 XP, skipped = 0 XP. A distinct flashcard rated that day yields 3 XP independently of its self-rating. There is no completion bonus, no XP for opening a page, no accumulated XP wallet and no separate award writes. The same task can be studied again without artificially farming XP through repetition.

Levels begin at 1. Threshold for level n is 25 × (n − 1) × (n + 2), giving 100 XP for level 2, 250 for level 3 and 450 for level 4. Progress is based on XP within the current level.

A daily rotating challenge selects one of seven topics using the device's local calendar day. Recall five different questions in that topic without hints to unlock 25 XP once. Normal practice counts too; a challenge shortcut preselects 10 foundation questions across all strings, frets 0–12; the user can still edit the form. It never discards a saved session.

A streak day requires five distinct answered (not skipped) tasks or rated cards, counting a task only once even if both practised and reviewed. Today not yet qualifying does not break a streak from yesterday. Best streak is derived across all eligible history. Eight achievements cover first answer, 25 distinct unaided recalls, 25 distinct flashcards, 3- and 7-day streaks, three challenges, ten minutes in one day and 500 XP.

## Goal and statistics
The existing 5/10/15/20-minute goal preference now drives today's progress. Time counts active question/flashcard time up to submission or rating, capped at two minutes per item to reduce idle inflation; skipped questions may contribute time but no XP or streak activity. Review duration is recorded only for new GTR-7 ratings; older GTR-6 ratings still count for reviews and XP but have unknown duration and contribute zero time. Time unsubmitted at reload is not retained, and concurrent tabs/idle visible time can make it approximate. Activity is attributed to the answer/rating date.

Progress includes lifetime XP, best streak, study time, answers, reviews, completed sessions, challenge count, quiz accuracy (correct including hints divided by answered non-skips), 14-day study chart and achievement state. GTR-6 unaided mastery remains separate. XP feedback is a subtle, reduced-motion-aware transient indication based on actual changes in a successfully read snapshot.

## Data compatibility and privacy
The app uses the existing IndexedDB v1 stores unchanged. Engagement is a read-only projection of active and archived sessions plus rating events, read in one transaction. Earlier attempts and review events contribute automatically. New rating events include an optional validated elapsedMs field, compatible with version-1 readers; old events are not rewritten. Session facts are cached only in memory and invalidated on actual record change. Data is not transmitted or shared. No migration, reward writes, cloud, new widget capability, destructive cleanup or fabricated data.

Local calendar dates (including DST) drive streaks/challenges/XP deduplication; changing the device's timezone can shift historical activity between days and therefore recalculate rewards. Goal changes apply to today's display rather than rewriting historical goals. A future cloud release may pin a user-selected timezone. Settings backup still excludes practice and review records.

## Verification
57 automated tests passed, including all GTR-5/6 tests and new reward, calendar, goal, compatibility, malformed-data, snapshot and UI wiring tests. Offline allowlist includes all GTR-7 assets. Live browser, iPhone and embed acceptance remains pending because the Chromium binary is missing. See TESTING.md for manual acceptance.
