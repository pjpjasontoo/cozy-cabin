// Getting into bed: draw the furs back, sit, swing your legs in, lie down, and pull the covers up to your chin.
import * as T from './lib/three.module.js';import {gear,sleeper} from './shaders.js';import {BED,REST,rng,clamp,lerp,smooth} from './layout.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI,OPEN=.80,TOP=.590;
// the same sum as fold() in the pelt shader, so hands can keep hold of the edge
export const fold=(p,k,l=0)=>{const y0=p.y,s=smooth(-1.05,.02,p.z),w=lerp(1,.62,clamp((p.x-1.24)/1.3)),b=s*smooth(.38,.70,p.y);p.z-=k*s*w;p.y+=k*b*(.42*s*(1-s)-.075*s+.022*Math.sin(p.z*31+p.x*6));const c=(p.x-lerp(2.14,1.89,smooth(-.75,-.30,p.z)))/.25;p.y+=l*.115*Math.exp(-c*c)*smooth(-1.02,-.72,p.z)*smooth(.45,.68,y0);return p};
const E0=V(0,1.64,0),WAIST=V(0,1.0,.09),HIP=[V(.097,.84,.08),V(-.097,.84,.08)],KNEE=[V(.097,.50,.08),V(-.097,.50,.08)],SHO=[V(.165,1.322,.085),V(-.165,1.322,.085)],L1=.34,L2=.43;
const EYE=V(REST.bed.x,REST.bed.y,REST.bed.z),SINK=V(0,-.125,.03),LIE={eye:V(EYE.x,EYE.y,EYE.z).add(SINK),hip:V(1.88,.60,-.55),fwd:V(0,0,-1),feet:[V(2.06,.62,-1.24),V(1.93,.62,-1.26)],pole:V(.25,1,0)};
const bez=(a,b,c,k)=>a.clone().multiplyScalar((1-k)*(1-k)).addScaledVector(b,2*k*(1-k)).addScaledVector(c,k*k);
const track=(K,t)=>{let j=0;while(j<K.length-1&&K[j+1][0]<=t)j++;const a=K[j],b=K[Math.min(j+1,K.length-1)];return a===b?a[1].clone():a[1].clone().lerp(b[1],smooth(a[0],b[0],t))};
export class Covers{
  constructor(x){this.x=x;const m=this.mt=gear();m.uniforms.uSnow.value=0;
    // the flannel sheet under the furs, only drawn while they are back
    const n=48,q=30,P=[],C=[],I=[],r=rng(17),hw=BED.w/2+.025;for(let j=0;j<=q;j++)for(let i=0;i<=n;i++){const u=(i/n-.5)*2,a=Math.abs(u),v=j/q,Z=v,f=.80,t=Math.max(0,(a-f)/(1-f)),X=t?Math.sign(u)*(hw+.055*Math.sin(Math.min(1,t*1.8)*1.57)):u/f*hw,w=lerp(-.55,.45,v);
      const y=TOP-.24*Math.pow(t,1.3)+.006*Math.sin(X*17+Math.sin(w*6)*2)+.006*Math.sin(w*23+X*9)-.014*Math.exp(-((X/.3)**2));P.push(X,y,Z);const st=Math.abs(((X*8.5)%1+1)%1-.5)<.11?.55:1,k=.93+.12*r();C.push(.235*st*k,.205*st*k,.165*st*k,5);if(i<n&&j<q){const o=j*(n+1)+i;I.push(o,o+n+1,o+1,o+1,o+n+1,o+n+2)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('coat',new T.Float32BufferAttribute(C,4));g.setIndex(I);g.computeVertexNormals();
    this.sheet=new T.Mesh(g,m);this.sheet.position.x=BED.x;this.sheet.frustumCulled=false;this.sheet.visible=false;x.scene.add(this.sheet);
    const S=x.robe.geo.sleeper,q0=S.attributes.position,B=new Float32Array(q0.count*3);for(let i=0;i<q0.count;i++){const y=q0.getY(i);B.set([smooth(1.08,.92,y),smooth(.89,.73,y),smooth(.57,.43,y)],i*3)}S.setAttribute('bend',new T.BufferAttribute(B,3));
    this.body=new T.Mesh(S,this.bm=sleeper());this.body.frustumCulled=false;this.body.visible=false;x.scene.add(this.body);this.k=0;this.on=false}
  set(k,l=0){this.k=k;this.l=l;const U=this.x.U;U.uFold.value=k*OPEN;U.uLump.value=l;this.sheet.visible=k>.002;const z=this.edge(1.24,k).z-.05;this.sheet.position.z=z;this.sheet.scale.z=.45-z}
  edge(x,k=this.k){return fold(V(x,.80,.10),k*OPEN,this.l)}
  // bend the body: where the eyes and hips are, which way the chest faces, where the feet go and which way the knees point
  pose({eye,hip,fwd,feet,pole},clip=0){const M=this.bm.uniforms.uB.value;this.bm.uniforms.uClip.value=clip;this.body.visible=this.on=true;
    const frame=(up,f,o)=>{const u=up.clone().normalize(),n=f.clone().addScaledVector(u,-f.dot(u)).normalize(),r=V().crossVectors(n,u);return o.makeBasis(r,u,n.clone().negate())},pin=(m,rest,at)=>{const p=rest.clone().applyMatrix4(m);m.setPosition(at.x-p.x,at.y-p.y,at.z-p.z);return m};
    const up=eye.clone().sub(hip).addScaledVector(fwd,-.08);pin(frame(up,fwd,M[0]),E0,eye);const u0=up.normalize();let pu=u0.clone(),dirs;
    for(let it=0;it<3;it++){pin(frame(pu,fwd.clone().addScaledVector(u0,.001),M[1]),WAIST,WAIST.clone().applyMatrix4(M[0]));dirs=V();for(let i=0;i<2;i++){const h=HIP[i].clone().applyMatrix4(M[1]),v=feet[i].clone().sub(h),d=clamp(v.length(),.12,L1+L2-.004),dir=v.normalize(),n=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize(),X=clamp((L1*L1-L2*L2+d*d)/(2*d),-L1,L1),kn=h.clone().addScaledVector(dir,X).addScaledVector(n,Math.sqrt(Math.max(0,L1*L1-X*X))),a=kn.clone().sub(h),b=h.clone().addScaledVector(dir,d).sub(kn);
        pin(frame(a.clone().negate(),n.clone().addScaledVector(dir,.001),M[2+i]),HIP[i],h);const q=pole.clone();if(Math.abs(q.clone().normalize().dot(b.clone().normalize()))>.98)q.addScaledVector(fwd,.5);pin(frame(b.clone().negate(),q,M[4+i]),KNEE[i],kn);dirs.add(a.normalize())}
      pu=u0.clone().addScaledVector(dirs,-.28).normalize()}}
  // the same body for anything else your bare hands do: standing, bending to the work, crouched by Balto, or sat in the chair. j.bend leans you over it
  stand(j,stoop,dt){const x=this.x,L=x.life;if(j.bed||this.on||x.resting==='bed'||x.robe.on)return this.away();const e=x.head,f=V(Math.sin(L.h),0,Math.cos(L.h)),r=V(-f.z,0,f.x),fl=x.floor,H=e.y-fl;
    const sit=j.sit??(x.resting==='chair'?1:0),b=this.lean=lerp(this.lean??0,j.bend??0,1-Math.exp(-dt*3)),low=smooth(1.45,.95,H)*(1-sit),a=lerp(lerp(b,.62,low),-.13,sit);
    const hip=e.clone().addScaledVector(f,-.8*Math.sin(a)).add(V(0,-.8*Math.cos(a),0)),feet=[1,-1].map(k=>hip.clone().addScaledVector(r,k*lerp(.11,.15,low)).addScaledVector(f,lerp(lerp(.03+.10*(j.gait?.(k)||0),.06,low),.46,sit)).setY(fl+.075+.07*Math.max(0,j.lift?.(k)||0)));
    this.pose({eye:e.clone(),hip,fwd:f.clone().multiplyScalar(Math.cos(a)).add(V(0,-Math.sin(a),0)),feet,pole:f.clone().add(V(0,lerp(.12,.5,sit),0))});this.on=false;this.up=true}
  away(){if(this.up){this.up=false;this.lean=0;if(!this.on)this.body.visible=false}}
  shoulder(k){return SHO[k>0?0:1].clone().applyMatrix4(this.bm.uniforms.uB.value[0])}
  lying(){this.up=false;this.set(0,1);this.pose(LIE,1)}
  clear(){this.up=false;this.set(0,0);this.body.visible=this.on=false}
  update(){const bed=this.x.resting==='bed',job=this.x.life.job;if(job?.bed)return;if(bed&&!this.on)this.lying();else if(!bed&&this.on)this.clear()}
  getIn(){const L=this.x.life,x=this.x;x.via(()=>{x.unrest();const h=PI/2;x.goTo(.93,-.28,h);L.face(h);L.stoop=clamp(x.head.y-1.36,0,.6);x.lookDown(-.72);x.snd.near=1;
    const lie=()=>{x.settle();this.lying()},stand=()=>{const e=x.head;this.pose({eye:e.clone(),hip:V(e.x-.36,e.y-.70,e.z),fwd:V(1,0,0),feet:[V(e.x-.24,.055,e.z+.12),V(e.x-.24,.055,e.z-.12)],pole:V(1,.1,0)})};
    const A=V(1.36,1.33,-.14),off=k=>this.shoulder(k).add(V(.10,-.48,k*.05));
    L.start({bed:true,stop:()=>{const j=L.job;if(j.skip||j.t<2.5||x.fading||j.b&&j.c===undefined)return;j.skip=1;x.via(()=>{x.lie('bed');L.stoop=0;L.face(PI);L.hide();lie();j.over=1})},
      step:(t,dt,j)=>{if(j.over)return L.finish();if(j.skip)return;
        if(t<3.9){stand();const k=smooth(1.15,2.9,t);this.set(k);[[0,1.58],[1,1.34]].forEach(([i,X])=>{const g=this.edge(X).add(V(0,.02,.03)),s=i?-1:1;const a=t<1.0?off(s).lerp(g,smooth(0,1,t)):off(s).lerp(g,1-smooth(3.0,3.8,t));if(t<1)a.y+=.05*Math.sin(PI*smooth(0,1,t));L.reach(i,a,{roll:x.robe.on?-.9:1.05})});if(t>1.1&&!j.a){j.a=1;x.snd.covers(1.5)}}
        else if(!j.b){j.b=1;stand();L.hide();x.via(()=>{x.lie('bed');L.stoop=0;L.face(PI);j.c=t;j.base=x.rigAt();x.snd.creak?.()})}
        else if(j.c===undefined)stand();
        else{const u=t-(j.c0??(j.c0=t)),q=smooth(1.1,5.6,u),eye=bez(A,V(1.80,1.34,-.12),EYE,q);x.rigTo(j.base,eye.clone().sub(EYE));
          const yaw=PI/2*(1-smooth(1.2,3.4,u)),fwd=V(-Math.sin(yaw),0,-Math.cos(yaw)),rt=V(Math.cos(yaw),0,-Math.sin(yaw)),hip=bez(V(1.44,.68,-.14),V(1.78,.68,-.12),LIE.hip,q),fall=smooth(3.6,5.6,u);
          const feet=[0,1].map(i=>track([[.9,V(1.00,.06,-.14)],[2.3,V(1.22,.78,-.38)],[3.5,V(1.80,.67,-.50)],[5.6,LIE.feet[i]]],u-(i?0:.22)).addScaledVector(rt,(i?-.095:.095)*(1-fall)));
          this.pose({eye:eye.clone().addScaledVector(SINK,fall),hip,fwd,feet,pole:fwd.clone().multiplyScalar(1-fall).add(V(.25*fall,.75+.25*fall,0))},u>3.4?1:0);
          const up=smooth(6.6,8.6,u);this.set(1-up,smooth(4.2,5.8,u));
          if(u>2.0&&!j.d){j.d=1;x.snd.rustle()}if(u>8.4)x.lookDown(lerp(-.72,-.04,smooth(8.4,9.8,u)));
          if(u>5.4){[[0,2.06],[1,1.70]].forEach(([i,X])=>{const g=this.edge(X).add(V(0,.03,-.02)),s=i?-1:1,r=this.shoulder(s).add(V(s*.10,-.02,-.36)),dn=this.shoulder(s).add(V(s*.05,-.20,-.56)),a=u<7.7?r.lerp(g,smooth(5.4,6.5,u)):g.lerp(dn,smooth(7.7,8.4,u));L.reach(i,a,{roll:x.robe.on?-.9:1.05})});if(u>6.5&&!j.e){j.e=1;x.snd.covers(1.8)}}
          if(u>9.9)L.finish()}},
      end:()=>{if(x.resting==='bed')this.lying();x.lain()}})})}
}
