// Path order for the guided units. Lesson IDs are the durable curriculum IDs.
export const UNITS=Object.freeze([
 {id:'unit-1',name:'1 · Find your way',goal:'Find natural notes using an octave shape',lessons:['open-low','open-high','string-6-landmarks','string-6-naturals','string-5-landmarks','string-5-naturals','octave-e','octave-a']},
 {id:'unit-2',name:'2 · Distances',goal:'Build a major or minor third from any root',lessons:['distances','shape-thirds','shape-fourths-fifths','shape-b-string']},
 {id:'unit-3',name:'3 · First triads',goal:'Play C, F and G without leaving one area',lessons:['triad-c-major','triad-g-major','triad-f-major','triad-a-minor','triad-d-minor','triad-c-first','triad-c-second','triad-cfg']},
 {id:'unit-4',name:'4 · Inside a key',goal:'Name and play the chords in C and G',lessons:['c-scale-1','c-scale-2','c-key-primary','c-key-other','g-scale-1','g-scale-2','g-key-primary','g-key-other']}
].map(u=>Object.freeze({...u,lessons:Object.freeze(u.lessons)})));
