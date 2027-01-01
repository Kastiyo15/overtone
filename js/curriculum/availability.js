// New advanced units are invisible until the solo checkpoint is learned.
// Once advanced work has begun, keep it available even if an earlier review slips.
import {lessonById} from './catalog.js';
import {SOLO_IDS} from '../guitar/solo.js';
import {ADVANCED_IDS} from './next-content.js';
const complete=(course,id)=>lessonById(id).items.every(f=>(course?.items[f]?.stage||0)>=3);
const started=(course,id)=>lessonById(id).items.some(f=>!!course?.items[f]);
export const soloLearned=course=>SOLO_IDS.every(id=>complete(course,id));
export const advancedUnlocked=course=>soloLearned(course)||ADVANCED_IDS.some(id=>started(course,id));
export const lessonAvailable=(course,id)=>!ADVANCED_IDS.includes(id)||advancedUnlocked(course);
export const earUnlocked=course=>advancedUnlocked(course)&&ADVANCED_IDS.every(id=>complete(course,id));
