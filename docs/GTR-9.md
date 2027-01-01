# GTR-9 — Fretboard shapes and guided learning

Combined version 0.10.0 with GTR-10.

## Shape Lab
Explore has a new Shapes workspace alongside the previous fretboard map.

- CAGED: the five movable **major** chord forms, translated from exact standard open shapes (C, A, G, E, D), with muted strings preserved. All displayed sounding notes are chord tones; surrounding major-scale context is optional and visually distinguished. Large movable grips may require adaptation.
- Pentatonic: five conventional two-note-per-string minor pentatonic boxes and rotated relative-minor boxes for major pentatonic (major position 1 starts on the major tonic). Neighboring complete positions expose shared fret locations.
- Seven-note scales/modes: three consecutive scale pitches per string, starting on each scale degree on the low E string. Patterns are calculated and connected; wider spans may need a hand shift.
- Triads: major, minor, diminished and augmented, root/first/second inversions across each of four adjacent three-string groups. Only three distinct chord pitches, ascending close voicings (less than one octave), up to four frets of span.
- Arpeggios: one- or two-octave ascending routes for triads and five seventh-chord qualities as listed in the UI; exact ordered chord tones with a final octave root, non-decreasing string height, at most five fret steps (six frets) between low/high limits. Only complete routes fitting the instrument are shown. Routes are possible note paths, not a prescription of fingerings or picking.
- All modes honor 12/22/24-fret standard tuning and handedness; note/degree/order labels, position navigation, shared-note indicators, note inspection and ordered string:fret sequence. The shared note is the exact same physical position in the neighboring shape, not just an equivalent pitch class.

## Guided learning
Eight concise, optional lessons cover landmarks, intervals, pentatonic boxes, modes, CAGED, triads, arpeggios and harmony. Every lesson includes concrete study steps, a concept-specific Explore shortcut and a related practice shortcut. The existing mastery profile supplies topic status; reading a lesson does not create XP or pretend the user learned a concept. Dedicated shape-recognition quizzes and physical guitar feedback are future work.

## Integrity and testing
All shape calculations are pure, pitch-verified functions in js/theory/shapes.js; rendering stays separate in js/workspace. The original version-1 question generator is untouched; there are no data migrations or new persisted state. Existing practice and review remain authoritative. Tests cover exact open-form fixtures, all twelve pitch classes, supported qualities/modes, close inversions, ascending interval order, duplicate/missing locations, short-neck bounds and handedness. Actual browser/physical-device acceptance remains pending.
