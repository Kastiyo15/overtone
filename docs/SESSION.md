# Today, Path and the daily session (v1.4.0)

## Places
- **Today:** the next session and one Start button. **Path:** every lesson, plus links to Progress and More practice. **Fretboard:** the former Explore, with the neck above its controls on phones.
- `#progress` and `#train` still open. Quizzes, games, flashcards, library and ear training moved to More practice unchanged. Level and streak moved from Today to Progress.

## Session
1. **Warm up:** up to eight facts that are due, then unfinished facts from other lessons. A miss is relearned before the part ends.
2. **Learn:** the next lesson. C major on three strings follows the open strings; the remaining order is unchanged.
3. **Quick mix:** up to five learned facts, shown when at least three are known. It never changes review dates.

Every answer saves before its result appears, so closing early keeps completed steps.

## Cards
- One fact per screen, answered with one tap. Guided questions no longer show the answer.
- Fretboard facts use a seven-fret neck. Triad facts ask for the missing note of a real shape on the top three strings. Scales, keys and intervals still use letter diagrams.
- A tap on the wrong string is a pointer, not a miss. Show me counts as a miss.

## Code
- `js/session/plan.js` and `card.js` are pure; `player.js` runs the dialog. `js/curriculum/controller.js` now renders Today, Path and the learning summary.
- Saved facts stay in `curriculum:v1`.

## Known limits
- Lessons still earn no XP or streak. Lesson wording and order beyond the first chord are the existing curriculum.
