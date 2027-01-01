# First fretboard lesson (v1.3.0)

Changes-only over v1.2.0. A trial of the new lesson style: C major on the top three strings, full screen, answered by tapping the neck.

## Behaviour
- Opens from Today (Start), or from Learn whenever the C major triad lesson is chosen or recommended.
- Teach (root, third, fifth) → place the third and fifth → build C major from an empty neck → slide to D major → lower the third for D minor.
- Right notes outside the top three strings get a pointer, not a miss. A wrong fret or Show me during recall is recorded once per note, and the recall repeats from empty (up to three rounds).
- Uses the existing facts `triad-c-major:0` and `:1` in `curriculum:v1`. No new saved format. D major and D minor are practice only and do not change saved progress.
- Once both facts are recalled, reopening starts at the empty neck. Due reviews count only from there. Early replays leave the schedule alone.

## Code
- `js/lessons/triad-lesson.js`: pure steps and answer checking, with shapes from the theory engine.
- `js/lessons/recorder.js`: maps lesson evidence to curriculum actions and saves in order.
- `js/lessons/neck.js`, `js/lessons/player.js`, `css/lesson.css`: fretboard, full-screen dialog and styles.

## Fixes
- "Find E on the Low E string" and the same question on the other five strings accept both the open string and fret 12.
- G minor and F major no longer offer A♯ beside B♭, and the explanation says why it is spelled B♭.

## Known limits
- A due C major fact opened from Flashcards still uses the older question style. Lessons still earn no XP or streak.
