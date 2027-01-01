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
export function createSound(scope=globalThis){
 let on=false,ctx=null,master=null;const cache=new Map(),Context=()=>scope.AudioContext||scope.webkitAudioContext;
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
 const ready=()=>on&&ctx&&ctx.state==='running';
 function pluck(midi,delay=0,level=.5){
  let entry=cache.get(midi);
  if(!entry){const {samples,speed}=pluckSamples(midi,ctx.sampleRate),buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.getChannelData(0).set(samples);entry={buffer,speed};cache.set(midi,entry);}
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=entry.buffer;source.playbackRate.value=entry.speed;gain.gain.value=level;
  source.connect(gain);gain.connect(master);source.start(ctx.currentTime+delay);source.onended=()=>{source.disconnect();gain.disconnect();};
 }
 const play=fn=>{if(!ready())return false;try{fn();return true;}catch{return false;}};
 const run=(notes,gap,level)=>notes.forEach((n,i)=>pluck(n,i*gap,level));
 return {
  unlock,setOn(v){on=!!v;if(!on&&ctx?.state==='running')ctx.suspend?.()?.catch?.(()=>{});},isOn:()=>on,
  // One correct tap among several still to find.
  note:midi=>play(()=>pluck(midi)),
  // A finished answer: the note, its fifth and its octave. Without a note, a run of right answers climbs.
  right:({midi=null,combo=1}={})=>play(()=>{const n=midi??CLIMB[Math.min(Math.max(combo,1),CLIMB.length)-1];run([n,n+7,n+12],.07,.42);}),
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
