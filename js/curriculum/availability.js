// New advanced units are invisible until the solo checkpoint is learned.
// Once advanced work has begun, keep it available even if an earlier review slips.
import {lessonById,RETIRED} from './catalog.js';
import {SOLO_IDS} from '../guitar/solo.js';
import {ADVANCED_IDS} from './next-content.js';
// A missed review drops a fact to stage 1 so it comes back for practice, but it was still learned once.
// A miss restarts the count at stage 1, so more right answers than misses (and one pending step) can only
// mean the fact reached stage 3 at some point. Derived from saved counts: no new saved data.
export const onceLearned=p=>!!p&&(p.stage>=3||p.correct>p.misses+(p.stage===2?1:0));
export const lessonLearned=(course,id)=>lessonById(id).items.every(f=>RETIRED.has(f)?!!course?.items[f]:onceLearned(course?.items[f]));
const started=(course,id)=>lessonById(id).items.some(f=>!!course?.items[f]);
export const soloLearned=course=>SOLO_IDS.every(id=>lessonLearned(course,id));
export const advancedUnlocked=course=>soloLearned(course)||ADVANCED_IDS.some(id=>started(course,id));
export const lessonAvailable=(course,id)=>!ADVANCED_IDS.includes(id)||advancedUnlocked(course);
export const earUnlocked=course=>advancedUnlocked(course)&&ADVANCED_IDS.every(id=>lessonLearned(course,id));
