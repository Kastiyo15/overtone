# Make it stick (v1.19.0)

Before, "from memory" questions came moments after the answer was shown, so they tested repetition more than recall.

## Lessons
- **Look back.** Three older questions, from different lessons where possible, sit between the last practice and the first "from memory" question. They are labelled "Look back" with the lesson they come from.
- **Misses come back later.** A missed recall returns after two other questions, not straight away. It is still asked at most three times. If nothing else can go in between, it follows at once.
- The first lesson has nothing older to ask, so only its order changed: the note practised last is never recalled first.
- Opening a learned lesson again still starts from recall, without look-back questions.

## Daily session
- **Warm-up** alternates between lessons. A fact you have just relearned waits behind two older questions if it would otherwise follow its own answer.
- **Quick mix** asks older facts first and ends with up to two from the new lesson. Older facts you have missed before come first.
- The 37 lessons without a full-screen version get the same look-back gap.

## Saved data
No stores, formats or fact IDs changed. A look-back question counts as a review only if that fact was due; otherwise it changes nothing. A miss on a due fact sends it back for practice, as in the warm-up.

## Code
`js/curriculum/older.js` picks older facts, `js/lessons/look-back.js` turns them into lesson steps, `js/lessons/engine.js` places them and the retries, and `js/session/` does the same for cards. Tests: `tests/stick.test.js`.

## Limits
Three questions and a gap of two are design choices, not measured on a learner. Change `LOOK_BACK` and `RETRY_GAP` to tune them.
