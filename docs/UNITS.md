# Units 1 to 3 (v1.5.0)

Units: 1 Find your way (notes and octave shapes), 2 Distances (intervals as shapes), 3 First triads (C, G, F, Am, Dm, inversions, C-F-G in one place). All 20 run full screen. Path order is `js/curriculum/units.js`; C major stays third in the recommended order.

## Code
- `js/lessons/engine.js`: pure step engine (`show`, `place`, `choose`). `triad-lesson.js` and `note-lessons.js` define the steps, `index.js` picks them.
- New facts use `kind:'spot'` (tap one position). They are reviewed in the daily session only, not in the older games and cards.

## Compatibility
- Existing fact IDs and saved progress are unchanged. 25 facts were appended (204 in total).
- Once a new fact is saved, v1.4.0 and earlier reject the saved course as "from a newer version". Do not roll back after using a new lesson without restoring a backup.

## Unit 4: Inside a key (v1.8.0)
- Eight lessons: C major scale (two), C chords (two), then the same for G. One movable three-string scale shape (frets 2 to 6) and every chord on the top three strings (frets 3 to 7).
- Uses the existing scale and key fact IDs, so there is no new saved data and earlier progress carries over.
- Content and rules are in `js/lessons/key-lessons.js`.

## Practical playing (v1.13.0)
- With the three beginner units in place, Find your way is Unit 4 and Inside a key is Unit 7.
- Find your way now ends with two movable power-chord lessons (G5, A5, C5, D5). Inside a key adds real-guitar guidance to the scale and chord lessons.
- Guitar time offers the matching timed practice after learning its prerequisite lessons. No practical exercise blocks the Path. See docs/POWER-AND-KEYS.md.

## Units 8–11 (v1.15.0)
- Unit 8, First solo: two A minor pentatonic boxes, split into low/high strings, then connect and make phrases.
- Units 9–11: Move your chords (CAGED and barre chords), Chord tones (arpeggios and seventh chords), Modes (all seven relative modes). These guided lessons and their fresh cards stay hidden until the five solo lessons are learned.
- Ear training opens after the new advanced lessons are learned, with five-question listening rounds and a silent alternative. Existing reference and legacy tools are retained.
