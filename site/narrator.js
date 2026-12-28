// The Call of the Wild, read aloud by Mark F. Smith for LibriVox. It keeps its place, shares it with the printed page, and fades out as you fall asleep.
import * as T from './lib/three.module.js';import {clamp,lerp,smooth} from './layout.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),FADE=75,keep=(k,v)=>{try{localStorage[k]=v}catch{}},W=1000,H=610,PW=.70,PH=PW*H/W;
export class Narrator{
  static async load(base){try{const r=await fetch(new URL('chapters.json',base));if(!r.ok)return null;const d=await r.json();for(const c of d.chapters)c.url=new URL(c.file,base).href;return d}catch{return null}}
  constructor(x,d){this.x=x;this.d=d;this.on=false;this.i=0;this.t=0;this.lvl=0;this.vol=.75;this.min=30;this.left=0;this.idle=0;this.hot=null;this.saved=0;try{const p=JSON.parse(localStorage.voiceAt||'null');if(p){this.i=clamp(p[0]|0,0,d.chapters.length-1);this.t=+p[1]||0;this.word=p[2]}if(localStorage.voiceVol)this.vol=+localStorage.voiceVol;if(localStorage.voiceMin)this.min=+localStorage.voiceMin}catch{}
    const c=this.c=document.createElement('canvas');c.width=W;c.height=H;this.tx=new T.CanvasTexture(c);this.tx.colorSpace=T.SRGBColorSpace;this.tx.anisotropy=8;this.page=new T.Mesh(new T.PlaneGeometry(PW,PH),new T.MeshBasicMaterial({map:this.tx,transparent:true,depthTest:false,depthWrite:false,color:new T.Color(.62,.60,.56)}));this.page.renderOrder=59;this.page.visible=false;x.scene.add(this.page)}
  get ch(){return this.d.chapters[this.i]}
  // ---------- the page and the voice share one place: how far through a chapter, by words and by seconds
  span(i){const c=this.x.reader?.ch,n=this.x.reader?.total;return c?.length?[c[i]??0,c[i+1]??n]:null}
  toWord(){const s=this.span(this.i),c=this.ch;return s?Math.round(lerp(s[0],s[1],clamp((this.t-c.from)/(c.to-c.from)))):null}
  from(w){if(w!=null&&w!==this.word){const n=this.d.chapters.length;for(let i=n-1;i>=0;i--){const s=this.span(i);if(!s)break;if(w>=s[0]||i===0){const c=this.d.chapters[i],k=clamp((w-s[0])/(s[1]-s[0]));this.i=i;this.t=k<.004?0:Math.max(0,lerp(c.from,c.to,k)-8);break}}}this.play()}
  mark(){this.word=this.toWord();keep('voiceAt',JSON.stringify([this.i,+this.t.toFixed(1),this.word]));if(this.word!=null&&this.x.reader?.P)this.x.reader.goWord(this.word)}
  // ---------- playing
  wire(){const s=this.x.snd;if(this.el||!s.ready)return !!this.el;const C=s.c;this.el=new Audio();this.el.preload='auto';this.g=C.createGain();this.g.gain.value=0;const lo=C.createBiquadFilter();lo.type='highpass';lo.frequency.value=70;const hi=C.createBiquadFilter();hi.type='highshelf';hi.frequency.value=6500;hi.gain.value=-3;C.createMediaElementSource(this.el).connect(lo).connect(hi).connect(this.g).connect(s.out);
    this.el.addEventListener('ended',()=>{if(this.on)this.chapter(1,true)});this.el.addEventListener('error',()=>{if(this.on&&this.el.getAttribute('src')){this.on=false;this.err=true;this.draw()}});return true}
  cue(){const u=this.ch.url,go=()=>{this.el.currentTime=this.t;this.cued=true;if(this.on)this.el.play().catch(()=>{this.on=false;this.draw()})};this.cued=false;if(this.el.src!==u){this.el.src=u;this.el.addEventListener('loadedmetadata',go,{once:true})}else go()}
  play(){if(!this.wire())return;this.err=false;this.on=true;this.left=this.min*60;this.fading=null;this.cue();this.draw()}
  pause(){if(!this.on)return;this.on=false;this.mark();this.draw()}
  chapter(d,auto){const n=this.i+d;if(n>=this.d.chapters.length){this.i=0;this.t=0;this.on=false;this.mark();return this.draw()}this.i=Math.max(0,n);this.t=0;this.mark();if(this.on)this.cue();this.draw()}
  back(s){this.t=Math.max(0,this.t-s);this.mark();if(this.on)this.cue();this.draw()}
  timer(m){this.min=m;this.left=m*60;this.fading=null;keep('voiceMin',m)}
  update(dt){const x=this.x;if(this.on&&this.el){if(this.cued&&!this.el.seeking&&this.el.readyState>1)this.t=this.el.currentTime;
      // the last minute or so sinks away; next time it picks up from where the fading began
      if(this.min>0&&this.cued&&!this.el.paused){this.left-=dt;if(this.left<FADE&&!this.fading)this.fading=[this.i,Math.max(0,this.t-12)];if(this.left<=0){[this.i,this.t]=this.fading;this.on=false;this.mark();this.draw()}}
      if((this.saved+=dt)>5){this.saved=0;if(!this.fading)this.mark();if(this.page.visible)this.draw()}
      if(x.life.nap.up)this.pause()}
    this.lvl=clamp(this.lvl+(this.on?dt/1.2:-dt/.9));if(this.g){const k=this.min>0&&this.on?smooth(0,1,clamp(this.left/FADE)):1;this.g.gain.setTargetAtTime(this.vol*this.lvl*k,x.snd.c.currentTime,.08);if(!this.on&&this.lvl<=0&&!this.el.paused)this.el.pause()}
    if(this.page.visible){if((this.idle+=dt)>(this.on?9:25)||x.head.distanceTo(this.at)>.8)this.show(false)}}
  // ---------- the card
  rows(){const R=[{x:50,y:214,w:240,h:86,t:this.on?'Pause':'Listen',f:()=>this.on?this.pause():this.from(this.x.reader?.word)},{x:306,y:214,w:220,h:86,t:'Back 30 s',f:()=>this.back(30)},{x:542,y:214,w:200,h:86,t:'◀ Chapter',f:()=>this.chapter(this.t>20?0:-1)},{x:758,y:214,w:192,h:86,t:'Chapter ▶',f:()=>this.i<this.d.chapters.length-1&&this.chapter(1)}];
    [['15',15],['30',30],['60',60],['Off',0]].forEach(([t,v],i)=>R.push({x:450+i*127,y:330,w:119,h:74,t,k:'m'+v,on:this.min===v,f:()=>this.timer(v)}));[['Low',.45],['Mid',.75],['High',1.2]].forEach(([t,v],i)=>R.push({x:450+i*127,y:420,w:119,h:74,t,k:'v'+v,on:this.vol===v,f:()=>{this.vol=v;keep('voiceVol',v)}}));
    R.push({x:50,y:514,w:430,h:72,t:'Open the page instead',f:()=>{this.pause();this.show(false);const r=this.x.reader;if(r?.where!=='shelf'&&this.x.resting)r.show()}},{x:520,y:514,w:430,h:72,t:'Hide this',f:()=>this.show(false)});return R}
  draw(){if(!this.page.visible)return;const c=this.c.getContext('2d'),mm=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;c.clearRect(0,0,W,H);c.fillStyle='#4b2f1a';c.beginPath();c.roundRect(6,6,W-12,H-12,30);c.fill();c.strokeStyle='#2a180c';c.lineWidth=6;c.beginPath();c.roundRect(20,20,W-40,H-40,20);c.stroke();
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffe9c4';c.font='600 50px Georgia,serif';c.fillText('The Call of the Wild',W/2,70);c.fillStyle='#e8c993';c.font='400 32px Georgia,serif';c.fillText(this.err?'The reading couldn’t load. Check your connection.':`Chapter ${this.i+1}, ${this.ch.title}.  ${mm(this.t)} of ${mm(this.ch.secs)}`,W/2,122);
    c.fillStyle='#2a180c';c.beginPath();c.roundRect(60,156,W-120,14,7);c.fill();c.fillStyle='#f0bd62';c.beginPath();c.roundRect(60,156,Math.max(14,(W-120)*clamp(this.t/this.ch.secs)),14,7);c.fill();
    c.textAlign='left';c.fillStyle='#e8c993';c.font='500 34px Georgia,serif';c.fillText('Fades out after, minutes',54,368);c.fillText('Volume',54,458);c.textAlign='center';for(const q of this.rows()){const hot=this.hot===(q.k||q.t);c.fillStyle=q.on?'#f0cf94':hot?'#c39a5c':'#8d6a41';c.beginPath();c.roundRect(q.x,q.y,q.w,q.h,14);c.fill();c.strokeStyle='#2a180c';c.lineWidth=hot?5:2;c.stroke();c.fillStyle=q.on?'#3a1d09':'#fff0d2';c.font='500 34px Georgia,serif';c.fillText(q.t,q.x+q.w/2,q.y+q.h/2+2)}this.tx.needsUpdate=true}
  show(on){this.page.visible=on;if(!on)return;const x=this.x,f=x.fwd.clone(),bed=x.resting==='bed';x.life.showBook(false);x.radio?.show(false);this.idle=0;this.at=x.head.clone();if(!bed)f.y=clamp(f.y,-.6,.15);f.normalize();this.page.position.copy(x.head).addScaledVector(f,.9);this.page.up.copy(bed?x.upv:V(0,1,0));this.page.lookAt(x.head);this.page.updateMatrixWorld();this.draw()}
  hit(ray){if(!this.page.visible)return null;const m=this.page.matrixWorld.clone().invert(),o=ray.origin.clone().applyMatrix4(m),d=ray.direction.clone().transformDirection(m),k=-o.z/d.z,X=o.x+d.x*k,Y=o.y+d.y*k,on=k>0&&Math.abs(X)<PW/2&&Math.abs(Y)<PH/2;let q=null;if(on){const u=(X/PW+.5)*W,v=(.5-Y/PH)*H;q=this.rows().find(r=>u>r.x&&u<r.x+r.w&&v>r.y&&v<r.y+r.h);this.idle=0}
    const h=q?q.k||q.t:null;if(h!==this.hot){this.hot=h;this.draw()}return on?{kind:'use',hot:h,thing:{id:'page',act:()=>{if(!q)return;this.x.snd.tap(this.page.position);q.f();this.draw()}},p:V(X,Y,0).applyMatrix4(this.page.matrixWorld)}:null}
}
