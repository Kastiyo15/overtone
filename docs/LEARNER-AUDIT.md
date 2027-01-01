# Learner audit (v1.17.0)

Every guided lesson (64), and samples of the flashcards, the daily session, games and Guitar time, were played in Chromium at 390 × 844. Lessons were also checked at 320 × 568 and Guitar time at 375 × 667. All note labels were checked against a separate pitch calculation. Apply over v1.16.0.

## Progress
- **Once learned stays learned.** A missed review still returns the fact for practice, but no longer makes its whole lesson "unlearned". Before, one missed E minor card sent Today back to the full E minor lesson, removed Em from Guitar time, and could hide First solo and Ear training.
- This is worked out from the saved counts (`onceLearned` in `js/curriculum/availability.js`). No new saved data. If a fact was missed several times before it was first learned, the old, stricter rule can still apply.
- The Path shows such a lesson as done, with "1 to refresh". Opening it starts from recall, and a right answer repairs the fact.

## Teaching
- Flashcard answers now answer their question, name the shape they belong to, and say "open" rather than "fret 0". Cards say "Find", since they cannot be tapped.
- CAGED asked two identical questions with the same answer, and showed the E form twice. Both fixed.
- F, B minor, Cmaj7, Am7 and G7 have chord boxes with finger numbers, in place of text such as "middle on G2".
- Lessons with coloured thirds, fifths or sevenths have a colour key. The root is always called green.
- "What is an arpeggio?" is asked once, not in two lessons running.

## Layout
- Text-only flashcards are centred. Answer buttons sit near the thumb on phones taller than 700 px, and do not move when the result appears.
- Guitar time: speed, fret numbers and beat dots stay in view on the solo and scale screens.
- Path: a raised Start or Continue button, aligned arrows, and a line saying that more units follow First solo.

## Not checked
Real iPhone sound, timing, mute switch, wake lock, offline install, and live MySpace.
