# Three neck games (v1.6.0)

Start them from the Games row on Today.

- **Fret Hunt:** find every position of a natural note, frets 0 to 12. Timer optional. Best per note: fewest misses, or fastest time (a miss adds 3 s).
- **Shape Builder:** five chords, each built on three neighbouring strings within four frets. Score: chords built with no miss.
- **Closest Chord:** change chord on the top three strings with the least total fret movement. Score: changes made with no miss.

## Code
- `js/games/engine.js` holds the rules (pure), `player.js` the screen, `best.js` the scores.

## Data
- Games never change lesson progress or review dates.
- Bests are in localStorage `myspace.app.overtone.games.v1`. They are not part of the backup file.

## Known limits
- No XP or streak yet.
- The older quiz games under More practice are unchanged, including one also called Fret Hunt.
