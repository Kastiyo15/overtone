// Which lessons run full screen, and their steps.
import {lessonById} from '../curriculum/catalog.js';
import {UNITS} from '../curriculum/units.js';
import {triadLesson} from './triad-lesson.js';
import {noteLesson} from './note-lessons.js';
import {keyLesson} from './key-lessons.js';
import {firstLesson} from './first-lessons.js';
import {eightLesson} from './eight-lessons.js';
import {nextLesson} from './next-lesson.js';
import {powerLesson} from './power-lesson.js';
const IDS=new Set(UNITS.flatMap(u=>u.lessons));
export const hasPlayer=id=>IDS.has(id);
export function buildLesson(id){
 if(!hasPlayer(id))return null;
 const lesson=lessonById(id),steps=id.startsWith('triad-')?triadLesson(id):firstLesson(id)||eightLesson(id)||powerLesson(id)||keyLesson(id)||nextLesson(id)||noteLesson(id);
 return {id,title:lesson.title,facts:lesson.items,steps,legend:id.startsWith('triad-')||id.includes('-key-')};
}
