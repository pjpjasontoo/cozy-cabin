// Every sound here is synthesised, so nothing repeats on a short loop and nothing needs downloading.
import {FIRE,LAMP,rng,clamp,lerp} from './layout.js';
const TAU=Math.PI*2;
// Long bed of fire: a low breathing roar, a soft hiss, and thousands of tiny wood crackles that come in flurries.
export function fireBed(sr,secs,seed){const n=Math.floor(sr*secs),o=new Float32Array(n),r=rng(seed),X=Math.floor(sr*1.5);
  let b=0,b2=0,b3=0,h1=0,h2=0,lp=0;const lfo=(t,f,p)=>Math.sin(TAU*f*t+p);const p=[r()*6,r()*6,r()*6,r()*6];
  const a1=1-Math.exp(-TAU*95/sr),a2=1-Math.exp(-TAU*240/sr),a3=1-Math.exp(-TAU*30/sr),aH=1-Math.exp(-TAU*2300/sr),aL=1-Math.exp(-TAU*6500/sr);let fl=0,ft=0;
  for(let i=0;i<n;i++){const t=i/sr,w=r()*2-1;if(i%900===0)ft=r();fl+=(ft-fl)*.0009;
    b+=(w-b)*a1;b2+=(b-b2)*a2;b3+=(b2-b3)*a3;const roar=(b2-b3)*(1.5+1.7*fl+.35*lfo(t,.13,p[0])+.25*lfo(t,.31,p[1]));
    h1+=(w-h1)*aL;h2+=(h1-h2)*aH;const hiss=(h1-h2)*(.010+.012*Math.max(0,lfo(t,.071,p[2])*lfo(t,.19,p[3])));o[i]=roar*.34+hiss*1.2}
  // crackles
  let t=0;while(t<secs-.1){const act=.5+.5*Math.sin(TAU*t*.043+p[1])*Math.sin(TAU*t*.117+p[2]);const rate=lerp(3,11,act*act);t+=-Math.log(1-r())/rate;const burst=r()<.16?2+(r()*r()*11|0):1;let q=t;const near=r();
    for(let k=0;k<burst;k++){snap(o,sr,q,r,.045+.34*Math.pow(r(),3.5)*(k?.75:1),near);q+=.006+r()*r()*.07}}
  // knit the end back into the start so it loops without a seam
  const L=n-X,out=o.slice(0,L);for(let i=0;i<X;i++){const k=i/X;out[i]=o[i]*Math.sqrt(k)+o[L+i]*Math.sqrt(1-k)}return out}
// one small wood snap: a sharp tick, then a short woody ring
function snap(o,sr,at,r,amp,tone){const s=Math.floor(at*sr),f=lerp(900,4200,r()*r()*.6+tone*.4),f2=f*(1.5+r()*.8),dur=.0012+.0065*r()*r()+(amp>.12?.006:0),n=Math.floor(sr*dur*7);const ph=r()*6;let lp=0;const c=1-Math.exp(-TAU*Math.min(9000,f*2.2)/sr);
  for(let i=0;i<n&&s+i<o.length;i++){const t=i/sr,e=Math.exp(-t/dur)*Math.min(1,i/5);lp+=((r()*2-1)-lp)*c;o[s+i]+=amp*e*(lp*1.25+.45*Math.sin(TAU*f*t+ph)*Math.exp(-t/dur*.6)+.25*Math.sin(TAU*f2*t))}}
// a proper pop, as a pocket of sap goes
export function popSound(sr,r){const o=new Float32Array(Math.floor(sr*.42));const big=r();snap(o,sr,.002,r,.42,.3);const f=lerp(620,240,big),d=.012+.016*big;for(let i=0;i<sr*.14;i++){const t=i/sr;o[i+90]+=.40*Math.exp(-t/d)*Math.sin(TAU*f*t*(1-t*1.3))*Math.min(1,i/14)}let q=.02+r()*.03;const k=2+(r()*5|0);for(let i=0;i<k;i++){snap(o,sr,q,r,.05+.10*r(),r());q+=.012+r()*.07}return o}
export class Sound{
  constructor(){this.ready=false}
  async start(){const C=this.c=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});await C.resume();const sr=C.sampleRate;
    const mk=(d,ch=1)=>{const b=C.createBuffer(ch,d.length?d.length:1,sr);b.copyToChannel(d,0);return b};this.mk=mk;const r=this.r=rng(Date.now()&0xffffff);
    const out=this.out=C.createGain();out.gain.value=0;const cmp=C.createDynamicsCompressor();cmp.threshold.value=-15;cmp.ratio.value=3.5;cmp.attack.value=.002;cmp.release.value=.18;out.connect(cmp).connect(C.destination);out.gain.setTargetAtTime(.95,C.currentTime,1.2);
    // warm little room
    const ir=C.createBuffer(2,sr*.38,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const t=i/sr;l+=((r()*2-1)-l)*(.42*Math.exp(-t*7)+.03);d[i]=l*Math.exp(-t*13)*(t<.004?0:1)}}const rev=this.rev=C.createConvolver();rev.buffer=ir;const rg=this.rg=C.createGain();rg.gain.value=.16;rev.connect(rg).connect(out);
    const pan=(x,y,z,ref=1,roll=1)=>{const p=C.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=roll;p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z;return p};this.pan=pan;
    // --- the fire
    const fg=this.fg=C.createGain(),ff=this.ff=C.createBiquadFilter();ff.type='lowpass';ff.frequency.value=16000;fg.gain.value=1;ff.connect(fg);fg.connect(out);fg.connect(rev);
    for(const [dx,secs,seed,rate] of[[-.2,37.3,r()*1e6|0,1],[.22,46.9,r()*1e6|0,.96]]){const s=C.createBufferSource();s.buffer=mk(fireBed(sr,secs,seed));s.loop=true;s.playbackRate.value=rate;const g=C.createGain();g.gain.value=1.35;s.connect(g).connect(pan(FIRE.x+dx,FIRE.y,FIRE.z,1.25,.85)).connect(ff);s.start();await new Promise(q=>setTimeout(q))}
    this.pops=Array.from({length:9},()=>mk(popSound(sr,r)));this.nextPop=C.currentTime+2;
    // --- wind and the hush of falling snow
    const wn=n=>{const L=sr*n|0,X=sr|0,d=new Float32Array(L+X);let a=0,b=0;for(let i=0;i<d.length;i++){const w=r()*2-1;a+=(w-a)*.06;b=b*.998+w*.02;d[i]=a*.8+b*.8}const o=d.slice(0,L);for(let i=0;i<X;i++){const k=i/X;o[i]=d[i]*Math.sqrt(k)+d[L+i]*Math.sqrt(1-k)}return mk(o)};
    const wg=this.wg=C.createGain(),wf=this.wf=C.createBiquadFilter();wf.type='lowpass';wf.frequency.value=900;wg.gain.value=0;wf.connect(wg).connect(out);this.winds=[];
    for(const [x,z,s] of[[8,-4,17],[-7,5,23]]){const b=C.createBufferSource();b.buffer=wn(s);b.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.Q.value=.75;f.frequency.value=300;const g=C.createGain();g.gain.value=.5;const p=pan(x,2,z,8,.3);b.connect(f).connect(g).connect(p).connect(wf);b.start();this.winds.push({f,g,ph:r()*9})}
    this.noise=wn(3);const white=new Float32Array(sr);for(let i=0;i<sr;i++)white[i]=r()*2-1;this.white=mk(white);
    // --- the dog, breathing
    const dg=this.dg=C.createGain();dg.gain.value=0;const df=C.createBiquadFilter();df.type='bandpass';df.frequency.value=520;df.Q.value=.6;this.df=df;const db=C.createBufferSource();db.buffer=this.white;db.loop=true;const dp=this.dp=pan(0,.2,-.6,.5,1.6);db.connect(df).connect(dg).connect(dp).connect(out);db.start();this.ready=true}
  burst(buf,{at=[0,0,0],dur=.1,f=1000,q=.7,g=.3,type='bandpass',delay=0,f2=0,att=.004,send=.3}={}){if(!this.ready)return;const C=this.c,t=C.currentTime+delay,s=C.createBufferSource();s.buffer=buf;const fl=C.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);fl.Q.value=q;const e=C.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+att);e.gain.exponentialRampToValueAtTime(.0004,t+dur);const p=this.pan(...at,.8,1.2);s.connect(fl).connect(e).connect(p);p.connect(this.out);if(send){const k=C.createGain();k.gain.value=send;p.connect(k).connect(this.rev)}s.start(t,Math.random()*.7,dur+.05)}
  step(x,z,wood){if(!this.ready)return;const R=Math.random;if(wood){this.burst(this.noise,{at:[x,.05,z],dur:.11,f:150+R()*50,q:1.6,g:.75,send:.5});this.burst(this.white,{at:[x,.05,z],dur:.03,f:900+R()*500,q:.9,g:.028,send:.5})}
    else for(let i=0;i<8;i++)this.burst(this.white,{at:[x,-.2,z],dur:.035+R()*.05,f:1100+R()*2200,q:1.1,g:.035+.05*R(),delay:i*.017+R()*.012,send:0})}
  paw(x,z,wood){if(wood)this.burst(this.white,{at:[x,.02,z],dur:.022,f:2100+Math.random()*900,q:1.8,g:.035,send:.4});else this.burst(this.white,{at:[x,-.2,z],dur:.06,f:1500+Math.random()*800,q:.9,g:.035,send:0})}
  click(on){this.burst(this.white,{at:[LAMP.x,LAMP.y-.2,LAMP.z],dur:.014,f:on?2900:2200,q:2.5,g:.32});this.burst(this.white,{at:[LAMP.x,LAMP.y-.2,LAMP.z],dur:.012,f:on?1700:1300,q:3,g:.2,delay:.022})}
  door(open){const at=[.1,1,2.3];if(open){this.burst(this.white,{at,dur:.025,f:1500,q:2,g:.28});for(let i=0;i<5;i++)this.burst(this.noise,{at,dur:.17,f:360+i*34,f2:410+i*40,q:16,g:.55,delay:.14+i*.15+Math.random()*.03,att:.05,send:.5})}else{this.burst(this.noise,{at,dur:.2,f:115,q:1.2,g:1.5,send:.8});this.burst(this.white,{at,dur:.03,f:1300,q:2,g:.22,delay:.035})}}
  sigh(x,z){this.burst(this.white,{at:[x,.12,z],dur:1.25,f:700,f2:330,q:.8,g:.10,att:.22,send:.2})}
  flop(x,z){this.burst(this.noise,{at:[x,.05,z],dur:.3,f:120,q:1,g:.8,delay:2.0,att:.03,send:.6})}
  rustle(){for(let i=0;i<7;i++)this.burst(this.white,{at:[-1.9,.7,1.4],dur:.16+Math.random()*.15,f:900+Math.random()*1100,q:.6,g:.035,delay:i*.09,att:.05,send:.2})}
  tick(time,head,fwd,up,indoor,doorOpen,dog,onPop){if(!this.ready)return;const C=this.c,t=C.currentTime,l=C.listener,k=.03;
    if(l.positionX){l.positionX.setTargetAtTime(head.x,t,k);l.positionY.setTargetAtTime(head.y,t,k);l.positionZ.setTargetAtTime(head.z,t,k);l.forwardX.setTargetAtTime(fwd.x,t,k);l.forwardY.setTargetAtTime(fwd.y,t,k);l.forwardZ.setTargetAtTime(fwd.z,t,k);l.upX.setTargetAtTime(up.x,t,k);l.upY.setTargetAtTime(up.y,t,k);l.upZ.setTargetAtTime(up.z,t,k)}else{l.setPosition(head.x,head.y,head.z);l.setOrientation(fwd.x,fwd.y,fwd.z,up.x,up.y,up.z)}
    const thru=Math.max(indoor,doorOpen*.75);this.ff.frequency.setTargetAtTime(lerp(420,17000,thru*thru),t,.15);this.fg.gain.setTargetAtTime(lerp(.55,1.05,thru),t,.15);this.rg.gain.setTargetAtTime(lerp(.03,.17,indoor),t,.2);
    const o=Math.max(1-indoor,doorOpen*.45);this.wf.frequency.setTargetAtTime(lerp(260,2200,o),t,.2);this.wg.gain.setTargetAtTime(lerp(.42,.85,o),t,.2);
    for(const w of this.winds){const g=.5+.5*Math.sin(time*.11+w.ph)*Math.sin(time*.047+w.ph*2);w.f.frequency.setTargetAtTime(210+330*g,t,.5);w.g.gain.setTargetAtTime(.25+.8*g,t,.5)}
    if(dog){this.dp.positionX.setTargetAtTime(dog.pos.x,t,.05);this.dp.positionZ.setTargetAtTime(dog.pos.z,t,.05);const b=dog.breath||0;this.dg.gain.setTargetAtTime(dog.lie>.9?.009+.021*Math.max(0,b)+.012*Math.max(0,-b):0,t,.09);this.df.frequency.setTargetAtTime(b>0?640:430,t,.12)}
    if(t>this.nextPop){this.nextPop=t+2.2+Math.pow(Math.random(),1.6)*9;const s=C.createBufferSource();s.buffer=this.pops[Math.random()*9|0];s.playbackRate.value=.85+Math.random()*.35;const g=C.createGain();const a=g.gain.value=.22+.45*Math.random()**2;s.connect(g).connect(this.pan(FIRE.x+(Math.random()-.5)*.3,.35,FIRE.z,1.25,.85)).connect(this.ff);s.start();onPop?.(a)}}
}
