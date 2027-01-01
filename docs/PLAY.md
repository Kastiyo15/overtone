# One clear path (v1.9.0)

## What changed
- **Today:** always the same three steps: lesson, flashcards, Name That Note. Finishing all three pays 20 XP, once a day.
- **Play (new tab):** flip flashcards by topic, and the four neck games with bests. The old quizzes, ear training and saved exercises are under Extra tools.
- **Finish screen:** lessons, flashcards and games all end with XP earned, the level bar and the next step.
- **Sound:** right answers play the real note, or strum the finished chord. A mute button sits in every activity.
- **Settings:** a page at `#settings`, not a dialog.

- **Button presses (v1.9.1):** main buttons thock, smaller controls tick, cards swish. Answers keep only their own sound.

## Code
- `js/sound.js` plucked-string sounds, no audio files. `js/rewards/run.js` XP counter and finish screen.
- `js/cards/` flashcard deck (pure) and player. `js/play/page.js` the Play tab. Name That Note rules are in `js/games/engine.js`.

## Data
- No new stores or formats. Steps are marks in `rewards:v1` days (`p:step:*`) and are left out of streak counts.
- Flashcards use the lesson schedule. Early flips pay up to 2 XP a day each and never move a review date.
- Sound uses the existing `silent` setting. It was on by default, so v1.9.0 turns sound on once per device (`myspace.app.overtone.sound-on.v1`), then the saved choice stands.

## Known limits
- Knew it / Missed it is self-marked.
- iPhone audio, the mute switch and the PWA layout are untested on a real device.

## v1.15.0
First solo becomes a Guitar time focus when both box-1 lessons are learned. Once box 2 and the connection are learned, the other box and linked free playing appear. Optional listening rounds appear in Play after the new advanced units; the daily three-step plan remains unchanged.
