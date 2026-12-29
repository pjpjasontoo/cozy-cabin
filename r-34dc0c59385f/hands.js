// Your hands: one sculpted hand, bent at every joint, its fingers closing on whatever it holds, and the arm behind it.
import * as T from './lib/three.module.js';import {skin} from './shaders.js';import {FINGERS,WRIST,BONES,N,bone,half} from './handrig.js';import {POSE} from './poses.js';import {clamp,lerp,smooth} from './layout.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),A3=a=>V(...a),PI=Math.PI,E=(x,y,z,o='YXZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,o)),HW=A3(WRIST);
const M4=()=>new T.Matrix4(),RE=FINGERS.map(F=>F.S.slice(0,3).map(s=>M4().makeBasis(A3(F.l),A3(F.u),A3(F.d).negate()).setPosition(A3(F.at).addScaledVector(A3(F.d),s)))),RI=RE.map(r=>r.map(m=>m.clone().invert())),STEP=RE.map((r,i)=>r.map((m,j)=>j?RI[i][j-1].clone().multiply(m):m));
// turn a joint: bend toward the palm, spread toward the thumb, twist
const jq=(b,s=0,t=0)=>E(-b,s,t),ONE=new T.Quaternion();
const fk=(p,cb)=>{for(let i=0;i<5;i++){let W=M4();for(let j=0;j<3;j++){const q=i<4?(j?jq(p[i*4+1+j]):jq(p[i*4],p[i*4+1])):j?jq(p[18+j]):jq(p[16],p[17],p[18]),b=W.clone().multiply(STEP[i][j]);cb(i,j,b,q);W=b.multiply(M4().makeRotationFromQuaternion(q))}cb(i,3,W)}};
// joints and tips, for working out a grasp
export const pts=p=>{const o=[];fk(p,(i,j,m)=>{(o[i]??=[])[j]=j<3?V().setFromMatrixPosition(m):V(0,0,-FINGERS[i].L[2]).applyMatrix4(m)});return o};
const mixp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
export const handGeo=D=>{const g=new T.BufferGeometry(),f=(n,a,s,z)=>g.setAttribute(n,new T.BufferAttribute(a,s,z));f('position',D.p,3);f('normal',D.n,3,true);f('hw',D.w,4,true);f('hb',D.b,4);f('aF',D.c,4);f('aM',D.a,4,true);g.setIndex(new T.BufferAttribute(D.i,1));return g};
export class Hand{
  constructor(scene,geo,k){this.k=k;this.mat=skin();this.B=this.mat.uniforms.uB.value;this.mesh=new T.Mesh(geo,this.mat);this.mesh.frustumCulled=false;this.mesh.visible=false;scene.add(this.mesh);this.p=[...POSE.relax.p];this.now=null;this.ph=k*2;this.fore=new T.Quaternion();this.bones()}
  // move toward a pose; the first moment you see a hand it is already there
  to(p,dt=0,rate=9){const q=Array.isArray(p)?p:POSE[p].p;if(!this.mesh.visible||!dt)this.p=[...q];else{const k=1-Math.exp(-dt*rate);this.p=mixp(this.p,q,k)}}
  bones(t=0){const B=this.B,p=[...this.p];for(let i=0;i<4;i++){p[i*4]+=.012*Math.sin(t*.9+i*1.7+this.ph);p[i*4+2]+=.010*Math.sin(t*.7+i*2.3+this.ph)}
    B[1].identity();B[0].makeRotationFromQuaternion(this.fore);{const c=HW.clone().applyMatrix4(B[0]);B[0].setPosition(HW.x-c.x,HW.y-c.y,HW.z-c.z)}
    const s=V(1,1,1);fk(p,(i,j,m,q)=>{if(j>2)return;const at=M4().makeRotationFromQuaternion(q);B[bone(i,j)].copy(m).multiply(at).multiply(RI[i][j]);B[half(i,j)].copy(m).multiply(at.makeRotationFromQuaternion(ONE.clone().slerp(q,.5))).multiply(RI[i][j])});
    let c=0;for(let i=0;i<4;i++)c+=p[i*4]+p[i*4+2];this.mat.uniforms.uCurl.value=clamp((c-1.6)/6)}
  // put the whole hand somewhere; f: which way the forearm points, in the world
  place(P,q,s=1,f=null,t=0){const m=this.mesh;m.visible=true;m.position.copy(P);m.quaternion.copy(q);m.scale.set(this.k*s,s,s);if(f){const v=f.clone().applyQuaternion(q.clone().invert());v.x*=this.k;this.fore.setFromUnitVectors(V(0,0,1),v.normalize())}else this.fore.identity();this.bones(t)}
  get wrist(){return HW.clone().multiply(this.mesh.scale).applyQuaternion(this.mesh.quaternion).add(this.mesh.position)}
  // follow a tracked hand, joint by joint. at(name): that joint's place seen from the wrist
  follow(at){const p=[...POSE.relax.p],un=(i,v)=>{v.x*=this.k;return v.transformDirection(RI[i][0])},J=['index-finger','middle-finger','ring-finger','pinky-finger'];
    const go=(i,a,b,c,d,k,o)=>{const u=un(i,b.clone().sub(a)),v=un(i,c.clone().sub(b)),w=un(i,d.clone().sub(c)),bend=Math.atan2(-u.y,-u.z);p[k]=clamp(bend,-.5,1.7);p[k+1]=clamp(Math.asin(clamp(-u.x,-1,1)),-.9,.9)*(i<4?smooth(1.4,.6,bend):1);p[o]=clamp(Math.acos(clamp(u.dot(v),-1,1)),0,1.9);p[o+1]=clamp(Math.acos(clamp(v.dot(w),-1,1)),0,1.4)};
    J.forEach((n,i)=>{const q=['phalanx-proximal','phalanx-intermediate','phalanx-distal','tip'].map(s=>at(n+'-'+s));if(q.every(Boolean))go(i,...q,i*4,i*4+2)});{const q=['metacarpal','phalanx-proximal','phalanx-distal','tip'].map(s=>at('thumb-'+s));if(q.every(Boolean))go(4,...q,16,19)}this.p=p}}
const basis=(x,y,z)=>new T.Quaternion().setFromRotationMatrix(M4().makeBasis(x,y,z));
// back of the hand along n, fingers along d
export const facing=(n,d)=>{n=n.clone().normalize();const z=d.clone().addScaledVector(n,-d.dot(n)).normalize().negate();return basis(V().crossVectors(n,z),n,z)};
// a bare arm: sleeve above the elbow, sleeve below it, and the hand. S shoulder, P where the thing held is
export class Arm{
  constructor(scene,geo,k){this.k=k;this.h=new Hand(scene,geo,k)}
  // o.pose, o.q (the hand's own bearing) or o.along (what it wraps round) or o.roll; o.pole, o.up, o.s, o.r (reach), o.dt, o.t
  set(S,P,o){const k=this.k,s=o.s??1,la=.29*s,lf=.255*s,g=V(...(o.g||POSE[o.pose].g));g.x*=k;const w0=HW.clone();w0.x*=k;w0.sub(g).multiplyScalar(s);let W=P,q=o.q,El,r;
    for(let n=0;n<3;n++){const v=W.clone().sub(S),d=v.length();r=Math.max(1,d/(la+lf)*1.02);const a=la*r,f=lf*r,X=clamp((a*a-f*f+d*d)/(2*d),-a,a),H=Math.sqrt(Math.max(0,a*a-X*X)),dir=v.divideScalar(d),pole=o.pole.clone();pole.addScaledVector(dir,-pole.dot(dir)).normalize();El=S.clone().addScaledVector(dir,X).addScaledVector(pole,H);
      if(!o.q){const back=El.clone().sub(n?W:P).normalize();if(o.along){const x=o.along.clone().normalize();if(x.dot(V(k,0,0).applyQuaternion(o.body))<0)x.negate();const side=back.dot(x),z=back.addScaledVector(x,-side),slant=clamp(Math.atan2(side,z.length()),-.75,.75);z.normalize();q=basis(x,V().crossVectors(z,x),z).multiply(E(0,slant,0));/* a grip lies aslant, toward the elbow */if(o.tip)q.multiply(E(o.tip,0,0))}else{const m=M4().lookAt(back,V(),o.up);q=new T.Quaternion().setFromRotationMatrix(m).multiply(E(0,0,((o.roll||0)-PI/2)*k,'XYZ'))}}
      W=w0.clone().applyQuaternion(q).add(P)}
    this.El=El;this.W=W;this.r=r;this.h.to(o.p||o.pose,o.dt,o.rate);this.h.place(P.clone().sub(g.multiplyScalar(s).applyQuaternion(q)),q,s,El.clone().sub(W),o.t||0);return this}
  // lay the sleeves along it
  sleeves(fore,up,S,u,s=1){const M=M4(),k=this.k;fore.position.copy(this.W);fore.quaternion.setFromRotationMatrix(M.lookAt(this.El,this.W,u));fore.scale.set(k*s,s,s*this.r);up.position.copy(this.El);up.quaternion.setFromRotationMatrix(M.lookAt(S,this.El,u));up.scale.set(k*s,s,s*this.r);fore.visible=up.visible=true}
  hide(){this.h.mesh.visible=false}
}
