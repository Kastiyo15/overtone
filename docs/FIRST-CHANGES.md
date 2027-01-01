# Unit 2: First changes (v1.11.0)

Apply this changes-only release over the complete v1.10.0 repository. No data is bundled.

## Path
Six new full-screen lessons follow First sounds: D major, A major, E major, Counting beats, Up strums, and Your first progression (A, D, E, A). All previous lessons and fact IDs remain intact; the four older fretboard units are now numbered 3–6. The existing four-tab navigation, Today steps, shared finish screen and optional silent mode stay in place.

| Chord | Strings 6 to 1 | Fingers 6 to 1 |
| --- | --- | --- |
| D | × × 0 2 3 2 | – – – 1 3 2 |
| A | × 0 2 2 2 0 | – – 1 2 3 – |
| E | 0 2 2 1 0 0 | – 2 3 1 – – |

Each new chord shows a chord box, its neck equivalent, guided finger placement, unaided shape building and recall of the starting string. Rhythm lessons use visible counts and stroke directions, followed by guided and independent questions. The final lesson teaches the four-bar sequence, then asks the learner to recall each transition. Physical playing is optional; finishing the lesson never requires owning a guitar or using sound.

## Guitar time
- Only chords with completed Path facts are offered. The usual tuning and chord checks stay.
- After Up strums is learned, practise four bars on a familiar chord, with a four-beat count-in, eight visual down/up cues and optional clicks at the half-beats. The stroke direction is also printed alongside the chord.
- After the progression lesson and all three chord shapes are learned, practise two complete four-bar passes of A → D → E → A. Each bar uses four downstrums; the chord box follows the current chord, and the next chord is previewed near the end of its bar.
- The one-minute changes exercise uses the two most recently added known chords, or A–D when the progression is available. The Play row shows the relevant pair's best; earlier pair scores are retained.
- All steps can be skipped. Today still accepts the silent game instead. Timed parts retain the existing speed choices, pause/stop behaviour, mute control and self-assessed practice.

## Compatibility and rewards
19 new facts (238 total) and six new lessons (75 total). New catalog entries are appended, and the original 219 stored IDs, answers and positional targets were verified against v1.10.0. No schema, storage key, XP formula or backup format changes. The new rhythm and progression drills earn the existing Guitar time amount once daily per distinct part; old XP, streaks and bests are unchanged. Like v1.10, older releases cannot validate saved course data containing facts they do not recognise. Export a full backup before updating, close old tabs and avoid rolling back after using new lessons without first restoring a compatible backup.

## Tests and limits
Automated checks include musical pitch/finger fixtures, clean lesson runs, ordering of guided versus recall steps, new fact review cards, skill gating, half-beat timing, simulated controller progression, old best/reward preservation and generated offline shell. Browser rendering could not be tested because the Chromium executable is unavailable in the workspace. Real iPhone timing, audio/mute switch, wake-lock behaviour, native PWA update and MySpace integration are still unverified. The app cannot listen to a guitar; clean chords and change counts remain self-assessed.
