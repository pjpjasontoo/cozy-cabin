import * as T from './lib/three.module.js';
import * as S from './shaders.js';import {Dog} from './dog.js';import {Sound} from './audio.js';import {Wardrobe} from './wardrobe.js';import {Life} from './life.js';
import {ground,floorAt,inside,trees,rng,clamp,lerp,smooth,SOLID,START,DOOR,WINDOWS,FIRE,LAMP,REST,DOGSPOT,PEGS,DRESS,BOWL,SACK,PILE,CHAIR,BED} from './layout.js';
const {U}=S,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),$=i=>document.getElementById(i),qs=new URLSearchParams(location.search);
const canvas=$('view');const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.toneMapping=T.NoToneMapping;R.xr.enabled=true;R.xr.setReferenceSpaceType('local-floor');R.xr.setFramebufferScaleFactor(1);R.info.autoReset=true;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.05,400),rig=new T.Group();rig.add(cam);scene.add(rig);cam.rotation.order='YXZ';
const bar=$('bar'),got={};const load=async(u,size)=>{const r=await fetch(new URL(u,import.meta.url));if(!r.ok)throw Error(u+' '+r.status);const rd=r.body.getReader(),c=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;c.push(value);n+=value.length;got[u]=Math.min(1,n/size);bar.style.width=(100*(.75*(got['data/scene.bin']||0)+.04*(got['data/husky.bin']||0)+.04*(got['data/gear.bin']||0)+.17*(got['data/surfaces.png']||0)))+'%'}return new Blob(c)};
const unpack=async b=>{const a=await b.arrayBuffer(),n=new DataView(a).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(a,4,n))),o=4+n;const rd=(K,[at,len])=>new K(a.slice(o+at,o+at+len*K.BYTES_PER_ELEMENT));for(const k in h){const m=h[k],w={groups:m.groups};for(const f in m)if(f!=='groups')w[f]=rd({n:m.w||!m.uv?Float32Array:Int8Array,c:m.w||!m.uv?Float32Array:Uint8Array,b:Uint8Array,i:Uint32Array}[f]||Float32Array,m[f]);h[k]=w}return h};
const geom=(m,range)=>{const g=new T.BufferGeometry();const A=(n,a,s,nm)=>g.setAttribute(n,new T.BufferAttribute(a,s,nm));A('position',m.p,3);A('normal',m.n,4,true);A('uv',m.uv,2);A('tint',m.c,4,true);if(m.b)A('bake',m.b,4,true);g.setIndex(new T.BufferAttribute(range?m.i.subarray(range[0],range[0]+range[1]):m.i,1));return g};
// split so shared buffers are uploaded once
const share=(m)=>{const base=geom(m,[0,3]);return Object.values(m.groups).map(r=>{const g=new T.BufferGeometry();for(const k in base.attributes)g.setAttribute(k,base.attributes[k]);const ix=m.i.subarray(r[0],r[0]+r[1]);g.setIndex(new T.BufferAttribute(ix,1));const b=new T.Box3(),v=V();for(let i=0;i<ix.length;i+=7)b.expandByPoint(v.fromArray(m.p,ix[i]*3));b.expandByScalar(.2);g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new T.Sphere());return g})};

let dog,flurry,door,doorA=0,doorWas=false,ready=false,flames,spark,snowNear,snowFar,treesNear,treesFar=[],lampOn=true,resting=null,doorOpen=false,openT=0,fly=null,flare=0,level=.55,life=null,fadeS=1;const BASE=.55;const snd=new Sound(),floorY={v:0};
const box=(a,b,c,d,e,f)=>new T.Box3(V(a,c,e),V(b,d,f));
async function build(){
  const [sb,db,pb,gb,rec]=await Promise.all([load('data/scene.bin',13.9e6),load('data/husky.bin',.85e6),load('data/surfaces.png',4.2e6),load('data/gear.bin',3e6),fetch(new URL('data/fire.wav',import.meta.url)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)]);snd.rec=rec;
  const D=await unpack(sb),H=await unpack(db),W=await unpack(gb);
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
  {const F=[[0,.27,-2.02,.50,.50],[-.13,.27,-1.98,.34,.42],[.14,.27,-1.97,.36,.45],[.02,.26,-1.93,.40,.38],[-.19,.25,-1.88,.24,.27],[.20,.25,-1.87,.25,.29],[-.04,.25,-1.83,.30,.25],[.09,.24,-1.80,.22,.20],[-.08,.42,-1.96,.40,.46,1],[.11,.44,-1.93,.36,.42,1],[.0,.46,-1.88,.34,.36,1]];const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('o',new T.InstancedBufferAttribute(new Float32Array(F.flatMap(f=>[f[0]+FIRE.x,f[1],f[2]+.02])),3));g.setAttribute('f',new T.InstancedBufferAttribute(new Float32Array(F.flatMap((f,i)=>[f[3]*1.35,f[4]*1.12,i*1.37+.3,f[5]||0])),4));g.instanceCount=F.length;flames=new T.Mesh(g,S.flame());flames.frustumCulled=false;flames.renderOrder=20;scene.add(flames);
    const gl=new T.Mesh(b,S.glow());gl.position.set(FIRE.x,.48,-1.7);gl.material.uniforms.uR.value=.85;gl.renderOrder=19;gl.frustumCulled=false;scene.add(gl);flames.glow=gl;const lg=new T.Mesh(b,S.glow());lg.position.set(LAMP.x,LAMP.y,LAMP.z);lg.material.uniforms.uR.value=.5;lg.material.uniforms.uCol.value.set(1,.62,.28);lg.renderOrder=19;scene.add(lg);flames.lampGlow=lg;
    const r=rng(8),n=70,sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));sg.setAttribute('r',new T.BufferAttribute(new Float32Array(n*4).map(()=>r()),4));spark=new T.Points(sg,S.sparks());spark.frustumCulled=false;spark.renderOrder=21;scene.add(spark)}
  dog=new Dog(H.dog,8);scene.add(dog.g);dog.on={thump:()=>snd.thump(dog.pos.x,dog.y,dog.pos.z),dream:()=>snd.dream(dog.pos.x,dog.y,dog.pos.z),settle:()=>snd.flop(dog.pos.x,dog.pos.z),sigh:()=>snd.sigh(dog.headW.x,dog.headW.z),chew:()=>snd.chew(BOWL.x,BOWL.z),leap:()=>snd.leap(dog.pos.x,dog.pos.z),land:b=>snd.land(dog.pos.x,dog.pos.z,b),step:w=>snd.paw(dog.pos.x,dog.pos.z,w),shake:()=>{snd.shake(dog.pos.x,dog.pos.z);flurry.material.uniforms.uT0.value=time;flurry.material.uniforms.uAt.value.set(dog.pos.x,dog.y,dog.pos.z,dog.yaw)}};
  {const r=rng(21),n=520,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('r',new T.BufferAttribute(new Float32Array(n*4).map(()=>r()),4));g.setAttribute('r2',new T.BufferAttribute(new Float32Array(n*3).map(()=>r()),3));flurry=new T.Points(g,S.flurry());flurry.frustumCulled=false;flurry.renderOrder=22;scene.add(flurry)}
  bedFurs(D.fur);clothes(W);firewood();bowl();
  life=new Life({scene,snd,robe,dog,U,head,fwd,upv,free,goTo,tagFor,dress,call:()=>{dog.call=true},get resting(){return resting},get fading(){return !!fadeDo||fadeV>.6},get lampOn(){return lampOn},get floor(){return floorY.v},gutter:1,
    via:(f,h)=>viaFade(f,h,life?.rit?.auto?.36:1),rest,rise,sit:w=>{resting=w;settle();if(!R.xr.isPresenting)yawV=rig.rotation.y},unrest(){if(resting){resting=null;dog.call=false;rig.position.y=0;floorY.v=0;if(!R.xr.isPresenting)cam.position.y=1.62;readHead()}},
    lampOut:on=>{lampOn=!!on;if(on)snd.click(true)},lookDown:a=>{if(!R.xr.isPresenting){pitchV=a;yawV=rig.rotation.y;look();readHead()}},feel:(i,a)=>{if(a>0)for(const k of ctl)if(k.src&&(k.src.handedness==='left')===(i===1))buzz(k,a,20)}});
  for(const k of['fire','storm','house','dog'])try{const v=localStorage['vol_'+k];if(v!==undefined)snd.vol[k]=+v}catch{}
  // the room, as the dark windows see it
  {const rt=new T.WebGLCubeRenderTarget(128,{type:T.UnsignedByteType});rt.texture.colorSpace=T.NoColorSpace;const cc=new T.CubeCamera(.05,60,rt);cc.position.set(0,1.35,.1);scene.add(cc);for(const m of[snowNear,snowFar,dog.g,robe.root])m.visible=false;life.sK.visible=life.sM.visible=false;U.uFire.value=.75;U.uExpo.value=1.3;const enc=mat.fragmentShader;cc.update(R,scene);
    // blur gently by reading back through mipless linear filtering; stored linear, shader squares it, so re-store as a square root
    const fsq=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({side:T.BackSide,uniforms:{c:{value:rt.texture}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform samplerCube c;varying vec3 d;void main(){vec3 n=normalize(d),a=normalize(cross(n,vec3(.1,1.,.05))),b=cross(n,a),s=vec3(0.);float w=0.;for(int i=0;i<24;i++){float f=float(i),r=sqrt(f/24.)*.045,t=f*2.4;vec3 q=n+(a*cos(t)+b*sin(t))*r;s+=textureCube(c,vec3(-q.x,q.y,q.z)).rgb;w+=1.;}gl_FragColor=vec4(sqrt(s/w),1.);}'}));
    const rt2=new T.WebGLCubeRenderTarget(128,{type:T.UnsignedByteType});rt2.texture.colorSpace=T.NoColorSpace;const s2=new T.Scene();s2.add(fsq);const c2=new T.CubeCamera(.1,10,rt2);s2.add(c2);c2.update(R,s2);U.uCube.value=rt2.texture;rt.dispose();for(const m of[snowNear,snowFar,dog.g,robe.root])m.visible=true}
  for(const W of WINDOWS){const h=W.y1-W.y0,m=new T.Mesh(new T.PlaneGeometry(W.w,h),S.glass());const f=W.wall==='r'?2.71:W.wall==='l'?-2.71:2.41;m.position.set(W.wall==='f'?W.c:f,(W.y0+W.y1)/2,W.wall==='f'?f:W.c);m.rotation.y=W.wall==='r'?-Math.PI/2:W.wall==='l'?Math.PI/2:Math.PI;m.material.uniforms.uIn.value.set(W.wall==='r'?-1:W.wall==='l'?1:0,0,W.wall==='f'?-1:0);m.material.uniforms.uSize.value.set(W.w,h);m.renderOrder=10;scene.add(m)}
  sign();hands();
  rig.position.set(START.x,floorAt(START.x,START.z),START.z);cam.position.y=1.62;
  ready=true}

// a little wooden sign by the path with the controls on it
function sign(){const c=document.createElement('canvas');c.width=1024;c.height=700;const x=c.getContext('2d');x.fillStyle='#6b4526';x.fillRect(0,0,1024,700);const r=rng(2);for(let i=0;i<260;i++){x.fillStyle=`rgba(${r()<.5?'30,16,6':'190,135,80'},${.05+r()*.08})`;x.fillRect(0,r()*700,1024,1+r()*4)}for(const y of[233,466]){x.fillStyle='rgba(20,10,4,.8)';x.fillRect(0,y,1024,5)}
  x.fillStyle='#ffe9c4';x.textAlign='center';x.font='600 74px Georgia,serif';x.fillText('Trapper’s cabin',512,104);x.font='43px Georgia,serif';[['Left stick to walk, right stick to turn'],['Point at a thing to see what it does'],['Pull the trigger to do it'],['Point at the ground to go there'],['A: lantern    X: bedtime journal    B or Y: bed']].forEach((l,i)=>x.fillText(l[0],512,204+i*98));
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const g=new T.Group(),m=new T.MeshBasicMaterial({map:t,color:new T.Color(.17,.165,.17)}),w=new T.MeshBasicMaterial({color:new T.Color(.004,.0035,.004)}),s=new T.MeshBasicMaterial({color:new T.Color(.028,.033,.046)});
  const p=new T.Mesh(new T.PlaneGeometry(.95,.65),m);p.position.set(0,1.12,.022);const b=new T.Mesh(new T.BoxGeometry(.98,.68,.04),w);b.position.y=1.12;const a=new T.Mesh(new T.CylinderGeometry(.035,.04,1.5,8),w);a.position.set(0,.45,-.04);const sn=new T.Mesh(new T.CapsuleGeometry(.036,.92,4,10).rotateZ(Math.PI/2),s);sn.position.y=1.475;g.add(p,b,a,sn);const X=START.x-1.05,Z=START.z-2.35;g.position.set(X,ground(X,Z),Z);g.rotation.y=Math.atan2(START.x-X,START.z-Z);g.scale.setScalar(.92);scene.add(g)}

// ---------- moving about
const head=V(),fwd=V(),upv=V(),tq=new T.Quaternion();
const free=(x,z)=>{const r=.17;if(doorA<.6&&Math.abs(x)<.6&&z>2.2&&z<2.62)return false;for(const s of SOLID)if(x>s[0]-r&&x<s[1]+r&&z>s[2]-r&&z<s[3]+r)return false;return Math.hypot(x,z)<26};
function readHead(){const c=R.xr.isPresenting?R.xr.getCamera():cam;if(R.xr.isPresenting){rig.updateMatrixWorld();cam.getWorldPosition(head);cam.getWorldQuaternion(tq)}else{cam.updateWorldMatrix(true,false);cam.getWorldPosition(head);cam.getWorldQuaternion(tq)}fwd.set(0,0,-1).applyQuaternion(tq);upv.set(0,1,0).applyQuaternion(tq)}
const heading=()=>{const x=fwd.x-upv.x*fwd.y,z=fwd.z-upv.z*fwd.y;return Math.atan2(x,z)}; // which way your body faces, even lying on your back
let stepD=0;
function walk(dx,dz){if(robe.busy||!dx&&!dz)return;if(life.busy)return life.job.stop?.();if(life.rit?.auto)life.leaveRitual();if(life.stoop){life.stoop=0}const ok=free(head.x,head.z);const tryIt=(a,b)=>{if(!ok||free(head.x+a,head.z+b)){rig.position.x+=a;rig.position.z+=b;head.x+=a;head.z+=b;return true}return false};if(!tryIt(dx,dz))tryIt(dx,0)||tryIt(0,dz);stepD+=Math.hypot(dx,dz);if(stepD>.68){stepD=0;snd.step(head.x,head.z,inside(head.x,head.z)||Math.abs(head.x)<.95&&head.z<3.55&&head.z>2)}}
function turn(a){readHead();const p=head.clone();rig.position.sub(p).applyAxisAngle(V(0,1,0),a).add(p);rig.rotation.y+=a;readHead()}
function goTo(x,z,yaw){readHead();rig.position.x+=x-head.x;rig.position.z+=z-head.z;floorY.v=floorAt(x,z);rig.position.y=floorY.v;if(yaw!==undefined)turn(yaw-heading());snd.step(x,z,inside(x,z))}
const fadeM=new T.Mesh(new T.PlaneGeometry(2,2),S.fade());fadeM.frustumCulled=false;fadeM.renderOrder=999;scene.add(fadeM);let fadeV=1,fadeT=0,fadeDo=null,hold=0;const viaFade=(f,h=0,s=1)=>{if(fadeDo)return;fadeS=s;fadeDo=f;fadeT=1;hold=h};
let lyingY=0,lowT=0;

// ---------- things you can use
let robe;const clothes=W=>{robe=new Wardrobe(W,scene,snd,flurry)};
function dress(){if(robe.busy)return;viaFade(()=>{goTo(DRESS.x,DRESS.z,0);robe.start()},0,life.rit?.auto?.36:1)}
function pat(){if(dog.call)return;if(resting==='bed'&&!life.busy)return life.patBed();dog.call=true;for(let i=0;i<3;i++)snd.patBed(1.75,-.4,i*.24)}
let peltM;function bedFurs(m){const b=geom(m),g=new T.InstancedBufferGeometry();for(const k in b.attributes)g.setAttribute(k,b.attributes[k]);g.setIndex(b.index);b.computeBoundingSphere();g.boundingSphere=b.boundingSphere;g.boundingSphere.radius+=.1;const o=[0,1,.5,.75,.25,.875,.625,.375,.125];g.setAttribute('shell',new T.InstancedBufferAttribute(new Float32Array(o),1));g.instanceCount=o.length;peltM=new T.Mesh(g,S.pelt());scene.add(peltM)}
// ---------- Balto's supper
let pourT=-1,pourF=0,food,can,bits;
function bowl(){const mt=S.gear();mt.uniforms.uSnow.value=0;const paint=(g,c,k)=>{const n=g.attributes.position.count,a=new Float32Array(n*4),r=rng(6);for(let i=0;i<n;i++){const q=.75+.5*r();a.set([c[0]*q,c[1]*q,c[2]*q,k],i*4)}g.setAttribute('coat',new T.BufferAttribute(a,4));return g};
  {const g=new T.SphereGeometry(1,26,12,0,6.2832,0,1.5708),p=g.attributes.position,r=rng(4);for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*(1+.04*r()),p.getY(i)*(1+.30*(r()-.5)),p.getZ(i)*(1+.04*r()));g.computeVertexNormals();food=new T.Mesh(paint(g,[.16,.085,.04],6),mt);food.visible=false;scene.add(food)}
  can=new T.Mesh(paint(new T.CylinderGeometry(.045,.043,.11,18,1,true),[.17,.16,.15],7),mt);can.visible=false;scene.add(can);
  bits=new T.InstancedMesh(paint(new T.IcosahedronGeometry(.0068,0),[.17,.09,.042],7),S.kibble(),26);bits.visible=false;bits.frustumCulled=false;scene.add(bits);
  // his name, burnt into a bit of board
  const c=document.createElement('canvas');c.width=512;c.height=150;const x=c.getContext('2d'),r=rng(12);x.fillStyle='#8d6c4a';x.fillRect(0,0,512,150);for(let i=0;i<120;i++){x.fillStyle=`rgba(${r()<.6?'40,22,10':'190,150,100'},${.05+r()*.12})`;x.fillRect(0,r()*150,512,1+r()*3)}x.fillStyle='#1c0f07';x.font='700 98px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.save();x.translate(256,80);x.rotate(-.012);x.fillText('BALTO',0,0);x.restore();const t=new T.CanvasTexture(c);t.anisotropy=8;const m=new T.Mesh(new T.BoxGeometry(.30,.088,.018),S.plaque());m.material.uniforms.uMap.value=t;m.position.set(.84,.56,2.262);m.rotation.set(0,Math.PI,.035);scene.add(m)}
function serve(dt){if(pourT>=0){pourT+=dt;const t=pourT,a=V(SACK.x,.36,SACK.z-.02),b=V(BOWL.x+.11,.33,BOWL.z),up=V(SACK.x-.06,.50,SACK.z-.05),k1=smooth(0,.45,t),k2=smooth(.35,.9,t),k3=smooth(1.9,2.6,t);can.visible=true;can.position.copy(a).lerp(up,k1).lerp(b,k2).lerp(a,k3);can.rotation.set(0,0,2.0*smooth(.8,1.15,t)*(1-smooth(1.75,2.05,t)));
    bits.visible=t>.95&&t<2.1;const M=new T.Matrix4(),r=rng(77);for(let i=0;i<26;i++){const u=t-1.0-i*.03,ox=(r()-.5)*.05,oz=(r()-.5)*.05,y=.33-4.9*u*u-.2*u,on=u>0&&y>.05;M.makeTranslation(on?BOWL.x+.055-.05*Math.min(1,u*4)+ox:0,on?y:-5,BOWL.z+oz);bits.setMatrixAt(i,M)}bits.instanceMatrix.needsUpdate=true;
    pourF=smooth(1.05,1.95,t);if(t>=2.6){pourT=-1;can.visible=false;bits.visible=false;dog.food=1}}
  const f=pourT>=0?pourF:dog.food;food.visible=f>.01;const w=lerp(.080,.104,Math.sqrt(clamp(f)));food.scale.set(w,.012+.040*f,w);food.position.set(BOWL.x,.012+.030*f,BOWL.z)}
const pile=[],burning=[],SLOT=[[-.03,.415,.02,.32],[.05,.455,.05,-.38],[-.06,.50,-.01,.12],[.03,.535,.03,.5]];let logGeo;
function firewood(){const r=rng(33),g=new T.CylinderGeometry(.056,.056,.44,14,7).rotateZ(Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(y,z),k=1+.09*Math.sin(a*2+x*7)+.05*Math.sin(a*5+x*19);const fl=a>.75&&a<2.4?.80:1;p.setXYZ(i,x,y*k*fl,z*k)}g.computeVertexNormals();logGeo=g;
  for(const [n,y] of[[4,0],[3,1],[2,2]])for(let i=0;i<n;i++){const m=new T.Mesh(g,S.wood());m.position.set(PILE.x+(i-(n-1)/2)*.118+r()*.012,.056+y*.098,PILE.z+r()*.05);m.rotation.set(r()*6,Math.PI/2+(r()-.5)*.16,0,'YXZ');m.home=[m.position.clone(),m.quaternion.clone()];scene.add(m);pile.push(m)}}
function feed(){if(fly||burning.length>=4)return;const m=[...pile].reverse().find(q=>q.visible);if(!m)return;m.visible=false;const l=new T.Mesh(logGeo,S.wood());l.position.copy(m.position);l.quaternion.copy(m.quaternion);scene.add(l);const used=burning.map(b=>b.slot),slot=[0,1,2,3].find(i=>!used.includes(i)),s=SLOT[slot];
  fly={m:l,t:0,slot,a:m.position.clone(),b:V(FIRE.x+s[0],s[1],FIRE.z+s[2]),qa:m.quaternion.clone(),qb:new T.Quaternion().setFromEuler(new T.Euler(.4,s[3],(slot%2?-1:1)*.12,'YXZ'))};snd.pickUp()}
function tendFire(dt){if(fly){fly.t+=dt/.95;const t=Math.min(1,fly.t),k=t*t*(3-2*t);fly.m.position.lerpVectors(fly.a,fly.b,k);fly.m.position.y+=Math.sin(t*Math.PI)*.34*(1-t*.55);fly.m.position.z+=Math.sin(t*Math.PI)*.52;fly.m.quaternion.slerpQuaternions(fly.qa,fly.qb,k);if(t>=1){burning.push({m:fly.m,slot:fly.slot,t:0});fly=null;snd.addLog();popK=1.6;flare=1;spark.material.uniforms.uPop.value=time}}
  let add=0;const burn=900;for(let i=burning.length;i--;){const b=burning[i];b.t+=dt;b.m.material.uniforms.uBurn.value=smooth(0,45,b.t);add+=.23*smooth(1,14,b.t)*(1-smooth(burn*.6,burn,b.t));const end=smooth(burn*.75,burn,b.t);b.m.scale.set(1-.25*end,1-.8*end,1-.8*end);b.m.position.y=lerp(SLOT[b.slot][1],.27,end);if(b.t>burn){scene.remove(b.m);b.m.material.dispose();burning.splice(i,1)}}
  flare*=Math.exp(-dt*.16);level=lerp(level,BASE+add+flare*.2,Math.min(1,dt*2.2));U.uSize.value=level*(life.fireK??1);
  // the pile is topped up while you're looking somewhere else
  if(pile.filter(m=>m.visible).length<4&&!fly){const d=V(PILE.x,0,PILE.z).sub(head);d.y=0;if(d.normalize().dot(fwd)<.1||resting)for(const m of pile)m.visible=true}}
const THINGS=[
  {id:'door',box:()=>doorA<.5?box(-.5,.5,0,2.08,2.3,2.5):box(.36,.6,0,2.08,1.4,2.5),reach:3.4,both:true,say:()=>doorOpen?'Close the door':'Open the door',act:()=>swing(!doorOpen)},
  {id:'pegs',box:()=>box(PEGS.x-.34,PEGS.x+.28,0,2.1,1.92,2.3),reach:3.4,say:()=>robe.on?'Take off your snowy things':'Put your snow things back on',act:dress},
  {id:'book',box:()=>box(LAMP.x-.21,LAMP.x-.085,.48,.60,LAMP.z-.2,LAMP.z+.2),reach:4,say:()=>'Bedtime journal',act:()=>life.showBook(true)},
  {id:'kettle',box:()=>{const p=life.kettle.position;return box(p.x-.13,p.x+.13,p.y-.02,p.y+.27,p.z-.14,p.z+.12)},reach:4.5,say:()=>life.kettleSays,act:()=>life.useKettle()},
  {id:'mug',box:()=>{const p=life.mug.position;return box(p.x-.07,p.x+.07,p.y-.02,p.y+.13,p.z-.07,p.z+.07)},reach:4.5,say:()=>'Take it to the chair by the fire',act:()=>life.sipBy()},
  {id:'lamp',box:()=>box(LAMP.x-.08,LAMP.x+.15,.49,.95,LAMP.z-.15,LAMP.z+.15),reach:7,say:()=>lampOn?'Put out the lantern':'Light the lantern',act:()=>lampOn&&life.rit?life.blow():lamp()},
  {id:'logs',box:()=>box(PILE.x-.3,PILE.x+.3,0,.42,PILE.z-.28,PILE.z+.34),reach:4.5,say:()=>burning.length>=4?'The fire is well fed for now':'Throw a log on the fire',act:feed},
  {id:'bed',box:()=>box(1.2,2.56,0,.86,BED.z0,BED.z1),reach:4.5,say:()=>'Lie down',act:()=>rest('bed')},
  {id:'chair',box:()=>box(CHAIR.x-.4,CHAIR.x+.4,0,1.1,CHAIR.z-.4,CHAIR.z+.42),reach:4.5,say:()=>'Sit by the fire',act:()=>rest('chair')},
  {id:'bowl',box:()=>box(BOWL.x-.17,SACK.x+.15,0,.40,BOWL.z-.17,2.24),reach:4.5,say:()=>dog.food>.05||pourT>=0?'Balto’s bowl is full':'Feed Balto',act:()=>{if(dog.food>.05||pourT>=0)return;pourT=0;snd.pour()}},
  {id:'pat',box:()=>box(1.22,2.56,.45,.92,BED.z0,-.12),reach:3,say:()=>'Pat the bed for Balto',act:()=>pat()},
  {id:'dog',box:()=>{const p=dog.pos,h=dog.lie>.5?.5:.95;return box(p.x-.27,p.x+.27,dog.y,dog.y+h*.85,p.z-.27,p.z+.27)},reach:2.4,both:true,say:()=>'Pet Balto',act:()=>life.pet()}];
function swing(o){if(o===doorOpen)return;doorOpen=o;openT=0;snd.door(true)}
// it swings shut behind you, once everyone is through, and stays shut until you open it
function minDoor(dt){if(!doorOpen)return;openT+=dt;const h=head,d=dog.pos,clear=(x,z)=>!(Math.abs(x)<.75&&z>1.25&&z<3.05);const you=inside(h.x,h.z)&&h.z<1.5,him=(d.z<1.45||Math.abs(d.x)>.6)&&inside(d.x,d.z);if(!clear(h.x,h.z)||!clear(d.x,d.z))return;if(you?him:him?openT>5&&h.z>3.3:openT>11&&h.z>3.05)swing(false);}
const tags={};const tag=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false}));tag.renderOrder=60;tag.visible=false;scene.add(tag);let tagK=0;
function tagFor(t){if(tags[t])return tags[t];const c=document.createElement('canvas'),x=c.getContext('2d');x.font='500 46px Georgia,serif';const w=Math.ceil(x.measureText(t).width)+64;c.width=w;c.height=92;x.fillStyle='rgba(22,14,8,.82)';x.beginPath();x.roundRect(2,2,w-4,88,20);x.fill();x.fillStyle='#ffe2b3';x.font='500 46px Georgia,serif';x.textBaseline='middle';x.textAlign='center';x.fillText(t,w/2,48);const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return tags[t]={m,a:w/92}}
function label(h){const on=!!h?.thing?.say&&life.next?.say!==h.thing.say();tagK=on?1:0;tag.visible=on;if(!on)return;const t=tagFor(h.thing.say());if(tag.material.map!==t.m){tag.material.map=t.m;tag.material.needsUpdate=true}const b=h.thing.box(),c=b.getCenter(V());if(h.thing.id==='door'||h.thing.id==='pegs')c.y=1.45;else c.y=b.max.y+.16;const to=head.clone().sub(c),d=to.length();c.addScaledVector(to.divideScalar(d),Math.min(.35,d*.3));tag.position.copy(c);const s=.054*clamp(d,.7,4);tag.scale.set(s*t.a,s,1);tag.lookAt(head)}
function rest(where='bed'){if(robe.busy||life.busy)return;viaFade(()=>{resting=where;life.stoop=0;if(!R.xr.isPresenting){cam.position.y=1.62;pitchV=where==='bed'?-.04:-.12}settle();snd.rustle()},0,life.rit?.auto?.36:1)}
function settle(){const P=REST[resting];rig.position.y=0;readHead();turn(Math.PI+P.turn-heading());readHead();rig.position.x+=P.x-head.x;rig.position.y+=P.y-head.y;rig.position.z+=P.z-head.z;readHead();lyingY=cam.position.y;lowT=0}
function rise(){if(life.busy)return life.job.stop?.();if(life.rit?.auto&&life.rit.i>0)life.leaveRitual();viaFade(()=>{const u=REST[resting].up;resting=null;dog.call=false;if(!R.xr.isPresenting)pitchV=0;rig.position.y=0;floorY.v=0;readHead();goTo(...u)})}
function lamp(){lampOn=!lampOn;snd.click(lampOn)}
const ray=new T.Ray();
function pick(o,d,noGo){if(robe.busy||life.busy)return null;ray.origin.copy(o);ray.direction.copy(d);{const h=life.hitBook(ray);if(h)return h}const p=V();let best=null,bd=1e9;const inn=inside(o.x,o.z);for(const t of THINGS){if(!inn&&!t.both)continue;if(resting&&(t.id==='bed'||t.id==='chair'))continue;if(t.id==='pat'&&(resting!=='bed'||dog.call))continue;if(t.id==='dog'&&(inside(dog.pos.x,dog.pos.z)!==inn||!['lie','bedlie','follow'].includes(dog.state)))continue;if(t.id==='mug'&&!(life.level>0&&life.mugAt==='stove'))continue;const h=ray.intersectBox(t.box(),p);if(h){const q=h.distanceTo(o);const rank=t.id==='dog'?q+3:q;if(rank<bd&&q<t.reach){bd=rank;best={kind:'use',thing:t,p:h.clone()}}}}
  if(noGo)return best;
  // follow a gentle throw down to the ground
  if(!resting){const v=d.clone().multiplyScalar(5.2),a=o.clone(),pts=[o.clone()];for(let i=0;i<60;i++){v.y-=9.8*.03*.72;const b=a.clone().addScaledVector(v,.03);const wall=SOLID.slice(0,5).some(s=>b.x>s[0]&&b.x<s[1]&&b.z>s[2]&&b.z<s[3])||(Math.abs(b.x)<.5&&b.z>2.28&&b.z<2.56&&doorA<.6);if(wall)break;pts.push(b);const y=floorAt(b.x,b.z);if(b.y<=y){b.y=y;if(!best&&free(b.x,b.z))best={kind:'go',p:b,pts};break}a.copy(b)}}
  return best}
// ---------- hands
const mark=new T.Mesh(new T.RingGeometry(.19,.235,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffc27a,transparent:true,opacity:.75,depthWrite:false}));mark.visible=false;mark.renderOrder=30;scene.add(mark);
const ctl=[];
function hands(){const geo=robe.geo.armOn,mt=robe.wet;
  for(let i=0;i<2;i++){const c=R.xr.getController(i),g=R.xr.getControllerGrip(i),h=R.xr.getHand(i);rig.add(c,g,h);const k={c,g,h,src:null,held:false,hit:null,touch:0,btn:[],snap:false,mitt:new T.Mesh(geo,mt)};k.mitt.visible=false;scene.add(k.mitt);
    const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(new Float32Array(62*3),3));k.line=new T.Line(lg,new T.LineBasicMaterial({color:0xffc27a,transparent:true,opacity:.45,depthWrite:false}));k.line.frustumCulled=false;k.line.visible=false;k.line.renderOrder=30;scene.add(k.line);
    c.addEventListener('connected',e=>{k.src=e.data});c.addEventListener('disconnected',()=>{k.src=null;k.mitt.visible=false;k.line.visible=false;k.held=false});
    c.addEventListener('selectstart',()=>{lastUse=time;if(hushed){k.shy=true;return}k.held=true});c.addEventListener('selectend',()=>{k.held=false;if(k.shy){k.shy=false;return}act(k.hit);k.hit=null;k.line.visible=false});ctl.push(k)}}
function act(h){if(robe.busy)return robe.hurry();if(life.busy)return life.hurry();if(life.rit?.auto&&!h?.thing?.id?.startsWith('page'))life.leaveRitual();if(!h)return;if(h.kind==='use')h.thing.act();else if(h.kind==='go')viaFade(()=>goTo(h.p.x,h.p.z))}
const buzz=(k,a,ms)=>{try{k.src.gamepad.hapticActuators[0].pulse(a,ms)}catch{}};
const petPts=[];let lastUse=0,hushed=false;
function xrInput(dt){petPts.length=0;hushed=life.quiet&&time-lastUse>10&&!life.page.visible;let show=null,hov=null;for(const k of ctl){if(!k.src){k.mitt.visible=false;continue}const isHand=!!k.src.hand,left=k.src.handedness==='left';
    const node=isHand?k.h.joints?.wrist:k.g;if(node&&node.visible){k.mitt.visible=true;node.updateWorldMatrix(true,false);node.matrixWorld.decompose(k.mitt.position,k.mitt.quaternion,k.mitt.scale);if(isHand)k.mitt.translateZ(-.075);else{k.c.updateWorldMatrix(true,false);k.mitt.quaternion.setFromRotationMatrix(k.c.matrixWorld)}k.mitt.scale.set(left?-1:1,1,1);k.mitt.geometry=robe.handGeo(!robe.on,false);k.mitt.material=robe.on?robe.wet:robe.dry;k.mitt.visible=!robe.busy&&!life.busy&&!(hushed&&life.sleep.k>.1);if(!life.busy){petPts.push(k.mitt.position);const m=k.mitt.position,v=k.lm?m.distanceTo(k.lm)/dt:0;(k.lm||(k.lm=V())).copy(m);if(dog.petT>2.4&&v>.12&&time-(k.ps||0)>.55){k.ps=time;snd.stroke(m,.6)}if(dog.petT>2.4&&v>.05)buzz(k,.07,20)}}else k.mitt.visible=false;
    // really patting the covers works too: two quick pats
    if(resting==='bed'&&k.mitt.visible){const p=k.mitt.position,v=(p.y-(k.py??p.y))/dt;k.py=p.y;if(p.x>1.1&&p.x<2.7&&p.z<.6&&p.y<1.0){if(v<-.45)k.down=time;else if(k.down&&v>-.08&&time-k.down<.2){k.down=0;if(time-(k.pat||-9)<1.4&&!dog.call){pat();k.pat=-9}else{k.pat=time;snd.patBed(p.x,p.z)}buzz(k,.35,30)}}}
    if(!k.held){const o=V().setFromMatrixPosition(k.c.matrixWorld),d=V(0,0,-1).transformDirection(k.c.matrixWorld),h=hushed?null:pick(o,d,true);if(h&&!robe.busy){hov=hov||h;if(k.last!==h.thing){k.last=h.thing;buzz(k,.25,18)}const a=k.line.geometry.attributes.position;for(let i=0;i<62;i++)a.setXYZ(i,i?h.p.x:o.x,i?h.p.y:o.y,i?h.p.z:o.z);a.needsUpdate=true}else k.last=null;k.line.visible=!!h;k.line.material.opacity=.22}else k.line.material.opacity=.45;
    if(k.held){const o=V().setFromMatrixPosition(k.c.matrixWorld),d=V(0,0,-1).transformDirection(k.c.matrixWorld);k.hit=pick(o,d);const a=k.line.geometry.attributes.position;let pts=k.hit?.pts;if(!pts){const e=k.hit?.p||o.clone().addScaledVector(d,2.5);pts=[o,e]}for(let i=0;i<62;i++){const p=pts[Math.min(i,pts.length-1)];a.setXYZ(i,p.x,p.y,p.z)}a.needsUpdate=true;k.line.visible=!robe.busy;if(k.hit?.kind==='go')show=k.hit.p;else if(k.hit)hov=k.hit}
    const gp=k.src.gamepad;if(gp&&!isHand){const x=gp.axes[2]||0,y=gp.axes[3]||0;if(left){const m=Math.hypot(x,y);if(m>.15){if(resting){if(m>.7)rise()}else{const s=smooth(.15,1,m)*1.45*dt/m,h=Math.atan2(fwd.x,fwd.z),c=Math.cos(h),n=Math.sin(h);walk((-y*n-x*c)*s,(-y*c+x*n)*s)}}}
      else if(Math.abs(x)>.7){if(!k.snap){k.snap=true;turn(-Math.sign(x)*Math.PI/6)}}else if(Math.abs(x)<.4)k.snap=false;
      const b=[gp.buttons[4]?.pressed,gp.buttons[5]?.pressed];if(b[0]||b[1])lastUse=time;if(b[0]&&!k.btn[0]&&!life.busy){if(left)life.showBook(!life.page.visible);else lamp()}if(b[1]&&!k.btn[1]){if(resting)rise();else if(inside(head.x,head.z))rest('bed')}k.btn=b}}
  label(hov);mark.visible=!!show;if(show)mark.position.copy(show).add(V(0,.03,0));
  // once you really lie down, bring the pillow up to meet you
  if(resting&&resting==='bed'&&cam.position.y<lyingY-.22){lowT+=dt;if(lowT>1.4){lowT=0;viaFade(settle)}}else lowT=0;
  }
// ---------- on an ordinary screen
let yawV=0,pitchV=0,drag=null,moved=0;const keys={};
const look=()=>{rig.rotation.y=yawV;cam.rotation.set(pitchV,0,0)};
canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];moved=0;canvas.setPointerCapture(e.pointerId)});
let ptr=null;canvas.addEventListener('pointermove',e=>{ptr=e.pointerType==='mouse'?[e.clientX,e.clientY]:null;if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];moved+=Math.abs(dx)+Math.abs(dy);drag=[e.clientX,e.clientY];yawV+=dx*.0035;pitchV=clamp(pitchV+dy*.0035,-1.4,1.4)});
canvas.addEventListener('pointerup',e=>{if(drag&&moved<7&&playing){const n=new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),rc=new T.Raycaster();rc.setFromCamera(n,cam);act(pick(rc.ray.origin,rc.ray.direction))}drag=null});
addEventListener('keydown',e=>{if(!playing||e.repeat)return;keys[e.code]=1;if(e.code==='KeyL')lamp();if(e.code==='KeyB'&&!life.busy)life.showBook(!life.page.visible);if(e.code==='KeyR')resting?rise():inside(head.x,head.z)&&rest('bed')});addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
function deskInput(dt){look();if(ptr){const rc=new T.Raycaster();rc.setFromCamera(new T.Vector2(ptr[0]/innerWidth*2-1,1-ptr[1]/innerHeight*2),cam);const h=pick(rc.ray.origin,rc.ray.direction,true);label(h);canvas.style.cursor=h?'pointer':''}else label(null);const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0),t=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0);yawV+=t*dt*1.6;if(f||s){if(resting)return rise();const m=1.6*dt/Math.hypot(f,s),h=yawV;walk((-Math.sin(h)*f+Math.cos(h)*s)*m,(-Math.cos(h)*f-Math.sin(h)*s)*m)}}
// turning helpers keep the desktop view and the rig in step
const _turn=turn;function syncYaw(){if(!R.xr.isPresenting)yawV=rig.rotation.y}

// ---------- frame loop
let playing=false,last=0,time=0,fl=1,popK=0,lampV=1,expo=1.6,slow=0,q=0,seen=0,wasIn=null;
function quality(dt){if(!R.xr.isPresenting)return;seen++;if(seen<200)return;slow=lerp(slow,dt>1/62?1:0,.02);if(slow>.45&&q<4){q++;slow=0;seen=60;if(q===1){dog.m.geometry.instanceCount=6;peltM.geometry.instanceCount=7}if(q===2){treesNear.forEach(m=>m.visible=false);treesNear.low.forEach(m=>m.visible=true)}if(q===3){snowFar.geometry.setDrawRange(0,3500);R.xr.setFoveation(1)}if(q===4){dog.m.geometry.instanceCount=4;peltM.geometry.instanceCount=5}}}
function frame(now){const dt=clamp((now-last)/1000,.0005,.05);const raw=(now-last)/1000;last=now;if(!ready)return;time+=dt;U.uTime.value=time;
  if(playing){if(R.xr.isPresenting){readHead();xrInput(dt)}else deskInput(dt)}else look();syncYawIfMoved();readHead();U.uHead.value.copy(head);
  const isIn=inside(head.x,head.z);const inn=isIn?smooth(2.5,1.7,head.z):0;
  if(!resting){const f=floorAt(head.x,head.z);floorY.v=lerp(floorY.v,f,Math.min(1,dt*10));rig.position.y=floorY.v-life.stoop}
  // door opens for you or the dog
  minDoor(dt);const want=doorOpen;const was=doorA;doorA=clamp(doorA+(want?dt/1.2:-dt/1.5));if(!want&&was>.03&&doorA<=.03)snd.door(false);door.rotation.y=-1.62*smooth(0,1,doorA);
  // firelight never sits still
  popK*=Math.exp(-dt*7);const n=.90+.07*Math.sin(time*7.3+Math.sin(time*2.1)*2)+.06*Math.sin(time*12.7+Math.sin(time*3.3)*1.7)+.05*Math.sin(time*2.3)+.06*Math.sin(time*.83+1);const cm=life.calm||0;fl=lerp(fl,lerp(n,.94+.08*Math.sin(time*.9)+.05*Math.sin(time*.37+2),cm)+popK*.35*(1-cm),Math.min(1,dt*lerp(14,3,cm)));tendFire(dt);serve(dt);life.update(dt);U.uFire.value=fl*Math.pow(level,.85)*life.fireK;U.uCoal.value=Math.max(U.uFire.value,.42+.10*Math.sin(time*.8));snd.lvl=level;snd.near=resting==='bed'&&dog.state==='bedlie'?2.4:1;
  // your clothes: snow settles outside and melts by the fire
  robe.update(dt,{head,floor:floorY.v,heading:heading(),isIn,show:!resting&&playing&&!life.stoop});
  // on a screen, look where your hands are working
  if(robe.busy&&!R.xr.isPresenting&&!drag){const t=robe.t,k=t<2.6?-.60:t<8.1?-1.02:t<10.6?-.85:t<12.6?-.12:-.05;pitchV=lerp(pitchV,k,Math.min(1,dt*2.4))}
  lampV=lerp(lampV,lampOn?1:0,Math.min(1,dt*(lampOn?7:5)));if(Math.abs(lampV-(lampOn?1:0))<.002)lampV=lampOn?1:0;U.uLamp.value=lampV*life.lampK*life.x.gutter;
  const target=isIn?lerp(1.45,1.30,lampV):2.0;expo=lerp(expo,target,Math.min(1,dt*(target>expo?.8:1.6)));U.uExpo.value=expo*life.dim;
  flames.glow.material.uniforms.uAmt.value=.085*fl*expo*level*life.fireK*life.dim;flames.lampGlow.material.uniforms.uAmt.value=.10*U.uLamp.value;
  dog.update(dt,time,{x:head.x,y:head.y,z:head.z,yaw:Math.atan2(fwd.x,fwd.z)},doorA>.8,petPts);
  snd.tick(time,head,fwd,upv,inn,smooth(0,1,doorA),dog,a=>{popK=a;if((life.calm||0)<.4)spark.material.uniforms.uPop.value=time});
  if(fadeDo||fadeV>0){fadeV=clamp(fadeV+(fadeT?dt/.16*fadeS:-dt/.45*fadeS));if(fadeV>=1&&fadeDo&&(hold-=dt)<=0){const f=fadeDo;f();fadeDo=null;fadeT=0;if(!R.xr.isPresenting)yawV=rig.rotation.y}}fadeM.material.uniforms.a.value=fadeV;fadeM.visible=fadeV>0;
  quality(raw);R.render(scene,cam)}
function syncYawIfMoved(){}
addEventListener('resize',size);function size(){if(R.xr.isPresenting)return;R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=innerWidth<innerHeight?82:66;cam.updateProjectionMatrix()}size();
R.setAnimationLoop(frame);

// ---------- the front page
const say=t=>{$('note').textContent=t};
async function begin(){if(!snd.ready)snd.start().catch(e=>console.warn('sound',e));playing=true;document.body.classList.add('in')}
let xrOK=false;const vr=$('vr'),flat=$('flat');
const facing=()=>{yawV=Math.atan2(START.x+.3,START.z-.6);look()};
flat.onclick=()=>begin();
vr.onclick=async()=>{try{const s=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking','layers']});begin();R.xr.setFoveation(.6);await R.xr.setSession(s);
    try{if(s.updateTargetFrameRate&&s.supportedFrameRates?.includes(72))await s.updateTargetFrameRate(72)}catch{}
    let first=true;const id=setInterval(()=>{readHead();if(first&&cam.position.y>.2){first=false;clearInterval(id);const f=Math.atan2(-.3-START.x,.6-START.z);if(!resting&&Math.hypot(head.x-START.x,head.z-START.z)<3){turn(f-heading());goTo(START.x,START.z)}}},200);
    fadeV=1;s.addEventListener('end',()=>{playing=false;document.body.classList.remove('in');cam.position.set(0,1.62,0);resting=null;life.stoop=0;if(life.job){life.job.end=null;life.finish()}life.rit=null;size()})}catch(e){say('The headset didn’t start: '+e.message)}};
(async()=>{try{xrOK=!!(navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr'))}catch{}
  try{await build();facing();$('load').hidden=true;$('go').hidden=false;vr.hidden=!xrOK;if(!xrOK){flat.classList.add('main');say(/Quest|Oculus/.test(navigator.userAgent)?'VR isn’t available in this window. Open this page in the Meta Quest Browser.':'For the real thing, open this page in the browser on your Quest.')}else say('Settle in somewhere you can lie down. Plug the headset in if you plan to doze off.')}catch(e){console.error(e);$('load').hidden=true;say('The cabin didn’t load. Check your connection and reload the page. ('+e.message+')')}})();
if(qs.has('test'))window.cabin={R,scene,cam,rig,U,S,snd,get dog(){return dog},lamp,rest,rise,goTo,turn,begin,set yaw(v){yawV=v},set pitch(v){pitchV=v},get state(){return{doorA,lampOn,resting,doorOpen,dressed:robe.on,busy:robe.busy,step:robe.t,level,burning:burning.length,head:head.toArray(),q,info:R.info.render}},frame,V,pick,act,floorY,THINGS,feed,dress,swing,label,pat,get robe(){return robe},get life(){return life}};
