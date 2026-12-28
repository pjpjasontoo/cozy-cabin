// The slow things: petting Balto, warming a drink, the bedtime round, and letting the cabin go to sleep around you.
import * as T from './lib/three.module.js';import {SHELF} from './reader.js';import {gear,steam} from './shaders.js';import {Guide} from './guide.js';import {Covers} from './bed.js';import {STOVE,CHAIR,LAMP,BED,REST,BOWL,PILE,RADIO,rng,clamp,lerp,smooth,inside} from './layout.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),PI=Math.PI;
// moments and places: [[t,Vector3],...]
const track=(K,t)=>{let j=0;while(j<K.length-1&&K[j+1][0]<=t)j++;const a=K[j],b=K[Math.min(j+1,K.length-1)];return a===b?a[1].clone():a[1].clone().lerp(b[1],smooth(a[0],b[0],t))};
export const paint=(g,c,k,seed=6)=>{const n=g.attributes.position.count,a=new Float32Array(n*4),r=rng(seed);for(let i=0;i<n;i++){const q=.85+.3*r();a.set([c[0]*q,c[1]*q,c[2]*q,k],i*4)}g.setAttribute('coat',new T.BufferAttribute(a,4));return g};
const merge=L=>{const P=[],N=[],C=[],I=[];for(const g of L){const o=P.length/3;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);C.push(...g.attributes.coat.array);for(const i of g.index.array)I.push(i+o)}const g=new T.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new T.Float32BufferAttribute(a,s));f('position',P,3);f('normal',N,3);f('coat',C,4);g.setIndex(I);return g};
const lathe=(p,n=26)=>new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),n),tube=(p,r,n=16)=>new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>V(...q))),n,r,7);
const TIP=V(-.152,.146,0),HOT=V(STOVE.x-.13,.732,STOVE.z-.22),COLD=V(STOVE.x+.12,.732,STOVE.z-.22),MUG=V(STOVE.x-.22,.7225,STOVE.z-.385);

export class Life{
  constructor(x){this.x=x;const s=x.scene;this.job=null;this.stoop=0;this.t=0;this.boil=-1;this.level=0;this.mugAt='stove';this.drunk=false;this.petted=false;this.rit=null;this.sleep={min:20,t:0,k:0};this.nap={min:0,due:0,up:0,s:0,dawn:0,bed:false};try{this.nap.min=+localStorage.napMin||0}catch{}this.wisp=0;
    try{Object.assign(this,{sleepMin:+(localStorage.sleepMin??20)})}catch{this.sleepMin=20}this.sleep.min=this.sleepMin;
    this.dry=gear();this.dry.uniforms.uSnow.value=0;const add=(g,m=this.dry)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;s.add(o);return o};
    const IRON=[.050,.046,.043],TIN=[.34,.35,.33],RIM=[.03,.035,.05];
    this.kettle=add(merge([paint(lathe([[.001,0],[.088,0],[.096,.02],[.091,.09],[.061,.135],[.046,.140],[.043,.150],[.012,.158],[.014,.175],[.001,.178]]),IRON,7),paint(tube([[-.075,.058,0],[-.118,.092,0],[-.140,.128,0],[-.158,.150,0]],.0125),IRON,7),paint(tube([[-.066,.118,0],[-.060,.205,0],[-.030,.228,0],[.030,.228,0],[.060,.205,0],[.066,.118,0]],.0052,24),IRON,7)]));
    this.mug=add(merge([paint(lathe([[.001,.004],[.036,.001],[.039,.008],[.040,.082]]),TIN,7),paint(lathe([[.040,.082],[.0405,.0845],[.0375,.0845]]),RIM,7),paint(lathe([[.0375,.0845],[.036,.014],[.001,.010]]),TIN,7),paint(tube([[.038,.066,0],[.064,.062,0],[.064,.026,0],[.038,.020,0]],.0045,12),TIN,7)]));
    this.drink=add(paint(new T.CircleGeometry(1,24).rotateX(-PI/2),[.085,.040,.018],7));this.stream=add(paint(new T.CylinderGeometry(.0042,.0026,1,8,1,true),[.10,.05,.022],7));this.stream.visible=false;
    const puff=()=>{const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1),r=rng(3);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('r',new T.InstancedBufferAttribute(new Float32Array(36).map((_,i)=>i%4?r():(i/4)/9),4));g.instanceCount=9;const m=add(g,steam());m.renderOrder=24;return m};this.sK=puff();this.sM=puff();this.sK.material.uniforms.uBig.value=1.5;
    this.arms=[1,-1].map(k=>({k,hand:add(x.robe.geo.palm),fore:add(x.robe.geo.foreOff),up:add(x.robe.geo.upOff)}));this.hide();this.putBack();
    this.bqv=new T.Quaternion();
    // the next thing to do, and quiet words
    const mk=()=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,opacity:0}));m.renderOrder=58;m.visible=false;s.add(m);return m};this.word=mk();this.wordT=0;this.book();this.start3();this.guide=new Guide(x);this.covers=new Covers(x)}
  get busy(){return !!this.job}
  hide(){for(const a of this.arms)a.hand.visible=a.fore.visible=a.up.visible=false}
  // ---------- your body, seen from your own eyes
  face(h){this.h=h;this.bqv.setFromAxisAngle(Y,h+PI)}
  loc(x,y,z){return V(x,y,z).applyQuaternion(this.bqv).add(this.x.head)}
  shoulder(k){const h=this.x.head;return this.covers.on||this.covers.up?this.covers.shoulder(k):this.x.resting==='bed'?V(h.x+k*.21,h.y-.25,h.z-.20):this.loc(k*.19,-.26,.05)}
  // put a hand somewhere. o.flat: an open palm, o.n: which way the back of it faces, o.dir: where the fingers point, o.roll: turn a closed hand
  reach(i,P,o={}){const A=this.arms[i],k=A.k,R=this.x.robe,worn=R.on&&!this.covers.on&&!this.covers.up,flat=!!o.flat&&!worn,S=this.shoulder(k),lean=P.clone().sub(S),D=lean.length();S.addScaledVector(lean.divideScalar(D),clamp(D-.56,0,this.covers.on||this.covers.up?.05:.30));
    let W=P,hq;const hug=!!o.cup&&!worn;if(hug){hq=o.cup;W=V(k*.076,.025,.096).applyQuaternion(hq).add(P)}else if(flat){const n=(o.n||Y).clone(),d=(o.dir||P.clone().sub(S)).clone();d.addScaledVector(n,-d.dot(n)).normalize();const z=d.clone().negate(),x=V().crossVectors(n,z);hq=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,n,z));W=V(0,0,.08).applyQuaternion(hq).add(P)}
    const la=.29,lf=flat||hug?.24:.31,v=W.clone().sub(S),d=v.length(),r=Math.max(1,d/(la+lf)*1.02),a=la*r,f=lf*r,X=clamp((a*a-f*f+d*d)/(2*d),-a,a),H=Math.sqrt(Math.max(0,a*a-X*X)),dir=v.divideScalar(d),pole=(this.x.resting==='bed'?V(k,-.7,.05):V(k*.7,-1,.25).applyQuaternion(this.bqv));pole.addScaledVector(dir,-pole.dot(dir)).normalize();const El=S.clone().addScaledVector(dir,X).addScaledVector(pole,H),M=new T.Matrix4(),up=V(0,1,.45).applyQuaternion(this.bqv);if(hug)A.hand.geometry=R.geo.cup;else A.hand.geometry=R.geo.palm;
    A.up.geometry=R.geo[worn?'upOn':'upOff'];A.fore.geometry=flat||hug?R.geo.foreOff:R.handGeo(!worn,false);A.up.material=A.fore.material=worn?R.wet:this.dry;
    M.lookAt(El,W,up);A.fore.position.copy(W);A.fore.quaternion.setFromRotationMatrix(M);if(!flat&&o.roll)A.fore.quaternion.multiply(Q(0,0,o.roll*k));A.fore.scale.set(k,1,r);M.lookAt(S,El,up);A.up.position.copy(El);A.up.quaternion.setFromRotationMatrix(M);A.up.scale.set(k,1,r);
    A.hand.visible=flat||hug;if(flat||hug){A.hand.position.copy(P);A.hand.quaternion.copy(hq);A.hand.scale.set(k,1,1)}A.fore.visible=A.up.visible=true}
  start(j){this.job={t:0,rate:1,...j};this.job.begin?.()}
  finish(){const j=this.job;if(!j)return;this.job=null;this.hide();this.covers.away();j.end?.()}
  hurry(){const j=this.job;if(!j)return;if(j.stop)j.stop();else j.rate=3.5}
  // ---------- petting
  pet(){const x=this.x,D=x.dog;if(this.job||x.fading||!['lie','bedlie','follow'].includes(D.state))return;const bed=x.resting==='bed',chair=x.resting==='chair';
    const go=()=>{this.start({at:0,s:null,bend:.55,begin:()=>{D.petT=1;x.snd.near=1},step:(t,dt,j)=>this.petStep(t,dt,j),stop:()=>{const j=this.job;if(j.out===undefined&&j.t>.6){j.out=j.t}},end:()=>{x.U.uPalm.value.set(0,-9,0);D.petT=Math.max(D.petT,2.2);this.petted=true;if(!bed)x.via(()=>{this.stoop=0;if(chair)x.sit('chair')})}})};
    if(bed){this.face(PI);return go()}
    x.via(()=>{const hd=D.headW,cx=(D.pos.x*.45+hd.x*.55),cz=(D.pos.z*.45+hd.z*.55),inn=inside(D.pos.x,D.pos.z);x.unrest();const h=x.head,a0=Math.atan2(h.x-cx,h.z-cz);let a=a0;for(const o of[0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2.2,-2.2,3.1]){a=a0+o;const X=cx+Math.sin(a)*.60,Z=cz+Math.cos(a)*.60;if(x.free(X,Z)&&inside(X,Z)===inn)break}
      x.goTo(cx+Math.sin(a)*.60,cz+Math.cos(a)*.60,a+PI);this.stoop=Math.max(0,x.head.y-x.floor-(D.y-x.floor+(D.lie>.5?.98:1.28)));this.face(a+PI);x.lookDown(D.lie>.5?-.80:-.62);go()})}
  petStep(t,dt,j){const x=this.x,D=x.dog,S=x.snd;D.g.updateMatrixWorld(true);D.petT=Math.max(D.petT,1.2);const hl=D.headW.clone().sub(x.head).applyQuaternion(this.bqv.clone().invert());if(j.i===undefined){j.i=x.resting==='bed'?(D.headW.x>x.head.x+.05?0:1):hl.x>-.12?0:1;j.e=undefined}const A=this.arms[j.i],k=A.k;
    if(j.e===undefined){const s=[0,1].map(e=>D.coatAt(D.ear[e]).p.distanceTo(x.head));j.e=s[0]<s[1]?0:1}
    // three long strokes, a good scratch behind the ear, and one more
    const plan=[[.9,'s'],[2.5,'s'],[2.5,'s'],[3.4,'e'],[2.5,'s']];let u=t-.9,seg=-1,p,n,lift=0;const T1=2.5,T2=3.4,seq=['s','s','e','s','s'],len=q=>q==='e'?T2:T1;let q0=0;for(let i=0;i<seq.length;i++){if(u<q0+len(seq[i])){seg=i;break}q0+=len(seq[i])}
    const total=.9+seq.reduce((a,q)=>a+len(q),0),out=j.out??total;
    const on=(kind,w)=>{if(kind==='e'){const c=D.coatAt(D.ear[j.e]),r=V().crossVectors(c.n,Y).normalize(),b=V().crossVectors(c.n,r),f=w*13;return{p:c.p.addScaledVector(r,.013*Math.sin(f)).addScaledVector(b,.010*Math.cos(f)),n:c.n}}return D.along(smooth(.06,.80,w))};
    let w=0,kind='s';if(seg>=0&&u>=0){kind=seq[seg];w=(u-q0)/len(kind);const c=on(kind,w);p=c.p;n=c.n;if(seg>0){const nk=w<.16?1-w/.16:0;if(nk>0){const pr=on(seq[seg-1],1),e=smooth(0,1,1-nk);p=pr.p.lerp(p,e);n=pr.n.lerp(n,e).normalize();lift=.07*Math.sin(e*PI)}}}
    else{const c=on('s',u<0?0:1);p=c.p;n=c.n}
    if(seg!==j.seg){j.seg=seg;if(seg>=0){if(kind==='e'){D.scrS=j.e===0?-1:1;S.groan(D.headW.x,D.y,D.headW.z);for(let i=0;i<6;i++)setTimeout(()=>S.stroke(p,.32),i*420)}else{setTimeout(()=>S.stroke(p,1.5),260);if(seg===0||seg===3)S.purr(D.headW.x,D.y,D.headW.z,seg?.8:1)}}}
    if(kind==='e'&&seg>=0)D.scrT=.25;
    n.lerp(Y,.35).normalize();const P=p.clone().addScaledVector(n,(x.robe.on?.058:.044)+lift);const inK=smooth(0,.9,t),outK=smooth(out,out+.8,t),rest=this.x.resting==='bed'?this.shoulder(k).add(V(k*.06,-.16,-.40)):this.loc(k*.26,-.62,-.18),K=inK*(1-outK);const at=rest.lerp(P,K);at.y+=.10*Math.sin(K*PI);
    const dir=P.clone().sub(this.shoulder(k));this.reach(j.i,at,{flat:true,n:Y.clone().lerp(n,K).normalize(),dir});x.U.uPalm.value.copy(K>.9&&lift<.03?at:V(0,-9,0));x.feel(j.i,K>.95&&lift<.01?(kind==='e'?.16:.07):0);
    if(t>out+.8)this.finish()}
  // ---------- patting the covers
  patBed(){if(this.job)return;this.face(PI);const x=this.x,P=V(1.52,.775,-.22),up=P.clone().add(V(.02,.11,.03));x.call();this.start({step:t=>{const r=this.shoulder(-1).add(V(-.06,-.16,-.38)),K=[[0,r],[.55,up]];for(let i=0;i<4;i++)K.push([.72+i*.30,P],[.87+i*.30,up]);K.push([2.7,r]);const i=Math.floor((t-.70)/.30);if(t>.70&&i<4&&i!==this.job.i){this.job.i=i;x.snd.patBed(P.x,P.z);x.feel(1,.3)}this.reach(1,track(K,t),{flat:true,n:Y,dir:V(-.25,0,-1)});if(t>2.7)this.finish()}})}
  // ---------- the kettle and the mug
  get kettleSays(){return this.boil<0?'Put the kettle on':this.boil<1?'The kettle is warming':this.level>0?'The kettle is hot':'Pour a hot drink'}
  putBack(){this.mugAt='stove';this.level=0;this.drunk=false;this.kPose(COLD);this.mPose(MUG,Q(0,-.6))}
  kPose(p,tilt=0,yaw=-PI/2){this.kettle.position.copy(p);this.kettle.quaternion.copy(Q(0,yaw)).multiply(Q(0,0,tilt))}
  mPose(p,q){this.mug.position.copy(p);this.mug.quaternion.copy(q)}
  useKettle(){if(this.job||this.x.fading)return;if(this.boil<0)return this.kettleOn();if(this.boil>=1&&!this.level)return this.pour()}
  atStove(f){const x=this.x;x.via(()=>{x.unrest();x.goTo(1.60,1.50,PI/2+.10);this.face(PI/2+.10);x.lookDown(-.86);f()})}
  grip(){return V(0,.228,0).applyQuaternion(this.kettle.quaternion).add(this.kettle.position)}
  kettleOn(){this.atStove(()=>{const x=this.x,off=()=>this.loc(.24,-.66,-.20);this.start({bend:.34,step:(t,dt,j)=>{const a=COLD,b=HOT,h=V(0,.075,0),p=track([[1.1,a],[1.6,a.clone().add(h)],[2.5,b.clone().add(h)],[3.0,b]],t);this.kPose(p);if(t>1.12&&!j.a){j.a=1;x.snd.clank(a,.5)}if(t>2.98&&!j.b){j.b=1;x.snd.clank(b,1);this.boil=0}const g=this.grip();this.reach(0,t<1.1?track([[0,off()],[1.0,g]],t):t>3.2?track([[3.2,g],[4.1,off()]],t):g,{roll:-PI/2*.9});if(t>4.2)this.finish()}})})}
  pour(){this.atStove(()=>{const x=this.x,off=()=>this.loc(.24,-.66,-.20),top=MUG.clone().add(V(0,.085,0));this.start({bend:.34,step:(t,dt,j)=>{const tilt=.86*smooth(2.5,3.3,t)*(1-smooth(5.9,6.6,t)),q=Q(0,-PI/2).multiply(Q(0,0,tilt)),tip=TIP.clone().applyQuaternion(q),over=top.clone().add(V(0,.085,.012)).sub(tip);const p=track([[1.1,HOT],[1.6,HOT.clone().add(V(0,.10,0))],[2.4,over],[6.7,over],[7.5,HOT.clone().add(V(0,.08,0))],[8.0,HOT]],t);this.kPose(p,tilt);
      const flow=t>3.05&&t<6.05;if(t>3.0&&!j.a){j.a=1;x.snd.pourTea(top,2.9)}if(t>7.98&&!j.b){j.b=1;x.snd.clank(HOT,.8)}if(flow)this.level=Math.min(1,this.level+dt/2.9);const s=TIP.clone().applyQuaternion(this.kettle.quaternion).add(p),e=MUG.clone().add(V(0,.014+.060*this.level,0));this.stream.visible=flow;if(flow){this.stream.position.copy(s).lerp(e,.5);this.stream.scale.set(1,s.distanceTo(e),1);this.stream.quaternion.setFromUnitVectors(Y,s.clone().sub(e).normalize())}
      const g=this.grip();this.reach(0,t<1.1?track([[0,off()],[1.0,g]],t):t>8.2?track([[8.2,g],[9.1,off()]],t):g,{roll:-PI/2*.9});if(t>9.2){this.stream.visible=false;this.level=1;this.finish()}}})})}
  // ---------- sitting by the fire with it
  sipBy(){if(this.job||this.x.fading||!this.level||this.mugAt!=='stove')return;const x=this.x,CH=REST.chair,face=PI+CH.turn,sips=[7,17,28,40],end=50;
    // round the nightstand and Balto's rug, and up to the front of the chair
    const W=new T.CatmullRomCurve3([[1.60,1.50],[.85,1.42],[.05,1.12],[-.50,.62],[-.82,.10]].map(p=>V(p[0],0,p[1])),false,'centripetal'),len=W.getLength(),PACE=.62,T0=1.9,T1=T0+.9+len/PACE,T2=T1+2.5,dirAt=u=>{const d=W.getTangentAt(clamp(u));return Math.atan2(d.x,d.z)},near=(a,b)=>((a-b+PI)%(2*PI)+2*PI)%(2*PI)-PI;
    const skip=()=>{const j=this.job;if(j.sat){j.rate=5;return}if(j.skip||x.fading)return;j.skip=1;x.via(()=>{x.sit('chair');this.stoop=0;this.face(face);x.lookDown(-.36);this.mugAt='hand';j.sat=1;j.t0=j.t})};
    this.atStove(()=>{this.start({bend:.34,stop:skip,step:(t,dt,j)=>{const off=s=>this.loc(s*.24,-.60,-.22),carry=()=>this.loc(0,-.40+.006*Math.sin(t*(j.go?6.4:1.5)),-.33),hold=(p,q,l=1)=>{this.mPose(p,q.clone().multiply(Q(0,PI/2)));const mitt=x.robe.on,side=s=>mitt?V(s*.082,.044,.012).applyQuaternion(this.bqv).add(p):p.clone();this.reach(0,side(1),{roll:.15,cup:q});this.reach(1,off(-1).lerp(side(-1),l),{roll:.15,cup:q})};
      if(!j.sat){
        if(j.skip&&!x.fading)return;
        if(t<T0){j.bend=.34*(1-smooth(1.0,1.8,t));const up=smooth(.95,1.75,t),q=Q(0,-.6-PI/2).slerp(this.bqv,up);if(t<.95){this.reach(0,off(1).lerp(MUG,smooth(0,.95,t)),{roll:.15,cup:this.bqv})}else{if(!j.a){j.a=1;x.snd.clank(MUG,.3)}hold(MUG.clone().lerp(carry(),up).add(V(0,.05*Math.sin(up*PI),0)),q,smooth(.2,1,up))}return}
        // turn away from the stove in a blink, then walk
        if(!j.turn){j.turn=1;this.mugAt='hand';const p=carry();hold(p,this.bqv);x.via(()=>{const a=dirAt(0);x.goTo(1.60,1.50,a);this.face(a);x.lookDown(-.16);j.go=t;j.d=0;j.ph=0;j.yaw=a})}
        if(j.go===undefined){hold(carry(),this.bqv);return}
        const w=j.t-j.go,walked=Math.min(len,PACE*(w<.9?w*w/1.8:w-.45)),done=walked>=len,u=walked/len,u0=j.d/len;
        if(j.d<len){const a=W.getPointAt(clamp(u0)),b=W.getPointAt(clamp(u)),sp=(walked-j.d)/Math.max(dt,.001);const want=j.yaw+near(dirAt(Math.min(1,u+.10)),j.yaw),dy=clamp(want-j.yaw,-dt*.75,dt*.75);j.yaw+=dy;x.glide(b.x-a.x,b.z-a.z,dy);this.face(j.yaw);const ph=walked/.52;if(Math.floor(ph)!==j.n){j.n=Math.floor(ph);if(j.n)x.snd.step(x.head.x,x.head.z,true)}j.gait=k=>1.6*Math.sin(ph*PI+(k>0?0:PI));j.lift=k=>Math.max(0,Math.cos(ph*PI+(k>0?0:PI)))*smooth(0,.3,sp);j.d=walked}
        if(done){j.s0??=j.t;j.eye??=x.head.y+this.stoop;const v=j.t-j.s0,k=smooth(.1,2.4,v),prev=j.k||0,A=W.getPointAt(1),dk=k-prev;j.k=k;j.gait=j.lift=null;j.sit=smooth(.25,2.2,v);const dy=near(face,j.yaw)*(k<1?dk/Math.max(1e-4,1-prev):1);j.yaw+=dy;x.glide((CH.x-A.x)*dk,(CH.z-A.z)*dk,dy);this.face(j.yaw);this.stoop=(j.eye-CH.y)*smooth(.35,2.3,v);if(v>1.7&&!j.b){j.b=1;x.snd.rustle();x.snd.patBed(CH.x,CH.z)}
          if(v>2.5){j.sat=1;j.sit=1;j.t0=j.t;x.seat('chair');this.stoop=0;this.face(face)}}
        return hold(carry(),this.bqv.clone())}
      t-=j.t0;let k=0;sips.forEach((s,i)=>{const q=smooth(s-1.5,s,t)*(1-smooth(s+1.6,s+3.2,t));k=Math.max(k,q);if(t>s+.1&&!(j.s>=i)){j.s=i;this.level=Math.max(.06,1-.235*(i+1))}});
      const br=.006*Math.sin(t*1.5),lap=this.loc(0,lerp(-.40,-.34,smooth(0,1.5,t))+br,-.33),lip=this.loc(0,-.205,-.19),down=this.loc(.47,-(x.head.y-.012),-.02),en=smooth(end,end+1.6,t),p=lap.lerp(lip,k).lerp(down,en),q=this.bqv.clone().multiply(Q(k*.70,0,0)).multiply(Q(0,en*1.2,0));this.mPose(p,q.clone().multiply(Q(0,PI/2)));
      const mitt=x.robe.on,side=s=>mitt?V(s*.082,.044,.012).applyQuaternion(this.bqv).add(p):p.clone(),o=smooth(end+1.7,end+2.5,t);this.reach(0,side(1).lerp(off(1),o),{roll:.15,cup:q});this.reach(1,side(-1).lerp(off(-1),smooth(end-.6,end+.5,t)),{roll:.15,cup:q});
      if(t>end+1.6&&!j.e){j.e=1;x.snd.clank(p,.35)}if(t>end+2.5){this.mugAt='floor';this.drunk=true;this.finish()}},end:()=>{this.stoop=0}})})}
  // ---------- blowing out the lantern
  blow(){if(this.job||this.x.fading||!this.x.lampOn)return;const x=this.x;if(x.resting==='bed'){this.face(PI);return this.start({step:(t,dt,j)=>{const off=this.shoulder(-1).add(V(-.06,-.16,-.36)),by=V(LAMP.x+.17,LAMP.y+.16,LAMP.z-.02);this.reach(1,track([[0,off],[1.3,by],[3.4,by],[4.5,off]],t),{flat:true,n:V(.6,.2,-.7).normalize(),dir:V(-.4,.9,0)});if(t>1.9&&!j.a){j.a=1;x.snd.blow(x.head)}x.gutter=t>2&&t<2.7?.45+.4*Math.sin(t*31)*Math.sin(t*17):1;if(t>2.65&&!j.b){j.b=1;x.lampOut();this.wisp=7}if(t>5)this.finish()},end:()=>{x.gutter=1}})}x.via(()=>{x.unrest();x.goTo(.36,.44,PI/2);this.face(PI/2);this.stoop=Math.max(0,x.head.y-1.02);x.lookDown(-.30);
      this.start({bend:.25,step:(t,dt,j)=>{const by=V(LAMP.x+.02,LAMP.y+.13,LAMP.z+.115),off=this.loc(.24,-.5,-.2);this.reach(0,track([[0,off],[1.3,by],[3.6,by],[4.6,off]],t),{flat:true,n:V(.25,.15,1).normalize(),dir:V(.55,.75,0)});if(t>1.9&&!j.a){j.a=1;x.snd.blow(x.head)}x.gutter=t>2&&t<2.7?.45+.4*Math.sin(t*31)*Math.sin(t*17):1;if(t>2.65&&!j.b){j.b=1;x.lampOut();this.wisp=7}if(t>5.2)this.finish()},end:()=>{x.gutter=1;x.via(()=>{this.stoop=0})}})})}
  // ---------- the bedtime round
  steps(auto){const x=this.x,L=this,out=!x.inside(),R=()=>x.radio,B=()=>x.reader,lit=()=>x.dog.pos.clone().setY(x.dog.y+.62);
    const kettleAt=()=>L.kettle.position.clone().add(V(0,.40,0)),put=v=>{L.want=v};
    const A={
      come:{get say(){return x.doorOpen?'Step inside':'Open the door'},at:()=>V(0,1.45,2.45),ready:()=>!x.inside(),done:()=>x.inside()&&(!auto||x.doorShut&&L.t-L.cameIn>2.5||L.t-L.cameIn>16),run:()=>L.comeIn(),word:'Let’s get in out of the snow'},
      dress:{say:'Take off your snowy things',at:()=>V(-.8,1.45,2.15),done:()=>!x.robe.on&&!x.robe.busy,run:()=>x.dress()},
      askDrink:{ask:()=>({title:'A hot drink by the fire?',rows:[['Yes, please','Put the kettle on, then sit a while',()=>put(true)],['Not tonight','Go on without it',()=>put(false)]]}),done:()=>L.want!==null},
      kettle:{skip:()=>L.want===false,say:'Put the kettle on',at:kettleAt,done:()=>L.boil>=0,run:()=>L.kettleOn(),word:'Let the kettle warm'},
      askRadio:{skip:()=>!R(),ask:()=>({title:'Some music on the radio?',rows:[...R().st.map((s,i)=>[['Classical','Old-time country','Late-night quiet'][i]||s.name,'',()=>L.radioOn(i)]),['No music','',()=>{L.tuned=true;R().power(false)}]]}),done:()=>L.tuned},
      radio:{skip:()=>!R(),done:()=>L.tuned,run:()=>L.radioOn(0),word:'A little music'},
      log:{say:'Put a log on the fire',at:()=>V(PILE.x,.66,PILE.z+.1),done:()=>L.logged||x.logs>=4||!auto&&x.logs>L.logs0,run:()=>L.addLog()},
      feed:{say:'Feed Balto',at:()=>V(BOWL.x+.1,.62,BOWL.z),done:()=>L.fed||!auto&&x.bowlFull,run:()=>L.feedHim(),word:'Supper, Balto'},
      lamp:{say:'Blow out the lantern',at:()=>V(LAMP.x,1.2,LAMP.z),done:()=>!x.lampOn,run:()=>L.blow()},
      pour:{skip:()=>L.want===false,say:'Pour yourself a hot drink',at:kettleAt,ready:()=>L.boil>=1,done:()=>L.level>0||L.drunk,run:()=>L.pour(),wait:'The kettle is nearly there'},
      sip:{skip:()=>L.want===false,say:'Take it to the chair by the fire',at:()=>L.mug.position.clone().add(V(0,.24,0)),done:()=>L.drunk,run:()=>L.sipBy(),word:'Nothing to do now but sip'},
      night:{say:'Say goodnight to Balto',at:lit,ready:()=>['lie','bedlie'].includes(x.dog.state)&&x.dog.lie>.95,done:()=>L.petted,run:()=>L.pet(),wait:()=>['tobowl','eat'].includes(x.dog.state)?'Balto is having his supper':'Balto is settling by the fire'},
      askBook:{skip:()=>!B()?.ready,go:()=>{if(B().where==='shelf')x.via(()=>{x.unrest();x.goTo(...SHELF.at,Math.atan2(SHELF.x-SHELF.at[0],SHELF.z-SHELF.at[1]))})},ask:()=>({title:'A book to read in bed?',rows:[['Read it myself','The Call of the Wild. It keeps your place',()=>{L.aloud=false;L.book=true;if(B().where==='shelf')B().take()}],...(x.voice?[['Read it to me','Lie back and listen as it fades you to sleep',()=>{L.aloud=true;L.book=true;if(B().where==='shelf')B().take()}]]:[]),['Not tonight','Straight to bed',()=>{L.book=false}]]}),done:()=>L.book!==null},
      bed:{say:'Climb into bed',at:()=>V(BED.x-.25,.86,-.2),done:()=>x.resting==='bed',run:()=>x.rest('bed')},
      pat:{say:'Pat the bed for Balto',at:()=>V(1.62,.84,-.50),done:()=>x.dog.call,run:()=>L.patBed()},
      read:{skip:()=>!L.book||x.resting!=='bed',done:()=>B().closed,quiet:true}};
    const order=auto?['dress','kettle','radio','log','feed','lamp','pour','sip','night','bed','pat']:['dress','askDrink','kettle','askRadio','log','feed','pour','sip','night','askBook',...['lampNow'],'bed','pat','read','lamp'];
    A.lampNow={...A.lamp,skip:()=>L.book};if(!auto)A.lamp.skip=()=>!L.book&&!x.lampOn;return[...(out?['come']:[]),...order].map(id=>Object.defineProperty(A[id],'id',{value:id}))}
  get step(){return this.rit?.L[this.rit.i]?.id}
  // over to the radio: switch it on and turn the needle to a station
  radioOn(i){const x=this.x,r=x.radio,to=r.st[i].at;x.via(()=>{x.unrest();const h=Math.atan2(RADIO.x+1.85,RADIO.z+1.2);x.goTo(-1.85,-1.2,h);this.face(h);x.lookDown(-.55);const c=Math.cos(RADIO.yaw),s=Math.sin(RADIO.yaw),knob=q=>{const K=V(RADIO.x+q*c+.098*s,RADIO.y+.044,RADIO.z-q*s+.098*c);return K.addScaledVector(K.clone().sub(this.shoulder(1)).normalize(),-.066).add(V(.012*s,.006,.012*c))},off=()=>this.loc(.24,-.62,-.2),A=knob(-.082),B=knob(.082);/* fingertips meet the knob; the hand stays in front of the case */
      this.start({bend:.30,step:(t,dt,j)=>{if(t>1.1&&!j.a){j.a=1;if(!r.on)r.power(true)}if(t>2.6&&!j.b){j.b=1;r.tune(to)}if(j.b&&r.to==null&&!j.c)j.c=t;const e=j.c?smooth(j.c+.5,j.c+1.5,t):0,tw=j.b&&!j.c?.5*Math.sin(t*2.2):0;this.reach(0,(t<1?off().lerp(A,smooth(0,1,t)):t<2.4?A.clone().lerp(B,smooth(1.5,2.4,t)):B.clone()).lerp(off(),e),{roll:-.5+tw});if(j.c&&t>j.c+3.2)this.finish()},end:()=>{this.tuned=true}})})}
  addLog(){const x=this.x;x.via(()=>{x.unrest();const h=Math.atan2(.42,-1.2);x.goTo(-1.0,-.68,h);this.face(h);x.lookDown(-.42);this.start({step:(t,dt,j)=>{if(t>.9&&!j.a){j.a=1;x.feedFire()}if(t>5.5)this.finish()},end:()=>{this.logged=true}})})}
  feedHim(){const x=this.x;x.via(()=>{x.unrest();const h=Math.atan2(BOWL.x-.1,BOWL.z-1.42);x.goTo(.1,1.42,h);this.face(h);x.lookDown(-.72);this.start({step:(t,dt,j)=>{if(t>.9&&!j.a){j.a=1;x.feedDog()}if(x.dog.state==='eat'&&!j.e)j.e=t;if(t>(j.e?j.e+4.5:16))this.finish()},end:()=>{this.fed=true}})})}
  // up the path, through the door, and Balto after you
  comeIn(){const x=this.x,hop=(X,Z,a,f)=>x.via(()=>{x.goTo(X,Z,a);for(let i=1;i<4;i++)setTimeout(()=>x.snd.step(X,Z,x.inside()),i*430);f?.()}),wait=(s,at,end)=>this.start({step:(t,dt,j)=>{for(const [q,f] of at)if(t>q&&!(j.n>=q)){j.n=q;f()}if(t>s)this.finish()},end});
    hop(.7,5.7,Math.atan2(-.7,-3.3),()=>wait(4.2,[],()=>hop(0,3.35,PI,()=>wait(3.2,[[1.1,()=>x.swing(true)]],()=>hop(0,.95,PI,()=>{this.cameIn=this.t})))))}
  ritual(auto){const x=this.x;this.showStart(false);this.cameIn=this.t;this.want=auto?true:null;this.book=null;this.aloud=false;x.voice?.pause();this.tuned=this.fed=this.logged=false;this.logs0=x.logs;x.reader?.put();if(x.reader?.where==='hand')x.reader.place('stand');this.showBook(false);this.petted=false;this.drunk=false;if(this.mugAt!=='stove'||this.boil>=1&&this.level)this.putBack();if(this.boil>=0&&this.boil<1);else this.boil=-1;if(this.boil<0)this.kPose(COLD);if(!x.lampOn)x.lampOut(true);if(this.sleep.min===0)this.setSleep(20);
    this.rit={auto,i:0,L:this.steps(auto),gap:auto?(x.inside()?1.6:4.5):.4};this.tick=null;this.guide.said=-1;if(auto)this.say('Settle back. I’ll see to everything',4.5);if(auto&&x.resting==='bed')x.rise()}
  dropCard(){if(this.asking)this.showStart(false)}
  leaveRitual(){if(!this.rit)return;this.dropCard();const a=this.rit.auto;this.rit=null;if(a)this.say('Carry on as you like',3)}
  runRitual(dt){const R=this.rit,x=this.x;this.next=null;this.waitSay='';if(!R)return;while(R.L[R.i]?.skip?.())R.i++;const s=R.L[R.i];if(!s){this.rit=null;this.say('Goodnight',5);return}
    if(R.at!==R.i){R.at=R.i;R.left=0;R.went=0}
    // already in bed, or dropped off before the end: let it be
    if(x.resting==='bed'&&!R.auto){const p=R.L.findIndex(q=>q.id==='pat');if(R.i<p){this.dropCard();R.i=p;return}if(s.id!=='read'&&(R.left+=dt)>75){this.rit=null;return}}
    if(this.job||x.fading||x.robe.busy)return;if(s.done()){this.dropCard();if(!R.auto&&s.say){this.tick={t:1.5,say:R.shown||s.say,id:s.id};x.snd.chime(x.head,1)}R.shown='';R.i++;R.gap=R.auto?2.4:s.say?1.7:.5;R.told=0;return}
    if(s.ready&&!s.ready()){const w=typeof s.wait==='function'?s.wait():s.wait;if(!R.auto)this.waitSay=w||'';else if(w&&!R.told&&(R.gap-=dt)<-3){R.told=1;this.say(w,3.5)}return}
    if(s.ask){if((R.gap-=dt)>0)return;if(s.go&&!R.went){R.went=1;R.gap=.9;return s.go()}if(!this.sign.visible&&this.still>.5&&!this.page.visible&&!x.radio?.page.visible)this.card(s.ask(),true);return}
    if(s.quiet)return;
    if(R.auto){if((R.gap-=dt)<0){R.gap=2.4;if(s.word)this.say(s.word,4.5,2.2);s.run()}}else if(!this.tick){this.next=s;R.shown=s.say}}
  // ---------- letting the cabin go to sleep
  setSleep(m){this.sleep.min=m;try{localStorage.sleepMin=m}catch{}}
  runSleep(dt){const s=this.sleep,x=this.x,bed=x.resting==='bed';if(bed&&x.reader?.open){s.t=Math.max(0,s.t-dt*(s.min*60+20)/15);s.told=0;s.k=clamp(Math.max(0,s.t-20)/(Math.max(1,s.min)*60))}else if(bed&&s.min>0){if(!this.rit||false)s.t+=dt;if(s.t>12&&!s.told&&!this.job){s.told=1;this.say(`The fire will burn low over ${s.min} minutes`,5)}s.k=clamp(Math.max(0,s.t-20)/(s.min*60))}else{s.k=Math.max(0,s.k-dt/22);s.t=0;s.told=0}
    const k=s.k;this.calm=smooth(0,.92,k);x.snd.calm=this.calm;x.dog.calm=this.calm;this.fireK=lerp(1,.20,this.calm);this.dim=lerp(1,.40,smooth(.15,1,k));this.lampK=1-smooth(0,.14,k);if(k>.15&&x.lampOn)x.lampOut()}
  // ---------- waking from a nap: a slow dawn, birds, and Balto stirring
  setNap(m){this.nap.min=m;try{localStorage.napMin=m}catch{}const n=this.nap;n.due=m&&this.x.resting==='bed'?Date.now()+m*6e4:0;if(!m)n.up=0}
  runNap(dt){const n=this.nap,x=this.x,bed=x.resting==='bed';if(bed&&!n.bed){n.up=0;n.due=n.min?Date.now()+n.min*6e4:0}if(!bed&&n.bed)n.due=0;n.bed=bed;if(n.due&&Date.now()>n.due){n.due=0;n.up=1;n.s=0}
    n.dawn=clamp(n.dawn+(n.up?dt/(bed?210:70):-dt/45));const w=smooth(0,1,n.dawn),d=x.dog;x.U.uDawn.value=w*w;if(n.up){x.snd.birds(n.dawn,dt);const at=[[.34,()=>{d.rouse=4.5;x.snd.sigh(d.pos.x,d.pos.z)}],[.56,()=>{d.petT=Math.max(d.petT,2.5);d.rouse=6}],[.80,()=>{d.rouse=9;d.petT=Math.max(d.petT,4)}],[.93,()=>this.say('Good morning',6)]][n.s];if(at&&n.dawn>at[0]){n.s++;at[1]()}}
    if(w>0){this.calm=lerp(this.calm,.12,w);x.snd.calm=this.calm;d.calm=lerp(d.calm,0,w);this.fireK=lerp(this.fireK,.62,w);this.dim=lerp(this.dim,1,w)}}
  get quiet(){return this.x.resting==='bed'&&this.sleep.t>45}
  // ---------- words that come and go
  say(t,secs=4,delay=0){this.wordQ={t,secs,delay}}
  runWords(dt){const x=this.x,h=x.head,put=(m,t,s)=>{const g=x.tagFor(t);if(m.material.map!==g.m){m.material.map=g.m;m.material.needsUpdate=true}m.scale.set(s*g.a,s,1)};
    if(this.wordQ&&!x.fading&&(this.wordQ.delay-=dt)<0){const w=this.wordQ;this.wordQ=null;this.wordT=w.secs;this.wordS=w.secs;const f=x.fwd.clone();if(x.resting!=='bed')f.y=clamp(f.y,-.35,.2);f.normalize();this.word.position.copy(h).addScaledVector(f,1.15).add(x.resting==='bed'?V(0,0,0).addScaledVector(x.upv,-.20):V(0,-.20,0));put(this.word,w.t,.052);this.word.up.copy(x.upv);this.word.lookAt(h)}
    this.wordT-=dt;const o=this.wordT>0?Math.min(1,this.wordT/1.2,(this.wordS-this.wordT)/.8):0;this.word.visible=o>.01;this.word.material.opacity=o*lerp(1,.35,this.calm||0);}
  // ---------- the journal: choices for the night
  book(){const c=this.bc=document.createElement('canvas');c.width=1000;c.height=1000;const t=this.bt=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=this.page=new T.Mesh(new T.PlaneGeometry(.66,.66),new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,color:new T.Color(.62,.60,.56)}));m.renderOrder=59;m.visible=false;this.x.scene.add(m);this.hot=null}
  rows(){const S=this.sleep,vol=this.x.snd.vol,R=[];const chips=(y,label,L,cur,f)=>{R.push({y,label});L.forEach(([t,v],i)=>{const w=112,x0=478+i*(w+10);R.push({x:x0,y:y-38,w,h:64,t,on:v===cur,f:()=>f(v)})})};
    R.push({x:70,y:150,w:860,h:84,t:'Auto bedtime routine',big:1,f:()=>this.ritual(true)},{x:70,y:246,w:860,h:84,t:'Guided bedtime routine',big:1,f:()=>this.ritual(false)});
    chips(420,'Fire fades, minutes',[['Off',0],['10',10],['20',20],['30',30]],S.min,v=>{this.setSleep(v);S.t=Math.min(S.t,20);S.told=1});
    chips(500,'Wake me, minutes',[['Off',0],['20',20],['40',40],['90',90]],this.nap.min,v=>this.setNap(v));
    [['Fire','fire'],['Storm','storm'],['Cabin','house'],['Balto','dog']].forEach(([l,k],i)=>chips(596+i*80,l,[['Off',0],['Low',.45],['Mid',1],['High',1.7]],vol[k],v=>{vol[k]=v;try{localStorage['vol_'+k]=v}catch{}}));
    R.push({x:360,y:888,w:280,h:70,t:'Close',f:()=>this.showBook(false)});return R}
  drawBook(){const x=this.bc.getContext('2d'),r=rng(5);x.clearRect(0,0,1000,1000);x.fillStyle='#d9c49a';x.beginPath();x.roundRect(8,8,984,984,26);x.fill();for(let i=0;i<500;i++){x.fillStyle=`rgba(${r()<.5?'90,60,25':'255,240,205'},${.03+r()*.05})`;x.fillRect(r()*980+8,r()*980+8,20+r()*160,1+r()*3)}x.strokeStyle='#6b4a28';x.lineWidth=5;x.beginPath();x.roundRect(26,26,948,948,16);x.stroke();
    x.fillStyle='#3a2411';x.textBaseline='middle';x.textAlign='center';x.font='600 74px Georgia,serif';x.fillText('Bedtime',500,90);for(const q of this.rows()){if(q.label){x.textAlign='left';x.fillStyle='#3a2411';x.font='500 44px Georgia,serif';x.fillText(q.label,74,q.y-6);continue}const hot=this.hot===q.t+q.y;x.fillStyle=q.on?'#5a3717':hot?'#c39a5c':q.big?'#c9ad78':'#cdb486';x.beginPath();x.roundRect(q.x,q.y,q.w,q.h,14);x.fill();x.strokeStyle='#6b4a28';x.lineWidth=hot?5:2;x.stroke();x.fillStyle=q.on?'#ffe9c4':'#3a2411';x.textAlign='center';x.font=(q.big?'500 46px':'500 34px')+' Georgia,serif';x.fillText(q.t,q.x+q.w/2,q.y+q.h/2+2)}this.bt.needsUpdate=true}
  showBook(on){const x=this.x;if(on)this.showStart(false);this.page.visible=on;if(!on)return;const f=x.fwd.clone();if(x.resting!=='bed'){f.y=clamp(f.y,-.75,.15)}f.normalize();this.page.position.copy(x.head).addScaledVector(f,.85);this.page.up.copy(x.resting==='bed'?x.upv:Y);this.page.lookAt(x.head);this.page.updateMatrixWorld();this.drawBook()}
  // ---------- the first thing you see: three ways to spend the night
  start3(){const c=document.createElement('canvas');c.width=1100;c.height=900;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=this.sign=new T.Mesh(new T.PlaneGeometry(.88,.72),new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,opacity:0,color:new T.Color(.66,.64,.60)}));m.renderOrder=59;m.visible=false;m.c=c;m.t=t;this.x.scene.add(m);this.shot=null;this.still=0;this.asking=false}
  first(){return{title:'How will you spend tonight?',rows:[['Explore','Wander the cabin at your own pace',()=>this.say('The night is yours',3.5)],['Guided bedtime routine','A soft prompt for each step. You do them yourself',()=>this.ritual(false)],['Auto bedtime routine','Relax while you’re taken through every step',()=>this.ritual(true)]]}}
  drawStart(){const m=this.sign,x=m.c.getContext('2d'),r=rng(8);x.clearRect(0,0,1100,900);x.fillStyle='#4b2f1a';x.beginPath();x.roundRect(6,6,1088,888,30);x.fill();x.save();x.clip();for(let i=0;i<260;i++){x.fillStyle=`rgba(${r()<.5?'25,12,4':'175,120,70'},${.04+r()*.07})`;x.fillRect(0,r()*900,1100,1+r()*4)}x.restore();x.strokeStyle='#24140a';x.lineWidth=6;x.beginPath();x.roundRect(22,22,1056,856,20);x.stroke();
    x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffe9c4';x.font='600 66px Georgia,serif';x.fillText(this.cardT,550,96);for(const q of this.CH){const h=this.shot===q;x.fillStyle=h?'#f3d49a':'#d3b57f';x.beginPath();x.roundRect(q.x,q.y,q.w,q.h,18);x.fill();x.strokeStyle=h?'#fff0d2':'#24140a';x.lineWidth=h?8:3;x.stroke();x.fillStyle='#2f1a0a';x.font='600 64px Georgia,serif';x.fillText(q.t,550,q.y+q.h*(q.s?.38:.53));x.font='400 38px Georgia,serif';if(q.s)x.fillText(q.s,550,q.y+q.h*.73)}
    x.fillStyle='#e8c993';x.font='400 34px Georgia,serif';const at=this.asking&&this.rit?this.guide.count():null;x.fillText(this.asking?(at?`Step ${at.i+1} of ${at.n}.  `:'')+(this.x.vr?'Point and pull the trigger':'Click one'):this.x.vr?'Point and pull the trigger. X brings the routines back.':'Click one. B brings the routines back.',550,836);m.t.needsUpdate=true}
  card(o,asking){const n=o.rows.length,h=(634-22*(n-1))/n;this.cardT=o.title;this.asking=asking;this.CH=o.rows.map(([t,s,f],i)=>({t,s,f,x:60,y:166+i*(h+22),w:980,h}));this.showCard()}
  showStart(on){if(on)this.card(this.first(),false);else{this.sign.visible=false;this.asking=false}}
  showCard(){const x=this.x,m=this.sign;m.visible=true;m.scale.setScalar(this.asking?.68:1);m.material.opacity=0;const f=x.fwd.clone();f.y=this.asking?clamp(f.y,-.75,.1):0;f.normalize();m.position.copy(x.head).addScaledVector(f,this.asking?1.15:1.3);m.position.y-=.12;m.up.copy(Y);m.lookAt(x.head);m.updateMatrixWorld();m.from=x.head.clone();this.shot=null;this.drawStart()}
  hitStart(ray){const m=this.sign;if(!m.visible)return null;const inv=m.matrixWorld.clone().invert(),o=ray.origin.clone().applyMatrix4(inv),d=ray.direction.clone().transformDirection(inv),k=-o.z/d.z,X=o.x+d.x*k,W=o.y+d.y*k,on=k>0&&Math.abs(X)<.44&&Math.abs(W)<.36;let q=null;if(on){const u=(X/.88+.5)*1100,v=(.5-W/.72)*900;q=this.CH.find(r=>u>r.x&&u<r.x+r.w&&v>r.y&&v<r.y+r.h)||null}
    if(q!==this.shot&&(on||!m.lastOn||this.t-m.lastOn>.1)){this.shot=q;this.drawStart()}if(on)m.lastOn=this.t;return on?{kind:'use',hot:q?.t,thing:{id:'page',act:()=>{if(!q)return;this.x.snd.tap(m.position);this.showStart(false);q.f()}},p:V(X,W,0).applyMatrix4(m.matrixWorld)}:null}
  hitBook(ray){if(!this.page.visible)return null;const inv=this.page.matrixWorld.clone().invert(),o=ray.origin.clone().applyMatrix4(inv),d=ray.direction.clone().transformDirection(inv);const k=-o.z/d.z;let q=null,p=null;if(k>0){const X=o.x+d.x*k,Y_=o.y+d.y*k;if(Math.abs(X)<.33&&Math.abs(Y_)<.33){p=V(X,Y_,0).applyMatrix4(this.page.matrixWorld);const u=(X/.66+.5)*1000,v=(.5-Y_/.66)*1000;q=this.rows().find(r=>r.f&&u>r.x&&u<r.x+r.w&&v>r.y&&v<r.y+r.h)}}
    const key=q?q.t+q.y:null;if(key!==this.hot){this.hot=key;this.drawBook()}return{kind:'use',hot:key,thing:{id:'page',act:()=>{if(q){this.x.snd.tap(this.page.position);q.f();if(this.page.visible)this.drawBook()}else if(!p)this.showBook(false)}},p:p||ray.origin.clone().addScaledVector(ray.direction,1.2)}}
  // ---------- every frame
  update(dt){this.t+=dt;{const m=this.sign;if(m.visible){m.material.opacity=Math.min(1,m.material.opacity+dt*1.4);if(m.from.distanceTo(this.x.head)>(this.asking?.7:1.1))this.showStart(false)}const h=this.x.head,l=this.lastH||(this.lastH=h.clone());this.still=h.distanceTo(l)>dt*.35?0:this.still+dt;l.copy(h)}const j=this.job,x=this.x;if(j){j.t+=dt*j.rate;this.covers.stand(j,this.stoop,dt);j.step(j.t,dt*j.rate,j)}
    if(this.boil>=0){this.boil=Math.min(1,this.boil+dt/32)}const sing=this.boil<0?0:this.level>0||this.drunk?.12:this.boil;x.snd.kettle?.(x.snd.ready?sing*(1-(this.calm||0)):0,[HOT.x,HOT.y+.1,HOT.z]);
    const uk=this.sK.material.uniforms,um=this.sM.material.uniforms;if(this.wisp>0){this.wisp-=dt;uk.uFrom.value.set(LAMP.x,LAMP.y+.13,LAMP.z);uk.uAmt.value=clamp(this.wisp/4)*1.3}else{uk.uFrom.value.copy(TIP).applyQuaternion(this.kettle.quaternion).add(this.kettle.position);uk.uAmt.value=this.boil<0?0:smooth(.35,1,this.boil)*(this.drunk||this.level?.35:1)}this.sK.visible=uk.uAmt.value>.01;
    um.uFrom.value.copy(this.mug.position).add(V(0,.075,0));um.uAmt.value=this.level>.1?.8:0;this.sM.visible=um.uAmt.value>0;
    const L=this.level,w=.0345+.001*L;this.drink.visible=L>.02;this.drink.scale.setScalar(w);this.drink.position.copy(V(0,.016+.058*L,0).applyQuaternion(this.mug.quaternion).add(this.mug.position));this.drink.quaternion.identity();
    this.covers.update();this.runRitual(dt);this.guide.update(dt);this.runSleep(dt);this.runNap(dt);x.snd.house(dt);this.runWords(dt)}
}
