# Units 1 to 3 (v1.5.0)

Units: 1 Find your way (notes and octave shapes), 2 Distances (intervals as shapes), 3 First triads (C, G, F, Am, Dm, inversions, C-F-G in one place). All 20 run full screen. Path order is `js/curriculum/units.js`; C major stays third in the recommended order.

## Code
- `js/lessons/engine.js`: pure step engine (`show`, `place`, `choose`). `triad-lesson.js` and `note-lessons.js` define the steps, `index.js` picks them.
- New facts use `kind:'spot'` (tap one position). They are reviewed in the daily session only, not in the older games and cards.

## Compatibility
- Existing fact IDs and saved progress are unchanged. 25 facts were appended (204 in total).
- Once a new fact is saved, v1.4.0 and earlier reject the saved course as "from a newer version". Do not roll back after using a new lesson without restoring a backup.
