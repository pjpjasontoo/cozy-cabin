// Getting into bed: draw the furs back, sit, swing your legs in, lie down, and pull the covers up to your chin.
import * as T from './lib/three.module.js';import {gear} from './shaders.js';import {BED,REST,rng,clamp,lerp,smooth} from './layout.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI,OPEN=.62;
// the same sum as fold() in the pelt shader, so hands can keep hold of the edge
export const fold=(p,k)=>{const s=smooth(-.85,.02,p.z),w=lerp(1,.62,clamp((p.x-1.24)/1.3)),b=s*smooth(.38,.70,p.y);p.z-=k*s*w;p.y+=k*b*(.15+.035*Math.sin(p.z*31+p.x*6));return p};
export class Covers{
  constructor(x){this.x=x;const m=this.mt=gear();m.uniforms.uSnow.value=0;
    // the flannel sheet under the furs, only drawn while they are back
    const n=48,q=30,P=[],C=[],I=[],r=rng(17),hw=BED.w/2+.025;for(let j=0;j<=q;j++)for(let i=0;i<=n;i++){const u=(i/n-.5)*2,a=Math.abs(u),v=j/q,Z=v,f=.80,t=Math.max(0,(a-f)/(1-f)),X=t?Math.sign(u)*(hw+.055*Math.sin(Math.min(1,t*1.8)*1.57)):u/f*hw,w=lerp(-.55,.45,v);
      const y=lerp(.722,.612,smooth(.06,.20,w))-.24*Math.pow(t,1.3)+.006*Math.sin(X*17+Math.sin(w*6)*2)+.006*Math.sin(w*23+X*9)-.014*Math.exp(-((X/.3)**2));P.push(X,y,Z);const st=Math.abs(((X*8.5)%1+1)%1-.5)<.11?.55:1,k=.93+.12*r();C.push(.235*st*k,.205*st*k,.165*st*k,5);if(i<n&&j<q){const o=j*(n+1)+i;I.push(o,o+n+1,o+1,o+1,o+n+1,o+n+2)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('coat',new T.Float32BufferAttribute(C,4));g.setIndex(I);g.computeVertexNormals();
    this.sheet=new T.Mesh(g,m);this.sheet.position.x=BED.x;this.sheet.frustumCulled=false;this.sheet.visible=false;x.scene.add(this.sheet);
    this.legs=new T.Group();x.scene.add(this.legs);this.legs.visible=false;this.L=[1,-1].map(s=>{const hip=new T.Group(),knee=new T.Group();hip.position.x=s*.095;knee.position.y=-.34;hip.add(knee);this.legs.add(hip);for(const [n,q] of[['thigh',hip],['shin',knee]]){const o=new T.Mesh(x.robe.geo[n],m);o.frustumCulled=false;q.add(o)}return{hip,knee}})}
  set(k){this.k=k;this.x.U.uFold.value=k*OPEN;this.sheet.visible=k>.002;const z=this.edge(1.24,k).z-.05;this.sheet.position.z=z;this.sheet.scale.z=.45-z}
  edge(x,k=this.k){return fold(V(x,.80,.10),k*OPEN)}
  // k: 0 sitting on the edge with your feet on the floor, 1 stretched out
  pose(k){const turn=smooth(.12,.72,k),out=smooth(.35,1,k),up=Math.sin(PI*clamp((k-.05)/.75));this.legs.position.set(lerp(1.36,1.87,smooth(.1,1,k)),lerp(.76,.765,k)+.02*up-.15*(this.sink||0),lerp(-.06,-.20,k));this.legs.rotation.y=lerp(PI/2,0,turn);this.L.forEach((l,i)=>{const lag=i?.1:0;l.hip.rotation.x=PI/2+.34*up-(i?.05:0)*up;l.knee.rotation.x=lerp(-PI/2,-.05,clamp(out-lag*(1-out)));l.hip.rotation.z=(i?-1:1)*-.05*k;l.knee.visible=k<.70})}
  getIn(){const L=this.x.life,x=this.x;x.via(()=>{x.unrest();const h=PI/2;x.goTo(.94,-.16,h);L.face(h);L.stoop=clamp(x.head.y-1.36,0,.6);x.lookDown(-.72);x.snd.near=1;
    const off=k=>L.loc(k*.24,-.60,-.18);let done=false;const lie=()=>{x.settle();this.legs.visible=false;this.set(0)};
    L.start({stop:()=>{const j=L.job;if(j.skip||j.t<2.5||x.fading||j.b&&j.c===undefined)return;j.skip=1;x.via(()=>{x.lie('bed');L.stoop=0;L.face(PI);L.hide();lie();j.over=1})},
      step:(t,dt,j)=>{if(j.over)return L.finish();if(j.skip)return;
        if(t<3.7){const k=smooth(1.15,2.7,t);this.set(k);[[0,1.60],[1,1.36]].forEach(([i,X])=>{const g=this.edge(X),s=i?-1:1;const a=t<1.0?off(s).lerp(g,smooth(0,1,t)):off(s).lerp(g,1-smooth(2.8,3.6,t));a.y+=.05*Math.sin(PI*smooth(0,1,t))*(t<1?1:0);L.reach(i,a,{roll:-.9})});if(t>1.1&&!j.a){j.a=1;x.snd.covers(1.5)}}
        else if(!j.b){j.b=1;L.hide();x.via(()=>{x.lie('bed');L.stoop=0;L.face(PI);j.c=t;j.base=x.rigAt();L.deep=true;this.legs.visible=true;x.snd.creak?.()})}
        else if(j.c!==undefined){const u=j.c<0?0:t-(j.c0??(j.c0=t)),q=smooth(1.1,5.4,u),lift=.13*Math.sin(PI*q)*.35;x.rigTo(j.base,V(lerp(-.50,0,q),lerp(.27,0,smooth(.15,1,q))+lift*.3,lerp(-.10,0,q)));this.pose(smooth(.9,4.4,u));this.set(1);
          if(u>2.0&&!j.d){j.d=1;x.snd.rustle()}
          const up=smooth(6.5,8.4,u);this.sink=up;if(u>8.2)x.lookDown(lerp(-.72,-.04,smooth(8.2,9.6,u)));if(u>5.3){this.set(1-up);[[0,2.04],[1,1.70]].forEach(([i,X])=>{const g=this.edge(X),s=i?-1:1,r=L.shoulder(s).add(V(s*.05,-.02,-.30)),a=r.clone().lerp(g,smooth(5.3,6.4,u)*(1-smooth(8.7,9.6,u)));L.reach(i,a,{roll:-.9})});if(u>6.4&&!j.e){j.e=1;x.snd.covers(1.8)}if(up>.45)this.legs.visible=false}
          if(u>9.7)L.finish()}},
      end:()=>{this.legs.visible=false;L.deep=false;this.set(0);x.lain()}})})}
}
