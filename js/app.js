import {connectStudy} from './curriculum/study-controller.js';
import {connectCurriculum} from './curriculum/controller.js';
import {connectPlayer} from './lessons/player.js';
import {connectSession} from './session/player.js';
import {connectGames} from './games/player.js';
import {allBests,saveBests} from './games/best.js';
import {saveGameReward,syncBests,saveStep} from './rewards/store.js';
import {connectRun} from './rewards/run.js';
import {connectCards} from './cards/player.js';
import {connectGuitar} from './guitar/player.js';
import {guitarSkills} from './guitar/session.js';
import {connectPlay} from './play/page.js';
import {sound,pressKind} from './sound.js';
import {ITEMS} from './curriculum/catalog.js';
import {earUnlocked} from './curriculum/availability.js';
import {connectListening} from './release/listening.js';
import { connectEar } from './release/ear.js';
import { connectWidgets } from './release/widgets.js';
import { connectRelease } from './release/controller.js';
import { APP } from './config.js';
import { STANDARD_TUNING } from './theory/index.js';
import { connectShapes } from './workspace/shape-controller.js';
import { connectReference } from './workspace/reference-controller.js';
import { connectGuide } from './workspace/guide.js';
import { connectExplorer } from './explorer/controller.js';
import { connectToolbox } from './toolbox/controller.js';
import { connectEngagement } from './engagement/controller.js';
import { connectLearning } from './learning/controller.js';
import { connectPractice } from './practice/controller.js';
import { openDatabase,readState,readRecovery,commit } from './storage.js';
import { validBackup,selectBackup,DATA_VERSION,defaults } from './model.js';
import { connectViewer } from './viewer.js';
import { connectRouter } from './router.js';
import { fillIcons,addIcon } from './ui.js';
import { createBackup,previewBackup } from '../vendor/dashboard-core-1.0.0/js/index.js';
const $=id=>document.getElementById(id),status=s=>{$('status').textContent=s;$('status').dataset.quiet=String(['Saved locally','Local · ready','Saving…','Opening storage…'].includes(s));};
const inputs=[...document.querySelectorAll('[data-setting]')];
let db=null,state=null,busy=false,preview=null,sequence=0,reloadPending=false,channel=null;
$('version').textContent='Overtone v'+APP.version+' · Theory studio';
fillIcons();

document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();$('main').focus();});
const viewer=connectViewer(),ear=connectEar(),widgets=connectWidgets(viewer);
const release=connectRelease({onAccount:()=>widgets.clear(),onRestore:()=>{widgets.clear();try{channel?.postMessage('full-restored');}catch{}location.reload();}});
const explorer=connectExplorer($('explorer'));
const shapes=connectShapes();
let workspace='fretboard',reference;
function openWorkspace(options={}){
 const tab=options.tab||'fretboard';if(!['fretboard','shapes','reference'].includes(tab))return;
 workspace=tab;explorer.stopAudio();
 for(const panel of document.querySelectorAll('[data-workspace-panel]'))panel.hidden=panel.dataset.workspacePanel!==tab;
 for(const b of document.querySelectorAll('[data-workspace]'))b.setAttribute('aria-pressed',String(b.dataset.workspace===tab));
 if(tab==='fretboard'){if(options.mode)explorer.open(options);else explorer.refresh();}
 else if(tab==='shapes'){if(options.type)shapes.open(options);else shapes.refresh();}
 else reference?.open(options);
 if(location.hash!=='#explore')location.hash='#explore';
}
reference=connectReference({openPattern:options=>openWorkspace({...options,tab:'fretboard'})});
for(const b of document.querySelectorAll('[data-workspace]'))b.addEventListener('click',()=>openWorkspace({tab:b.dataset.workspace}));
let learning,engagement,toolbox,study,trainTab='exercises',currentRoute='home',practiceState={screen:'setup',active:false,busy:false};
const changed=()=>{course.refresh();study?.refresh();engagement?.activityChanged();widgets.refresh();};
// One run at a time: every activity shares this XP counter and finish screen.
const run=connectRun({
 complete:async step=>{if(!db)return {gain:0};const r=await saveStep(db,step,course.stepIds());changed();return r;},
 next:prefer=>course.next(prefer)
});
const gameReward=async reward=>{if(!db)return 0;const {gain}=await saveGameReward(db,reward);if(gain){engagement?.activityChanged();widgets.refresh();}return gain;};
const player=connectPlayer({run,onCommit:()=>{engagement?.activityChanged();widgets.refresh();},onClose:()=>{course.refresh();study?.refresh();}});
const session=connectSession({run,openFretboard:(id,options)=>player.open(id,options),onCommit:()=>{course.refresh();study?.refresh();engagement?.activityChanged();widgets.refresh();}});
// Game XP and bests go through the saved ledger, so full backups carry both.
async function keepBests(){if(!db)return;try{const r=await syncBests(db,allBests());saveBests(r.bests);}catch{}}
const learnedSpots=()=>Object.entries(course.state()?.items||{}).filter(([id,p])=>ITEMS[id]?.kind==='fret'&&p.stage>=3).map(([id])=>({string:ITEMS[id].string,fret:ITEMS[id].fret}));
const games=connectGames({run,learned:learnedSpots,onBests:()=>keepBests(),onReward:gameReward});
const cards=connectCards({run,onCommit:changed,onReward:gameReward});
// Chords learned on the Path wait in Guitar time until there is a guitar to hand.
const guitar=connectGuitar({run,skills:()=>guitarSkills(course.state()),onReward:gameReward,onBests:()=>keepBests(),openGame:()=>games.open('name',true)});
const listening=connectListening({run,onReward:gameReward,onCommit:changed,openSilent:()=>games.open('name',true)});
$('path-ear').addEventListener('click',()=>listening.open());
const play=connectPlay({openListening:()=>listening.open(),openGuitar:()=>guitar.open(),openCards:group=>cards.open(group),openGame:id=>games.open(id)});
const course=connectCurriculum({startSession:()=>session.start(),openLesson:id=>session.openLesson(id),openCards:group=>cards.open(group),openGame:(id,now)=>games.open(id,now),openPlay:()=>guitar.open({ask:true}),onState:state=>{play.render(state);const unlocked=earUnlocked(state);document.querySelector('[data-train-tab="listening"]').hidden=!unlocked;if(!unlocked&&trainTab==='listening'){trainTab='exercises';paintTrain();}}});
study=connectStudy({onCommit:()=>{course.refresh();engagement?.activityChanged();widgets.refresh();}});
function paintTrain(){
 const focused=practiceState.screen==='session'||practiceState.screen==='results',view=focused?'exercises':trainTab;
 document.querySelector('[data-page="train"]').dataset.practiceView=view;
 $('train-tabs').hidden=focused;
 $('train-active').hidden=focused||!practiceState.active||view==='exercises';
 for(const panel of document.querySelectorAll('[data-train-panel]'))panel.hidden=panel.dataset.trainPanel!==view;
 for(const b of document.querySelectorAll('[data-train-tab]'))b.setAttribute('aria-pressed',String(b.dataset.trainTab===trainTab));
 const legacy=$('study-legacy-cards').open;$('study-deck-area').hidden=legacy;
 learning?.setVisible(currentRoute==='train'&&view==='flashcards'&&legacy);
 study?.setVisible(currentRoute==='train'&&(view==='games'||view==='flashcards'&&!legacy)?view:'');
 ear.route(currentRoute==='train'&&view==='listening'?'train':'home');
}
function openTraining(tab='exercises'){
 if(!['exercises','games','flashcards','library','listening'].includes(tab)||tab==='listening'&&!earUnlocked(course.state()))return;
 if(practiceState.screen!=='setup'&&!practice.showSetup())return;trainTab=tab;paintTrain();if(location.hash!=='#train')location.hash='#train';
}
$('study-legacy-cards').addEventListener('toggle',paintTrain);
for(const b of document.querySelectorAll('[data-train-tab]'))b.addEventListener('click',()=>openTraining(b.dataset.trainTab));
for(const b of document.querySelectorAll('[data-practice-link]'))b.addEventListener('click',()=>{openTraining(b.dataset.practiceLink);if(b.dataset.practiceLink==='flashcards')$('study-legacy-cards').open=true;});
$('train-manage').addEventListener('click',()=>{openTraining('exercises');$('pr-resume').focus();});
$('home-date').textContent=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
const practice=connectPractice($('practice'),document.querySelector('[data-page="progress"]'),{onCommit:()=>{learning?.practiceChanged();engagement?.activityChanged();toolbox?.practiceChanged();widgets.refresh();},onScreen:info=>{practiceState=info;toolbox?.setPracticeState(info);ear.setPracticeActive(info.active);paintTrain();}});
const applyPractice=rec=>{practice.recommend(rec);openTraining('exercises');};
const guide=connectGuide({openWorkspace,applyPractice});
engagement=connectEngagement({applyPractice,onTotals:snapshot=>run.setTotals(snapshot)});
learning=connectLearning({applyPractice,onCommit:()=>{engagement.activityChanged();widgets.refresh();},onData:(cards,meta)=>{toolbox?.setCards(cards);guide.setLearning(meta);widgets.refresh();}});
toolbox=connectToolbox({practice,openExercise:()=>openTraining('exercises'),reviewCollection:(id,name,keys)=>{const ok=learning.useCollection(id,name,keys);if(ok){openTraining('flashcards');$('study-legacy-cards').open=true;}return ok;},onCollections:items=>learning.syncCollections(items)});
connectRouter({onRoute:(route,previous)=>{if(previous){player.close();session.close();games.close();cards.close();guitar.close();listening.close();run.close();}if(previous==='settings'){clearPreview();release.leave();}else if(previous)$('settings-back').href='#'+previous;currentRoute=route;if(route==='play')course.refresh();course.route(route);if(route==='explore'){if(workspace==='fretboard')explorer.refresh();else if(workspace==='shapes')shapes.refresh();}explorer.stopAudio();practice.route(route);learning.route(route);engagement.route(route);toolbox.route(route);paintTrain();$('section-name').textContent=({home:'Today',learn:'Path',explore:'Fretboard',play:'Play',train:'Extra tools',progress:'Progress',settings:'Settings'})[route];if(previous){window.scrollTo(0,0);const heading=document.querySelector('[data-page="'+route+'"] h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}}});
function paint(){
 const s=state?.settings||defaults();document.documentElement.dataset.theme=s.theme;
 const light=s.theme==='light'||s.theme==='system'&&matchMedia('(prefers-color-scheme: light)').matches;
 document.querySelector('meta[name="theme-color"]').content=light?'#F3F4EF':'#151719';
 for(const input of inputs){input.disabled=!state||busy;if(input.dataset.setting==='silent')input.checked=!s.silent;else if(input.type==='checkbox')input.checked=s[input.dataset.setting];else input.value=String(s[input.dataset.setting]);}
 for(const id of ['export','import','recovery'])$(id).disabled=!state||busy;
 $('guitar-config').textContent=state?s.fretCount+' frets · '+(s.orientation==='right'?'Right-handed':'Left-handed')+' · Standard tuning ('+STANDARD_TUNING.join(' ')+')':'Settings unavailable · Standard tuning preview';
 player.setGuitar(s);session.setGuitar(s);games.setGuitar(s);cards.setGuitar(s);guitar.setGuitar(s);study.setGuitar(s);paintSound(!!state&&!s.silent);ear.setSilent(!state||s.silent);listening.setSilent(!state||s.silent);explorer.setSilent(!state||s.silent);explorer.setGuitar(s);shapes.setGuitar(s);practice.setGuitar(s);engagement.setGuitar(s);engagement.setGoal(s.dailyMinutes);
}
async function load(){
 if(!db)return;if(busy){reloadPending=true;return;}
 const n=++sequence;
 try{const current=await readState(db);if(n!==sequence)return;state=current;paint();status(current.revision?'Saved locally':'Local · ready');}
 catch(e){if(n!==sequence)return;state=null;paint();status(e.message);}
}
async function edit(action){
 if(!db||!state||busy)return false;busy=true;++sequence;paint();status('Saving…');
 try{state=await commit(db,action);status('Saved locally');widgets.refresh();try{channel?.postMessage('committed');}catch{}return true;}
 catch(e){status(e.message||'Save failed. Previous settings kept.');$('backup-status').textContent=e.message;return false;}
 finally{busy=false;paint();if(reloadPending){reloadPending=false;load();}}
}
for(const button of document.querySelectorAll('button[data-settings]'))button.addEventListener('click',()=>{location.hash='#settings';});
function paintSound(on){
 sound.setOn(on);
 for(const b of document.querySelectorAll('[data-sound]')){b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Sound on':'Sound off');b.disabled=!state||busy;if(b.dataset.on!==String(on)){b.dataset.on=String(on);b.replaceChildren();addIcon(b,on?'volume':'mute');}}
}
for(const b of document.querySelectorAll('[data-sound]'))b.addEventListener('click',async()=>{const silent=!state?.settings.silent;if(await edit({type:'setting',key:'silent',value:silent})&&!silent){sound.unlock();setTimeout(()=>sound.right(),60);}});
for(const type of ['pointerdown','click','keydown'])document.addEventListener(type,()=>sound.unlock(),true);
document.addEventListener('click',e=>{if(e.isTrusted)sound.press(pressKind(e.target));},true);
// Sound was off by default before v1.9. Turn it on once; after that the saved choice always stands.
const SOUND_KEY='myspace.app.overtone.sound-on.v1';
async function introduceSound(){try{if(localStorage.getItem(SOUND_KEY))return;if(!state)return;if(!state.settings.silent||await edit({type:'setting',key:'silent',value:false}))localStorage.setItem(SOUND_KEY,'1');}catch{}}
for(const input of inputs)input.addEventListener('change',async()=>{const key=input.dataset.setting,value=key==='silent'?!input.checked:input.type==='checkbox'?input.checked:['fretCount','dailyMinutes'].includes(key)?Number(input.value):input.value;await edit({type:'setting',key,value});});
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',paint);
function clearPreview(){preview=null;$('preview').hidden=true;}
async function showPreview(settings){const current=await readState(db);preview={settings,revision:current.revision};$('preview-text').textContent='Restore '+settings.theme+' theme, '+settings.fretCount+' frets and '+settings.dailyMinutes+'-minute daily goal? Current settings will be retained as a recovery copy.';$('preview').hidden=false;}
$('export').addEventListener('click',async()=>{try{const current=await readState(db);const raw=createBackup({appId:APP.id,schemaVersion:DATA_VERSION,data:current,select:selectBackup,validate:validBackup});const a=document.createElement('a'),url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.href=url;a.download='overtone-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);$('backup-status').textContent='Export requested. Keep your backup private.';}catch(e){$('backup-status').textContent=e.message;}});
$('import').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',async()=>{const file=$('file').files[0];$('file').value='';clearPreview();if(!file)return;try{if(file.size>2*1024*1024)throw Error('Backup is too large.');const result=previewBackup(await file.text(),{appId:APP.id,schemaVersion:DATA_VERSION,validate:validBackup});if(!result.ok)throw Error('Backup rejected: '+result.reason);await showPreview(result.value.settings);$('backup-status').textContent='';}catch(e){$('backup-status').textContent=e.message;}});
$('recovery').addEventListener('click',async()=>{clearPreview();try{const r=await readRecovery(db);if(!r)throw Error('No earlier restore copy exists yet.');await showPreview(r.settings);$('backup-status').textContent='';}catch(e){$('backup-status').textContent=e.message;}});
$('confirm').addEventListener('click',async()=>{if(!preview||busy)return;const p=preview;$('confirm').disabled=true;const ok=await edit({type:'replace',settings:p.settings,expectedRevision:p.revision});$('confirm').disabled=false;clearPreview();$('backup-status').textContent=ok?'Settings restored. Previous settings retained.':'Restore refused. Preview again; no changes committed.';});
$('cancel').addEventListener('click',clearPreview);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});window.addEventListener('focus',load);
paint();
try{db=await openDatabase();practice.setDb(db);learning.setDb(db);engagement.setDb(db);toolbox.setDb(db);course.setDb(db);player.setDb(db);session.setDb(db);cards.setDb(db);study.setDb(db);ear.setDb(db);listening.setDb(db);widgets.setDb(db);release.setDb(db);keepBests();if('BroadcastChannel' in window){channel=new BroadcastChannel('myspace-app-'+APP.id);channel.onmessage=e=>{if(e.data==='full-restored'){location.reload();return;}load();widgets.refresh();};}await load();await introduceSound();}
catch(e){status(e.message);practice.setDb(db);learning.setDb(db);engagement.setDb(db);toolbox.setDb(db);course.setDb(db);player.setDb(db);session.setDb(db);cards.setDb(db);study.setDb(db);ear.setDb(db);listening.setDb(db);widgets.setDb(db);release.setDb(db);paint();}
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{$('offline').textContent='Offline shell ready · Data stays on this device';}).catch(()=>{$('offline').textContent='Offline installation unavailable. Use HTTPS or localhost.';});
}else $('offline').textContent='Offline installation unavailable in this browser.';
