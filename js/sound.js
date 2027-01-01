// Answer sounds, synthesised on the device: no audio files and nothing to download.
// Right answers play the real pitch of the note on the neck, so the ear learns alongside the eye.
const OPEN={1:64,2:59,3:55,4:50,5:45,6:40},CLIMB=[60,62,64,67,69,72,74,76];
export const midiAt=(string,fret)=>OPEN[string]+Number(fret);
export const hertz=midi=>440*2**((midi-69)/12);
// A plucked string (Karplus-Strong): a noise burst circulating in a delay line one period long.
export function pluckSamples(midi,rate,seconds=1.1){
 const period=Math.max(2,Math.round(rate/hertz(midi)-.5)),out=new Float32Array(Math.floor(rate*seconds)),line=new Float32Array(period);
 let seed=midi*7919+1,last=0;
 for(let i=0;i<period;i++){seed=(seed*16807)%2147483647;const v=seed/1073741823.5-1;last=last*.45+v*.55;line[i]=last;}
 for(let i=0,at=0;i<out.length;i++){const next=(at+1)%period;out[i]=line[at];line[at]=(line[at]+line[next])*.5*.9965;at=next;}
 const fade=Math.floor(rate*.12);for(let i=0;i<fade;i++)out[out.length-1-i]*=i/fade;
 // Playing at this speed corrects the rounding of the delay line, so the note is in tune.
 return {samples:out,speed:hertz(midi)*(period+.5)/rate};
}
// Button presses: a low body and a brief bright edge, like a well-made switch. Short enough never to blur together.
const PRESS={main:{from:330,to:150,body:.075,edge:.5,level:.8},tap:{from:620,to:340,body:.032,edge:.4,level:.5},flip:{from:240,to:430,body:.07,edge:.7,level:.5}};
export function pressSamples(kind,rate){
 const p=PRESS[kind],out=new Float32Array(Math.floor(rate*p.body*2));let seed=4711,phase=0,low=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate,glide=Math.min(1,t/p.body);phase+=2*Math.PI*(p.from+(p.to-p.from)*glide)/rate;
  seed=(seed*16807)%2147483647;low=low*.6+(seed/1073741823.5-1)*.4;
  // A flip has a soft brush of air; a press has a crisp 3 ms edge.
  const air=kind==='flip'?Math.sin(Math.PI*Math.min(1,t/(p.body*1.4)))*.45:Math.exp(-t/.003);
  const start=Math.min(1,t/.0008),end=Math.min(1,(out.length-1-i)/(rate*.006));
  out[i]=(Math.sin(phase)*Math.exp(-t/(p.body*.33))*(1-p.edge*.4)+low*air*p.edge)*start*end*p.level;
 }
 return out;
}
// Which press sound a tapped control makes, or null where an answer already has its own sound.
export function pressKind(target){
 const c=target?.closest?.('button,a[href],summary,select,input[type=checkbox],#cards-flip');
 if(!c||c.disabled||c.getAttribute('aria-disabled')==='true')return null;
 if(c.matches('#cards-flip'))return c.dataset.flipped==='true'?null:'flip';
 if(c.matches('#cards-turn'))return 'flip';
 if(c.matches('.neck-cell,[data-sound],#cards-got,#cards-missed,#session-help,#pr-submit,#ear-play,#ex-play-note')||c.matches('.session-choice')&&!c.closest('.game-options'))return null;
 return c.matches('.ms-button--primary,.play-deck,.today-step,.path-lesson')?'main':'tap';
}
export function createSound(scope=globalThis){
 let on=false,ctx=null,master=null;const preview=new Set(),backing=new Set(),cache=new Map(),Context=()=>scope.AudioContext||scope.webkitAudioContext;
 // Browsers only start audio from a tap, so this runs on every tap until audio is going.
 function unlock(){
  if(!on||!Context())return;
  try{
   if(!ctx){
    // "Ambient" respects the iPhone mute switch and plays alongside music or podcasts.
    try{if(scope.navigator?.audioSession)scope.navigator.audioSession.type='ambient';}catch{}
    ctx=new(Context())();master=ctx.createGain();master.gain.value=.55;master.connect(ctx.destination);
   }
   if(ctx.state!=='running')ctx.resume()?.catch?.(()=>{});
  }catch{ctx=null;}
 }
 function strike(kind){
  const key='press:'+kind;let buffer=cache.get(key);
  if(!buffer){const s=pressSamples(kind,ctx.sampleRate);buffer=ctx.createBuffer(1,s.length,ctx.sampleRate);buffer.getChannelData(0).set(s);cache.set(key,buffer);}
  const source=ctx.createBufferSource();source.buffer=buffer;source.connect(master);source.start();source.onended=()=>source.disconnect();
 }
 const ready=()=>on&&ctx&&ctx.state==='running';
 function pluck(midi,delay=0,level=.5,voices=null){
  let entry=cache.get(midi);
  if(!entry){const {samples,speed}=pluckSamples(midi,ctx.sampleRate),buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.getChannelData(0).set(samples);entry={buffer,speed};cache.set(midi,entry);}
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=entry.buffer;source.playbackRate.value=entry.speed;gain.gain.value=level;
  source.connect(gain);gain.connect(master);if(voices)voices.add(source);source.start(ctx.currentTime+delay);source.onended=()=>{voices?.delete(source);source.disconnect();gain.disconnect();};
 }
 const play=fn=>{if(!ready())return false;try{fn();return true;}catch{return false;}};
 const run=(notes,gap,level)=>notes.forEach((n,i)=>pluck(n,i*gap,level));
 function stopVoices(voices){for(const o of voices)try{o.stop();}catch{}voices.clear();}
 const stopBacking=()=>stopVoices(backing),stopPreview=()=>stopVoices(preview);
 // Original training beat: soft kick on 1/3, brighter pulse on 2/4, A2 pedal
 // on 1/3 (a run can name its own pedal note). No downloaded track or motif; use the existing audio clock/mute.
 function backingVoice(t,from,to,duration,level,type='sine'){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;
  o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+duration*.75);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g);g.connect(master);backing.add(o);o.onended=()=>{backing.delete(o);o.disconnect();g.disconnect();};o.start(t);o.stop(t+duration+.015);
 }

 return {
  unlock,setOn(v){on=!!v;if(!on){stopBacking();stopPreview();if(ctx?.state==='running')ctx.suspend?.()?.catch?.(()=>{});}},isOn:()=>on,
  // The very first tap also starts audio, so its sound waits a moment for that.
  press(kind){
   if(!kind||!on||!ctx)return false;if(ready())return play(()=>strike(kind));
   const asked=Date.now();ctx.resume?.()?.then?.(()=>{if(Date.now()-asked<250)play(()=>strike(kind));}).catch?.(()=>{});return false;
  },
  // One correct tap among several still to find.
  note:midi=>play(()=>pluck(midi)),
  // A finished answer: the note, its fifth and its octave. Without a note, a run of right answers climbs.
  right:({midi=null,combo=1}={})=>play(()=>{const n=midi??CLIMB[Math.min(Math.max(combo,1),CLIMB.length)-1];run([n,n+7,n+12],.07,.42);}),
  // All the strings of an open chord, quieter so six together stay clean.
  strum:midis=>play(()=>run(midis,.035,.24)),
  // A tuning note, struck three times so there is time to turn the peg.
  tone:midi=>play(()=>{stopPreview();[0,1.3,2.6].forEach(t=>pluck(midi,t,.6,preview));}),
  tick:(accent,delay=0)=>play(()=>{const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=accent?1560:1040;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(accent?.5:.3,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.05);o.connect(g);g.connect(master);backing.add(o);o.onended=()=>{backing.delete(o);o.disconnect();g.disconnect();};o.start(t);o.stop(t+.06);}),
  backingBeat:(beat,delay=0,pedal=45)=>play(()=>{
   const t=ctx.currentTime+delay;if(beat%2===0){backingVoice(t,110,48,.15,.42);backingVoice(t,hertz(pedal),hertz(pedal),.55,.18,'triangle');}else backingVoice(t,920,420,.08,.16,'triangle');
  }),
  stopBacking,stopPreview,
  preview:(midis,separate)=>play(()=>{stopPreview();midis.forEach((n,i)=>pluck(n,i*(separate ? .38 : .035),separate ? .48 : .24,preview));}),
  chord:midis=>play(()=>run([...new Set(midis)].sort((a,b)=>a-b),.045,.38)),
  wrong:()=>play(()=>{
   const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(165,t);o.frequency.exponentialRampToValueAtTime(98,t+.16);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g);g.connect(master);o.start(t);o.stop(t+.22);o.onended=()=>{o.disconnect();g.disconnect();};
  }),
  done:()=>play(()=>run([48,55,60,64,67],.07,.36)),
  level:()=>play(()=>run([48,55,60,64,67,72,76],.08,.36))
 };
}
export const sound=createSound();
