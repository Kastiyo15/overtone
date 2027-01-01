// Which lessons run full screen, and their steps.
import {lessonById} from '../curriculum/catalog.js';
import {UNITS} from '../curriculum/units.js';
import {triadLesson} from './triad-lesson.js';
import {noteLesson} from './note-lessons.js';
const IDS=new Set(UNITS.flatMap(u=>u.lessons));
export const hasPlayer=id=>IDS.has(id);
export function buildLesson(id){
 if(!hasPlayer(id))return null;
 const lesson=lessonById(id),steps=id.startsWith('triad-')?triadLesson(id):noteLesson(id);
 return {id,title:lesson.title,facts:lesson.items,steps,legend:id.startsWith('triad-')};
}
