// Works out how firelight, lamplight and moonlight land on every surface, including bounces, and stores it per vertex.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';import os from 'node:os';import fs from 'node:fs';import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';
import {cabin,door,land,pines,furs} from './scene.mjs';import {M} from './geo.mjs';import {trees,FIRE,LAMP,MOONL,rng} from '../site/layout.js';
const Q=+(process.env.Q||1);
function world(){const a=cabin(),b=door(),c=land(),d=furs();const pos=[],idx=[],alb=[];
  const add=(g,skipFrom=1e9,skipTo=0,skipMat)=>{const o=pos.length/3;for(const v of g.p)pos.push(v);for(let i=0;i<g.i.length;i+=3){if(i>=skipFrom&&i<skipTo)continue;idx.push(g.i[i]+o,g.i[i+1]+o,g.i[i+2]+o)}for(let k=0;k<g.count;k++)alb.push(Math.min(.85,(g.c[k*3]*.4+g.c[k*3+1]*.45+g.c[k*3+2]*.15)))};
  add(a,a.occFrom,a.occTo);add(b);add(c);add(d);
  for(const t of trees()){const o=pos.length/3;for(let l=0;l<4;l++){const y0=.55+l*1.1,y1=y0+1.7,r=(1.15*(1-l*.22));for(let k=0;k<7;k++){const q=k/7*6.283;pos.push(t.x+Math.cos(q)*r*t.s,groundY(t)+y0*t.s,t.z+Math.sin(q)*r*t.s);alb.push(.2)}pos.push(t.x,groundY(t)+y1*t.s,t.z);alb.push(.2);const b0=o+l*8;for(let k=0;k<7;k++)idx.push(b0+k,b0+7,b0+(k+1)%7)}}
  return{a,b,c,d,pos,idx,alb}}
import {ground} from '../site/layout.js';const groundY=t=>ground(t.x,t.z)-.1;
if(isMainThread){const W=world(),n=W.a.count+W.b.count+W.c.count+W.d.count,sh=new SharedArrayBuffer(n*16),F=new Float32Array(sh),ctr=new SharedArrayBuffer(4);console.log('verts',n);console.time('bake');
  await Promise.all(Array.from({length:Math.max(1,os.cpus().length-3)},()=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:{sh,ctr,n}});w.on('error',no);w.on('exit',ok)})));console.timeEnd('bake');
  // smooth & fill hidden vertices
  let off=0;const outs={};const sc=[];
  for(const [name,g] of[['cabin',W.a],['door',W.b],['land',W.c],['fur',W.d]]){const N=g.count,key=new Map(),rep=new Int32Array(N);for(let i=0;i<N;i++){const k=[0,1,2].map(d=>Math.round(g.p[i*3+d]*2000)).join()+'|'+[0,1,2].map(d=>Math.round(g.n[i*3+d]*4)).join()+'|'+g.m[i];if(!key.has(k))key.set(k,i);rep[i]=key.get(k)}
    const V=F.slice(off*4,(off+N)*4),val=new Float32Array(N*5);for(let i=0;i<N;i++){if(V[i*4+3]>=0){const r=rep[i]*5;for(let c=0;c<4;c++)val[r+c]+=V[i*4+c];val[r+4]++}}
    for(let i=0;i<N;i++)if(rep[i]===i&&val[i*5+4])for(let c=0;c<4;c++)val[i*5+c]/=val[i*5+4];
    const E=[];for(let i=0;i<g.i.length;i+=3){const t=[rep[g.i[i]],rep[g.i[i+1]],rep[g.i[i+2]]];for(let k=0;k<3;k++)if(t[k]!==t[(k+1)%3])E.push(t[k],t[(k+1)%3])}
    let cur=val,ok=new Uint8Array(N);for(let i=0;i<N;i++)ok[i]=rep[i]===i&&val[i*5+4]>0?1:0;
    for(let it=0;it<14;it++){const s=new Float32Array(N*5);for(let e=0;e<E.length;e+=2)for(const [p,q] of[[E[e],E[e+1]],[E[e+1],E[e]]])if(ok[q]){for(let c=0;c<4;c++)s[p*5+c]+=cur[q*5+c];s[p*5+4]++}
      const nx=cur.slice();for(let i=0;i<N;i++){if(rep[i]!==i||!s[i*5+4])continue;if(!ok[i])for(let c=0;c<4;c++)nx[i*5+c]=s[i*5+c]/s[i*5+4];else if(it<1)for(let c=0;c<4;c++)nx[i*5+c]=cur[i*5+c]*.5+.5*s[i*5+c]/s[i*5+4]}
      for(let i=0;i<N;i++)if(rep[i]===i&&s[i*5+4])ok[i]=1;cur=nx}
    const B=new Uint8Array(N*4);for(let i=0;i<N;i++)for(let c=0;c<4;c++)B[i*4+c]=Math.min(255,Math.round(255*Math.pow(Math.min(1,cur[rep[i]*5+c]/[6,6,3,1][c]),.4)));
    outs[name]=[g,B];off+=N}
  // pack
  const head={},parts=[];let at=0;const put=(ta)=>{const b=Buffer.from(ta.buffer,ta.byteOffset,ta.byteLength),pad=(4-b.length%4)%4;parts.push(b,Buffer.alloc(pad));const o=at;at+=b.length+pad;return[o,ta.length]};
  const pack=(name,g,B,index)=>{const N=g.count,nn=new Int8Array(N*4),cc=new Uint8Array(N*4);for(let i=0;i<N;i++){for(let d=0;d<3;d++){nn[i*4+d]=Math.round(g.n[i*3+d]*127);cc[i*4+d]=Math.round(255*Math.sqrt(Math.min(1,Math.max(0,g.c[i*3+d]))))}cc[i*4+3]=g.m[i]*10}
    const r=head[name]={p:put(new Float32Array(g.p)),n:put(nn),uv:put(new Float32Array(g.uv)),c:put(cc)};if(B)r.b=put(B);r.i=put(new Uint32Array(index||g.i))};
  // split the cabin into groups so the headset can skip what's behind you
  const g=W.a,gr={};for(let i=0;i<g.i.length;i+=3){const c=d=>(g.p[g.i[i]*3+d]+g.p[g.i[i+1]*3+d]+g.p[g.i[i+2]*3+d])/3,x=c(0),y=c(1),z=c(2);const k=y>2.24?(x<.15?'t0':'t1'):(x<0?'a':'b')+(z<-.9?0:z<.9?1:2);(gr[k]??=[]).push(g.i[i],g.i[i+1],g.i[i+2])}
  const order=Object.keys(gr).sort();const flat=[];const groups={};for(const k of order){groups[k]=[flat.length,gr[k].length];for(const v of gr[k])flat.push(v)}
  pack('cabin',g,outs.cabin[1],flat);head.cabin.groups=groups;pack('door',...outs.door);pack('land',...outs.land);pack('fur',...outs.fur);
  pines(0).forEach((p,i)=>pack('pine'+i,p));pines(1).forEach((p,i)=>pack('far'+i,p));
  const js=Buffer.from(JSON.stringify(head));const p4=Buffer.alloc((4-js.length%4)%4,32);const len=Buffer.alloc(4);len.writeUInt32LE(js.length+p4.length);
  fs.writeFileSync('site/data/scene.bin',Buffer.concat([len,js,p4,...parts]));console.log('scene.bin',(fs.statSync('site/data/scene.bin').size/1e6).toFixed(1)+'MB',groups);
}else{const {sh,ctr,n}=workerData,F=new Float32Array(sh),C=new Int32Array(ctr),W=world();const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(W.pos),3));
  const P0=W.pos,idx=new Uint32Array(W.idx);g.setIndex(new T.BufferAttribute(idx,1));const bvh=new MeshBVH(g,{maxLeafSize:6});const I=g.index.array,alb=W.alb;
  const Ps=[...W.a.p,...W.b.p,...W.c.p,...W.d.p],Ns=[...W.a.n,...W.b.n,...W.c.n,...W.d.n];
  const moon=new T.Vector3(...MOONL),ray=new T.Ray(),r=rng(1+(Math.random()*1e9|0));
  const occ=(o,d,far)=>{ray.origin.copy(o);ray.direction.copy(d);const h=bvh.raycastFirst(ray,T.DoubleSide,1e-4,far);return!!h};
  const d=new T.Vector3(),q=new T.Vector3();
  const fireP=()=>q.set(FIRE.x+(r()-.5)*.42,.3+r()*.36,FIRE.z-.01+(r()-.5)*.2),lampP=()=>q.set(LAMP.x+(r()-.5)*.07,LAMP.y-.05+r()*.1,LAMP.z+(r()-.5)*.07);
  const direct=(o,nn,out,k,w)=>{for(let s=0;s<k;s++){
      fireP();d.copy(q).sub(o);let L=d.length();d.divideScalar(L);let c=d.dot(nn);if(c>0&&L<14&&!occ(o,d,L-.12))out[0]+=w/k*c/Math.max(L*L,.03)*1.6;
      lampP();d.copy(q).sub(o);L=d.length();d.divideScalar(L);c=d.dot(nn);if(c>0&&L<14&&!occ(o,d,L-.02)){const v=Math.abs(d.y),pat=.55+1.1*v*v;out[1]+=w/k*c*pat/Math.max(L*L,.02)*1.0}
      d.copy(moon);d.x+=(r()-.5)*1.3;d.y+=.5+(r()-.5)*.9;d.z+=(r()-.5)*1.3;d.normalize();c=d.dot(nn);if(c>0&&!occ(o,d,200))out[2]+=w/k*c*.22}};
  const cosDir=(nn,out)=>{const a=r()*6.28318,z=r()*2-1,s=Math.sqrt(1-z*z);out.set(Math.cos(a)*s,Math.sin(a)*s,z).add(nn);if(out.lengthSq()<1e-6)out.copy(nn);return out.normalize()};
  const o=new T.Vector3(),nn=new T.Vector3(),o2=new T.Vector3(),n2=new T.Vector3(),dir=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),D=new T.Vector3();
  for(;;){const s0=Atomics.add(C,0,256);if(s0>=n)break;for(let i=s0;i<Math.min(n,s0+256);i++){
    nn.fromArray(Ns,i*3);o.fromArray(Ps,i*3).addScaledVector(nn,.006);const out=[0,0,0];const isLand=i>=W.a.count+W.b.count&&i<W.a.count+W.b.count+W.c.count;const far=isLand&&Math.hypot(o.x,o.z)>22;
    direct(o,nn,out,Math.round((far?4:14)*Q)||1,1);let back=0,ao=0;const paths=Math.round((far?24:90)*Q)||8;
    for(let p=0;p<paths;p++){o2.copy(o);n2.copy(nn);let w=1;for(let b=0;b<(far?1:3);b++){cosDir(n2,dir);ray.origin.copy(o2);ray.direction.copy(dir);const h=bvh.raycastFirst(ray,T.DoubleSide,1e-4,120);
      if(!h){if(dir.y>-.05)out[2]+=w/paths*.30;if(b===0)ao+=1;break}
      const f=h.faceIndex*3;A.fromArray(P0,I[f]*3);B.fromArray(P0,I[f+1]*3).sub(A);D.fromArray(P0,I[f+2]*3).sub(A);n2.crossVectors(B,D).normalize();
      if(b===0){ao+=Math.min(1,h.distance/.5);if(n2.dot(dir)>0&&h.distance<.35)back++}
      if(n2.dot(dir)>0)n2.negate();w*=alb[I[f]];if(w<.02)break;o2.copy(h.point).addScaledVector(n2,.004);const e=[0,0,0];direct(o2,n2,e,1,1);out[0]+=Math.min(6,e[0])*w/paths;out[1]+=Math.min(6,e[1])*w/paths;out[2]+=e[2]*w/paths}}
    F.set([out[0],out[1],out[2],back/paths>.3?-1:ao/paths],i*4)}}
}
