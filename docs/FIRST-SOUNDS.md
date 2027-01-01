# Unit 1: First sounds (v1.10.0)

The first step towards one path for beginner guitar and the fretboard. This unit is a trial.

## What changed
- **Path:** a new first unit: open strings, tuning up, reading a chord box, E minor, A minor. The older units follow, renumbered 2 to 5. C major now comes in its own unit, not third.
- **Guitar time:** tune to reference notes, check each chord you have learned, strum eight bars on a beat, then count chord changes for a minute. Open it from step 3 on Today or from Play.
- **Today, step 3:** asks if you have your guitar. Guitar time and the silent game both complete the step.

## Code
- `js/guitar/chords.js` chord data, `chord-box.js` the diagram, `session.js` run and beat rules (pure), `player.js` the screen. `js/lessons/first-lessons.js` holds the lessons.
- To add an open chord, add it to `OPEN_CHORDS` and its lesson to `units.js`. Facts, flashcards and Guitar time follow. Append only: fact IDs are saved.

## Data
- 15 new facts (219 in total). Once one is saved, v1.9.1 and earlier reject the saved course as "from a newer version". Export a backup before updating.
- Each part of Guitar time pays 3 XP once a day, inside the game cap. The best number of changes is saved with the game bests and travels in full backups.

## Known limits
- The app cannot hear the guitar. Tuning, clean chords and the number of changes are judged by the player.
- Guitar time needs sound for tuning. The beat is also shown on screen, so it works muted.
- Beat timing, sound and the screen staying awake are untested on a real iPhone.
