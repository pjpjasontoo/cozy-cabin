import fs from 'node:fs';import {BONES} from '../site/dogrig.js';import {fbm2,smooth,lerp,clamp} from '../site/layout.js';
const N=Object.fromEntries(BONES.map((b,i)=>[b[0],i]));
// rounded cones: bone, a, b, ra, rb, blend
const C=[['pelvis',[0,.49,-.28],[0,.505,-.17],.108,.103],['spine',[0,.50,-.17],[0,.485,.02],.103,.122],['chest',[0,.475,.02],[0,.465,.165],.13,.128],['chest',[0,.52,.10],[0,.50,.2],.10,.10],
 ['neck',[0,.545,.2],[0,.70,.315],.103,.074],['neck',[0,.47,.225],[0,.62,.31],.075,.06],
 ['head',[0,.742,.35],[0,.745,.375],.076,.072],['head',[.03,.715,.375],[-.03,.715,.375],.052,.052],['head',[0,.728,.42],[0,.722,.532],.043,.0265],['head',[0,.704,.42],[0,.700,.515],.032,.019],
 ['tail0',[0,.545,-.33],[0,.665,-.42],.035,.05],['tail1',[0,.665,-.42],[0,.765,-.375],.053,.058],['tail2',[0,.765,-.375],[0,.755,-.26],.058,.03]];
for(const s of[1,-1]){const q=s>0?'L':'R';C.push(['arm'+q,[s*.08,.45,.155],[s*.09,.30,.11],.07,.045],['fore'+q,[s*.09,.285,.105],[s*.09,.10,.135],.038,.027],['paw'+q,[s*.09,.10,.135],[s*.09,.038,.15],.027,.031],['paw'+q,[s*.09,.028,.15],[s*.09,.026,.19],.031,.027],
 ['thigh'+q,[s*.07,.455,-.24],[s*.092,.325,-.18],.098,.058],['shin'+q,[s*.095,.305,-.165],[s*.09,.165,-.295],.05,.027],['hock'+q,[s*.09,.155,-.305],[s*.09,.045,-.275],.025,.026],['hock'+q,[s*.09,.028,-.275],[s*.09,.026,-.235],.03,.027]);}
const cone=(p,a,b,ra,rb)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],L=d[0]**2+d[1]**2+d[2]**2,t=clamp((v[0]*d[0]+v[1]*d[1]+v[2]*d[2])/L);return Math.hypot(v[0]-d[0]*t,v[1]-d[1]*t,v[2]-d[2]*t)-lerp(ra,rb,t)};
const ear=(p,s)=>{// upright triangle, slightly cupped
  const x=(p[0]-s*.047)*s,y=p[1]-.795,z=p[2]-.335;const xx=x-y*.12,t=clamp(y/.09),w=.050*(1-t*t*.3-t*.68)+.001,dz=z+.012*t-.006*(1-(xx/.03)**2);const k=Math.hypot(Math.max(Math.abs(xx)-w,0),Math.max(-y-.012,y-.092,0),Math.max(Math.abs(dz)-.006*(1-t*.7),0));return k-.0045};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const sdf=p=>{let d=9;for(const c of C)d=smin(d,cone(p,c[1],c[2],c[3],c[4]),c[0].startsWith('paw')||c[0]==='head'?.03:c[0].startsWith('tail')?.03:.055);return smin(d,Math.min(ear(p,1),ear(p,-1)),.012)};
const span=(a,b,h)=>{const o=[a];while(o.at(-1)<b){const x=o.at(-1);o.push(x+(typeof h==='number'?h:h(x)))}return o};
export function mesh(f,lo,hi,h){const AX=[0,1,2].map(i=>span(lo[i],hi[i],Array.isArray(h)?h[i]:h)),n=AX.map(a=>a.length),[nx,ny,nz]=n,at=(d,i)=>{const k=Math.floor(i),t=i-k;return t?AX[d][k]*(1-t)+AX[d][k+1]*t:AX[d][k]},V=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[id(i,j,k)]=f([AX[0][i],AX[1][j],AX[2][k]]);
  const vi=new Int32Array(V.length).fill(-1),P=[],I=[];const g=p=>{const e=.002,a=[0,1,2].map(d=>{const q=[...p],r=[...p];q[d]+=e;r[d]-=e;return f(q)-f(r)}),l=Math.hypot(...a);return a.map(x=>x/l)};
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let s=[0,0,0],c=0;const v=(a,b,d)=>V[id(i+a,j+b,k+d)];for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(const [A,B] of[[[0,a,b],[1,a,b]],[[a,0,b],[a,1,b]],[[a,b,0],[a,b,1]]]){const x=v(...A),y=v(...B);if(x<0!==y<0){const t=x/(x-y);for(let d=0;d<3;d++)s[d]+=A[d]+(B[d]-A[d])*t;c++}}
    if(c){let p=[at(0,i+s[0]/c),at(1,j+s[1]/c),at(2,k+s[2]/c)];for(let r=0;r<2;r++){const q=g(p),d=f(p);p=p.map((x,m)=>x-q[m]*d*.8)}vi[id(i,j,k)]=P.length;P.push(p)}}
  const quad=(a,b,c,d,fl)=>{if(fl)I.push(a,b,c,a,c,d);else I.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=V[id(i,j,k)]<0;if(a!==V[id(i+1,j,k)]<0)quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],a);if(a!==V[id(i,j+1,k)]<0)quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],a);if(a!==V[id(i,j,k+1)]<0)quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],a)}
  return{P,I,Nn:P.map(g)}}
const lo=[-.24,-.03,-.52],hi=[.24,.95,.6];
// finer around the head: warp isn't worth it, just use a fine grid
const D=mesh(sdf,lo,hi,[.0105,y=>y>.66?.0085:.0165,z=>z>.29?.0085:.0165]);
const paint=p=>{const [x,y,z]=p,ax=Math.abs(x),n=.022*fbm2(x*22+3,z*22+y*17,3);const W=[.74,.735,.72],G=[.115,.118,.128],K=[.032,.032,.036];const mix=(a,b,t)=>a.map((q,i)=>lerp(q,b[i],t));
  let len=1,c;
  const head=z>.30&&y>.655||z>.40;
  if(head){len=.42;const cap=smooth(-.006,.008,(y-.772)+n*.35-Math.max(0,z-.40)*.35+Math.max(0,.016-ax)*1.9-Math.max(0,ax-.052)*.5*(z>.36?1:0));c=mix(W,mix(G,K,.55),cap);
    const brow=Math.hypot(ax-.027,(y-.79)*1.2,(z-.425)*.6);c=mix(W,c,smooth(.009,.014,brow));
    const muz=smooth(.012,.003,ax)*smooth(.735,.745,y)*smooth(.40,.43,z);c=mix(c,G,muz*.8);
    const socket=Math.hypot(ax-.0315,(y-.763)*1.25,(z-.44)*.8);c=mix(K,c,smooth(.0125,.018,socket));
    if(y>.82&&z<.36){const inner=z>.337&&ax<.066&&ax>.036;c=inner?mix(W,[.55,.42,.38],.45):K;len=.22}
    if(z>.47)len=.12;if(Math.hypot(ax-.0315,y-.763,z-.44)<.018)len=.0;if(z<.36&&y<.8)len=.8;if(z>.53&&y>.705)len=0}
  else if(z<-.33&&y>.56||y>.66&&z<-.2){len=1.9;const t=smooth(-.02,.03,n+(z+.46)*-.0+((y-.70)*.8)-(z>-.36?.05*(y<.76):0));c=mix(W,mix(G,K,.5),clamp(.25+t));if(z>-.29)c=mix(c,W,.7)}
  else{const line=.455+n*1.3+.04*Math.sin(z*9+1)-(z>.17?-(z-.17)*1.3:0);const t=smooth(-.03,.03,y-line);c=mix(W,mix(G,K,smooth(.50,.60,y+n)),t);len=y<.36&&(z>.0||y<.3)?.3:y<.43?.95:1.05;if(z>.2&&y>.4)len=1.45;if(y<.08)len=.2;if(y<.012)len=0}
  return[...c,len]};
const out={p:[],n:[],c:[],w:[],b:[]};D.P.forEach((p,i)=>{out.p.push(...p);out.n.push(...D.Nn[i]);out.c.push(...paint(p));
  const w=new Array(BONES.length).fill(0);for(const c of C){const d=Math.max(0,cone(p,c[1],c[2],c[3],c[4]));w[N[c[0]]]=Math.max(w[N[c[0]]],1/(d+.006)**3)}
  // left and right legs never pull on each other
  for(const b in N){if(/L$/.test(b)&&p[0]<0||/R$/.test(b)&&p[0]>0)w[N[b]]=0;if(/arm|fore|paw/.test(b)&&p[2]<0||/thigh|shin|hock/.test(b)&&p[2]>-.05)w[N[b]]=0}
  if(p[2]>.2&&p[1]>.80&&Math.abs(p[0])>.012&&p[2]<.37){const t=smooth(.795,.825,p[1]);const e=p[0]>0?N.earL:N.earR,s=w.reduce((a,b)=>a+b);w.forEach((v,j)=>w[j]=v/s*(1-t));w[e]=t}
  const o=w.map((v,j)=>[v,j]).sort((a,b)=>b[0]-a[0]).slice(0,4),s=o.reduce((a,b)=>a+b[0],0);out.b.push(...o.map(q=>q[1]));out.w.push(...o.map(q=>q[0]/s))});
// mitten for each hand (mirrored in the page)
const mit=p=>{let d=cone(p,[0,-.012,.03],[0,.0,-.03],.036,.036);const e=Math.hypot((p[0])/1.0,(p[1]+.004)/1.12,(p[2]+.012)/1.2)-.04;d=smin(d,e,.03);d=smin(d,cone(p,[-.018,.03,.005],[-.012,.045,-.05],.015,.0135),.014);return smin(d,cone(p,[0,-.02,.06],[0,-.032,.088],.035,.037),.012)};
const Mi=mesh(mit,[-.07,-.09,-.09],[.07,.08,.17],.008);
const head={},parts=[];let at=0;const put=t=>{const b=Buffer.from(t.buffer,t.byteOffset,t.byteLength),pad=(4-b.length%4)%4;parts.push(b,Buffer.alloc(pad));const o=at;at+=b.length+pad;return[o,t.length]};const f=a=>put(new Float32Array(a));
head.dog={p:f(out.p),n:f(out.n),c:f(out.c),w:f(out.w),b:put(new Uint8Array(out.b)),i:put(new Uint32Array(D.I))};head.mitt={p:f(Mi.P.flat()),n:f(Mi.Nn.flat()),i:put(new Uint32Array(Mi.I))};
const js=Buffer.from(JSON.stringify(head)),p4=Buffer.alloc((4-js.length%4)%4,32),len=Buffer.alloc(4);len.writeUInt32LE(js.length+p4.length);fs.writeFileSync('site/data/husky.bin',Buffer.concat([len,js,p4,...parts]));console.log('dog verts',D.P.length,'tris',D.I.length/3,'mitt',Mi.I.length/3);
