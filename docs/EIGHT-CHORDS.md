# Unit 3: The eight chords (v1.12.0)

Apply over the complete v1.11.0 repository. This batch adds six lessons and 25 facts: 81 lessons, 263 facts in the catalogue. All 238 previous fact entries (not just their IDs) were compared against v1.11.0 and are unchanged, in the same order. The Path inserts Unit 3 between First changes and Find your way; the latter and the other existing fretboard units are now numbered 4–7.

## New lessons

| Chord | Frets, low E to high E | Fingers, low E to high E |
| --- | --- | --- |
| C major | × 3 2 0 1 0 | – 3 2 – 1 – |
| G major | 3 2 0 0 0 3 | 2 1 – – – 3 |
| D minor | × × 0 2 3 1 | – – – 2 3 1 |

Together with Em, Am, D, A and E, the three additional open chord shapes use the same existing chord renderer, guided placement and unaided recall, audio feedback and saved review schedule. G uses the three-finger open shape with the open B string.

- **Reading tab:** six genuine string lines, high E on top, fret numbers, open 0, left-to-right reading and simultaneous stacked notes. Translate a written note to a physical fretboard position; a wrong string in a tab recall now counts as a miss for that fact. The standard tab reading order does not change for left-handed users: the interactive neck mirrors according to the existing preference. Tab diagrams appear on the actual review/flashcard prompts.
- **Common strum:** a six-strum bar with air strokes on the & after beat 1 and on beat 3. Keep your strumming hand moving even when not contacting the strings. The half-beat metronome ticks continue through air strokes; the visual cues mark them with a dash.
- **Four chords without stopping:** one bar each of G, D, Em, C. Learn the order and practise staying on the beat even if a change is late. The real-guitar exercise is optional, so the quiet learning path never gets blocked.

## Guitar time

The old tuning, chord checks, down-up drill, A progression and shared finish/rewards system remain. New skills are offered only after their corresponding facts have been learned. Once the common pattern is available, practise it over four bars of one familiar chord. When G, D, Em, C and the new progression lesson are learned, the finale is two continuous four-bar loops. Start with simple downstrums; if the pattern lesson is learned, the ready screen offers a two-option strum-pattern selector. The A progression remains an earlier, skippable round when qualified.

The bar preview, diagram changes, speed choices, count-in, metronome, mute, stop/restart and finish screen all reuse the existing timekeeping. The one-minute change exercise switches to G–C when the G progression is available; earlier personal bests remain stored. The expanded run has more optional parts; skip older rounds if short on time.

## Data and verification

The catalogue appends new fact IDs. Existing progress, XP, history, bests, storage/backup formats and Today/Path/Play/Fretboard navigation are unchanged. Both new timed drills use the existing once-per-distinct-part daily reward and cap. Completing either strum mode of the G progression shares one reward ID. Export a full backup before installing; versions older than v1.12.0 do not know the 25 new fact IDs and cannot validate saved course data containing them.

Node tests cover chord shapes/fingering and actual pitches, all new lesson stages, tab rendering/positions, wrong-string recall, the six-strum cues, skill availability and two complete simulated Guitar time runs. Build integrity and offline-shell tests passed. A browser executable is unavailable in this workspace, so real rendering, iPhone audio/timing/mute/wake lock, install/update and MySpace integration still need testing. Guitar time does not listen to the guitar or verify that the player performed the notes or maintained the beat.
