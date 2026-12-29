// Coming in from the cold: gloves, one boot, the other boot, coat, hat, each taken off by hand and put in its place. Runs backwards to dress again.
import * as T from './lib/three.module.js';import {gear} from './shaders.js';import {Arm,handGeo} from './hands.js';import {POSE} from './poses.js';import {PEGS,clamp,smooth} from './layout.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),E=(t,a,b)=>smooth(a,b,t);
const B0=2.7,B1=5.5,C0=8.3,H0=11.8,END=14.6;                    // when each piece starts
const pose=(p,q,s)=>({p,q,s}),mix=(a,b,k)=>k<=0?a:k>=1?b:pose(a.p.clone().lerp(b.p,k),a.q.clone().slerp(b.q,k),a.s+(b.s-a.s)*k);
export class Wardrobe{
  constructor(W,scene,snd,flurry){this.snd=snd;this.flurry=flurry;this.t=0;this.dir=0;this.rate=1;this.yaw=Math.PI;this.wet=gear();this.dry=gear();this.dry.uniforms.uSnow.value=0;const G=this.root=new T.Group();scene.add(G);
    this.geo={};this.hand=handGeo(W.hand);for(const k in W){if(k==='hand')continue;const m=W[k],g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(m.p,3));g.setAttribute('normal',new T.BufferAttribute(m.n,3));g.setAttribute('coat',new T.BufferAttribute(m.c,4));g.setIndex(new T.BufferAttribute(m.i,1));this.geo[k]=g}
    const mk=(k,m,p=G)=>{const o=new T.Mesh(this.geo[k],m);o.frustumCulled=false;p.add(o);return o};
    this.body=new T.Group();G.add(this.body);mk('shirt',this.dry,this.body);this.coat=mk('coat',this.wet,this.body);
    this.legs=[1,-1].map(s=>{const hip=new T.Group(),knee=new T.Group();hip.position.set(s*.097,.84,.08);knee.position.y=-.34;hip.add(knee);this.body.add(hip);mk('thigh',this.wet,hip);mk('shin',this.wet,knee);return{hip,knee}});
    this.boots=[mk('boot',this.wet),mk('boot',this.wet)];this.gloves=[mk('glove',this.wet),mk('glove',this.wet)];this.parka=mk('parka',this.wet);this.hat=mk('hat',this.wet);
    this.arms=[1,-1].map(s=>({s,arm:new Arm(scene,this.hand,s),fore:mk('armOn',this.wet),up:mk('upOn',this.wet)}));
    const z=PEGS.z-.01;this.home={parka:pose(V(PEGS.x,PEGS.y-.03,z-.03),Q(),.86),hat:pose(V(PEGS.x-.2,PEGS.y+.235,z-.02),Q(0,.12),.95),boots:[pose(V(PEGS.x-.085,.03,2.11),Q(0,.16),.98),pose(V(PEGS.x+.10,.03,2.10),Q(0,-.10),.98)],gloves:[pose(V(PEGS.x+.165,PEGS.y+.235,z-.03),Q(0,.1),.9),pose(V(PEGS.x+.235,PEGS.y+.235,z-.035),Q(0,-.15),.9)]};
    const S=snd;this.cues=[[.75,()=>S.cloth(3,.05)],[1.5,()=>S.cloth(3,.05)],[2.2,()=>S.cloth(2,.04)],
      ...[B0,B1].flatMap(b=>[[b+.95,()=>S.tug()],[b+2.52,()=>S.bootDrop()]]),[C0+.5,()=>S.zip()],[C0+1.4,()=>S.cloth(8,.08)],[C0+3.0,()=>S.cloth(4,.07)],[H0+.4,()=>S.cloth(2,.04)],[H0+1.25,()=>{S.brush();this.puff()}],[H0+2.15,()=>S.cloth(2,.05)]]}
  get on(){return this.dir>0?false:this.dir<0?true:this.t<=0}    // dressed, or about to be
  get busy(){return this.dir!==0}
  get snow(){return this.wet.uniforms.uSnow}
  start(){if(this.busy)return;this.dir=this.t>0?-1:1;this.rate=this.dir>0?1:1.7}
  hurry(){this.rate=6}
  puff(){if(this.snow.value<.25)return;const u=this.flurry.material.uniforms,p=this.hat.position;u.uT0.value=u.uTime.value-.3;u.uAt.value.set(p.x,p.y-.55,p.z,0)}
  update(dt,{head,floor,heading,isIn,show,stoop=0}){head=stoop?head.clone().setY(head.y+stoop):head;
    if(this.dir){const was=this.t,n=this.t=clamp(this.t+dt*this.dir*this.rate,0,END);for(const [c,f] of this.cues)if(this.rate<5&&(was<c&&n>=c||was>c&&n<=c))f();if(n<=0||n>=END){this.dir=0}}
    const t=this.t,b=this.body,s=clamp((head.y-floor)/1.65,.55,1.15);
    const want=this.busy?Math.PI:heading+Math.PI;let q=want-this.yaw;q=((q+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;this.yaw+=q*Math.min(1,dt*(this.busy?9:5));
    b.visible=show;b.rotation.y=this.yaw;b.scale.setScalar(s);b.position.set(head.x+Math.sin(this.yaw)*.07,floor-stoop,head.z+Math.cos(this.yaw)*.07);
    const u=this.snow;u.value=clamp(u.value+(isIn?-dt/(t>0?110:150):dt/40));
    const loc=(x,y,z)=>V(x,y,z).multiplyScalar(s).applyQuaternion(b.quaternion).add(b.position),bq=b.quaternion;
    // ---- boots: the knee comes up, the boot is pulled off, carried over and dropped on its board
    const grips=[];[B0,B1].forEach((b0,i)=>{const w=t-b0,L=this.legs[i],sd=i?-1:1,lift=E(w,.05,.8)*(1-E(w,1.55,2.3));L.hip.rotation.x=1.95*lift;L.hip.rotation.z=-sd*.10*lift;L.knee.rotation.x=-1.78*lift});
    b.updateMatrixWorld(true);
    [B0,B1].forEach((b0,i)=>{const w=t-b0,L=this.legs[i],m=this.boots[i],sd=i?-1:1,H=this.home.boots[i];const p=V(0,-.50-.30*E(w,.95,1.5),-.06).applyMatrix4(L.knee.matrixWorld),wq=new T.Quaternion();L.knee.getWorldQuaternion(wq);let P=pose(p,wq,s);
      P=mix(P,pose(loc(sd*.03,.98,-.47),bq.clone(),s),E(w,1.45,1.9));const above=pose(V(H.p.x,.52,H.p.z-.04),H.q,H.s);P=mix(P,above,E(w,1.9,2.35));if(w>2.35){const f=clamp((w-2.35)/.2);P=pose(above.p.clone().lerp(H.p,f*f),H.q,H.s)}
      this.set(m,P,show||w>=2.55);grips.push(k=>{const g=V(k*.062,.215,.055).multiplyScalar(P.s).applyQuaternion(P.q).add(P.p);if(w>2.35)g.set(H.p.x-k*.06,.735,H.p.z-.05);return g})});
    // ---- coat
    {const c=t-C0,off=E(c,1.35,2.05);this.coat.visible=c<2.05;this.coat.position.set(0,-.10*off,.26*off);this.coat.scale.set(1+.22*E(c,1.1,1.6),1,1);const H=this.home.parka;let P=pose(loc(.36,1.16,.08),bq.clone().multiply(Q(0,-1.0,-.35)),s*.9);P=mix(P,pose(loc(.02,1.42,-.42),bq.clone().multiply(Q(0,Math.PI,0)),s*.88),E(c,2.05,2.65));P=mix(P,H,E(c,2.65,3.1));if(c>3.1)P=pose(P.p,H.q.clone().multiply(Q(0,0,.10*Math.exp(-(c-3.1)*2)*Math.sin((c-3.1)*7))),P.s);this.set(this.parka,P,c>=2.05);
      this.gCoat=k=>V(-k*.13,-.13,-.12).multiplyScalar(P.s).applyQuaternion(P.q).add(P.p)}
    // ---- hat
    {const h=t-H0,H=this.home.hat,up=bq.clone();let P=pose(loc(0,1.80,.0),up,s);P=mix(P,pose(loc(0,1.80,-.34),up.clone().multiply(Q(-.4)),s),E(h,.5,.85));P=mix(P,pose(loc(0,1.47,-.42),up.clone().multiply(Q(-.25)),s),E(h,.8,1.2));const sh=E(h,1.2,1.3)*(1-E(h,1.6,1.75));P=pose(P.p.clone().add(V(0,.022*Math.sin(h*34)*sh,0)),P.q.clone().multiply(Q(0,0,.22*Math.sin(h*34)*sh)),P.s);P=mix(P,H,E(h,1.75,2.2));this.set(this.hat,P,h>=.5);
      this.gHat=k=>(h<.5?loc(k*.115,1.72,-.04):V((h>1.95?-k:k)*.10,-.07,-.10).multiplyScalar(P.s).applyQuaternion(P.q).add(P.p))}
    // ---- hands, each a list of moments and places
    const rest=k=>loc(k*.24,.92,-.20),near=(k,o=0)=>loc(k*(.045+o),1.17,-.37-(k<0?.02:0)),pegG=V(PEGS.x+.2,PEGS.y+.20,PEGS.z-.09),keys=k=>{const R=k>0,g=grips,K=[[0,rest(k)],[.6,near(k)],[.75,near(k)]];
      if(R)K.push([1.35,near(k)],[1.65,near(k,.13)],[2.2,pegG],[2.55,rest(k)]);else K.push([1.05,near(k,.13)],[1.35,near(k)],[1.5,near(k)],[2.0,rest(k)],[2.55,rest(k)]);
      [B0,B1].forEach((b0,i)=>K.push([b0+.15,rest(k)],[b0+.75,g[i](k)],[b0+2.4,g[i](k)],[b0+2.75,rest(k)]));
      K.push([C0,rest(k)],[C0+.45,loc(k*.035,1.31,-.13)],...(R?[[C0+1.1,loc(.03,.80,-.13)]]:[[C0+.9,loc(-.05,1.29,-.14)]]),[C0+1.35,loc(k*.11,1.24,-.13)],[C0+1.95,loc(k*.34,1.12,.0)],[C0+2.4,this.gCoat(k)],[C0+3.12,this.gCoat(k)],[C0+3.45,rest(k)],
        [H0,rest(k)],[H0+.45,this.gHat(k)],[H0+2.25,this.gHat(k)],[H0+2.7,rest(k)]);return K};
    const act=this.busy&&show,bare=[t>.95,t>1.6],coatOn=t<C0+1.7;this.arms.forEach((A,i)=>{A.fore.visible=A.up.visible=act;if(!act||!bare[i])A.arm.hide();if(!act)return;const k=A.s,K=keys(k);let j=0;while(j<K.length-1&&K[j+1][0]<=t)j++;const n=K[Math.min(j+1,K.length-1)],o=K[j],P=o[1].clone().lerp(n[1],n===o?1:E(t,o[0],n[0]));A.at=P;
      A.fore.geometry=this.geo[bare[i]?(coatOn?'cuffCoat':'cuffOff'):'armOn'];A.up.geometry=this.geo[coatOn?'upOn':'upOff'];const mt=!coatOn?this.dry:this.wet;A.fore.material=A.up.material=mt;
      const S=loc(k*.19,1.36,.07);if(bare[i]){const up=V(0,1,.45).applyQuaternion(bq),far=smooth(.05,.22,P.distanceTo(rest(k)));A.arm.set(S,P,{pose:far>.6?'hold':'ready',g:POSE.hold.g,pole:V(k*.7,-1,.25).applyQuaternion(bq),up,body:bq,s,dt,rate:10,t}).sleeves(A.fore,A.up,S,up,s);return}
      const d=P.distanceTo(S),r=Math.max(1,d/(.60*s)*1.02),a=.29*s*r,f=.31*s*r,x=clamp((a*a-f*f+d*d)/(2*d),-a,a),hgt=Math.sqrt(Math.max(0,a*a-x*x)),dir=P.clone().sub(S).normalize(),pole=V(k*.7,-1,.25).applyQuaternion(bq);pole.addScaledVector(dir,-pole.dot(dir)).normalize();const El=S.clone().addScaledVector(dir,x).addScaledVector(pole,hgt),M=new T.Matrix4(),up=V(0,1,.45).applyQuaternion(bq);
      M.lookAt(El,P,up);A.fore.position.copy(P);A.fore.quaternion.setFromRotationMatrix(M);A.fore.scale.set(k*s,s,s*r);M.lookAt(S,El,up);A.up.position.copy(El);A.up.quaternion.setFromRotationMatrix(M);A.up.scale.set(k*s,s,s*r)});
    // ---- gloves ride in the other hand until they reach the peg
    this.gloves.forEach((m,i)=>{const H=this.home.gloves[i],t0=i?1.6:.95,hold=this.arms[i===0&&t<1.45?1:0].at||rest(1);const P=mix(pose(hold.clone().add(V(i?.02:-.02,.02,.02)),H.q,H.s),H,E(t,2.0,2.3));this.set(m,P,t>=t0&&(act||t>=END))})}
  set(m,P,vis){m.visible=vis;m.position.copy(P.p);m.quaternion.copy(P.q);m.scale.setScalar(P.s)}
}
