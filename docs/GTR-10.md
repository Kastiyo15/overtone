# GTR-10 — Interactive theory and advanced harmony

Combined version 0.10.0 with GTR-9.

## Theory workspace
- Circle of fifths: all 12 pitch classes in conventional key order, major/relative minor selection, neighboring, parallel and relative keys, written signatures and scale notes. B/Cb, F#/Gb and Db/C# alternate spellings provide all 15 conventional major key signatures and their relative minors. Arrow keys navigate sectors. Circle selection also updates the harmony root and scale.
- Diatonic harmony: triads or seventh chords by stacked thirds in major, natural minor, five other diatonic modes, harmonic minor and ascending melodic minor. Unusual sonorities retain exact tones rather than being assigned invented conventional symbols.
- Secondary dominants: V7 of non-tonic major or minor diatonic targets in the chosen major/natural minor key; display destination and notes outside the base scale.
- Modal mixture: additional diatonic triads borrowed from the parallel major/natural minor scale; Roman degrees are relative to the major-scale degree reference. Non-major/natural-minor mode selection hides these key-specific extensions rather than implying equivalent functional harmony.
- Untimed functional progression examples with chord drill-down (I–IV–V–I, ii–V7–I, minor i–iv–V7–i and more). Minor major-dominant example explicitly uses the harmonic-minor raised seventh.
- Formula reference: all existing scale and chord types, degrees and semitone offsets, plus simple intervals including enharmonic augmented fourth and diminished fifth. Click a scale or supported written-root chord to open the existing interactive fretboard; very unusual spellings outside the explorer's root list remain readable but do not have a chord drill-down.

## Compatibility
Adds pure key/advanced harmony helpers in js/theory/reference.js and the reference controller. No new network calls, data stores, user records, audio or protected musical passages. Guided lesson status uses the existing learning projection only. Workspace controls are session-local and do not replace active practice or change the question generator.

## Tests
74 automated tests passed, including all GTR-5–8 tests and GTR-9/10 shape, harmony, signature, guide, static markup and scoped offline asset checks. Initial pure-model coverage generated 3,857 shapes/routes across twelve roots with no missing 24-fret combinations for the supported pentatonic/three-note/triad/arpeggio modes. Browser, visual, iPhone and embed acceptance remains unverified because the Chromium executable is unavailable. See TESTING.md.
