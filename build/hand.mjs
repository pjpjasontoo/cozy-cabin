// Sculpt one right hand, with its bones' pull on every point of the skin. node build/hand.mjs -> site/data/hand.bin
import fs from 'node:fs';import {cone,smin,mesh} from './sdf.mjs';import {FINGERS,WRIST,bone,half,V3} from '../site/handrig.js';import {fbm2,smooth,clamp,lerp} from '../site/layout.js';
const {sub,dot,at}=V3,smax=(a,b,k)=>-smin(-a,-b,k),ell=(p,c,r)=>{const k=Math.hypot(...p.map((v,i)=>(v-c[i])/r[i])),g=Math.hypot(...p.map((v,i)=>(v-c[i])/r[i]**2));return k<1e-6?-Math.min(...r):k*(k-1)/g};
const loc=(F,p)=>{const v=sub(p,F.at);return[dot(v,F.l),dot(v,F.u),dot(v,F.d)]};
// one finger in its own terms: across, up, along
const digit=(F,p,th)=>{const [x,y,s]=loc(F,p),[r0,r1,r2,r3]=F.r,S=F.S,q=[x,y*1.05,s];
  const K=[[th?.01:-.004,r0],[S[1]*.52,(r0+r1)*.482],[S[1],r1*1.035],[(S[1]+S[2])/2,(r1+r2)*.487],[S[2],r2*1.02],[S[3],r3]],t=clamp(s,K[0][0],S[3]);let j=0;while(j<4&&K[j+1][0]<t)j++;
  const lump=(c,w)=>Math.exp(-(((s-c)/w)**2)),under=smooth(.001,-.005,y);let R0=lerp(K[j][1],K[j+1][1],smooth(K[j][0],K[j+1][0],t));R0+=under*(.0009*lump(S[1]*.50,S[1]*.24)+.0009*lump((S[1]+S[2])/2,(S[2]-S[1])*.28)+.0012*lump(S[3]-.004,.008));
  let d=Math.hypot(q[0],q[1],s-t)-R0;
  // skin pulled in where it folds, underneath
  if(!th)for(const [i,k] of[[1,.0005],[2,.00045]])d+=k*Math.exp(-(((s-S[i])/.0016)**2))*smooth(0,-.006,y);
  // the nail lies flatter than the finger, a hair above the skin round it
  const [nw,nl]=F.nail,nc=S[3]-.0018,e=Math.abs(x/nw)**2.6+Math.abs((s-nc)/nl)**3;d=smax(d,y-(r3*.93-.0010*smooth(-nl,nl*1.2,s-nc)-(x/nw)**2*.0019)-.02*smooth(nl*1.0,nl*3.6,nc-s),.0030);if(y>0)d-=.00035*smooth(1.15,.8,e);return d};
const [I,M,R,L,T]=FINGERS,mid=(F,s,y=0)=>at(at(F.at,F.d,s),F.u,y);
const palm=p=>{let d=9;[[I,-.0125],[M,-.003],[R,.0065],[L,.0150]].forEach(([F,x],i)=>{d=smin(d,cone(p,[x,.0005,.070],at(F.at,[0,1,0],-.001),.0125,F.r[0]*1.01),.018)});
  d=smin(d,cone(p,[-.013,-.012,.060],mid(T,.036,-.002),.0165,.0125),.016);                             // the ball of the thumb
  d=smin(d,cone(p,[.021,-.010,.060],[.0325,-.0085,.018],.0150,.0120),.016);                             // the heel of the hand
  d=smin(d,cone(p,[-.027,-.0085,-.001],[.031,-.0085,.007],.0088,.0080),.012);                           // pads under the knuckles
  d=smin(d,cone(p,mid(T,.034,-.001),[-.029,-.0045,.006],.0085,.0085),.018);d=smin(d,cone(p,[-.022,-.006,.034],mid(T,.030),.0125,.0110),.016); // the web of the thumb
  for(const [a,b,k] of[[I,M,.40],[M,R,.40],[R,L,.46]])d=smin(d,cone(p,mid(a,a.L[0]*k,-.0040),mid(b,b.L[0]*k*(b===L?.95:1),-.0040),.0036,.0036),.010);
  // knuckles, the cords that run to them and a few veins
  for(const F of[I,M,R,L]){const c=F.at;d=smin(d,Math.hypot((p[0]-c[0])/1.0,(p[1]-c[1]-.0030),(p[2]-c[2]-.0005)/1.25)-F.r[0]*.98,.007)}
  [[I,-.006],[M,-.001],[R,.004],[L,.009]].forEach(([F,x])=>{d=smin(d,cone(p,[x,.0108,.066],at(F.at,[0,1,0],.0098),.0018,.0021),.0085)});
  const vein=(...q)=>{for(let i=0;i<q.length-1;i++)d=smin(d,cone(p,q[i],q[i+1],.0012,.0012),.0042)};vein([.021,.0112,.060],[.0135,.0127,.040],[.0075,.0134,.022],[.0065,.0095,-.002]);vein([.0135,.0127,.040],[.0235,.0112,.026],[.0262,.0065,.004]);vein([-.012,.0118,.056],[-.0150,.0122,.034],[-.0160,.0085,.002]);
  // wrist and forearm, with the bone on the outside of the wrist
  let w=smin(cone(p,[-.0095,0,.066],[-.0060,-.004,.150],.0185,.0130),cone(p,[.0100,0,.066],[.0060,-.004,.150],.0180,.0130),.020);w=smin(w,ell(p,[.0185,.0105,.093],[.0088,.0080,.0105]),.010);w=smin(w,cone(p,[-.001,-.0145,.070],[-.001,-.012,.150],.0030,.0025),.010);d=smin(d,w,.022);
  // the hollow of the palm, and the lines across it
  return d+.0030*Math.exp(-(((p[0]-.004)/.017)**2)-((p[2]-.032)/.018)**2)*smooth(-.004,-.012,p[1])};
const f=p=>{let d=palm(p),g=9;FINGERS.forEach((F,i)=>{if(i<4)g=Math.min(g,digit(F,p))});d=smin(d,g,.0065);return smin(d,digit(T,p,1),.010)};
const h=.0021,zs=z=>z>.095?.007:z>.045?.0036:z>.012?.0026:.0021;
const m=mesh(f,[-.105,-.040,-.128],[.062,.034,.152],[h,h,zs]);const n=m.P.length;console.log('points',n,'triangles',m.I.length/3);
const grad=(p,e=.0005)=>{const a=[0,1,2].map(d=>{const q=[...p],r=[...p];q[d]+=e;r[d]-=e;return f(q)-f(r)}),l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const seg=(F,p,a,b)=>{const [x,y,s]=loc(F,p);return Math.hypot(x,y,s-clamp(s,a,b))};
const P=[],Nn=[],W=[],B=[],C=[],A=[];
for(const p of m.P){const N=grad(p),w=new Float32Array(32);
  // whose skin is this?
  const D=FINGERS.map((F,i)=>i<4?seg(F,p,-.03,F.S[3]):seg(F,p,0,F.S[3])),lo=Math.min(...D.slice(0,4)),k=D.slice(0,4).map(d=>Math.exp(-(d-lo)/.0022)),sum=k.reduce((a,b)=>a+b);
  const [,,ts]=loc(T,p),th=smooth(.028,.013,D[4])*smooth(-.010,.022,ts)*(D[4]<lo+.022?1:smooth(.034,.022,D[4]-lo));
  const chain=(i,g)=>{const F=FINGERS[i],s=loc(F,p)[2],J=i<4?[[0,.0125],[F.S[1],.0085],[F.S[2],.0065]]:[[.006,.020],[F.S[1],.0110],[F.S[2],.0085]];let base=1,left=g;
    for(let j=0;j<3;j++){const [c,q]=J[j],a=smooth(c-q,c,s),b=smooth(c,c+q,s),par=j?bone(i,j-1):base;w[par]+=left*(1-a);w[half(i,j)]+=left*a*(1-b);left*=a*b===0?(a>0?b:0):b;if(left<=0)return}w[bone(i,2)]+=left};
  k.forEach((g,i)=>g/sum>.01&&chain(i,g/sum*(1-th)));if(th>0)chain(4,th);const fa=smooth(.066,.100,p[2]);for(let i=1;i<32;i++){w[0]+=w[i]*fa;w[i]*=1-fa}
  const top=[...w.keys()].sort((a,b)=>w[b]-w[a]).slice(0,4),tot=top.reduce((a,i)=>a+w[i],0);for(const i of top){B.push(i);W.push(w[i]/tot)}
  // where on its finger: joints passed, across and along the nail, how far round to the back
  const i=th>.5?4:D.indexOf(lo),F=FINGERS[i],[x,y,s]=loc(F,p),S=F.S,q=s<0?s/.04:s<S[1]?s/S[1]:s<S[2]?1+(s-S[1])/(S[2]-S[1]):2+(s-S[2])/(S[3]-S[2]);
  C.push(i===4?Math.max(q,.3):q,x/F.nail[0],(s-S[3]+.0018)/F.nail[1],dot(N,F.u));
  let ao=0,kk=1;for(const e of[.0015,.004,.009,.018]){ao+=kk*Math.max(0,e-f(at(p,N,e)))/e;kk*=.7}ao=clamp(1-ao*.42);
  // redder at the knuckles, the fingertips and the heel of the hand
  const pal=smooth(.15,-.45,dot(N,i===4?F.u:[0,1,0])),red=clamp(.6*Math.exp(-(((q-1)/.16)**2))*(1-pal)+.5*Math.exp(-((q/.22)**2))*(1-pal)*(i<4)+.35*Math.exp(-(((q-2)/.18)**2))*(1-pal)+.6*smooth(2.3,3.2,q)+.55*pal*(q<.1?1:.35));
  A.push(ao,red,pal,.5);P.push(...p);Nn.push(...N)}
const head={},parts=[];let o=0;const put=(k,t)=>{const b=Buffer.from(t.buffer,t.byteOffset,t.byteLength),pad=(4-b.length%4)%4;parts.push(b,Buffer.alloc(pad));head[k]=[o,t.length];o+=b.length+pad};
put('p',new Float32Array(P));put('n',Int8Array.from(Nn,v=>Math.round(v*127)));put('w',Uint8Array.from(W,v=>Math.round(v*255)));put('b',Uint8Array.from(B));put('c',new Float32Array(C));put('a',Uint8Array.from(A,v=>Math.round(v*255)));put('i',new Uint32Array(m.I));
const js=Buffer.from(JSON.stringify(head)),p4=Buffer.alloc((4-js.length%4)%4,32),len=Buffer.alloc(4);len.writeUInt32LE(js.length+p4.length);fs.writeFileSync('site/data/hand.bin',Buffer.concat([len,js,p4,...parts]));console.log((fs.statSync('site/data/hand.bin').size/1e6).toFixed(2),'MB');
