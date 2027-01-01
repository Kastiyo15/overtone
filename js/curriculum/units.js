import {SOLO_IDS} from '../guitar/solo.js';
// Path order for the guided units. Lesson IDs are the durable curriculum IDs; unit IDs are only used on screen.
export const UNITS=Object.freeze([
 {id:'unit-first',name:'1 · First sounds',goal:'Tune up and strum two chords in time',lessons:['open-low','open-high','tune-up','chord-box','open-em','open-am']},
 {id:'unit-changes',name:'2 · First changes',goal:'Play A, D and E in a steady four-beat progression',lessons:['open-d','open-a','open-e','count-beats','up-strums','first-progression-a']},
 {id:'unit-eight',name:'3 · The eight chords',goal:'Read tab and play G, D, Em and C without stopping',lessons:['open-c','open-g','open-dm','reading-tab','common-strum','first-progression-g']},
 {id:'unit-1',name:'4 · Find your way',goal:'Find natural notes, link octaves and move power chords',lessons:['string-6-landmarks','string-6-naturals','string-5-landmarks','string-5-naturals','octave-e','octave-a','power-low-e','power-a-string']},
 {id:'unit-2',name:'5 · Distances',goal:'Build a major or minor third from any root',lessons:['distances','shape-thirds','shape-fourths-fifths','shape-b-string']},
 {id:'unit-3',name:'6 · First triads',goal:'Play C, F and G without leaving one area',lessons:['triad-c-major','triad-g-major','triad-f-major','triad-a-minor','triad-d-minor','triad-c-first','triad-c-second','triad-cfg']},
 {id:'unit-4',name:'7 · Inside a key',goal:'Name and play the chords in C and G',lessons:['c-scale-1','c-scale-2','c-key-primary','c-key-other','g-scale-1','g-scale-2','g-key-primary','g-key-other']},
 {id:'unit-solo',name:'8 · First solo',goal:'Connect two A minor pentatonic boxes',lessons:SOLO_IDS},
 {id:'unit-caged',name:'9 · Move your chords',goal:'Connect CAGED and learn movable barre shapes',advanced:true,lessons:['caged-ge','caged-dca','barre-e','barre-a']},
 {id:'unit-arpeggios',name:'10 · Chord tones',goal:'Pick major and minor arpeggios, then add sevenths',advanced:true,lessons:['arp-c','arp-a','seventh-major','seventh-minor','seventh-dominant']},
 {id:'unit-modes',name:'11 · Modes',goal:'Recognise the seven major-scale modes',advanced:true,lessons:['modes-home','modes-colour','modes-bright-dark','modes-locrian']}
].map(u=>Object.freeze({...u,lessons:Object.freeze(u.lessons)})));
