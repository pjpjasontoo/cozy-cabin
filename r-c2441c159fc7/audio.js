// The fire is a real fireplace, recorded by PagDev and released as CC0. Everything else is synthesised, as is a stand-in fire if the recording can't load.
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
  constructor(){this.ready=false;this.vol={fire:1,storm:1,house:1,dog:1};this.mul=1;this.calm=0;this.lvl=.55;this.near=1;for(const k of['paw','sigh','chew','flop','shake','leap','land','thump','groan','dream']){const f=this[k];this[k]=(...a)=>{this.mul=this.vol.dog;f.apply(this,a);this.mul=1}}}
  // a real fireplace: loop it from two places in the hearth, and pick out its own snaps and flurries for new logs
  async recorded(pan){const C=this.c,sr=C.sampleRate,src=await C.decodeAudioData(this.rec.slice(0)),n=src.length,x=new Float32Array(n);for(let c=0;c<src.numberOfChannels;c++){const d=src.getChannelData(c);for(let i=0;i<n;i++)x[i]+=d[i]/src.numberOfChannels}
    let e=0;for(const v of x)e+=v*v;const g0=Math.min(6,.06/Math.sqrt(e/n));for(let i=0;i<n;i++)x[i]*=g0;
    const X=Math.min(sr*2|0,n/4|0),L=n-X,lp=new Float32Array(L);for(let i=0;i<L;i++)lp[i]=x[i];for(let i=0;i<X;i++){const k=i/X;lp[i]=x[i]*Math.sqrt(k)+x[L+i]*Math.sqrt(1-k)}const b=this.mk(lp);
    // less rumble, more of the crackle
    const lo=C.createBiquadFilter(),hi=C.createBiquadFilter();lo.type='lowshelf';lo.frequency.value=170;lo.gain.value=-7;hi.type='highshelf';hi.frequency.value=1800;hi.gain.value=5;lo.connect(hi).connect(this.ff);
    for(const [dx,rate,off,g] of[[-.2,1,0,1],[.22,.93,.47,.8]]){const s=C.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rate;const q=C.createGain();q.gain.value=g;s.connect(q).connect(pan(FIRE.x+dx,FIRE.y,FIRE.z,1.25,.85)).connect(lo);s.start(0,off*L/sr)}
    // loudest moments
    const w=sr*.01|0,en=[];let p=0;for(let i=0;i+w<L;i+=w){let m=0;for(let k=i+1;k<i+w;k++){const d=Math.abs(x[k]-x[k-1]);if(d>m)m=d}en.push(m)}const cut=(at,len,fade)=>{const s=Math.max(0,at*w-(sr*.004|0)),m=Math.min(L-s,len*sr|0),o=x.slice(s,s+m),f=fade*sr|0;for(let i=0;i<f;i++)o[m-1-i]*=i/f;for(let i=0;i<sr*.003;i++)o[i]*=i/(sr*.003);return this.mk(o)};
    const ix=en.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]),pk=[];for(const [,i] of ix){if(pk.every(q=>Math.abs(q-i)>30))pk.push(i);if(pk.length>=10)break}this.pops=pk.map(i=>cut(i,.35,.22));
    const win=350,sc=[];for(let i=0;i+win<en.length;i+=25){let s=0;for(let k=i;k<i+win;k++)s+=Math.min(en[k],.25);sc.push([s,i])}sc.sort((a,b)=>b[0]-a[0]);this.flurries=[];for(const [,i] of sc){if(this.flurries.every(f=>Math.abs(f.i-i)>win))this.flurries.push({i,b:cut(i,3.5,2)});if(this.flurries.length>=3)break}}
  // a log lands: a thud, then it catches
  addLog(){if(!this.ready)return;const at=[FIRE.x,.4,FIRE.z],C=this.c;this.burst(this.noise,{at,dur:.16,f:170,q:1.1,g:1.3,send:.6});this.burst(this.noise,{at,dur:.09,f:420,q:1.4,g:.6,delay:.03,send:.5});this.burst(this.white,{at,dur:.05,f:900,q:1,g:.12,delay:.09});this.burst(this.white,{at,dur:1.6,f:2600,f2:900,q:.4,g:.05,att:.05,delay:.05});
    const play=(b,d,g,r)=>{const s=C.createBufferSource();s.buffer=b;s.playbackRate.value=r;const q=C.createGain();q.gain.value=g;s.connect(q).connect(this.pan(FIRE.x+(Math.random()-.5)*.3,.4,FIRE.z,1.25,.85)).connect(this.ff);s.start(C.currentTime+d)};
    if(this.flurries?.length){const o=Math.random()*this.flurries.length|0;play(this.flurries[o].b,.12,1.9,1.05);play(this.flurries[(o+1)%this.flurries.length].b,.9,1.4,.96);play(this.flurries[(o+2)%this.flurries.length].b,2.6,1.0,1)}
    let d=.1;for(let i=0;i<14;i++){play(this.pops[Math.random()*this.pops.length|0],d,(.25+.6*Math.random())*Math.exp(-d*.25),.85+Math.random()*.4);d+=.05+Math.random()*(.12+d*.25)}}
  pickUp(){this.burst(this.noise,{at:[-1.4,.2,-1.7],dur:.07,f:480,q:2,g:.6});this.burst(this.noise,{at:[-1.4,.2,-1.7],dur:.08,f:330,q:2,g:.5,delay:.11})}
  shake(x,z){for(let i=0;i<19;i++){const k=Math.sin((i+1)/20*3.14);this.burst(this.white,{at:[x,.55,z],dur:.075,f:700+500*k+Math.random()*250,q:.7,g:.16*k,delay:i*.092,att:.018,send:.3});this.burst(this.noise,{at:[x,.6,z],dur:.05,f:230,q:1.2,g:.45*k,delay:i*.092+.02,send:.3})}for(let i=0;i<26;i++)this.burst(this.white,{at:[x+Math.random()-.5,.05,z+Math.random()-.5],dur:.03,f:2600+Math.random()*2500,q:1.4,g:.03,delay:.35+Math.random()*1.7})}
  // Balto's supper, and Balto on the bed
  pour(){const at=[.95,.1,1.95];this.cloth(2,.03);for(let i=0;i<46;i++){this.burst(this.white,{at,dur:.02+Math.random()*.02,f:2600+Math.random()*2600,q:7,g:.13*(1-i/80),delay:1.12+i*.019+Math.random()*.01,send:.3});if(i%3===0)this.burst(this.noise,{at,dur:.03,f:700+Math.random()*300,q:3,g:.16,delay:1.13+i*.019,send:.3})}}
  chew(x,z){const at=[x,.12,z],n=2+(Math.random()*2|0);for(let i=0;i<n;i++)this.burst(this.white,{at,dur:.035,f:1100+Math.random()*900,q:1.6,g:.10,delay:i*.045,send:.25});this.burst(this.noise,{at,dur:.06,f:340,q:2,g:.22,delay:.02,send:.2});if(Math.random()<.22)this.burst(this.white,{at,dur:.05,f:3300,q:14,g:.22,delay:.05,send:.4})}
  patBed(x,z,d=0){this.burst(this.noise,{at:[x,.8,z],dur:.13,f:150,q:1.1,g:.75,delay:d,send:.25});this.burst(this.white,{at:[x,.8,z],dur:.09,f:620,q:.7,g:.05,delay:d,att:.012,send:.1})}
  leap(x,z){for(let i=0;i<3;i++)this.burst(this.white,{at:[x,.02,z],dur:.035,f:2300+i*300,q:1.6,g:.06,delay:i*.025,send:.4})}
  land(x,z,soft){if(soft){this.burst(this.noise,{at:[x,.7,z],dur:.28,f:105,q:1,g:1.2,send:.3});for(let i=0;i<4;i++)this.burst(this.white,{at:[x,.7,z],dur:.2,f:700+Math.random()*500,q:.6,g:.05,delay:i*.07,att:.05,send:.2})}else{this.burst(this.noise,{at:[x,.02,z],dur:.12,f:190,q:1.2,g:.8,send:.5});this.leap(x,z)}}
  // a hand in his fur, and what he thinks of it
  stroke(p,d=1.3){this.burst(this.white,{at:[p.x,p.y,p.z],dur:d,f:1500,f2:950,q:.5,g:.030,att:d*.35,send:.1})}
  thump(x,y,z){this.burst(this.noise,{at:[x,y+.03,z],dur:.09,f:125,q:1.2,g:.42,send:.4})}
  groan(x,y,z){const at=[x,y+.2,z];this.burst(this.noise,{at,dur:1.1,f:210,f2:135,q:9,g:.9,att:.3,send:.2});this.burst(this.white,{at,dur:1.0,f:620,f2:380,q:.9,g:.035,att:.3,delay:.25,send:.1})}
  dream(x,y,z){const at=[x,y+.12,z];for(let i=0;i<3;i++){const d=.3+i*.42+Math.random()*.12;this.burst(this.noise,{at,dur:.13,f:330,f2:210,q:5,g:.30,att:.02,delay:d,send:.2});this.burst(this.white,{at,dur:.09,f:800,q:.8,g:.022,delay:d,att:.02,send:.1})}}
  // the bedtime round
  clank(p,g=1){const at=[p.x,p.y,p.z];this.burst(this.white,{at,dur:.22,f:1900,q:22,g:.5*g,send:.5});this.burst(this.white,{at,dur:.16,f:3120,q:26,g:.3*g,send:.5});this.burst(this.noise,{at,dur:.07,f:260,q:1.5,g:.6*g,send:.4})}
  pourTea(p,d=2.6){const at=[p.x,p.y,p.z];for(let i=0;i<d*26;i++){const k=i/(d*26);this.burst(this.white,{at,dur:.05,f:480+900*k+Math.random()*420,q:5,g:.085,delay:i/26+Math.random()*.02,att:.006,send:.2})}this.burst(this.white,{at,dur:d+.2,f:2300,q:.6,g:.016,att:.3,send:.1})}
  sip(p){const at=[p.x,p.y-.08,p.z];this.burst(this.white,{at,dur:.42,f:2100,f2:3300,q:2.2,g:.035,att:.15,send:0});this.burst(this.noise,{at,dur:.11,f:240,q:3,g:.22,delay:.75,send:0});this.burst(this.white,{at,dur:1.5,f:900,f2:480,q:.6,g:.020,delay:1.5,att:.4,send:0})}
  blow(p){const at=[p.x,p.y-.08,p.z];this.burst(this.white,{at,dur:.9,f:1050,f2:700,q:.5,g:.10,att:.16,send:.1})}
  page(p){const at=[p.x,p.y,p.z];this.burst(this.white,{at,dur:.42,f:2600,f2:1500,q:.45,g:.030,att:.16,send:.1});this.burst(this.white,{at,dur:.16,f:1300,f2:800,q:.6,g:.022,delay:.78,att:.02,send:.1})}
  covers(d){for(let i=0;i<d*9;i++)this.burst(this.white,{at:[1.7,.8,-.1],dur:.2+Math.random()*.2,f:420+Math.random()*700,q:.5,g:.045,delay:i*.11,att:.08,send:.2});this.burst(this.noise,{at:[1.7,.7,-.1],dur:d,f:240,q:.6,g:.07,att:d*.4,send:.2})}
  creak(){this.burst(this.noise,{at:[1.6,.4,0],dur:.5,f:210,q:9,g:.35,att:.1,send:.3});this.burst(this.noise,{at:[1.7,.4,-.6],dur:.35,f:290,q:12,g:.2,delay:.35,att:.08,send:.3})}
  chime(p,done){if(!this.ready)return;const at=[p.x,p.y-.3,p.z];(done?[659,988]:[784,587]).forEach((f,i)=>this.note(at,f,f*.998,.5,.05,i*.13))}
  tap(p){this.burst(this.white,{at:[p.x,p.y,p.z],dur:.05,f:1500,q:.9,g:.05,send:.1})}
  // the kettle, from a tick to a low song; k from 0 to 1
  kettle(k,at){if(!this.ready)return;const C=this.c,t=C.currentTime;if(!this.kg){if(k<=0)return;const s=C.createBufferSource();s.buffer=this.white;s.loop=true;const g=this.kg=C.createGain();g.gain.value=0;const f=this.kf=C.createBiquadFilter();f.type='bandpass';f.Q.value=1.1;const f2=this.kf2=C.createBiquadFilter();f2.type='bandpass';f2.Q.value=34;const g2=this.kg2=C.createGain();g2.gain.value=0;const p=this.pan(...at,.8,1.2);s.connect(f).connect(g).connect(p);s.connect(f2).connect(g2).connect(p);p.connect(this.out);s.start()}
    this.kg.gain.setTargetAtTime(.055*k*(.8+.2*Math.sin(t*3.1)),t,.3);this.kf.frequency.setTargetAtTime(420+800*k,t,.4);this.kf2.frequency.setTargetAtTime(1180+160*k+12*Math.sin(t*5),t,.2);this.kg2.gain.setTargetAtTime(.16*Math.max(0,k-.8)*5*.5,t,.5)}
  // undressing by the door
  cloth(n,g){for(let i=0;i<n;i++)this.burst(this.white,{at:[-.8,1.2,2],dur:.14+Math.random()*.14,f:600+Math.random()*900,q:.6,g,delay:i*.075,att:.045})}
  zip(){for(let i=0;i<20;i++)this.burst(this.white,{at:[-.8,1.2-i*.02,1.7],dur:.026,f:2100+i*75,q:3,g:.055,delay:i*.028})}
  tug(){this.cloth(2,.05);this.burst(this.noise,{at:[-.8,.6,1.9],dur:.12,f:310,f2:190,q:2,g:.6,delay:.36})}
  bootDrop(){const at=[-.8,.05,2.1];this.burst(this.noise,{at,dur:.14,f:145,q:1.3,g:1.3,send:.6});this.burst(this.noise,{at,dur:.07,f:380,q:1.5,g:.45,delay:.012,send:.5});this.burst(this.noise,{at,dur:.09,f:170,q:1.4,g:.5,delay:.13,send:.5})}
  brush(){for(let i=0;i<5;i++)this.burst(this.white,{at:[-.8,1.4,1.9],dur:.07,f:1300+Math.random()*500,q:.8,g:.09,delay:i*.09,att:.015})}
  async start(){const C=this.c=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});await C.resume();const sr=C.sampleRate;
    const mk=(d,ch=1)=>{const b=C.createBuffer(ch,d.length?d.length:1,sr);b.copyToChannel(d,0);return b};this.mk=mk;const r=this.r=rng(Date.now()&0xffffff);
    const out=this.out=C.createGain();out.gain.value=0;const cmp=C.createDynamicsCompressor();cmp.threshold.value=-15;cmp.ratio.value=3.5;cmp.attack.value=.002;cmp.release.value=.18;out.connect(cmp).connect(C.destination);out.gain.setTargetAtTime(.95,C.currentTime,1.2);
    // warm little room
    const ir=C.createBuffer(2,sr*.38,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const t=i/sr;l+=((r()*2-1)-l)*(.42*Math.exp(-t*7)+.03);d[i]=l*Math.exp(-t*13)*(t<.004?0:1)}}const rev=this.rev=C.createConvolver();rev.buffer=ir;const rg=this.rg=C.createGain();rg.gain.value=.16;rev.connect(rg).connect(out);
    const pan=(x,y,z,ref=1,roll=1)=>{const p=C.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=roll;p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z;return p};this.pan=pan;
    // --- the fire
    const fg=this.fg=C.createGain(),ff=this.ff=C.createBiquadFilter();ff.type='lowpass';ff.frequency.value=16000;fg.gain.value=1;ff.connect(fg);fg.connect(out);fg.connect(rev);
    if(this.rec){await this.recorded(pan)}else for(const [dx,secs,seed,rate] of[[-.2,37.3,r()*1e6|0,1],[.22,46.9,r()*1e6|0,.96]]){const s=C.createBufferSource();s.buffer=mk(fireBed(sr,secs,seed));s.loop=true;s.playbackRate.value=rate;const g=C.createGain();g.gain.value=1.35;s.connect(g).connect(pan(FIRE.x+dx,FIRE.y,FIRE.z,1.25,.85)).connect(ff);s.start();await new Promise(q=>setTimeout(q))}
    if(!this.pops)this.pops=Array.from({length:9},()=>mk(popSound(sr,r)));this.nextPop=C.currentTime+2;
    // --- wind and the hush of falling snow
    const wn=n=>{const L=sr*n|0,X=sr|0,d=new Float32Array(L+X);let a=0,b=0;for(let i=0;i<d.length;i++){const w=r()*2-1;a+=(w-a)*.06;b=b*.998+w*.02;d[i]=a*.8+b*.8}const o=d.slice(0,L);for(let i=0;i<X;i++){const k=i/X;o[i]=d[i]*Math.sqrt(k)+d[L+i]*Math.sqrt(1-k)}return mk(o)};
    const wg=this.wg=C.createGain(),wf=this.wf=C.createBiquadFilter();wf.type='lowpass';wf.frequency.value=900;wg.gain.value=0;wf.connect(wg).connect(out);this.winds=[];
    for(const [x,z,s] of[[8,-4,17],[-7,5,23]]){const b=C.createBufferSource();b.buffer=wn(s);b.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.Q.value=.75;f.frequency.value=300;const g=C.createGain();g.gain.value=.5;const p=pan(x,2,z,8,.3);b.connect(f).connect(g).connect(p).connect(wf);b.start();this.winds.push({f,g,ph:r()*9})}
    // the same gusts, moaning low across the top of the chimney
    {const b=C.createBufferSource();b.buffer=wn(19);b.loop=true;const mix=C.createGain(),cg=this.cg=C.createGain();cg.gain.value=0;this.flue=[];for(const [f,q,g] of[[118,11,1],[177,14,.6],[262,16,.22]]){const n=C.createBiquadFilter();n.type='bandpass';n.frequency.value=f;n.Q.value=q;const a=C.createGain();a.gain.value=g;b.connect(n).connect(a).connect(mix);this.flue.push([n,f])}mix.connect(cg).connect(pan(FIRE.x,1.7,FIRE.z,1.4,1)).connect(out);b.start()}
    this.noise=wn(3);const white=new Float32Array(sr);for(let i=0;i<sr;i++)white[i]=r()*2-1;this.white=mk(white);
    // --- the dog, breathing
    const dg=this.dg=C.createGain();dg.gain.value=0;const df=C.createBiquadFilter();df.type='bandpass';df.frequency.value=520;df.Q.value=.6;this.df=df;const db=C.createBufferSource();db.buffer=this.white;db.loop=true;const dp=this.dp=pan(0,.2,-.6,.5,1.6);db.connect(df).connect(dg).connect(dp).connect(out);db.start();this.ready=true}
  burst(buf,{at=[0,0,0],dur=.1,f=1000,q=.7,g=.3,type='bandpass',delay=0,f2=0,att=.004,send=.3}={}){if(!this.ready)return;const C=this.c,t=C.currentTime+delay,s=C.createBufferSource();s.buffer=buf;const fl=C.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);fl.Q.value=q;const e=C.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(Math.max(.0004,g*this.mul),t+att);e.gain.exponentialRampToValueAtTime(.0004,t+dur);const p=this.pan(...at,.8,1.2);s.connect(fl).connect(e).connect(p);p.connect(this.out);if(send){const k=C.createGain();k.gain.value=send;p.connect(k).connect(this.rev)}s.start(t,Math.random()*.7,dur+.05)}
  step(x,z,wood){if(!this.ready)return;const R=Math.random;if(wood){this.burst(this.noise,{at:[x,.05,z],dur:.11,f:150+R()*50,q:1.6,g:.75,send:.5});this.burst(this.white,{at:[x,.05,z],dur:.03,f:900+R()*500,q:.9,g:.028,send:.5})}
    else for(let i=0;i<8;i++)this.burst(this.white,{at:[x,-.2,z],dur:.035+R()*.05,f:1100+R()*2200,q:1.1,g:.035+.05*R(),delay:i*.017+R()*.012,send:0})}
  paw(x,z,wood){if(wood)this.burst(this.white,{at:[x,.02,z],dur:.022,f:2100+Math.random()*900,q:1.8,g:.035,send:.4});else this.burst(this.white,{at:[x,-.2,z],dur:.06,f:1500+Math.random()*800,q:.9,g:.035,send:0})}
  click(on){this.burst(this.white,{at:[LAMP.x,LAMP.y-.2,LAMP.z],dur:.014,f:on?2900:2200,q:2.5,g:.32});this.burst(this.white,{at:[LAMP.x,LAMP.y-.2,LAMP.z],dur:.012,f:on?1700:1300,q:3,g:.2,delay:.022})}
  door(open){const at=[.1,1,2.3];if(open){this.burst(this.white,{at,dur:.025,f:1500,q:2,g:.28});this.burst(this.noise,{at,dur:.05,f:420,q:2,g:.6,delay:.03});for(let i=0;i<5;i++)this.burst(this.noise,{at,dur:.17,f:360+i*34,f2:410+i*40,q:16,g:.55,delay:.14+i*.15+Math.random()*.03,att:.05,send:.5})}else{this.burst(this.noise,{at,dur:.2,f:115,q:1.2,g:1.5,send:.8});this.burst(this.white,{at,dur:.03,f:1300,q:2,g:.22,delay:.035})}}
  // the cabin itself: timbers shifting in the cold, and snow letting go of the roof
  creak(){if(!this.ready)return;const L=[[-2.3,2.3,-1.2],[2.3,2.3,.9],[.2,2.8,1.4],[-1.4,2.6,1.6],[1.2,2.7,-1.6],[-2.5,.4,1.2]],at=L[Math.random()*L.length|0],n=5+(Math.random()*7|0),f=150+Math.random()*130,up=Math.random()<.5?1:-1;this.mul=this.vol.house*(1-.7*this.calm);let d=0;for(let i=0;i<n;i++){const k=Math.sin((i+.6)/n*3.14);this.burst(this.noise,{at,dur:.10+.05*Math.random(),f:f*(1+up*.35*i/n),q:15,g:4.6*k,delay:d,att:.02,send:.5});this.burst(this.white,{at,dur:.03,f:f*4.2,q:6,g:.06*k,delay:d,send:.4});d+=.07+.05*Math.random()+.06*(1-k)}if(Math.random()<.4)this.burst(this.noise,{at,dur:.09,f:210,q:3,g:1.5,delay:d+.12,send:.6});this.mul=1}
  slide(){if(!this.ready)return;const s=Math.random()<.5?-1:1,z=-1.6+3.2*Math.random();this.mul=this.vol.house*(1-.6*this.calm);this.burst(this.noise,{at:[s*2,2.7,z],dur:2.1,f:520,f2:240,q:.5,g:.75,att:.9,send:.15});this.burst(this.white,{at:[s*2.6,2.4,z],dur:.95,f:1500,f2:700,q:.5,g:.022,att:.4,delay:.8,send:.1});for(let i=0;i<4;i++)this.burst(this.noise,{at:[s*3.6,-.2,z+.3*i],dur:.34,f:105,q:.9,g:.75-.13*i,delay:1.75+i*.19+Math.random()*.07,att:.03,send:.1});this.mul=1}
  house(dt){if(!this.ready)return;this.creakT=(this.creakT??25)-dt;this.slideT=(this.slideT??110)-dt;if(this.creakT<0){this.creakT=(38+Math.random()*75)*(1+2*this.calm);if(this.calm<.75)this.creak()}if(this.slideT<0){this.slideT=190+Math.random()*260;if(this.calm<.3)this.slide()}}
  // a clear thin note, bent from one pitch to another
  note(at,f,f2,dur,g,delay=0){const C=this.c,t=C.currentTime+delay,o=C.createOscillator(),e=C.createGain(),l=C.createBiquadFilter(),p=this.pan(...at,2,.7);o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+dur*.25);e.gain.linearRampToValueAtTime(g*.8,t+dur*.7);e.gain.linearRampToValueAtTime(0,t+dur);l.type='lowpass';l.frequency.value=5200;o.connect(e).connect(l).connect(p);p.connect(this.out);const k=C.createGain();k.gain.value=.25;p.connect(k).connect(this.rev);o.start(t);o.stop(t+dur+.02)}
  // winter birds outside the windows: a few at first, then more
  birds(w,dt){if(!this.ready||w<.12)return;this.birdT=(this.birdT??1)-dt;if(this.birdT>0)return;this.birdT=lerp(9,2.6,w)*(.5+Math.random());const L=[[-4.6,1.9,-1.6],[-6,3,.4],[5,2.6,-.6],[-2.4,2.6,5.4],[2.2,3.4,5.8]],at=L[Math.random()*L.length|0],g=lerp(.014,.072,w)*(.6+.5*Math.random()),r=Math.random(),v=1+.08*(Math.random()-.5);
    if(r<.42){this.note(at,3850*v,3780*v,.36,g);this.note(at,3320*v,3270*v,.22,g*.9,.45);this.note(at,3320*v,3230*v,.30,g*.85,.71)}
    else if(r<.72){const n=2+(Math.random()*4|0);for(let i=0;i<n;i++)this.note(at,(4300+300*Math.random())*v,3500*v,.075,g*.7,i*.17+Math.random()*.03)}
    else{const n=5+(Math.random()*6|0);for(let i=0;i<n;i++)this.note(at,2900*v,3450*v,.055,g*.5*Math.sin((i+1)/(n+1)*3.14),i*.085)}}
  sigh(x,z){this.burst(this.white,{at:[x,.12,z],dur:1.25,f:700,f2:330,q:.8,g:.10,att:.22,send:.2})}
  flop(x,z){this.burst(this.noise,{at:[x,.05,z],dur:.3,f:120,q:1,g:.8,delay:2.0,att:.03,send:.6})}
  rustle(){for(let i=0;i<7;i++)this.burst(this.white,{at:[1.9,.7,0],dur:.16+Math.random()*.15,f:900+Math.random()*1100,q:.6,g:.035,delay:i*.09,att:.05,send:.2})}
  tick(time,head,fwd,up,indoor,doorOpen,dog,onPop){if(!this.ready)return;const C=this.c,t=C.currentTime,l=C.listener,k=.03;
    if(l.positionX){l.positionX.setTargetAtTime(head.x,t,k);l.positionY.setTargetAtTime(head.y,t,k);l.positionZ.setTargetAtTime(head.z,t,k);l.forwardX.setTargetAtTime(fwd.x,t,k);l.forwardY.setTargetAtTime(fwd.y,t,k);l.forwardZ.setTargetAtTime(fwd.z,t,k);l.upX.setTargetAtTime(up.x,t,k);l.upY.setTargetAtTime(up.y,t,k);l.upZ.setTargetAtTime(up.z,t,k)}else{l.setPosition(head.x,head.y,head.z);l.setOrientation(fwd.x,fwd.y,fwd.z,up.x,up.y,up.z)}
    const thru=Math.max(indoor,doorOpen*.75);this.ff.frequency.setTargetAtTime(lerp(420,17000,thru*thru),t,.15);this.fg.gain.setTargetAtTime(lerp(.55,1.05,thru)*this.vol.fire*lerp(.55,1,clamp((this.lvl-.4)/.7))*lerp(1,.26,this.calm),t,.3);this.rg.gain.setTargetAtTime(lerp(.03,.17,indoor),t,.2);
    const o=Math.max(1-indoor,doorOpen*.45);this.wf.frequency.setTargetAtTime(lerp(220,1500,o),t,.2);this.wg.gain.setTargetAtTime(lerp(.11,.34,o)*this.vol.storm*lerp(1,.32,this.calm),t,.3);
    for(const w of this.winds){const g=.5+.5*Math.sin(time*.11+w.ph)*Math.sin(time*.047+w.ph*2);w.f.frequency.setTargetAtTime(210+330*g,t,.5);w.g.gain.setTargetAtTime(.25+.8*g,t,.5)}
    {const g=.5+.5*Math.sin(time*.11+this.winds[0].ph)*Math.sin(time*.047+this.winds[0].ph*2),k2=Math.pow(clamp((g-.35)/.65),1.6);for(const [n,f] of this.flue)n.frequency.setTargetAtTime(f*(.94+.16*g+.012*Math.sin(time*1.7+f)),t,.4);this.cg.gain.setTargetAtTime(.46*k2*lerp(.12,1,thru)*this.vol.storm*lerp(1,.22,this.calm),t,.6)}
    if(dog){this.dp.positionX.setTargetAtTime(dog.pos.x,t,.05);this.dp.positionY.setTargetAtTime(dog.y+.2,t,.05);this.dp.positionZ.setTargetAtTime(dog.pos.z,t,.05);const b=dog.breath||0;this.dg.gain.setTargetAtTime((dog.lie>.9?.009+.021*Math.max(0,b)+.012*Math.max(0,-b):0)*this.vol.dog*this.near,t,.09);this.df.frequency.setTargetAtTime(b>0?640:430,t,.12)}
    if(t>this.nextPop){this.nextPop=t+(2.2+Math.pow(Math.random(),1.6)*9)*(1+3*this.calm);const s=C.createBufferSource();s.buffer=this.pops[Math.random()*this.pops.length|0];s.playbackRate.value=.85+Math.random()*.35;const g=C.createGain();const a=g.gain.value=(.22+.45*Math.random()**2)*(1-.88*this.calm);s.connect(g).connect(this.pan(FIRE.x+(Math.random()-.5)*.3,.35,FIRE.z,1.25,.85)).connect(this.ff);s.start();onPop?.(a)}}
}
