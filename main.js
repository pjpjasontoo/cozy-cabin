import * as T from './lib/three.module.js';
import * as S from './shaders.js';import {Dog} from './dog.js';import {Sound} from './audio.js';
import {ground,floorAt,inside,trees,rng,clamp,lerp,smooth,SOLID,START,DOOR,WINDOWS,FIRE,LAMP,REST,DOGSPOT} from './layout.js';
const {U}=S,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),$=i=>document.getElementById(i),qs=new URLSearchParams(location.search);
const canvas=$('view');const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.toneMapping=T.NoToneMapping;R.xr.enabled=true;R.xr.setReferenceSpaceType('local-floor');R.xr.setFramebufferScaleFactor(1);R.info.autoReset=true;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.05,400),rig=new T.Group();rig.add(cam);scene.add(rig);cam.rotation.order='YXZ';
const bar=$('bar'),got={};const load=async(u,size)=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);const rd=r.body.getReader(),c=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;c.push(value);n+=value.length;got[u]=Math.min(1,n/size);bar.style.width=(100*(.75*(got['data/scene.bin']||0)+.08*(got['data/husky.bin']||0)+.17*(got['data/surfaces.png']||0)))+'%'}return new Blob(c)};
const unpack=async b=>{const a=await b.arrayBuffer(),n=new DataView(a).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(a,4,n))),o=4+n;const rd=(K,[at,len])=>new K(a.slice(o+at,o+at+len*K.BYTES_PER_ELEMENT));for(const k in h){const m=h[k],w={groups:m.groups};for(const f in m)if(f!=='groups')w[f]=rd({n:k==='dog'||k==='mitt'?Float32Array:Int8Array,c:k==='dog'?Float32Array:Uint8Array,b:Uint8Array,i:Uint32Array}[f]||Float32Array,m[f]);h[k]=w}return h};
const geom=(m,range)=>{const g=new T.BufferGeometry();const A=(n,a,s,nm)=>g.setAttribute(n,new T.BufferAttribute(a,s,nm));A('position',m.p,3);A('normal',m.n,4,true);A('uv',m.uv,2);A('tint',m.c,4,true);if(m.b)A('bake',m.b,4,true);g.setIndex(new T.BufferAttribute(range?m.i.subarray(range[0],range[0]+range[1]):m.i,1));return g};
// split so shared buffers are uploaded once
const share=(m)=>{const base=geom(m,[0,3]);return Object.values(m.groups).map(r=>{const g=new T.BufferGeometry();for(const k in base.attributes)g.setAttribute(k,base.attributes[k]);const ix=m.i.subarray(r[0],r[0]+r[1]);g.setIndex(new T.BufferAttribute(ix,1));const b=new T.Box3(),v=V();for(let i=0;i<ix.length;i+=7)b.expandByPoint(v.fromArray(m.p,ix[i]*3));b.expandByScalar(.2);g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new T.Sphere());return g})};

let dog,door,doorA=0,doorWas=false,ready=false,flames,spark,snowNear,snowFar,treesNear,treesFar=[],lampOn=true,resting=false,mitts=[];const snd=new Sound(),floorY={v:0};
const lampHit=new T.Box3(V(LAMP.x-.17,.5,LAMP.z-.17),V(LAMP.x+.17,1.06,LAMP.z+.17)),bedHit=new T.Box3(V(-2.56,.0,.1),V(-1.2,.82,2.25));
async function build(){
  const [sb,db,pb]=await Promise.all([load('data/scene.bin',13.9e6),load('data/husky.bin',.85e6),load('data/surfaces.png',3.9e6)]);
  const D=await unpack(sb),H=await unpack(db);
  {const im=await createImageBitmap(pb,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=512;c.height=4096;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const t=new T.DataArrayTexture(new Uint8Array(x.getImageData(0,0,512,4096).data.buffer),512,512,8);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;U.uTex.value=t}
  const mat=S.baked();for(const g of share(D.cabin))scene.add(new T.Mesh(g,mat));
  const land=new T.Mesh(geom(D.land),mat);land.renderOrder=1;scene.add(land);
  {const g=geom(D.door);g.translate(-DOOR.w/2,0,-DOOR.z);door=new T.Mesh(g,mat);door.position.set(DOOR.w/2,0,DOOR.z);scene.add(door)}
  // trees, grouped by direction so only the ones in view are drawn
  {const pm=S.pine(),all=trees();const add=(list,key,arr)=>{const grp={};for(const t of list){const k=t.k%3+'_'+Math.floor((Math.atan2(t.x,t.z)+Math.PI)/(Math.PI/2.5));(grp[k]??=[]).push(t)}for(const k in grp){const m=new T.InstancedMesh(gs[key+k[0]],pm,grp[k].length);const q=new T.Quaternion(),M=new T.Matrix4();grp[k].forEach((t,i)=>m.setMatrixAt(i,M.compose(V(t.x,ground(t.x,t.z)-.1,t.z),q.setFromAxisAngle(V(0,1,0),t.r),V(t.s,t.s,t.s))));m.computeBoundingSphere();scene.add(m);arr.push(m)}};
    const gs={};for(let i=0;i<3;i++){gs['pine'+i]=geom(D['pine'+i]);gs['far'+i]=geom(D['far'+i])}const nr=t=>Math.hypot(t.x+1.5,t.z-3)<17;treesNear=[];add(all.filter(nr),'pine',treesNear);const sub=[];add(all.filter(nr),'far',sub);sub.forEach(m=>m.visible=false);add(all.filter(t=>!nr(t)),'far',treesFar);treesNear.low=sub}
  const sky=new T.Mesh(new T.SphereGeometry(10,48,32),S.sky());sky.frustumCulled=false;sky.renderOrder=3;scene.add(sky);
  {const r=rng(9),P=[],s=[];for(let i=0;i<1500;i++){const y=.1+.9*r(),a=r()*6.283,k=Math.sqrt(1-y*y);P.push(Math.cos(a)*k*10,y*10,Math.sin(a)*k*10);s.push(.18+.82*Math.pow(r(),5))}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('s',new T.Float32BufferAttribute(s,1));const m=new T.Points(g,S.stars());m.frustumCulled=false;m.renderOrder=4;scene.add(m)}
  const flakes=(n,box,seed)=>{const r=rng(seed),a=new Float32Array(n*4).map(()=>r()),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('r',new T.BufferAttribute(a,4));const m=new T.Points(g,S.snow(box));m.frustumCulled=false;m.renderOrder=6;m.onBeforeRender=(re,sc,c)=>{U.uPx.value=c.viewport?c.viewport.w||c.viewport.height:re.domElement.height;m.material.uniformsNeedUpdate=true};scene.add(m);return m};
  snowNear=flakes(6500,12,4);snowFar=flakes(9500,27,5);
  {const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1),r=rng(3);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('r',new T.InstancedBufferAttribute(new Float32Array(16*4).map((_,i)=>i%4?r():(i/4)/16),4));g.instanceCount=16;const m=new T.Mesh(g,S.smoke());m.frustumCulled=false;m.renderOrder=7;scene.add(m)}
  // fire
  {const F=[[0,.27,-2.02,.50,.50],[-.13,.27,-1.98,.34,.42],[.14,.27,-1.97,.36,.45],[.02,.26,-1.93,.40,.38],[-.19,.25,-1.88,.24,.27],[.20,.25,-1.87,.25,.29],[-.04,.25,-1.83,.30,.25],[.09,.24,-1.80,.22,.20]];const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('o',new T.InstancedBufferAttribute(new Float32Array(F.flatMap(f=>[f[0]+FIRE.x,f[1],f[2]])),3));g.setAttribute('f',new T.InstancedBufferAttribute(new Float32Array(F.flatMap((f,i)=>[f[3]*1.35,f[4]*1.12,i*1.37+.3,0])),4));g.instanceCount=F.length;flames=new T.Mesh(g,S.flame());flames.frustumCulled=false;flames.renderOrder=20;scene.add(flames);
    const gl=new T.Mesh(b,S.glow());gl.position.set(FIRE.x,.48,-1.7);gl.material.uniforms.uR.value=.85;gl.renderOrder=19;gl.frustumCulled=false;scene.add(gl);flames.glow=gl;const lg=new T.Mesh(b,S.glow());lg.position.set(LAMP.x,LAMP.y,LAMP.z);lg.material.uniforms.uR.value=.5;lg.material.uniforms.uCol.value.set(1,.62,.28);lg.renderOrder=19;scene.add(lg);flames.lampGlow=lg;
    const r=rng(8),n=70,sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));sg.setAttribute('r',new T.BufferAttribute(new Float32Array(n*4).map(()=>r()),4));spark=new T.Points(sg,S.sparks());spark.frustumCulled=false;spark.renderOrder=21;scene.add(spark)}
  dog=new Dog(H.dog,8);scene.add(dog.g);dog.on={settle:()=>snd.flop(DOGSPOT.x,DOGSPOT.z),sigh:()=>snd.sigh(dog.headW.x,dog.headW.z),step:w=>snd.paw(dog.pos.x,dog.pos.z,w)};
  // the room, as the dark windows see it
  {const rt=new T.WebGLCubeRenderTarget(128,{type:T.UnsignedByteType});rt.texture.colorSpace=T.NoColorSpace;const cc=new T.CubeCamera(.05,60,rt);cc.position.set(0,1.35,.1);scene.add(cc);for(const m of[snowNear,snowFar,dog.g])m.visible=false;U.uExpo.value=1.3;const enc=mat.fragmentShader;cc.update(R,scene);
    // blur gently by reading back through mipless linear filtering; stored linear, shader squares it, so re-store as a square root
    const fsq=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({side:T.BackSide,uniforms:{c:{value:rt.texture}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform samplerCube c;varying vec3 d;void main(){vec3 n=normalize(d),a=normalize(cross(n,vec3(.1,1.,.05))),b=cross(n,a),s=vec3(0.);float w=0.;for(int i=0;i<24;i++){float f=float(i),r=sqrt(f/24.)*.045,t=f*2.4;vec3 q=n+(a*cos(t)+b*sin(t))*r;s+=textureCube(c,vec3(-q.x,q.y,q.z)).rgb;w+=1.;}gl_FragColor=vec4(sqrt(s/w),1.);}'}));
    const rt2=new T.WebGLCubeRenderTarget(128,{type:T.UnsignedByteType});rt2.texture.colorSpace=T.NoColorSpace;const s2=new T.Scene();s2.add(fsq);const c2=new T.CubeCamera(.1,10,rt2);s2.add(c2);c2.update(R,s2);U.uCube.value=rt2.texture;rt.dispose();for(const m of[snowNear,snowFar,dog.g])m.visible=true}
  for(const W of WINDOWS){const h=W.y1-W.y0,m=new T.Mesh(new T.PlaneGeometry(W.w,h),S.glass());const f=W.wall==='r'?2.71:W.wall==='l'?-2.71:2.41;m.position.set(W.wall==='f'?W.c:f,(W.y0+W.y1)/2,W.wall==='f'?f:W.c);m.rotation.y=W.wall==='r'?-Math.PI/2:W.wall==='l'?Math.PI/2:Math.PI;m.material.uniforms.uIn.value.set(W.wall==='r'?-1:W.wall==='l'?1:0,0,W.wall==='f'?-1:0);m.material.uniforms.uSize.value.set(W.w,h);m.renderOrder=10;scene.add(m)}
  sign();hands(H.mitt);
  rig.position.set(START.x,floorAt(START.x,START.z),START.z);cam.position.y=1.62;
  ready=true}

// a little wooden sign by the path with the controls on it
function sign(){const c=document.createElement('canvas');c.width=1024;c.height=700;const x=c.getContext('2d');x.fillStyle='#6b4526';x.fillRect(0,0,1024,700);const r=rng(2);for(let i=0;i<260;i++){x.fillStyle=`rgba(${r()<.5?'30,16,6':'190,135,80'},${.05+r()*.08})`;x.fillRect(0,r()*700,1024,1+r()*4)}for(const y of[233,466]){x.fillStyle='rgba(20,10,4,.8)';x.fillRect(0,y,1024,5)}
  x.fillStyle='#ffe9c4';x.textAlign='center';x.font='600 74px Georgia,serif';x.fillText('Come in from the cold',512,104);x.font='43px Georgia,serif';[['Left stick to walk, right stick to turn'],['Or hold the trigger and point, then let go'],['Point at the lamp to switch it on or off'],['Point at the bed to lie down'],['A or X: lamp      B or Y: lie down, get up']].forEach((l,i)=>x.fillText(l[0],512,204+i*98));
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const g=new T.Group(),m=new T.MeshBasicMaterial({map:t,color:new T.Color(.42,.42,.46)}),w=new T.MeshBasicMaterial({color:new T.Color(.010,.009,.011)}),s=new T.MeshBasicMaterial({color:new T.Color(.10,.125,.20)});
  const p=new T.Mesh(new T.PlaneGeometry(.95,.65),m);p.position.set(0,1.12,.022);const b=new T.Mesh(new T.BoxGeometry(.98,.68,.04),w);b.position.y=1.12;const a=new T.Mesh(new T.CylinderGeometry(.035,.04,1.5,8),w);a.position.set(0,.45,-.04);const sn=new T.Mesh(new T.CapsuleGeometry(.036,.92,4,10).rotateZ(Math.PI/2),s);sn.position.y=1.475;g.add(p,b,a,sn);const X=START.x+1.75,Z=START.z-1.15;g.position.set(X,ground(X,Z),Z);g.rotation.y=Math.atan2(START.x-X,START.z-Z);g.scale.setScalar(.92);scene.add(g)}

// ---------- moving about
const head=V(),fwd=V(),upv=V(),tq=new T.Quaternion();
const free=(x,z)=>{const r=.17;for(const s of SOLID)if(x>s[0]-r&&x<s[1]+r&&z>s[2]-r&&z<s[3]+r)return false;return Math.hypot(x,z)<26};
function readHead(){const c=R.xr.isPresenting?R.xr.getCamera():cam;if(R.xr.isPresenting){rig.updateMatrixWorld();cam.getWorldPosition(head);cam.getWorldQuaternion(tq)}else{cam.updateWorldMatrix(true,false);cam.getWorldPosition(head);cam.getWorldQuaternion(tq)}fwd.set(0,0,-1).applyQuaternion(tq);upv.set(0,1,0).applyQuaternion(tq)}
const heading=()=>{const x=fwd.x-upv.x*fwd.y,z=fwd.z-upv.z*fwd.y;return Math.atan2(x,z)}; // which way your body faces, even lying on your back
let stepD=0;
function walk(dx,dz){if(!dx&&!dz)return;const ok=free(head.x,head.z);const tryIt=(a,b)=>{if(!ok||free(head.x+a,head.z+b)){rig.position.x+=a;rig.position.z+=b;head.x+=a;head.z+=b;return true}return false};if(!tryIt(dx,dz))tryIt(dx,0)||tryIt(0,dz);stepD+=Math.hypot(dx,dz);if(stepD>.68){stepD=0;snd.step(head.x,head.z,inside(head.x,head.z)||Math.abs(head.x)<.95&&head.z<3.55&&head.z>2)}}
function turn(a){readHead();const p=head.clone();rig.position.sub(p).applyAxisAngle(V(0,1,0),a).add(p);rig.rotation.y+=a;readHead()}
function goTo(x,z,yaw){readHead();rig.position.x+=x-head.x;rig.position.z+=z-head.z;floorY.v=floorAt(x,z);rig.position.y=floorY.v;if(yaw!==undefined)turn(yaw-heading());snd.step(x,z,inside(x,z))}
const fadeM=new T.Mesh(new T.PlaneGeometry(2,2),S.fade());fadeM.frustumCulled=false;fadeM.renderOrder=999;scene.add(fadeM);let fadeV=1,fadeT=0,fadeDo=null;const viaFade=f=>{if(fadeDo)return;fadeDo=f;fadeT=1};
let lyingY=0,lowT=0;
function rest(){viaFade(()=>{resting=true;if(!R.xr.isPresenting){cam.position.y=1.62;cam.rotation.set(-.04,0,0);yawV=rig.rotation.y=0;pitchV=-.02}settle();snd.rustle()})}
function settle(){rig.position.y=0;readHead();turn(Math.PI-.42-heading());readHead();rig.position.x+=REST.x-head.x;rig.position.y+=REST.y-head.y;rig.position.z+=REST.z-head.z;readHead();lyingY=cam.position.y;lowT=0}
function rise(){viaFade(()=>{resting=false;if(!R.xr.isPresenting){pitchV=0}rig.position.y=0;floorY.v=0;readHead();goTo(-.75,.75);turn(Math.PI-heading())})}
function lamp(){lampOn=!lampOn;snd.click(lampOn)}
const ray=new T.Ray();
function pick(o,d){ray.origin.copy(o);ray.direction.copy(d);const p=V();let best=null,bd=1e9;const chk=(b,n)=>{const h=ray.intersectBox(b,p);if(h){const q=h.distanceTo(o);if(q<bd&&q<7){bd=q;best={kind:n,p:h.clone()}}}};if(inside(o.x,o.z)){chk(lampHit,'lamp');if(!resting)chk(bedHit,'bed')}
  // follow a gentle throw down to the ground
  if(!resting){const v=d.clone().multiplyScalar(5.2),a=o.clone(),pts=[o.clone()];for(let i=0;i<60;i++){v.y-=9.8*.03*.72;const b=a.clone().addScaledVector(v,.03);const wall=SOLID.slice(0,5).some(s=>b.x>s[0]&&b.x<s[1]&&b.z>s[2]&&b.z<s[3])||(Math.abs(b.x)<.5&&b.z>2.28&&b.z<2.56&&doorA<.5&&b.y>.1);if(wall)break;pts.push(b);const y=floorAt(b.x,b.z);if(b.y<=y){b.y=y;if(!best&&free(b.x,b.z))best={kind:'go',p:b,pts};break}a.copy(b)}}
  return best}
// ---------- hands
const mark=new T.Mesh(new T.RingGeometry(.19,.235,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffc27a,transparent:true,opacity:.75,depthWrite:false}));mark.visible=false;mark.renderOrder=30;scene.add(mark);
const ctl=[];
function hands(m){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(m.p,3));geo.setAttribute('normal',new T.BufferAttribute(m.n,3));geo.setIndex(new T.BufferAttribute(m.i,1));const mt=S.mitt();
  for(let i=0;i<2;i++){const c=R.xr.getController(i),g=R.xr.getControllerGrip(i),h=R.xr.getHand(i);rig.add(c,g,h);const k={c,g,h,src:null,held:false,hit:null,touch:0,btn:[],snap:false,mitt:new T.Mesh(geo,mt)};k.mitt.visible=false;scene.add(k.mitt);
    const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(new Float32Array(62*3),3));k.line=new T.Line(lg,new T.LineBasicMaterial({color:0xffc27a,transparent:true,opacity:.45,depthWrite:false}));k.line.frustumCulled=false;k.line.visible=false;k.line.renderOrder=30;scene.add(k.line);
    c.addEventListener('connected',e=>{k.src=e.data});c.addEventListener('disconnected',()=>{k.src=null;k.mitt.visible=false;k.line.visible=false;k.held=false});
    c.addEventListener('selectstart',()=>{k.held=true});c.addEventListener('selectend',()=>{k.held=false;act(k.hit);k.hit=null;k.line.visible=false});ctl.push(k)}}
function act(h){if(!h)return;if(h.kind==='lamp')lamp();else if(h.kind==='bed')rest();else if(h.kind==='go')viaFade(()=>goTo(h.p.x,h.p.z))}
const buzz=(k,a,ms)=>{try{k.src.gamepad.hapticActuators[0].pulse(a,ms)}catch{}};
const petPts=[];
function xrInput(dt){petPts.length=0;let show=null;for(const k of ctl){if(!k.src){k.mitt.visible=false;continue}const isHand=!!k.src.hand,left=k.src.handedness==='left';
    const node=isHand?k.h.joints?.wrist:k.g;if(node&&node.visible){k.mitt.visible=true;node.updateWorldMatrix(true,false);node.matrixWorld.decompose(k.mitt.position,k.mitt.quaternion,k.mitt.scale);if(isHand){k.mitt.translateZ(-.09)}k.mitt.scale.set(left?-1:1,1,1);petPts.push(k.mitt.position)}else k.mitt.visible=false;
    // touch the lamp to switch it
    if(k.mitt.visible){const d=lampHit.distanceToPoint(k.mitt.position);if(d<.02&&!k.touch){k.touch=1;lamp();buzz(k,.5,40)}else if(d>.12)k.touch=0}
    if(k.held){const o=V().setFromMatrixPosition(k.c.matrixWorld),d=V(0,0,-1).transformDirection(k.c.matrixWorld);k.hit=pick(o,d);const a=k.line.geometry.attributes.position;let pts=k.hit?.pts;if(!pts){const e=k.hit?.p||o.clone().addScaledVector(d,2.5);pts=[o,e]}for(let i=0;i<62;i++){const p=pts[Math.min(i,pts.length-1)];a.setXYZ(i,p.x,p.y,p.z)}a.needsUpdate=true;k.line.visible=true;if(k.hit?.kind==='go')show=k.hit.p}
    const gp=k.src.gamepad;if(gp&&!isHand){const x=gp.axes[2]||0,y=gp.axes[3]||0;if(left){const m=Math.hypot(x,y);if(m>.15){if(resting){if(m>.7)rise()}else{const s=smooth(.15,1,m)*1.45*dt/m,h=Math.atan2(fwd.x,fwd.z),c=Math.cos(h),n=Math.sin(h);walk((-y*n-x*c)*s,(-y*c+x*n)*s)}}}
      else if(Math.abs(x)>.7){if(!k.snap){k.snap=true;turn(-Math.sign(x)*Math.PI/6)}}else if(Math.abs(x)<.4)k.snap=false;
      const b=[gp.buttons[4]?.pressed,gp.buttons[5]?.pressed];if(b[0]&&!k.btn[0])lamp();if(b[1]&&!k.btn[1]){if(resting)rise();else if(inside(head.x,head.z))rest()}k.btn=b}}
  mark.visible=!!show;if(show)mark.position.copy(show).add(V(0,.03,0));
  // once you really lie down, bring the pillow up to meet you
  if(resting&&cam.position.y<lyingY-.22){lowT+=dt;if(lowT>1.4){lowT=0;viaFade(settle)}}else lowT=0;
  if(resting&&cam.position.y>lyingY+.35&&lyingY<.95){/* sitting up to look around is fine */}}
// ---------- on an ordinary screen
let yawV=0,pitchV=0,drag=null,moved=0;const keys={};
const look=()=>{rig.rotation.y=yawV;cam.rotation.set(pitchV,0,0)};
canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];moved=0;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];moved+=Math.abs(dx)+Math.abs(dy);drag=[e.clientX,e.clientY];yawV+=dx*.0035;pitchV=clamp(pitchV+dy*.0035,-1.4,1.4)});
canvas.addEventListener('pointerup',e=>{if(drag&&moved<7&&playing){const n=new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),rc=new T.Raycaster();rc.setFromCamera(n,cam);act(pick(rc.ray.origin,rc.ray.direction))}drag=null});
addEventListener('keydown',e=>{if(!playing||e.repeat)return;keys[e.code]=1;if(e.code==='KeyL')lamp();if(e.code==='KeyR')resting?rise():inside(head.x,head.z)&&rest()});addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
function deskInput(dt){look();const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0),t=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0);yawV+=t*dt*1.6;if(f||s){if(resting)return rise();const m=1.6*dt/Math.hypot(f,s),h=yawV;walk((-Math.sin(h)*f+Math.cos(h)*s)*m,(-Math.cos(h)*f-Math.sin(h)*s)*m)}}
// turning helpers keep the desktop view and the rig in step
const _turn=turn;function syncYaw(){if(!R.xr.isPresenting)yawV=rig.rotation.y}

// ---------- frame loop
let playing=false,last=0,time=0,fl=1,popK=0,lampV=1,expo=1.6,slow=0,q=0,seen=0,wasIn=null;
function quality(dt){if(!R.xr.isPresenting)return;seen++;if(seen<200)return;slow=lerp(slow,dt>1/62?1:0,.02);if(slow>.45&&q<4){q++;slow=0;seen=60;if(q===1)dog.m.geometry.instanceCount=6;if(q===2){treesNear.forEach(m=>m.visible=false);treesNear.low.forEach(m=>m.visible=true)}if(q===3){snowFar.geometry.setDrawRange(0,3500);R.xr.setFoveation(1)}if(q===4)dog.m.geometry.instanceCount=4}}
function frame(now){const dt=clamp((now-last)/1000,.0005,.05);const raw=(now-last)/1000;last=now;if(!ready)return;time+=dt;U.uTime.value=time;
  if(playing){if(R.xr.isPresenting){readHead();xrInput(dt)}else deskInput(dt)}else look();syncYawIfMoved();readHead();U.uHead.value.copy(head);
  const isIn=inside(head.x,head.z);const inn=isIn?smooth(2.5,1.7,head.z):0;
  if(!resting){const f=floorAt(head.x,head.z);floorY.v=lerp(floorY.v,f,Math.min(1,dt*10));rig.position.y=floorY.v}
  // door opens for you or the dog
  const dg=dog.pos,near=(x,z,r)=>Math.abs(x)<1.1&&Math.abs(z-DOOR.z)<r;const want=playing&&(near(head.x,head.z,1.55)||(dog.state==='comein'&&near(dg.x,dg.z,1.3)&&head.z<5));if(want!==doorWas){doorWas=want;if(want)snd.door(true)}const was=doorA;doorA=clamp(doorA+(want?dt/1.1:-dt/1.5));if(!want&&was>.03&&doorA<=.03)snd.door(false);door.rotation.y=-1.62*smooth(0,1,doorA);
  // firelight never sits still
  popK*=Math.exp(-dt*7);const n=.90+.07*Math.sin(time*7.3+Math.sin(time*2.1)*2)+.06*Math.sin(time*12.7+Math.sin(time*3.3)*1.7)+.05*Math.sin(time*2.3)+.06*Math.sin(time*.83+1);fl=lerp(fl,n+popK*.35,Math.min(1,dt*14));U.uFire.value=fl;
  lampV=lerp(lampV,lampOn?1:0,Math.min(1,dt*(lampOn?7:5)));if(Math.abs(lampV-(lampOn?1:0))<.002)lampV=lampOn?1:0;U.uLamp.value=lampV;
  const target=isIn?lerp(1.9,1.0,lampV):2.3;expo=lerp(expo,target,Math.min(1,dt*(target>expo?.8:1.6)));U.uExpo.value=expo;
  flames.glow.material.uniforms.uAmt.value=.085*fl*expo;flames.lampGlow.material.uniforms.uAmt.value=.10*lampV;
  dog.update(dt,time,{x:head.x,y:head.y,z:head.z,yaw:Math.atan2(fwd.x,fwd.z)},doorA>.6,petPts);
  snd.tick(time,head,fwd,upv,inn,smooth(0,1,doorA),dog,a=>{popK=a;spark.material.uniforms.uPop.value=time});
  if(fadeDo||fadeV>0){fadeV=clamp(fadeV+(fadeT?dt/.16:-dt/.45));if(fadeV>=1&&fadeDo){const f=fadeDo;f();fadeDo=null;fadeT=0;if(!R.xr.isPresenting)yawV=rig.rotation.y}}fadeM.material.uniforms.a.value=fadeV;fadeM.visible=fadeV>0;
  quality(raw);R.render(scene,cam)}
function syncYawIfMoved(){}
addEventListener('resize',size);function size(){if(R.xr.isPresenting)return;R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=innerWidth<innerHeight?82:66;cam.updateProjectionMatrix()}size();
R.setAnimationLoop(frame);

// ---------- the front page
const say=t=>{$('note').textContent=t};
async function begin(){if(!snd.ready)snd.start().catch(e=>console.warn('sound',e));playing=true;document.body.classList.add('in')}
let xrOK=false;const vr=$('vr'),flat=$('flat');
const facing=()=>{yawV=Math.atan2(START.x-.2,START.z-0)*1;look()};
flat.onclick=()=>begin();
vr.onclick=async()=>{try{const s=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking','layers']});begin();R.xr.setFoveation(.6);await R.xr.setSession(s);
    try{if(s.updateTargetFrameRate&&s.supportedFrameRates?.includes(72))await s.updateTargetFrameRate(72)}catch{}
    let first=true;const id=setInterval(()=>{readHead();if(first&&cam.position.y>.2){first=false;clearInterval(id);const f=Math.atan2(.2-START.x,0-START.z);if(!resting&&Math.hypot(head.x-START.x,head.z-START.z)<3){turn(f-heading());goTo(START.x,START.z)}}},200);
    fadeV=1;s.addEventListener('end',()=>{playing=false;document.body.classList.remove('in');cam.position.set(0,1.62,0);resting=false;size()})}catch(e){say('The headset didn’t start: '+e.message)}};
(async()=>{try{xrOK=!!(navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr'))}catch{}
  try{await build();facing();$('load').hidden=true;$('go').hidden=false;vr.hidden=!xrOK;if(!xrOK){flat.classList.add('main');say(/Quest|Oculus/.test(navigator.userAgent)?'VR isn’t available in this window. Open this page in the Meta Quest Browser.':'For the real thing, open this page in the browser on your Quest.')}else say('Settle in somewhere you can lie down. Plug the headset in if you plan to doze off.')}catch(e){console.error(e);$('load').hidden=true;say('The cabin didn’t load. Check your connection and reload the page. ('+e.message+')')}})();
if(qs.has('test'))window.cabin={R,scene,cam,rig,U,S,snd,get dog(){return dog},lamp,rest,rise,goTo,turn,begin,set yaw(v){yawV=v},set pitch(v){pitchV=v},get state(){return{doorA,lampOn,resting,head:head.toArray(),q,info:R.info.render}},frame,V,pick,act,floorY};
