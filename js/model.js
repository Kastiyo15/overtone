// Application-owned settings schema. No fake lesson, session or progress data.
import { shape } from '../vendor/dashboard-core-1.0.0/js/platform/contracts.js';
export const DATA_VERSION=1;
export const defaults=()=>({theme:'dark',fretCount:24,orientation:'right',dailyMinutes:10,silent:false});
export const blank=()=>({schemaVersion:DATA_VERSION,revision:0,settings:defaults()});
export function validSettings(v){
 return shape(v,['theme','fretCount','orientation','dailyMinutes','silent'])&&
 ['dark','light','system'].includes(v.theme)&&[12,22,24].includes(v.fretCount)&&
 ['right','left'].includes(v.orientation)&&[5,10,15,20].includes(v.dailyMinutes)&&typeof v.silent==='boolean';
}
export const validState=s=>shape(s,['schemaVersion','revision','settings'])&&s.schemaVersion===DATA_VERSION&&Number.isSafeInteger(s.revision)&&s.revision>=0&&validSettings(s.settings);
export const validBackup=d=>shape(d,['settings'])&&validSettings(d.settings);
export const selectBackup=s=>({settings:{...s.settings}});
export function apply(state,action){
 if(!validState(state))throw Error('Unsupported or unreadable saved data.');
 let settings;
 if(action.type==='setting'){
   if(!Object.hasOwn(state.settings,action.key))throw Error('Unknown setting.');
   settings={...state.settings,[action.key]:action.value};
 }else if(action.type==='replace'){
   if(action.expectedRevision!==state.revision)throw Error('Settings changed since preview. Preview again.');
   settings={...action.settings};
 }else throw Error('Unknown action.');
 const next={schemaVersion:DATA_VERSION,revision:state.revision+1,settings};
 if(!validState(next))throw Error('Invalid settings.');
 return next;
}
