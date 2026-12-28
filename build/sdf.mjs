import {clamp,lerp} from '../site/layout.js';
// Smooth shapes from blended rounded cones, turned into a mesh.
export const cone=(p,a,b,ra,rb)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],L=d[0]**2+d[1]**2+d[2]**2||1e-9,t=clamp((v[0]*d[0]+v[1]*d[1]+v[2]*d[2])/L);return Math.hypot(v[0]-d[0]*t,v[1]-d[1]*t,v[2]-d[2]*t)-lerp(ra,rb,t)};
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const span=(a,b,h)=>{const o=[a];while(o.at(-1)<b){const x=o.at(-1);o.push(x+(typeof h==='number'?h:h(x)))}return o};
export function mesh(f,lo,hi,h){const AX=[0,1,2].map(i=>span(lo[i],hi[i],Array.isArray(h)?h[i]:h)),n=AX.map(a=>a.length),[nx,ny,nz]=n,at=(d,i)=>{const k=Math.floor(i),t=i-k;return t?AX[d][k]*(1-t)+AX[d][k+1]*t:AX[d][k]},V=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[id(i,j,k)]=f([AX[0][i],AX[1][j],AX[2][k]]);
  const vi=new Int32Array(V.length).fill(-1),P=[],I=[];const g=p=>{const e=.002,a=[0,1,2].map(d=>{const q=[...p],r=[...p];q[d]+=e;r[d]-=e;return f(q)-f(r)}),l=Math.hypot(...a);return a.map(x=>x/l)};
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let s=[0,0,0],c=0;const v=(a,b,d)=>V[id(i+a,j+b,k+d)];for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(const [A,B] of[[[0,a,b],[1,a,b]],[[a,0,b],[a,1,b]],[[a,b,0],[a,b,1]]]){const x=v(...A),y=v(...B);if(x<0!==y<0){const t=x/(x-y);for(let d=0;d<3;d++)s[d]+=A[d]+(B[d]-A[d])*t;c++}}
    if(c){let p=[at(0,i+s[0]/c),at(1,j+s[1]/c),at(2,k+s[2]/c)];for(let r=0;r<2;r++){const q=g(p),d=f(p);p=p.map((x,m)=>x-q[m]*d*.8)}vi[id(i,j,k)]=P.length;P.push(p)}}
  const quad=(a,b,c,d,fl)=>{if(fl)I.push(a,b,c,a,c,d);else I.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=V[id(i,j,k)]<0;if(a!==V[id(i+1,j,k)]<0)quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],a);if(a!==V[id(i,j+1,k)]<0)quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],a);if(a!==V[id(i,j,k+1)]<0)quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],a)}
  return{P,I,Nn:P.map(g)}}
