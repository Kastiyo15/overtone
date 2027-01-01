# Power chords and playing in a key (v1.13.0)

Apply over the complete v1.12.0 repository. This batch appends ten facts and two lessons (273 facts, 83 lessons in the catalogue), without changing any earlier catalogue entry or its order, save format or navigation.

## Unit 4: Find your way
Once the learner knows the low E and A string notes and octave shapes, introduce a power chord as a named root plus its perfect fifth, with no third. The two-note shape is movable; the optional octave is not required. The learner sees each chord, taps the two notes with guidance, recalls them independently and is shown how to practise the shape on a real guitar.

| Chord | Root (string:fret) | Fifth (string:fret) |
| --- | --- | --- |
| G5 | 6:3 (G) | 5:5 (D) |
| A5 | 6:5 (A) | 5:7 (E) |
| C5 | 5:3 (C) | 4:5 (G) |
| D5 | 5:5 (D) | 4:7 (A) |

String 6 is low E. Use index and ring (or little) finger; play only the two marked strings. The lesson facts are shared with the existing review system.

## Unit 7: Inside a key
The two halves of each existing scale lead to a one-octave, three-string scale exercise. The two chord lessons of each key lead to its I–V–vi–IV loop, played on the same top-three-string triad shapes already taught. No new fact IDs are needed for these extra playing instructions.

- C major: A-string fret 3 root, C D E F G A B C; C–G–Am–F.
- G major: low-E-string fret 3 root, G A B C D E F♯ G; G–D–Em–C.

## Guitar time
Choose Open chords, Power chords, C major or G major, depending on completed lessons. The most advanced available focus defaults on entry; previous routines remain selectable. Power practice includes only the learned root-string shapes, two passes. A scale is picked one note per beat up and back down (repeat the highest note), and triad loops give each chord four downstrums and two passes through the progression. The scale neck outlines the current note; chords mark the exact notes sounding. The same four-beat count-in, tempo, mute, handedness, finish screen and optional daily step are reused. Real playing is self-assessed, with no microphone.

Each practical routine uses the existing once-per-day reward and cap. No new database migration or backup schema; old data is untouched. Export a full backup before updating. Older app versions will not validate a saved course containing fact IDs they do not know; do not roll back without restoring an appropriate backup.

## Code and checks
- `js/guitar/power.js` contains the theory-derived power shapes, `js/lessons/power-lesson.js` the staged lessons, `js/guitar/playing.js` the practical routines.
- Existing scale and chord shape functions in `js/lessons/key-lessons.js` supply the exact practical neck positions and spellings.
- Existing Guitar time player/session, neck renderer, curriculum, lesson engine, sound and reward code are reused.
- Tests cover chord geometry and pitch, prerequisite gating, ascending/descending scale positions, loop voicings, reward idempotency and simulated practical player interactions. See TESTING.md for the pending device checks.
