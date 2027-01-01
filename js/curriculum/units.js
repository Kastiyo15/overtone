// Path order for the guided units. Lesson IDs are the durable curriculum IDs.
export const UNITS=Object.freeze([
 {id:'unit-1',name:'1 · Find your way',goal:'Find natural notes using an octave shape',lessons:['open-low','open-high','string-6-landmarks','string-6-naturals','string-5-landmarks','string-5-naturals','octave-e','octave-a']},
 {id:'unit-2',name:'2 · Distances',goal:'Build a major or minor third from any root',lessons:['distances','shape-thirds','shape-fourths-fifths','shape-b-string']},
 {id:'unit-3',name:'3 · First triads',goal:'Play C, F and G without leaving one area',lessons:['triad-c-major','triad-g-major','triad-f-major','triad-a-minor','triad-d-minor','triad-c-first','triad-c-second','triad-cfg']}
].map(u=>Object.freeze({...u,lessons:Object.freeze(u.lessons)})));
