import * as T from 'three';
import {rng,fbm2,noise2} from '../site/layout.js';
export const M={PLANK:0,LOG:1,STONE:2,SNOW:3,KNIT:4,WEAVE:5,SHAG:6,SMOOTH:7,SHADE:8,EMBER:9,METAL:10};
export const hex=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]};
const R=rng(5);
export class Mesh{
  constructor(){this.p=[];this.n=[];this.uv=[];this.c=[];this.m=[];this.i=[];this.x=new T.Matrix4();this.noOcc=new Set()}
  at(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){this.x.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?new T.Vector3(s,s,s):new T.Vector3(...s));return this}
  get count(){return this.p.length/3}
  v(p,n,u,v,c,m){const a=p.clone().applyMatrix4(this.x),b=n.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(this.x)).normalize();
    this.p.push(a.x,a.y,a.z);this.n.push(b.x,b.y,b.z);this.uv.push(u,v);this.c.push(...c);this.m.push(m);return this.count-1}
  t(a,b,c){const P=i=>new T.Vector3().fromArray(this.p,i*3),N=i=>new T.Vector3().fromArray(this.n,i*3);
    const A=P(a),g=P(b).sub(A).cross(P(c).sub(A));if(g.lengthSq()<1e-16)return;
    if(g.dot(N(a).add(N(b)).add(N(c)))<0)this.i.push(a,c,b);else this.i.push(a,b,c)}
  // rounded box centred on the current transform
  box(w,h,d,o={}){const {r=.008,seg=.1,c=[.5,.5,.5],m=0,us=1,wob=0,jit=.08,skip=''}=o;const H=[w/2,h/2,d/2],rr0=Math.min(r,...H.map(x=>x*.98)),rr=rr0<.0075?0:rr0;
    const k=1+(R()-.5)*2*jit,col=c.map(x=>x*k),ou=R()*7,ov=R()*7,sd=R()*99;
    const list=(L)=>{if(rr<.0075){const n=Math.max(1,Math.round(2*L/seg)),a=[];for(let i=0;i<=n;i++)a.push(-L+2*L*i/n);return a}const a=[-L];if(rr>.045)a.push(-L+rr*.4);a.push(-L+rr);const n=Math.max(1,Math.round((2*L-2*rr)/seg));for(let i=1;i<n;i++)a.push(-L+rr+(2*L-2*rr)*i/n);if(L-rr>1e-4)a.push(L-rr);if(rr>.045)a.push(L-rr*.4);a.push(L);return a};
    const names=['x','y','z'];
    for(let ax=0;ax<3;ax++)for(const s of[-1,1]){if(skip.includes((s<0?'-':'+')+names[ax]))continue;
      let a=(ax+1)%3,b=(ax+2)%3;if(H[b]>H[a])[a,b]=[b,a];
      const A=list(H[a]),B=list(H[b]),base=this.count;
      for(const va of A)for(const vb of B){const p=[0,0,0];p[ax]=s*H[ax];p[a]=va;p[b]=vb;
        const q=p.map((x,i)=>Math.max(-H[i]+rr,Math.min(H[i]-rr,x))),n=rr?new T.Vector3(p[0]-q[0],p[1]-q[1],p[2]-q[2]).normalize():new T.Vector3(ax===0?s:0,ax===1?s:0,ax===2?s:0);
        const P=new T.Vector3(q[0]+n.x*rr,q[1]+n.y*rr,q[2]+n.z*rr);
        if(wob){const f=2.6/Math.max(w,h,d);const e=fbm2(P.x*f*1.7+sd+P.z*f,P.y*f*1.7+P.z*f*1.3+sd,3);P.addScaledVector(new T.Vector3(P.x/H[0],P.y/H[1],P.z/H[2]).multiplyScalar(.6).add(n),e*wob)}
        this.v(P,n,(va+ou)*us,(vb+ov+ax*.37)*us,col,m)}
      for(let i=0;i<A.length-1;i++)for(let j=0;j<B.length-1;j++){const k=base+i*B.length+j;this.t(k,k+1,k+B.length+1);this.t(k,k+B.length+1,k+B.length)}
      if(wob)this.renormal(base)}
    return this}
  renormal(b){/* light touch: recompute smooth normals for verts >= b */
    const N=new Float32Array((this.count-b)*3);for(let i=this.i.length-3;i>=0&&this.i[i]>=b;i-=3){const [a,c,d]=this.i.slice(i,i+3),P=k=>new T.Vector3().fromArray(this.p,k*3),A=P(a),g=P(c).sub(A).cross(P(d).sub(A));for(const k of[a,c,d]){N[(k-b)*3]+=g.x;N[(k-b)*3+1]+=g.y;N[(k-b)*3+2]+=g.z}}
    for(let k=b;k<this.count;k++){const v=new T.Vector3().fromArray(N,(k-b)*3);if(v.lengthSq()<1e-18)continue;v.normalize();const o=new T.Vector3().fromArray(this.n,k*3);v.lerp(o,.35).normalize();v.toArray(this.n,k*3)}}
  // log from a to b
  log(a,b,rad,o={}){const {c=[.4,.25,.13],m=M.LOG,seg=.12,rs=12,capc=[.62,.44,.26],jit=.1,wob=.03}=o;
    const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B);if(L<.02)return this;const d=B.clone().sub(A).normalize(),u=Math.abs(d.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
    const s=new T.Vector3().crossVectors(d,u).normalize();u.crossVectors(s,d);const n=Math.max(1,Math.round(L/seg)),k=1+(R()-.5)*2*jit,col=c.map(x=>x*k),sd=R()*50,ou=R()*9;
    const base=this.count;for(let i=0;i<=n;i++)for(let j=0;j<=rs;j++){const t=j/rs*Math.PI*2,q=s.clone().multiplyScalar(Math.cos(t)).addScaledVector(u,Math.sin(t));
      const rr=rad*(1+wob*noise2(i/n*L*2+sd,Math.cos(t)*1.3+sd));this.v(A.clone().addScaledVector(d,L*i/n).addScaledVector(q,rr),q,ou+L*i/n,j/rs,col,m)}
    for(let i=0;i<n;i++)for(let j=0;j<rs;j++){const e=base+i*(rs+1)+j;this.t(e,e+1,e+rs+2);this.t(e,e+rs+2,e+rs+1)}
    for(const [C,sg] of[[A,-1],[B,1]]){const nn=d.clone().multiplyScalar(sg),ce=this.v(C.clone().addScaledVector(nn,rad*.04),nn,.5,.5,capc.map(x=>x*k*.8),M.SMOOTH),f=this.count;
      for(let j=0;j<=rs;j++){const t=j/rs*Math.PI*2;this.v(C.clone().addScaledVector(s,Math.cos(t)*rad).addScaledVector(u,Math.sin(t)*rad),nn,Math.cos(t)*.3,Math.sin(t)*.3,capc.map(x=>x*k),M.SMOOTH)}
      for(let j=0;j<rs;j++)this.t(ce,f+j,f+j+1)}
    return this}
  // a bent, tapering tube through points
  tube(pts,rad,o={}){const {n=24,rs=7,c=[.4,.3,.2],m=M.LOG,us=1}=o,cv=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),!!o.closed),fr=cv.computeFrenetFrames(n,!!o.closed),R_=typeof rad==='number'?()=>rad:rad;
    return this.grid(n,rs,(u,v)=>{const p=cv.getPointAt(Math.min(1,u)),k=Math.min(n-1,Math.floor(u*n)),t=u*n-k,N=fr.normals[k].clone().lerp(fr.normals[k+1],t).normalize(),B=fr.binormals[k].clone().lerp(fr.binormals[k+1],t).normalize(),a=v*6.28318,r=R_(u);p.addScaledVector(N,Math.cos(a)*r).addScaledVector(B,Math.sin(a)*r);return[p.x,p.y,p.z]},{c,m,us:us*4,vs:.3,col:o.col,flip:false,out:cv})}
  // surface from a function (u,v in 0..1) -> [x,y,z]; two-sided cloth when thick>0
  grid(nu,nv,fn,o={}){const {c=[.5,.5,.5],m=5,us=1,vs=1,flip=false,col=null}=o,base=this.count,e=1e-3;
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,P=new T.Vector3(...fn(u,v)),u0=Math.max(0,u-e),u1=Math.min(1,u+e),v0=Math.max(0,v-e),v1=Math.min(1,v+e);
      const n=new T.Vector3(...fn(u1,v)).sub(new T.Vector3(...fn(u0,v))).cross(new T.Vector3(...fn(u,v1)).sub(new T.Vector3(...fn(u,v0))));if(n.lengthSq()<1e-20)n.set(0,1,0);n.normalize();if(flip)n.negate();if(o.out){const q=o.out.getPointAt(u);if(n.dot(P.clone().sub(q))<0)n.negate()}
      this.v(P,n,u*us,v*vs,col?col(u,v,P):c,m)}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const k=base+i*(nv+1)+j;this.t(k,k+1,k+nv+2);this.t(k,k+nv+2,k+nv+1)}return this}
  lathe(prof,o={}){const {n=20}=o,L=prof.length-1;let ar=0;for(let i=0;i<L;i++)ar+=(prof[i][0]+prof[i+1][0])*(prof[i+1][1]-prof[i][1]);const down=ar<0;return this.grid(L*(o.sub||1),n,(u,v)=>{const f=u*L,i=Math.min(L-1,Math.floor(f)),t=f-i,r=prof[i][0]*(1-t)+prof[i+1][0]*t,y=prof[i][1]*(1-t)+prof[i+1][1]*t,a=v*Math.PI*2;return[Math.cos(a)*r,y,Math.sin(a)*r]},{...o,flip:down!==!!o.inner})}
  ball(rx,ry,rz,o={}){const s=o.sub||12;return this.grid(s,s*2,(u,v)=>{const a=u*Math.PI,b=v*6.28318;return[Math.sin(a)*Math.cos(b)*rx,Math.cos(a)*ry,Math.sin(a)*Math.sin(b)*rz]},{...o,flip:true})}
}
