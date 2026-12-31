# GTR-3 — Music theory engine (v0.3.0)

Pure ES modules, no browser storage, audio, DOM, third-party dependencies or network. Import from js/theory/index.js. THEORY_VERSION=1 allows future question generators to tag their musical definitions. Results are plain records with frozen core definitions/notes; no global changes or new persisted schemas. GTR-4 will consume the same engine for fretboard rendering.

## Modules
- notes.js: pitch classes 0–11 (C=0), written letter/accidental, MIDI notes 0–127, scientific pitch octave (C4=60), contextual spelling. ASCII output, Unicode input for sharps/flats/natural/double accidentals, x accepted; accidentals up to quadruple for theoretical cases; invalid or unsupported inputs rejected. Sharp/flat output preference for neutral MIDI, context-specific spelling for scale/chord exercises. Do not confuse pitch-class equality with absolute pitch equality.
- intervals.js: written degrees and semitone distances, quality (major/minor/perfect/augmented/diminished), simple and compound, ascending and descending. intervalBetween requires octave-bearing notes or MIDI; with MIDI uses canonical sharp spellings, so use named endpoints when quality matters. simpleInterval compares written pitch classes ascending by letter; altered unisons retain signed alteration. intervalFromDegree provides unambiguous degree/semitone semantics independent of spelling. degreeLabel uses ASCII b/# relative to major/perfect reference.
- scales.js: major/Ionian, natural minor/Aeolian, Dorian, Phrygian, Lydian, Mixolydian, Locrian, harmonic minor, ascending melodic minor (jazz), major/minor pentatonic, major/minor blues. Stable scale IDs with aliases. Scale tones carry pattern index, degree, major-relative label, note, interval and semitone offset. Standard supported roots include all 21 natural and single-accidental spelling combinations; unusual double or higher accidentals can be used where derived spellings fit supported range. Pentatonics and blues preserve appropriate degree identities. Classical melodic-minor descending is not a separate view yet; use natural-minor as the descending pitch collection.
- chords.js: 22 chord types (major/minor/diminished/augmented triads, suspensions, power, sixths, sevenths including half-diminished/minor-major/augmented, add9 and ninths). All formula tones are required for complete voicing classification; duplicates accepted, unexpected pitches and omissions diagnosed. Inversion is based on the lowest sounding chord tone, not lowest displayed string/fret. InvertChord creates a theoretical ascending rotated voicing, not a guaranteed playable guitar shape. For extended chords, repeating arpeggio runs fold extensions into their pitch-class octave while retaining original degree metadata.
- harmony.js: major/natural minor keys, relative and parallel keys, Roman numerals, diatonic triads and seventh chords from stacked thirds across seven-degree modes. Unrecognised unusual sonorities report null quality and exact notes rather than guessing. Roman numeral case and quality suffix use an explicit conventional scheme, not inferred harmonic function. Functional minor-key alterations are available by choosing harmonic or melodic minor in diatonicHarmony; buildKey represents a major or natural-minor reference.
- fretboard.js: six physical strings in low-to-high order (numbers 6→1), open fret 0, default 24 frets. Engine supports 0–36 frets and custom six-string absolute tunings (provided MIDI range remains valid); UI remains 12/22/24 and standard. Named standard/drop-D/half-step-down presets prepared for later. Each position has string, fret, pitchClass, MIDI, and note. Pitch-class and exact pitch searches are different. Regional filters allow string subset and fret boundaries. Overlay spells pitch per selected context including octave crossings (e.g. B#3 for MIDI 60). Voicing analysis rejects multiple frets on a string and uses actual lowest sounding pitch. Does not determine fingering/reachability, hand orientation or scale position boxes yet; those belong to presentation/advanced theory.

## Examples (JavaScript)
```js
import {
  buildScale, buildKey, buildChord, invertChord, buildArpeggio, intervalBetween,
  createFretboard, findPitchClass, findAbsolutePitch, scalePositions,
  analyzeFretVoicing
} from '../js/theory/index.js';

buildScale('C#', 'major').notes.map(n => n.name);
// C# D# E# F# G# A# B#

buildKey('G').triads.map(c => c.symbol);
// G Am Bm C D Em F#dim

buildChord('B', 'diminished7').notes.map(n => n.name);
// B D F Ab

invertChord('C4', 'major', 1).notes.map(n => n.name);
// E4 G4 C5

intervalBetween('C4', 'Gb4').code; // d5 (not A4)
buildArpeggio('A3', 'minor', {octaves:2}).notes.map(n => n.name);
// A3 C4 E4 A4 C5 E5 A5

const board = createFretboard({fretCount:24});
findPitchClass(board, 'C', {strings:[1,2,3], minFret:0, maxFret:12});
findAbsolutePitch(board, 'E4');
scalePositions(board, 'F#', 'major'); // contextual E# note labels
analyzeFretVoicing(board, 'C', 'major', [
  {string:5, fret:3}, {string:4, fret:2}, {string:3, fret:0},
  {string:2, fret:1}, {string:1, fret:0}
]); // complete root-position C major
```

## Verification and release
Node tests include independent spelling fixtures (including E#, B#, Cb, Fb, double-sharps/flats), all MIDI pitch roundtrips using both neutral spelling preferences, all scale formulas across 21 root spellings, all chord types and inversions across 21 spellings, diatonic harmony across seven-degree scales, arpeggio ordering and fretboard regional filtration, lower-string/open-fret/12th-fret checks, chord voicing and contextual octave spelling. Invalid inputs checked. The original GTR-2 tests still pass. The generated service worker includes all theory modules and keeps app-local caching behaviour. No settings, storage, widget capabilities, deployment, or other MySpace app files changed. Browser rendering and install are not part of this pure engine verification and remain pending as in GTR-2.

GTR-4: reuse board positions and overlay records for accessible interactive fretboard; no second set of theory formulas in the UI. Then GTR-5 needs question IDs and answer validation powered by the same module.
