// Work out how each grasp lies, once. node build/poses.mjs -> site/poses.js
import fs from 'node:fs';import * as T from '../site/lib/three.module.js';import {FINGERS} from '../site/handrig.js';import {clamp,lerp,rng} from '../site/layout.js';
if(!fs.existsSync('site/poses.js'))fs.writeFileSync('site/poses.js','export const POSE={relax:{g:[0,0,0],p:Array(21).fill(.1)}};');const {pts}=await import('../site/hands.js');const R=rng(4),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
// curl each finger, joint by joint, until it meets the thing (d: distance to it)
const close=(p,d,o={})=>{p=[...p];const LIM=[o.m??1.45,1.75,1.15];for(let i=0;i<4;i++)for(let j=0;j<3;j++){const k=j?i*4+1+j:i*4,F=FINGERS[i];for(let n=0;n<90&&LIM[0]&&p[k]<LIM[j];n++){p[k]+=.02;const q=pts(p)[i];let hit=false;for(let s=.25;s<=1;s+=.25){const c=q[j].clone().lerp(q[j+1],s);if(d(c)<lerp(F.r[j],F.r[j+1],s)*.96+(j?0:.001))hit=true}if(hit){p[k]-=.02;break}}}
  if(o.thumb){const lim=[[-.4,1.35],[-1.1,1.0],[-.9,1.0],[-.1,.9],[-.2,1.2]],to=o.thumb;let S=null,best=1e9;for(let run=0;run<8;run++){let s=lim.map(l=>l[0]+(l[1]-l[0])*R()),e0=1e9;for(let r=0;r<5000;r++){const w=.5*Math.exp(-r/900),c=s.map((v,i)=>clamp(v+(R()-.5)*2*w,...lim[i])),q=pts([...p.slice(0,16),...c])[4],F=FINGERS[4];let e=q[3].distanceTo(to);for(const [a,rr] of[[q[3],F.r[3]],[q[2],F.r[2]],[q[2].clone().lerp(q[3],.5),F.r[2]*.95],[q[1],F.r[1]],[q[1].clone().lerp(q[2],.5),F.r[1]*.95]])e+=6*Math.max(0,rr-d(a));e+=.0016*(c[0]*c[0]+c[1]*c[1]+2*c[2]*c[2]+c[3]*c[3]+1.6*c[4]*c[4]);if(e<e0){e0=e;s=c}}if(e0<best){best=e0;S=s}}console.log('thumb off by',(best*1000).toFixed(1),'mm');p.splice(16,5,...S)}return p};
const bar=(R,y,z,yaw=0)=>{const c=V(0,y,z),a=V(Math.cos(yaw),0,-Math.sin(yaw));return p=>{const v=p.clone().sub(c);return v.addScaledVector(a,-v.dot(a)).length()-R}};
const REL=[.22,.05,.32,.16, .26,.0,.38,.18, .32,-.03,.42,.20, .38,-.08,.42,.20, .12,.02,.0,.18,.22];
// where the thing held sits in the hand (g), and how the fingers lie
const POSE={
  relax:{g:V(0,-.03,-.03),p:REL},
  ease:{g:V(),p:[.18,.03,.22,.10, .52,.0,.62,.30, .62,-.03,.74,.36, .70,-.07,.74,.36, .22,.12,.0,.22,.30]},
  flat:{g:V(),p:[.04,.05,.10,.05, .05,.0,.10,.05, .06,-.03,.11,.06, .05,-.09,.12,.06, -.02,.10,0,.10,.10]},
  stroke:{g:V(),p:[.02,.03,.20,.10, .04,.0,.24,.12, .06,-.02,.26,.12, .06,-.06,.26,.12, .02,.06,0,.14,.16]},
  scratch:{g:V(),p:[.18,.06,.72,.42, .20,.0,.78,.44, .24,-.03,.78,.44, .26,-.09,.72,.42, .10,.10,0,.20,.35]},
  ready:{g:V(0,-.028,-.018),p:[.30,.06,.42,.22, .32,0,.45,.22, .36,-.03,.48,.24, .40,-.08,.50,.24, .05,.18,0,.10,.15]},
  shield:{g:V(),p:[.10,-.02,.16,.10, .12,.0,.16,.10, .14,.02,.18,.10, .16,.03,.22,.12, .05,-.22,0,.15,.20]}};
const start=[.10,.02,0,0, .10,0,0,0, .10,-.02,0,0, .10,-.05,0,0, .1,.1,0,.1,.2];
// a fist, and the hollow it leaves for a handle
const fist=(m,a,b,th,R)=>{const p=[m,.03,a,b, m+.04,0,a+.04,b, m+.10,-.02,a+.05,b, m+.16,-.04,a+.02,b, .1,.1,0,.1,.2],q=pts(p)[1],g=q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(.25).setX(0),F=pts(p),d=c=>{let e=bar(R,g.y,g.z)(c);for(const f of[0,1])for(let j=0;j<3;j++)for(const k of[.2,.5,.8])e=Math.min(e,c.distanceTo(F[f][j].clone().lerp(F[f][j+1],k))-.0088);return e};const r=close(p,d,{m:0,thumb:F[0][2].clone().lerp(F[1][2],.35).add(th)});p.splice(16,5,...r.slice(16));return{g,p}};
POSE.grip=fist(1.12,1.62,.92,V(0,-.018,.004),.0062);POSE.hold=fist(.98,1.30,.72,V(0,-.018,.006),.012);
{const g=V(0,-.0565,.0040),d=bar(.0412,g.y,g.z);POSE.mug={g,p:close([.0,.03,0,0, .0,0,0,0, .0,-.02,0,0, .0,-.04,0,0, .1,.1,0,.1,.1],d,{thumb:V(-.043,-.0610,.0540)})}}
// a knob or a pull between finger and thumb
{const p=[.78,.02,1.02,.42, .84,.0,1.02,.46, .92,-.02,1.10,.52, 1.0,-.05,1.12,.52, .3,0,0,.2,.2],q=pts(p),t=q[0][3].clone().lerp(q[1][3],.35),n=V(-.35,-.25,.90).normalize(),want=t.clone().addScaledVector(n,.0205),r=close(p.map((v,i)=>v),()=>1,{thumb:want,m:0});p.splice(16,5,...r.slice(16));const e=pts(p)[4][3];POSE.pinch={g:t.lerp(e,.5),p}}
// a book by its edge: fingers flat behind, thumb across the front
{const g=V(-.010,-.0235,.006),d=p=>p.z<.010?Math.abs(p.y-g.y)-.012:1;POSE.book={g,p:close([.0,.03,0,0, .0,0,0,0, .0,-.02,0,0, .0,-.05,0,0, .1,.1,0,.1,.1],d,{m:.30,thumb:V(-.040,-.0445,-.026)})};for(let i=0;i<4;i++){POSE.book.p[i*4+2]=Math.min(.22,POSE.book.p[i*4+2]);POSE.book.p[i*4+3]=.08}}
fs.writeFileSync('site/poses.js','// Written by build/poses.mjs: where the thing held sits in the hand, and how far every joint bends.\nexport const POSE={\n'+Object.entries(POSE).map(([k,v])=>`${k}:{g:[${[v.g.x,v.g.y,v.g.z].map(x=>+x.toFixed(4))}],p:[${v.p.map(x=>+x.toFixed(3))}]}`).join(',\n')+'};\n');
