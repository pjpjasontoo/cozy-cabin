import * as T from './lib/three.module.js';
import {BONES,EYE,NOSE} from './dogrig.js';import {fur,eye,shadow} from './shaders.js';import {DOGSPOT,BOWL,BEDDOG,floorAt,clamp,lerp,smooth,inside} from './layout.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),ID=Object.fromEntries(BONES.map((b,i)=>[b[0],i])),REST=BONES.map(b=>V(...b[2]));
const X=V(1,0,0),qx=a=>new T.Quaternion().setFromAxisAngle(X,a),eul=(p,y,r)=>new T.Quaternion().setFromEuler(new T.Euler(p,y,r,'YXZ'));
const mv=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export class Dog{
  constructor(d,shells){
    this.g=new T.Group();const bones=BONES.map(b=>{const k=new T.Bone();k.name=b[0];return k});BONES.forEach((b,i)=>{bones[i].position.copy(REST[i]);if(b[1]>=0){bones[i].position.sub(REST[b[1]]);bones[b[1]].add(bones[i])}});this.b=bones;
    const geo=new T.InstancedBufferGeometry();geo.setAttribute('position',new T.BufferAttribute(d.p,3));geo.setAttribute('normal',new T.BufferAttribute(d.n,3));geo.setAttribute('coat',new T.BufferAttribute(d.c,4));geo.setAttribute('skinWeight',new T.BufferAttribute(d.w,4));geo.setAttribute('skinIndex',new T.BufferAttribute(d.b,4));geo.setIndex(new T.BufferAttribute(d.i,1));
    // shell 0 is skin, the rest are layers of fur; interleaved so fewer still cover the full length
    const order=[0,1,.5,.75,.25,.875,.625,.375,.125].slice(0,shells+1);geo.setAttribute('shell',new T.InstancedBufferAttribute(new Float32Array(order),1));geo.instanceCount=order.length;
    this.mat=fur();const m=this.m=new T.SkinnedMesh(geo,this.mat);m.frustumCulled=false;m.add(bones[0]);const sk=new T.Skeleton(bones);m.updateMatrixWorld(true);m.bind(sk);this.g.add(m);
    // eyes and nose
    const P=[],N=[],L=[],K=[],I=[],S=[],W=[];const ball=(c,r,k)=>{const s=new T.SphereGeometry(1,18,12),o=P.length/3,q=s.attributes.position;const yaw=k?0:Math.sign(c[0])*.42;for(let i=0;i<q.count;i++){const v=V().fromBufferAttribute(q,i);L.push(v.x,v.y,v.z);const w=v.clone().multiply(V(...r)).applyAxisAngle(V(0,1,0),yaw);P.push(c[0]+w.x,c[1]+w.y,c[2]+w.z);const n=v.applyAxisAngle(V(0,1,0),yaw);N.push(n.x,n.y,n.z);K.push(k);S.push(ID.head,0,0,0);W.push(1,0,0,0)}for(const i of s.index.array)I.push(i+o)};
    ball(EYE,[.0118,.0118,.0118],0);ball([-EYE[0],EYE[1],EYE[2]],[.0118,.0118,.0118],0);ball(NOSE,[.0165,.0125,.012],1);
    const eg=new T.BufferGeometry();const f=(n,a,s)=>eg.setAttribute(n,new T.Float32BufferAttribute(a,s));f('position',P,3);f('normal',N,3);f('loc',L,3);f('kind',K,1);f('skinWeight',W,4);eg.setAttribute('skinIndex',new T.Uint16BufferAttribute(S,4));eg.setIndex(I);this.em=eye();const e=new T.SkinnedMesh(eg,this.em);e.frustumCulled=false;e.bind(sk,m.bindMatrix);this.g.add(e);
    this.sh=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shadow());this.sh.renderOrder=2;this.g.add(this.sh);
    // places along his back, and behind each ear, for a hand to follow
    {const top=(x,z)=>{let b=0,y=-9;for(let i=0;i<d.p.length/3;i++)if(Math.abs(d.p[i*3]-x)<.014&&Math.abs(d.p[i*3+2]-z)<.014&&d.p[i*3+1]>y){y=d.p[i*3+1];b=i}return b};this.spine=[.39,.34,.29,.24,.18,.10,.01,-.09,-.17].map(z=>top(0,z));this.ear=[top(.052,.285),top(-.052,.285)]}
    this.joy=0;this.scr=0;this.scrS=1;this.dreamT=30;this.dr=0;this.rouse=0;this.sighT=70;this.calm=0;
    this.pos=V(6.9,0,6.2);this.yaw=-2.3;this.speed=0;this.ph=0;this.lie=0;this.headDown=0;this.open=1;this.look=V(0,0,0);this.lookYaw=0;this.lookP=0;this.state='follow';this.t=0;this.wag=.5;this.snow=1;this.br=0;this.turn=0;this.on={};this.blink=0;this.y=0;this.food=0;this.eat=0;this.call=false;this.h=null;this.pitch=0;this.crouch=0;this.away=0}
  // a point on his coat and which way it faces, wherever he has got to
  coatAt(i){const g=this.m.geometry.attributes,p=V().fromBufferAttribute(g.position,i),q=p.clone().addScaledVector(V().fromBufferAttribute(g.normal,i),.05);this.m.applyBoneTransform(i,p);this.m.applyBoneTransform(i,q);p.applyMatrix4(this.m.matrixWorld);q.applyMatrix4(this.m.matrixWorld);return{p,n:q.sub(p).normalize()}}
  along(u){const n=this.spine.length-1,k=clamp(u)*n,i=Math.min(n-1,Math.floor(k)),a=this.coatAt(this.spine[i]),b=this.coatAt(this.spine[i+1]);return{p:a.p.lerp(b.p,k-i),n:a.n.lerp(b.n,k-i).normalize()}}
  // --- decide where to go
  think(dt,pl,doorOpen,T_){const p=this.pos;let goal=null,face=null;this.t+=dt;const plIn=inside(pl.x,pl.z)&&pl.z<1.75,me=inside(p.x,p.z);
    const dP=Math.hypot(pl.x-p.x,pl.z-p.z);
    if((this.food>.05||this.call)&&(this.state==='lie'||this.state==='circle')){this.dest=this.food>.05?'bowl':'bed';this.state='getup';this.t=0}
    if(this.state!=='eat')this.eat=Math.max(0,this.eat-dt*1.6);
    if(this.state==='follow'&&this.petT>0)face=[pl.x,pl.z];
    else if(this.state==='follow'){
      if(plIn||me){this.state='comein';this.wp=[[0,3.5],[0,2.7],[.02,1.5],[-.02,.95],[.25,.1],[DOGSPOT.x,DOGSPOT.z]];if(me)this.wp.splice(0,3)}
      else{const a=pl.yaw+1.15,ox=pl.x+Math.sin(a)*.95,oz=pl.z+Math.cos(a)*.95;const q=pl.z<4.6&&Math.abs(pl.x)<1.2?[.62,3.95]:[ox,oz];const d=Math.hypot(q[0]-p.x,q[1]-p.z);if(d>(this.speed>.05?.18:.75))goal=q;else face=[pl.x,pl.z]}}
    else if(this.state==='comein'){goal=this.wp[0];if(!me&&p.z<4&&!doorOpen&&this.wp.length>3)goal=null;if(goal&&Math.hypot(goal[0]-p.x,goal[1]-p.z)<.16){this.wp.shift();if(this.wp.length===2&&!this.shook){this.state='shake';this.t=0;return}if(!this.wp.length){this.state='circle';this.t=0;this.turned=0;goal=null}}}
    else if(this.state==='shake'){this.speed=lerp(this.speed,0,dt*8);this.turn*=.9;if(this.t>.55&&!this.shook){this.shook=1;this.on.shake?.()}if(this.t>2.75){this.state='comein';this.t=0}return}
    else if(this.state==='circle'){// turn around a couple of times, the way dogs do
      const r=1.55*dt;this.turned+=r;this.yaw+=r;this.turn=1;this.speed=lerp(this.speed,.34,dt*4);p.x+=Math.sin(this.yaw)*this.speed*dt*.8;p.z+=Math.cos(this.yaw)*this.speed*dt*.8;
      const end=Math.abs(((this.yaw-DOGSPOT.yaw+Math.PI)%6.28318+6.28318)%6.28318-Math.PI)<.07;if(this.turned>6.4&&end){this.state='lie';this.t=0;this.on.settle?.()}return}
    else if(this.state==='lie'){this.speed=lerp(this.speed,0,dt*5);p.x=lerp(p.x,DOGSPOT.x,dt*.8);p.z=lerp(p.z,DOGSPOT.z,dt*.8);if(this.t>.5)this.lie=Math.min(1,this.lie+dt/2.3);return}
    else if(this.state==='getup'){this.speed=lerp(this.speed,0,dt*6);this.turn*=.95;if(this.t>.35)this.lie=Math.max(0,this.lie-dt/1.7);if(this.lie<=0&&this.t>.6){if(this.dest==='bed'){this.state='tobed';this.wp=[[.30,-.52],[.72,-.68]]}else{this.state='tobowl';this.wp=[[.22,.05],[.52,.85],[BOWL.x,BOWL.z-.47]]}}return}
    else if(this.state==='tobed'){goal=this.wp[0];if(Math.hypot(goal[0]-p.x,goal[1]-p.z)<.12){this.wp.shift();if(!this.wp.length){this.state='aim';this.t=0;this.leap=[.74,-.68,0,BEDDOG.x-.12,BEDDOG.z+.05,BEDDOG.y];this.next='bedcircle';return}goal=this.wp[0]}}
    else if(this.state==='aim'){// square up, gather, then leap
      const q=this.leap;this.speed=lerp(this.speed,0,dt*7);let a=Math.atan2(q[3]-p.x,q[4]-p.z)-this.yaw;a=((a+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;this.yaw+=clamp(a*4,-2.4,2.4)*dt;this.turn=lerp(this.turn,clamp(a,-1,1),dt*4);if(Math.abs(a)>.12)this.t=0;else{p.x=lerp(p.x,q[0],dt*3);p.z=lerp(p.z,q[1],dt*3);this.crouch=smooth(.05,.45,this.t)}if(this.t>.55){this.state='leap';this.t=0;this.from=[p.x,p.z,this.y];this.on.leap?.()}return}
    else if(this.state==='leap'){const q=this.leap,f=this.from,k=clamp(this.t/.52),up=q[5]>f[2];p.x=lerp(f[0],q[3],k);p.z=lerp(f[1],q[4],k);this.h=lerp(f[2],q[5],up?smooth(0,.8,k):k*k)+(up?.20:.12)*Math.sin(k*Math.PI);this.pitch=(up?.62:.12)*Math.cos(k*2.6)*Math.sin(Math.min(1,k*3)*1.57)*(1-smooth(.8,1,k));this.crouch=Math.max(0,1-k*5)+.8*smooth(.8,1,k);if(k>=1){this.pitch=0;this.state='land';this.t=0;this.h=q[5]<.1?null:q[5];this.on.land?.(q[5]>.1)}return}
    else if(this.state==='land'){this.crouch=.8*(1-smooth(0,.4,this.t));if(this.t>.55){this.crouch=0;this.t=0;this.turned=0;if(this.next==='bedcircle')this.state='bedcircle';else if(this.food>.05){this.state='tobowl';this.wp=[[.50,.0],[.52,.85],[BOWL.x,BOWL.z-.47]]}else{this.state='comein';this.wp=[[.3,-.55],[DOGSPOT.x,DOGSPOT.z]]}}return}
    else if(this.state==='bedcircle'){const r=2.0*dt;this.turned+=r;this.yaw+=r;this.turn=1;this.speed=lerp(this.speed,.2,dt*4);p.x=lerp(p.x+Math.sin(this.yaw)*.12*dt,BEDDOG.x,dt*1.2);p.z=lerp(p.z+Math.cos(this.yaw)*.12*dt,BEDDOG.z,dt*1.2);const end=Math.abs(((this.yaw-BEDDOG.yaw+Math.PI)%6.28318+6.28318)%6.28318-Math.PI)<.07;if(this.turned>3&&end){this.state='bedlie';this.t=0;this.sighed=0;this.purred=0;this.away=0;this.on.settle?.()}return}
    else if(this.state==='bedlie'){this.speed=lerp(this.speed,0,dt*5);this.turn*=.95;p.x=lerp(p.x,BEDDOG.x,dt*.8);p.z=lerp(p.z,BEDDOG.z,dt*.8);if(this.t>.4)this.lie=Math.min(1,this.lie+dt/2.1);if(this.t>6&&!this.purred){this.purred=1;this.on.purr?.()}this.away=this.call?0:this.away+dt;if(this.food>.05&&this.lie>=1||this.away>9){this.state='bedup';this.t=0}return}
    else if(this.state==='bedup'){if(this.t>.3)this.lie=Math.max(0,this.lie-dt/1.6);if(this.lie<=0){this.state='aim';this.t=0;this.leap=[1.52,-.72,BEDDOG.y,.62,-.66,.02];this.next='down'}return}
    else if(this.state==='tobowl'){goal=this.wp[0];if(Math.hypot(goal[0]-p.x,goal[1]-p.z)<.13){this.wp.shift();if(!this.wp.length){this.state='eat';this.t=0;this.chewT=0;return}goal=this.wp[0]}}
    else if(this.state==='eat'){this.speed=lerp(this.speed,0,dt*7);let a=Math.atan2(BOWL.x-p.x,BOWL.z-p.z)-this.yaw;a=((a+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;this.yaw+=clamp(a*3,-1.8,1.8)*dt;this.turn=lerp(this.turn,clamp(a,-1,1),dt*4);p.x=lerp(p.x,BOWL.x,dt*2);p.z=lerp(p.z,BOWL.z-.47,dt*2);
      if(this.food>0){if(Math.abs(a)<.15)this.eat=Math.min(1,this.eat+dt*1.3);if(this.eat>.9){this.food=Math.max(0,this.food-dt/11);this.chewT-=dt;if(this.chewT<0){this.chewT=.34+Math.random()*.16;this.on.chew?.()}}this.t=0}
      else{if(this.t>.9)this.eat=Math.max(0,this.eat-dt*1.3);if(this.t>2.6){this.state='comein';this.wp=[[.50,.85],[.2,.15],[DOGSPOT.x,DOGSPOT.z]];this.sighed=0}}return}
    let want=0;if(goal){const dx=goal[0]-p.x,dz=goal[1]-p.z,d=Math.hypot(dx,dz);let a=Math.atan2(dx,dz)-this.yaw;a=((a+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;const r=clamp(a*4,-2.6,2.6);this.yaw+=r*dt;this.turn=clamp(r/2.6,-1,1);want=clamp(d*1.5,.35,dP>3.5&&!me?2.2:me?.75:1.35)*clamp(1.15-Math.abs(a)*.75,.12,1)}
    else{this.turn*=.95;if(face){let a=Math.atan2(face[0]-p.x,face[1]-p.z)-this.yaw;a=((a+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;if(Math.abs(a)>.9){const r=clamp(a,-1,1)*1.2;this.yaw+=r*dt;this.turn=r;want=.12}}}
    this.speed=lerp(this.speed,want,Math.min(1,dt*3.5));p.x+=Math.sin(this.yaw)*this.speed*dt;p.z+=Math.cos(this.yaw)*this.speed*dt}
  update(dt,time,pl,doorOpen,hands){this.think(dt,pl,doorOpen,time);this.lying=this.state==='lie'||this.state==='bedlie';
    if(this.h!=null)this.y=this.h;else this.y=lerp(this.y,floorAt(this.pos.x,this.pos.z)+(inside(this.pos.x,this.pos.z)&&this.pos.z<.3?.02:0),Math.min(1,dt*9));this.g.position.set(this.pos.x,this.y,this.pos.z);this.mat.uniforms.uGround.value=this.y;this.g.rotation.set(-(this.pitch||0),this.yaw,0,'YXZ');
    const L=smooth(0,1,this.lie),Lf=smooth(0,.7,this.lie),Lh=smooth(.25,1,this.lie),sp=this.speed;
    // attention: look at you, then drift off
    const kT=this.state==='shake'?this.t-.55:9,env=(a,b)=>smooth(a,a+.2,kT)*(1-smooth(b-.35,b,kT)),aH=env(0,1.55),aC=env(.1,1.7),aP=env(.25,1.9),phS=time*33;const outside=!inside(this.pos.x,this.pos.z);this.snow=this.state==='shake'?lerp(1,.10,smooth(0,1.5,kT)):this.shook?Math.max(0,this.snow-dt*.004):1;this.mat.uniforms.uSnow.value=this.snow;const head=this.headW||V(0,1,0);const near=Math.hypot(pl.x-head.x,pl.z-head.z);let pet=false;for(const h of hands)if(h.distanceTo(head)<.24||h.distanceTo(this.g.position.clone().add(V(0,.25,0)))<.3)pet=true;
    if(pet){this.petT=2.5}this.petT=Math.max(0,(this.petT||0)-dt);
    // he hears you shift, and looks up to check on you
    {const lp=this.lp||(this.lp=V(pl.x,pl.y,pl.z));this.shift=(this.shift||0)*Math.exp(-dt*1.5)+Math.hypot(pl.x-lp.x,pl.y-lp.y,pl.z-lp.z);lp.set(pl.x,pl.y,pl.z);if(this.shift>(this.state==='bedlie'?.2:.11)&&near<2.6&&this.lying&&this.t>30&&this.rouse<=-8){this.rouse=3.8+Math.random()*2;this.shift=0}this.rouse-=dt}
    const up_=this.rouse>0;this.joy=lerp(this.joy,this.petT>0?1:0,Math.min(1,dt*2));if(this.scrT>0){this.scrT-=dt;this.scr=lerp(this.scr,1,dt*4)}else this.scr=lerp(this.scr,0,dt*4);
    const inBed=this.state==='bedlie',tS=inBed?3.5:7,tD=inBed?11:18;const sleepy=this.lying&&this.t>tS&&!this.petT&&!up_;const dozing=this.lying&&this.t>tD&&!this.petT&&!up_;
    if(dozing){this.sighT-=dt;if(this.sighT<0){this.sighT=60+Math.random()*80+60*this.calm;this.on.sigh?.()}this.dreamT-=dt;if(this.dreamT<0){this.dreamT=45+Math.random()*70+this.calm*120;this.dr=2.4;if(this.calm<.5)this.on.dream?.()}}this.dr=Math.max(0,this.dr-dt);const drm=smooth(0,.4,this.dr)*(1-smooth(2.0,2.4,this.dr));
    if(this.petT>0&&this.t>tS+1)this.t=tS+1;
    if(sleepy&&!this.sighed){this.sighed=1;this.on.sigh?.()}
    this.headDown=lerp(this.headDown,sleepy?1:0,Math.min(1,dt*(sleepy?1.1:1.6)));
    this.blink-=dt;if(this.blink<-.16)this.blink=2+Math.random()*4;const bl=this.blink<0?0:1;const wantOpen=dozing?0:sleepy?.35:this.petT>0?.55-.33*this.joy:up_?.6:1;this.open=lerp(this.open,wantOpen,dt*1.3);this.em.uniforms.uOpen.value=clamp(this.open)*bl;
    let ly=Math.atan2(pl.x-this.pos.x,pl.z-this.pos.z)-this.yaw;ly=((ly+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;const see=Math.abs(ly)<2&&(sp<.3||near<2)?1:.0;const hd=this.headDown;
    this.lookYaw=lerp(this.lookYaw,clamp(ly,-1.05,1.05)*see*(1-hd)+this.turn*.3*(1-see),dt*2.5);this.lookP=lerp(this.lookP,clamp(-Math.atan2(pl.y-this.y-.7*(1-L)-.35*L,Math.max(near,.6)),-.3,.4)*see*(1-hd),dt*2.5);
    this.wag=lerp(this.wag,this.petT>0||this.eat>.3||this.state==='tobowl'?1:this.lying?0:.55,dt*1.5);
    // breathing slows as it falls asleep
    const rate=lerp(1.6,.85-.2*this.calm,L*hd)*(1+.5*drm);this.br+=dt*rate*2.2;const b=Math.sin(this.br);this.mat.uniforms.uBreath.value=b*(.45+.55*L);this.breath=b;
    // --- skeleton
    const Q=[],P=[];const set=(n,q)=>{const i=ID[n],pa=BONES[i][1];Q[i]=q;if(pa>=0)P[i]=REST[i].clone().sub(REST[pa]).applyQuaternion(Q[pa]).add(P[pa])};
    this.ph+=dt*(sp>.03?lerp(1.15,2.1,clamp(sp/2)):0)*(1+Math.abs(this.turn)*.2*(sp<.3?1:0));const ph=this.ph,g=clamp(sp/.35);const bob=.009*g*Math.sin(ph*12.566);
    const F=smooth(0,1,this.eat),ch=F*Math.sin(time*15);const curl=.42*L;P[0]=V(0,lerp(.5+bob,.148,Lh),-.25+.02*L);const roll=.42*Lh;
    set('pelvis',eul(.03*g*Math.sin(ph*12.566+1)-.03*L*0,-.10*curl-this.turn*.12,roll+.34*aP*Math.sin(phS-1.5)));set('spine',eul(lerp(0,.0,L)+(Lh-Lf)*-.42,curl*.55,roll*.6+.42*aC*Math.sin(phS-1.0)));set('chest',eul((Lh-Lf)*-.2,curl+this.turn*.16,roll*.12+.40*aC*Math.sin(phS-.6)));
    // front end goes down first
    const cy=lerp(.5,.155,Lf);{const d=cy-P[2].y;P[2].y=lerp(P[2].y,cy,L>0?1:0)-.115*F;const cr=(this.crouch||0)*(1-L);P[2].y-=.07*cr;P[0].y-=.13*cr;P[1].y-=.10*cr}
    const nr=REST[4].clone().sub(REST[3]).normalize();const up=V(this.lookYaw*.12,.86-.05*g,.50+.1*g).normalize(),down=V(.34,-.60,.80).normalize();const lieUp=V(.1+this.lookYaw*.15,.84,.52).normalize();const nd=up.clone().lerp(lieUp,L).lerp(down,hd).lerp(V(0,-.80,.60),F).normalize();nd.y+=.03*g*Math.sin(ph*12.566);
    set('neck',new T.Quaternion().setFromUnitVectors(nr,nd.normalize()).multiply(eul(0,curl*.5*(1-hd),0)));
    set('head',eul(lerp(lerp(this.lookP+.05,.03,hd)+.3*aH-.20*this.joy,.98+.06*ch,F),lerp(this.lookYaw*.9+curl*(1-Math.abs(this.lookYaw)*.4),curl+.38,hd)*(1-F)+.05*F*Math.sin(time*2.3),lerp(0,.10,hd)+.78*aH*Math.sin(phS)+this.scrS*this.scr*(.36+.03*Math.sin(time*13))+this.joy*.07*Math.sin(time*1.1)));
    const tw=(Math.sin(time*.7)>.965?Math.sin(time*30)*.25:0)+drm*.2*Math.sin(time*27)*(Math.sin(time*5)>0?1:0),eb=-.42*this.joy;set('earL',eul(-.12*hd+tw+eb,0,-.10-.16*hd-.1*(this.petT>0?1:0)+.8*aH*Math.sin(phS-.9)));set('earR',eul(-.12*hd+eb-tw*.5,0,.10+.16*hd+.1*(this.petT>0?1:0)+.8*aH*Math.sin(phS-.9)));
    const wp=time*(this.petT>0?(L>.5?6.2:9):6.5);if(this.petT>0&&L>.9){const n=Math.floor(wp/6.2832-.25);if(n!==this.lastThump){this.lastThump=n;this.on.thump?.()}}const w=Math.sin(wp)*.38*this.wag*(1+.5*this.joy*L)+.5*aP*Math.sin(phS-2);const tdir=(n,c,a,l)=>{const r=REST[ID[c]]?REST[ID[c]].clone().sub(REST[ID[n]]).normalize():V(0,-.1,1).normalize();return new T.Quaternion().setFromUnitVectors(r,V(...mv(a,l,Lh)).normalize())};
    const lw=w*.8*L;set('tail0',tdir('tail0','tail1',[w*.6,.8,-.6],[.55+lw,-.42,-.75]));set('tail1',tdir('tail1','tail2',[w,.9,.3],[.95,-.02+Math.abs(lw)*.5,.12+lw]));set('tail2',tdir('tail2','_',[w*1.2,.0,1],[.62,-.04+Math.abs(lw)*.6,.85]));
    // legs by inverse kinematics
    const leg=(n1,n2,n3,target,pole,q3)=>{set(n1,Q[BONES[ID[n1]][1]].clone());const A=P[ID[n1]],r1=REST[ID[n2]].clone().sub(REST[ID[n1]]),r2=REST[ID[n3]].clone().sub(REST[ID[n2]]),a=r1.length(),c=r2.length();const D=target.clone().sub(A);let d=clamp(D.length(),Math.abs(a-c)+.004,a+c-.002);D.normalize();const x=(a*a-c*c+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-x*x));const pv=pole.clone().addScaledVector(D,-pole.dot(D)).normalize();const kn=A.clone().addScaledVector(D,x).addScaledVector(pv,h),en=A.clone().addScaledVector(D,d);
      const fr=(ra,da,pl)=>{const m=(z,y)=>{z=z.clone().normalize();const s=new T.Vector3().crossVectors(y,z).normalize(),u=new T.Vector3().crossVectors(z,s);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(s,u,z))};return m(da,pl).multiply(m(ra,V(0,0,n1.startsWith('arm')?-1:1)).invert())};
      set(n1,fr(r1,kn.clone().sub(A),pv));set(n2,fr(r2,en.clone().sub(kn),pv));set(n3,q3)};
    const stride=sp/lerp(1.15,2.1,clamp(sp/2));const trot=smooth(1.2,1.9,sp);
    for(const s of[1,-1]){const S=s>0?'L':'R';
      const foot=(off,duty)=>{const f=((ph+off)%1+1)%1;if(f<duty)return[(.5-f/duty)*stride*duty,0,0];const k=(f-duty)/(1-duty);return[(-.5+smooth(0,1,k))*stride*duty,Math.sin(k*Math.PI)*(.05+.03*trot)*g,Math.sin(k*Math.PI)*g]};
      const du=lerp(.64,.5,trot);const ff=foot((s>0?.25:.75)+(trot*(s>0?-.25:-.25)),du),hf=foot((s>0?0:.5)+trot*(.5),du);
      const sh=P[2].clone().add(REST[ID['arm'+S]].clone().sub(REST[2]).applyQuaternion(Q[2]));
      const st=V(s*.082,.10+ff[1],.135+ff[0]);const fw=V(0,0,1).applyQuaternion(Q[2]),sd=V(1,0,0).applyQuaternion(Q[2]);const ld=sh.clone().addScaledVector(fw,.165-(s<0?.02:0)).addScaledVector(sd,s*-.004);ld.y=.036+drm*.012*Math.max(0,Math.sin(time*21+s));ld.addScaledVector(fw,drm*.010*Math.sin(time*21+s));
      leg('arm'+S,'fore'+S,'paw'+S,st.lerp(ld,Lf),V(s*.12,-.02,-1).lerp(V(s*.75,-.1,-1),Lf).applyQuaternion(eul(0,curl*Lf,0)),eul(lerp(ff[2]*.9,-1.32,Lf),curl*Lf,0));
      const hs=V(s*.086,.155+hf[1],-.305+hf[0]);const lx=s>0?.175:.06;const hl=V(lx,.036+.035*this.scr*Math.max(0,Math.sin(time*24))*(s>0?1:0)+drm*.010*Math.max(0,Math.sin(time*19-s)),-.235+(s>0?.02:-.04));
      leg('thigh'+S,'shin'+S,'hock'+S,hs.lerp(hl,Lh),V(s*.1,.1,1).lerp(s>0?V(.55,.35,1):V(-.45,.55,1),Lh),eul(lerp(hf[2]*.55+(-hf[0])*.5,-1.12,Lh),(s>0?.45:.1)*Lh,0))}
    this.b.forEach((k,i)=>{const pa=BONES[i][1];if(pa<0){k.position.copy(P[i]);k.quaternion.copy(Q[i])}else{const inv=Q[pa].clone().invert();k.quaternion.copy(inv).multiply(Q[i]);k.position.copy(P[i]).sub(P[pa]).applyQuaternion(inv)}});
    this.headW=P[4].clone().applyAxisAngle(V(0,1,0),this.yaw).add(this.g.position);
    this.sh.position.set(.03*L,.012+(inside(this.pos.x,this.pos.z)?.004:.02),-.02);this.sh.scale.set(lerp(.5,.72,L),1,lerp(1.05,1.15,L));this.sh.material.uniforms.uA.value=lerp(.45,.72,L);
    const st=Math.floor(ph*4);if(st!==this.lastStep&&sp>.15){this.lastStep=st;this.on.step?.(inside(this.pos.x,this.pos.z)||this.pos.z<3.55&&Math.abs(this.pos.x)<.95)}}
}
