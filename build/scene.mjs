import * as T from 'three';
import {Mesh,M,hex} from './geo.mjs';
import {rng,fbm2,noise2,ground,pathPoint,WINDOWS,DOOR,FIRE,LAMP,BED,CHAIR,PEGS,PILE,ROOF,STOVE,BEDDOG,BOWL,SACK,RADIO,roofAt,inside,smooth,lerp,clamp,trees} from '../site/layout.js';
const R=rng(11),rr=(a,b)=>a+(b-a)*R();
const WOOD=hex('#8f7152'),WOOD2=hex('#7a5f45'),DARK=hex('#574230'),LOGC=hex('#8b6d4e'),IRON=[.045,.042,.04],RUST=hex('#5a3522');
export function cabin(){const g=new Mesh(),TOP=ROOF.top,SL=ROOF.s;
  // ---- log walls
  const rad=.110,sp=.22,rows=12,y0=-.12;
  const cut=(iv,a,b)=>iv.flatMap(([s,e])=>b<=s||a>=e?[[s,e]]:[[s,a],[b,e]].filter(([p,q])=>q-p>.03));
  const wall=(w,half,y,fixed,over)=>{let iv=[[-half-over,half+over]];
    for(const W of WINDOWS)if(W.wall===w&&y>W.y0-.09&&y<W.y1+.09)iv=cut(iv,W.c-W.w/2-.03,W.c+W.w/2+.03);
    if(w==='f'&&y<DOOR.h+.09)iv=cut(iv,-DOOR.w/2-.03,DOOR.w/2+.03);
    for(const [a,b] of iv){const q=rad*rr(.86,1.12),d1=rr(-.02,.02),d2=rr(-.016,.016),o={c:LOGC,jit:.3,wob:.12,rs:13,capc:hex('#8d7355')};if(w==='l'||w==='r')g.log([fixed+d1,y+d2,a],[fixed+d2,y+d1,b],q,o);else g.log([a,y+d2,fixed+d1],[b,y+d1,fixed+d2],q,o)}};
  g.at();
  for(let i=0;i<rows;i++){const y=y0+i*sp;wall('l',2.4,y+sp/2,-2.71,.24);wall('r',2.4,y+sp/2,2.71,.24);wall('f',2.7,y,2.41,.24);wall('b',2.7,y,-2.41,.24)}
  // gable ends
  for(let y=y0+rows*sp;y<TOP;y+=sp){const h=(TOP-.12-y)/SL;if(h>.12)for(const z of[2.41,-2.41])g.log([-h,y,z],[h,y+rr(-.01,.01),z],rad*rr(1.0,1.12),{c:LOGC,jit:.3,wob:.1})}
  // chinking behind the logs
  const CH=hex('#8a8270');
  const slab=(x0,x1,ya,yb,z0,z1)=>{if(x1-x0<.01||yb-ya<.01||z1-z0<.01)return;g.at((x0+x1)/2,(ya+yb)/2,(z0+z1)/2).box(x1-x0,yb-ya,z1-z0,{r:.008,seg:.11,c:CH,m:M.STONE,jit:0,wob:.03})};
  const chink=(w,half,f)=>{const H=2.5,ho=WINDOWS.filter(q=>q.wall===w).map(q=>[q.c-q.w/2,q.c+q.w/2,q.y0,q.y1]);if(w==='f')ho.push([-DOOR.w/2,DOOR.w/2,-.3,DOOR.h]);ho.sort((a,b)=>a[0]-b[0]);
    let s=-half;const put=(a,b,c,d)=>w==='l'||w==='r'?slab(f-.072,f+.072,c,d,a,b):slab(a,b,c,d,f-.072,f+.072);
    for(const [a,b,c,d] of ho){put(s,a,-.3,H);put(a,b,-.3,c);put(a,b,d,H);s=b}put(s,half,-.3,H)};
  chink('l',2.45,-2.71);chink('r',2.45,2.71);chink('f',2.75,2.41);chink('b',2.75,-2.41);
  for(const z of[2.41,-2.41])for(let y=2.4;y<TOP-.3;y+=.12){const h=(TOP-.16-y-.13)/SL;slab(-h,h,y,y+.13,z-.072,z+.072)}
  // ---- floor
  for(let x=-2.66;x<2.62;){const w=rr(.19,.36),c1=rr(-1.3,.2),c2=rr(.4,1.7);for(const [a,b] of[[-2.34,c1],[c1,c2],[c2,2.36]])g.at(x+w/2,-.033+rr(-.006,.004),(a+b)/2,rr(-.003,.003),rr(-.005,.005),rr(-.022,.022)).box(w-rr(.007,.022),.06,b-a-rr(.003,.012),{r:.014,seg:.08,c:WOOD2,m:M.PLANK,jit:.32,wob:.006,skip:'-y'});x+=w}
  g.at(0,-.16,0).box(5.3,.2,4.7,{r:.002,seg:.6,c:[.1,.07,.05],m:M.SMOOTH});
  g.at(0,-.04,2.42).box(DOOR.w,.07,.34,{seg:.1,c:DARK,m:M.PLANK}); // threshold
  // ---- roof boards, rafters, beams
  const pitch=Math.atan(SL),cs=Math.cos(pitch),Lr=2.97/cs;
  for(const s of[-1,1]){for(let d=.0;d<Lr-.05;d+=.19){const m=d+.095,x=s*m*cs,y=TOP-m*Math.sin(pitch);for(const [a,b] of[[-2.85,rr(-1.3,.2)],[0,2.95]].map((q,i,A)=>i?[A[0][1],2.95]:q))g.at(x,y,(a+b)/2,0,0,-s*pitch).box(.185,.04,b-a-rr(.003,.012),{r:.003,seg:.12,c:WOOD2,m:M.PLANK,jit:.26})}
    for(let z=-2.05;z<2.3;z+=.82){const y0=TOP-.12;g.at().log([0,y0,z+rr(-.03,.03)],[s*Lr*cs,y0-Lr*Math.sin(pitch),z+rr(-.03,.03)],rr(.046,.068),{c:DARK,jit:.25,wob:.2,rs:9,seg:.12})}
    g.at(s*Lr/2*cs,TOP-.05-Lr/2*Math.sin(pitch),2.97,0,0,-s*pitch).box(Lr+.06,.2,.05,{seg:.12,c:DARK,m:M.PLANK});
    g.at(s*Lr/2*cs,TOP-.05-Lr/2*Math.sin(pitch),-2.87,0,0,-s*pitch).box(Lr+.06,.2,.05,{seg:.2,c:DARK,m:M.PLANK});
    for(const z of[2.41,-2.41])g.at(s*Lr/2*cs-s*.1,TOP-.19-Lr/2*Math.sin(pitch),z,0,0,-s*pitch).box(Lr-.12,.27,.31,{seg:.12,c:DARK,m:M.PLANK});
    // snow blanket
    g.at(s*(Lr/2-.0)*cs+s*.09,TOP-Lr/2*Math.sin(pitch)+.155,.05,0,0,-s*pitch).box(Lr+.16,.25,6.05,{r:.12,seg:.16,c:[.86,.9,.97],m:M.SNOW,wob:.05,jit:0});
    // icicles
    for(let z=-2.7;z<2.95;z+=rr(.07,.24)){const l=rr(.05,.3)*(R()<.3?1.4:1);g.at(s*3.04,TOP-SL*3.04+.03,z).lathe([[.013,0],[.009,-l*.45],[.001,-l]],{n:6,c:[.75,.85,1],m:M.METAL})}}
  g.at().log([0,TOP-.12,-2.8],[0,TOP-.12,2.92],.09,{c:DARK});
  g.at().log([0,TOP+.17,-2.95],[0,TOP+.17,3.05],.13,{c:[.86,.9,.97],m:M.SNOW,capc:[.86,.9,.97],jit:0,wob:.2});
  for(const z of[-.85,1.0])g.at().log([-2.7,2.15,z],[2.7,2.17,z+.03],.095,{c:DARK,rs:14,seg:.09,wob:.2});
  // ---- window frames, sills, snow on the sills
  for(const W of WINDOWS){const rot=W.wall==='r'?-Math.PI/2:W.wall==='l'?Math.PI/2:Math.PI,f=W.wall==='r'?2.71:W.wall==='l'?-2.71:2.41;
    const h=W.y1-W.y0,cy=(W.y0+W.y1)/2;const P=(lx,y,lz,w,hh,d,o={})=>{const c=Math.cos(rot),s=Math.sin(rot),ox=lx*c+lz*s,oz=-lx*s+lz*c;
      const cx=W.wall==='f'?W.c:f,cz=W.wall==='f'?f:W.c;g.at(cx+ox,y,cz+oz,0,rot,hh>.3&&w<.12?rr(-.008,.008):rr(-.012,.012)).box(w,hh,d,{seg:.09,r:.009,c:WOOD2,m:M.PLANK,jit:.22,...o})}; // local +z = into the room
    for(const s of[-1,1])P(s*W.w/2,cy,0,.05,h+.05,.3);
    P(0,W.y1,0,W.w+.05,.05,.3);P(0,W.y0,0,W.w+.05,.05,.3);
    P(0,W.y0-.0,.19,W.w+.26,.04,.17);                                  // inner sill
    for(const s of[-1,1]){P(s*(W.w/2+.055),cy,.15,.1,h+.2,.035);P(s*(W.w/2+.055),cy,-.15,.1,h+.2,.035,{c:DARK})}
    P(0,W.y1+.1,.15,W.w+.24,.2,.04);P(0,W.y1+.1,-.15,W.w+.24,.2,.05,{c:DARK});P(0,W.y0-.11,.15,W.w+.2,.2,.034);P(0,W.y0-.11,-.15,W.w+.2,.2,.034,{c:DARK});
    if(W.wall==='f'&&W.c<0)P(W.w/4,W.y0+(W.y1-W.y0)*.75,.0,W.w/2-.02,(W.y1-W.y0)/2-.02,.022,{c:hex('#8a7358')});
    const nx=W.w>1.4?3:2;for(let i=1;i<nx;i++)P(-W.w/2+W.w*i/nx,cy,0,.03,h,.045);P(0,cy+(W.wall==='r'?.18:0),0,W.w,.03,.045);
    P(0,W.y0+.055,-.17,W.w+.12,.1,.17,{c:[.86,.9,.97],m:M.SNOW,r:.045,wob:.02,jit:0});
    // curtains on the big window and the bed window
    if(W.wall!=='f'){const top=W.y1+.13,bot=W.y0-.16;for(const s of[-1,1]){const w0=.2,cx=s*(W.w/2+.1);const cc=hex('#8a7a60');
        const fn=(u,v)=>{const pin=.62+.38*Math.abs(v-.62)/.62,q=(u-.5)*w0*2*pin+cx+s*.03*(1-pin),fold=.022*Math.sin(u*31+Math.sin(v*3)*.6)*(.7+.3*v)+.245;
          const c=Math.cos(rot),sn=Math.sin(rot),X=q*c+fold*sn,Z=-q*sn+fold*c;return[f+X,lerp(top,bot+.10*Math.max(0,noise2(u*11+s*5+W.c,3))+.03*noise2(u*37,s),v),W.c+Z]};
        const pl=(u,v)=>{const st=Math.abs(((u*7)%1)-.5)<.09,k=(.62+.45*fbm2(u*5+s*9,v*7,3)+.2)*(1-.4*smooth(.75,1,v));return (st?hex('#5b3a32'):cc).map(x=>x*k)};
        g.at().grid(40,28,fn,{m:M.WEAVE,us:.6,vs:1.4,col:pl});g.grid(40,28,fn,{m:M.WEAVE,us:.6,vs:1.4,col:pl,flip:true})}
      const e=W.w/2+.36;g.log([f+(W.wall==='r'?-1:1)*.245,top+.02,W.c-e],[f+(W.wall==='r'?-1:1)*.245,top+.02,W.c+e],.012,{c:[.09,.07,.06],m:M.METAL,rs:8,capc:[.09,.07,.06]})}}
  // door frame
  for(const s of[-1,1]){g.at(s*(DOOR.w/2+.02),DOOR.h/2,2.41).box(.05,DOOR.h,.3,{c:WOOD,m:M.PLANK});for(const z of[2.26,2.57])g.at(s*(DOOR.w/2+.075),DOOR.h/2+.02,z).box(.11,DOOR.h+.12,.04,{c:z<2.4?WOOD:DARK,m:M.PLANK})}
  g.at(0,DOOR.h+.02,2.41).box(DOOR.w+.08,.05,.3,{c:WOOD,m:M.PLANK});for(const z of[2.26,2.57])g.at(0,DOOR.h+.09,z).box(DOOR.w+.3,.13,.045,{c:z<2.4?WOOD:DARK,m:M.PLANK});
  // porch step
  for(let i=0;i<6;i++)g.at(0,-.12,2.66+i*.16).box(1.9,.06,.152,{seg:.1,c:DARK,m:M.PLANK,jit:.1});
  g.at(0,-.25,3.05).box(1.8,.2,.85,{seg:.3,c:DARK,m:M.PLANK});
  g.at(.72,-.05,3.25,0,.3).box(.6,.07,.5,{r:.034,seg:.05,c:[.86,.9,.97],m:M.SNOW,wob:.03,jit:0});g.at(-.78,-.05,3.0).box(.4,.08,.8,{r:.039,seg:.05,c:[.86,.9,.97],m:M.SNOW,wob:.03,jit:0});
  g.at(.0,-.083,3.0).box(.78,.022,.46,{r:.01,seg:.06,c:hex('#4a3d2e'),m:M.SHAG,us:2}); // mat
  // wreath above the inside of nothing, a sprig on the outside wall instead
  // ---- fireplace
  const fx=FIRE.x,ow=.43,oy0=.16,oy1=.86,zf=-1.62,MORT=hex('#4a4038');
  const core=(x0,x1,ya,yb,z0,z1,c=MORT)=>g.at((x0+x1)/2,(ya+yb)/2,(z0+z1)/2).box(x1-x0,yb-ya,z1-z0,{r:.003,seg:.09,c,m:M.STONE,jit:0});
  core(fx-.9,fx-ow,0,1.32,-2.3,zf);core(fx+ow,fx+.9,0,1.32,-2.3,zf);core(fx-ow,fx+ow,oy1,1.32,-2.3,zf);
  const SOOT=hex('#2b211b');core(fx-ow,fx+ow,oy0,oy1,-2.3,-2.18,SOOT);core(fx-ow,fx+ow,.0,oy0,-2.3,zf,SOOT);
  for(let r=0;r<8;r++)for(let k=-2;k<=2;k++)g.at(fx+k*.17+(r%2?.085:0),oy0+.045+r*.088,-2.172).box(.16,.078,.03,{r:.008,seg:.05,c:hex('#5b3a2c'),m:M.STONE,jit:.25,us:2});
  core(fx-.52,fx+.52,1.32,3.95,-2.3,-1.74);
  const stones=(x0,x1,ya,yb,z,face,ry,back)=>{let y=ya;while(y<yb-.03){let h=Math.min(rr(.11,.21),yb-y);if(yb-y-h<.07)h=yb-y;let x=x0;while(x<x1-.02){let w=Math.min(rr(.13,.34),x1-x);if(x1-x-w<.09)w=x1-x;
      const cx=x+w/2,cy=y+h/2;const hole=face==='f'&&cx>fx-ow&&cx<fx+ow&&cy<oy1+.02;
      if(!hole){const c=[hex('#7d7266'),hex('#686360'),hex('#877559'),hex('#5b5550'),hex('#8d7a60')][R()*5|0];
        g.at(ry?z:cx,cy,ry?cx:z,0,ry||0,rr(-.09,.09)).box(w-.014,h-.014,.1+rr(0,.04),{r:.04,seg:.09,c,m:M.STONE,wob:.045,jit:.22,us:1.3,skip:back||'-z'})}
      x+=w}y+=h}};
  stones(fx-.92,fx-ow,.16,1.3,zf,'l');stones(fx+ow,fx+.92,.16,1.3,zf,'l');stones(fx-ow,fx+ow,oy1+.02,1.3,zf,'l');
  stones(fx-.54,fx+.54,1.44,3.2,-1.74,'l');
  stones(-2.28,zf,0,1.3,fx-.9,'s',Math.PI/2,'+z');stones(-2.28,zf,0,1.3,fx+.9,'s',Math.PI/2);
  stones(-2.28,-1.76,1.44,3.2,fx-.52,'s',Math.PI/2,'+z');stones(-2.28,-1.76,1.44,3.2,fx+.52,'s',Math.PI/2);
  // chimney outside
  for(const [z,bk] of[[-1.72,'-z'],[-2.32,'+z']])stones(fx-.54,fx+.54,3.0,4.28,z,'l',0,bk);for(const x of[fx-.5,fx+.5])stones(-2.3,-1.74,2.9,4.28,x,'s',Math.PI/2,x<fx?'+z':'-z');
  core(fx-.5,fx+.5,3.9,4.25,-2.3,-1.74);g.at(fx,4.33,-2.02).box(1.22,.1,.8,{r:.02,c:hex('#7b7470'),m:M.STONE,wob:.01});g.at(fx,4.43,-2.02).box(1.16,.17,.76,{r:.08,seg:.08,c:[.86,.9,.97],m:M.SNOW,wob:.03});g.at(fx,4.49,-2.02).box(.4,.2,.36,{r:.03,c:hex('#3a332e'),m:M.STONE});
  // hearth
  for(let i=0;i<5;i++)for(let j=0;j<2;j++)g.at(fx-.88+i*.44,.08,-1.45+j*.23).box(.43,.16,.222,{r:.022,seg:.05,c:hex('#83786c'),m:M.STONE,wob:.008,jit:.14,us:1.3});
  // mantel
  g.at(fx,1.385,-1.61,0,.012,.012).box(2.1,.15,.38,{r:.045,seg:.05,c:hex('#5b4029'),m:M.LOG,wob:.05,us:1});
  for(const s of[-1,1])g.at(fx+s*.74,1.26,-1.55).box(.11,.14,.2,{r:.02,c:DARK,m:M.PLANK});
  // grate and burning logs
  for(let i=0;i<6;i++)g.at().log([fx-.25+i*.1,.225,-2.12],[fx-.25+i*.1,.225,-1.72],.009,{c:[.03,.03,.03],m:M.METAL,rs:6});
  for(const z of[-2.05,-1.76]){g.at().log([fx-.3,.21,z],[fx+.3,.21,z],.01,{c:[.03,.03,.03],m:M.METAL,rs:6});for(const s of[-1,1])g.log([fx+s*.28,.16,z],[fx+s*.28,.24,z],.012,{c:[.03,.03,.03],m:M.METAL,rs:6})}
  g.at(fx,.17,-1.93).ball(.34,.05,.2,{c:[.09,.07,.06],m:M.EMBER,sub:16,us:3,vs:3});
  const FL=[[[-.29,.285,-2.0],[.3,.29,-1.97],.062],[[-.28,.28,-1.83],[.26,.275,-1.86],.055],[[-.2,.36,-2.04],[.24,.385,-1.84],.052],[[.2,.375,-2.03],[-.17,.43,-1.88],.045]];
  for(const [a,b,r] of FL)g.at().log([a[0]+fx,a[1],a[2]],[b[0]+fx,b[1],b[2]],r,{c:hex('#2e1d13'),m:M.EMBER,seg:.03,rs:14,capc:hex('#5d3a20'),wob:.12});
  furnish(g,fx,R,rr);
  // ---- outside: woodpile against the left wall, drifted snow
  for(let r=0;r<5;r++)for(let i=0;i<11-r%2;i++){const z=-1.9+i*.165+(r%2?.08:0);g.at().log([3.38,-.08+r*.145,z],[2.92,-.08+r*.145,z],.076,{c:hex('#5f4430'),jit:.25,seg:.2,rs:9,capc:hex('#b98d5c')})}
  g.at(3.14,.65,-1.08).box(.56,.15,1.95,{r:.07,seg:.08,c:[.86,.9,.97],m:M.SNOW,wob:.04,jit:0});
  // fence along the walk
  let prev=null;for(let i=0;i<7;i++){const t=.2+i*.11,[x,z]=pathPoint(t),[x2,z2]=pathPoint(t+.01),L=Math.hypot(x2-x,z2-z),nx=(z2-z)/L,nz=-(x2-x)/L,px=x+nx*1.5,pz=z+nz*1.5,y=ground(px,pz);
    g.at().log([px,y-.2,pz],[px+rr(-.03,.03),y+.72,pz],.055,{c:hex('#5f4430'),rs:9});g.at(px,y+.75,pz).ball(.085,.055,.085,{sub:8,c:[.86,.9,.97],m:M.SNOW});
    if(prev)for(const h of[.3,.58]){const a=[prev[0],prev[1]+h,prev[2]],b=[px,y+h,pz];g.at().log(a,b,.034,{c:hex('#5f4430'),rs:8,seg:.25});g.log([a[0],a[1]+.035,a[2]],[b[0],b[1]+.035,b[2]],.028,{c:[.86,.9,.97],m:M.SNOW,capc:[.86,.9,.97],rs:7,seg:.25,wob:.3})}prev=[px,y,pz]}
  stove(g);console.log('quilt faces',quilt(g)>0?'up':'DOWN');wireless(g);sag(g);age(g,fx);return g}

// The door is separate because it swings. Modelled shut, in place.
export function door(){const g=new Mesh(),w=DOOR.w-.012,h=DOOR.h-.02;const C=hex('#6f5943');
  for(let i=0;i<5;i++)g.at(-w/2+w*(i+.5)/5,h/2+.01+rr(-.006,.004),DOOR.z).box(w/5-rr(.006,.014),h-.012,.045,{r:.008,seg:.08,c:C,m:M.PLANK,jit:.4,wob:.012});
  for(const z of[-.032,.032]){for(const y of[.32,1.72])g.at(0,y,DOOR.z+z).box(w-.06,.12,.022,{c:C.map(x=>x*.8),m:M.PLANK,seg:.08});g.at(0,1.02,DOOR.z+z,0,0,1.02).box(1.42,.11,.02,{c:C.map(x=>x*.8),m:M.PLANK,seg:.08});
  }
  // antler handle, strap hinges
  for(const z of[-1,1]){g.at().tube([[-w/2+.09,.92,DOOR.z+z*.03],[-w/2+.10,.98,DOOR.z+z*.085],[-w/2+.085,1.08,DOOR.z+z*.095],[-w/2+.09,1.19,DOOR.z+z*.03]],u=>.013-.004*u,{n:14,c:hex('#a8977a'),m:M.SMOOTH});for(const y of[.32,1.72])g.at(w/2-.2,y,DOOR.z+z*.047).box(.38,.05,.008,{r:.003,c:RUST,m:M.METAL,seg:.08})}
  age(g,FIRE.x);  return g}

export function land(){const g=new Mesh(),ax=[];let x=0,s=.2;while(x<75){ax.push(x);if(x>8.5)s*=1.12;x+=s}const A=[...ax.slice(1).map(v=>-v).reverse(),...ax],n=A.length;g.at();
  const N=(x,z)=>{const e=.06;return new T.Vector3(ground(x-e,z)-ground(x+e,z),2*e,ground(x,z-e)-ground(x,z+e)).normalize()};const oz=2.5,ox=-1.5;
  for(const a of A)for(const b of A){const X=a+ox,Z=b+oz;g.v(new T.Vector3(X,ground(X,Z),Z),N(X,Z),X*.7,Z*.7,[.86,.9,.97],M.SNOW)}
  for(let i=0;i<n-1;i++)for(let j=0;j<n-1;j++){const X=A[i]+ox,Z=A[j]+oz,X2=A[i+1]+ox,Z2=A[j+1]+oz;if(Math.min(X,X2)>-2.6&&Math.max(X,X2)<2.6&&Math.min(Z,Z2)>-2.3&&Math.max(Z,Z2)<2.3)continue;const k=i*n+j;g.t(k,k+1,k+n+1);g.t(k,k+n+1,k+n)}
  return g}

// Three pines, 5.2 m tall. Each bough is a thin arched sheet; the page cuts needles and settles snow on it.
export function pines(lod=0){return[0,1,2].map(v=>{const g=new Mesh(),q=rng(300+v*7);g.at().log([0,-.4,0],[0,4.9,0],.075,{c:hex('#3a2a1e'),rs:lod?4:6,seg:2,m:M.LOG});
  const tiers=lod?10:19;for(let t=0;t<tiers;t++){const f=t/(tiers-1),y=.62+Math.pow(f,.93)*4.2,rad=1.45*Math.pow(1-f,.8)+.13,n=lod?Math.max(4,Math.round(8-f*4)):Math.max(5,Math.round(11-f*6)),ph=q()*6;
    for(let b=0;b<n;b++){const a=ph+b/n*6.283+(q()-.5)*.35,L=rad*(.72+q()*.42),W=Math.min(.62,(rad*(lod?3.6:3.1)/n+.13))*(.85+q()*.35),dr=.26+.22*q(),tilt=(q()-.5)*.5,k=.7+q()*.7,base=g.count,jy=(q()-.5)*.24*(1-f*.6);
      const fn=(u,w)=>{const s=(w-.5)*2,x=u*L,wd=W*(.35+.65*Math.sin(Math.min(1,u*.8+.12)*3.14)),yy=y+jy+.20*(1-u)-dr*L*u*u+.07*L*u-.30*wd*s*s+tilt*s*wd*.5,zz=s*wd*.72;return[Math.cos(a)*x-Math.sin(a)*zz,yy,Math.sin(a)*x+Math.cos(a)*zz]};
      g.grid(lod?2:4,2,fn,{m:M.SNOW,us:1,vs:1,flip:true,c:[k*.5,q(),L/2]});
      for(let i=base;i<g.count;i++){const x=g.p[i*3],z=g.p[i*3+2],r=Math.hypot(x,z)||1;const N=[x/r*.62+g.n[i*3]*.55,.42+g.n[i*3+1]*.55,z/r*.62+g.n[i*3+2]*.55],m=Math.hypot(...N);for(let d=0;d<3;d++)g.n[i*3+d]=N[d]/m}}}
  return g})}

// ---- a roof that has carried too many winters
function sag(g){for(let i=0;i<g.count;i++){const y=g.p[i*3+1],z=g.p[i*3+2];if(y<2.0||Math.abs(z)>3.2||Math.abs(g.p[i*3])>3.3)continue;const k=smooth(2.2,2.7,y)+.45*smooth(2.0,2.2,y)*(1-smooth(2.2,2.7,y));g.p[i*3+1]-=k*(.085*Math.cos(z/3*1.5708)+.022*noise2(z*1.3+4,g.p[i*3]*.8))}}
// ---- years of smoke, boots and weather, painted into the colours
function age(g,fx){for(let i=0;i<g.count;i++){const m=g.m[i];if(m===M.SNOW||m===M.SHADE||m===M.EMBER)continue;const [x,y,z]=g.p.slice(i*3,i*3+3),c=g.c.slice(i*3,i*3+3),out=!(Math.abs(x)<2.7&&Math.abs(z)<2.40&&y<roofAt(x)+.01);
  const n1=fbm2(x*1.7+z*2.3+9,y*1.9-z*1.1,3),n2=fbm2(x*6+y*5,z*6-y*4+3,3),L=c[0]*.35+c[1]*.5+c[2]*.15;let k=1,gr=0;
  if(m===M.PLANK||m===M.LOG){gr=clamp((out?.85:.52)+n1*.8);k=.94+n1*.55+n2*.5;const floor=Math.abs(y)<.03&&!out;
    if(floor){const walk=Math.exp(-(Math.min(Math.abs(x+.05)+Math.max(0,-z-.9),Math.hypot(x+.2,z+.6)*.8)**2)*2.2);const tread=Math.max(walk,.9*Math.exp(-(Math.hypot((x-1.0)*1.1,(z+.35)*.7)**2)*4),.9*Math.exp(-(Math.hypot(x-1.62,z-1.45)**2)*7));k*=.46+.86*tread;gr=clamp(gr+tread*.42);k*=1-.55*smooth(.75,.15,Math.hypot((x-fx)*.55,z+1.0));const spill=fbm2(x*2.1+40,z*2.1,2);if(spill>.2)k*=.55;k*=1-.45*smooth(.5,0,Math.min(2.6-Math.abs(x),2.3-Math.abs(z)))}
    else if(!out){k*=.52+.48*smooth(0,.9,y);k*=1-.80*smooth(2.2,.25,Math.hypot(x-fx,(z+2)*.8,Math.max(0,1.25-y)*1.4))*smooth(1.0,1.5,y);k*=1-.42*smooth(1.9,2.9,y);
      const run=fbm2(x*8.5+z*8.5+3,y*.55,3);k*=1-.5*smooth(.08,.38,run)*smooth(.4,2.2,y);k*=1-.5*smooth(.75,.1,Math.hypot((x-STOVE.x)*.7,(z-STOVE.z)*.8))*smooth(.8,1.5,y)}
    for(let d=0;d<3;d++)c[d]=lerp(c[d],L*[1.0,.94,.86][d],gr)}
  else if(m===M.STONE){k=1+n1*.55+n2*.45;const soot=smooth(.85,.05,Math.hypot((x-fx)*.75,Math.max(0,y-.9)*.5))*smooth(.72,.9,y);if(!out)k*=(1-.85*soot)*.86*(1-.72*smooth(.62,.12,Math.abs(x-fx)*.8+.10*n1+.05*n2-.02)*smooth(.80,.98,y)*smooth(3.0,1.2,y));const moss=smooth(.10,.4,fbm2(x*3+z*2,y*3+11,2))*(out?.6:.25);c[0]=lerp(c[0],.09,moss);c[1]=lerp(c[1],.10,moss);c[2]=lerp(c[2],.05,moss)}
  else if(m===M.METAL){const r=smooth(-.05,.3,n2+n1*.5)*.8;[.16,.075,.035].forEach((q,d)=>c[d]=lerp(c[d],q,r*.7));k=1+n2*.4}
  else{k=.84+n1*.4+n2*.35;for(let d=0;d<3;d++)c[d]=lerp(c[d],L*[1,.93,.82][d],.32)}
  k=clamp(k,.10,1.45);for(let d=0;d<3;d++)g.c[i*3+d]=clamp(c[d]*k,.004,.9)}}

// ---- the old cook stove in the corner, its back to the right-hand wall, with its pans and tools above
function stove(g){const {x:sx,z:sz}=STOVE,ry=-Math.PI/2,IR=[.085,.080,.076],NI=[.46,.42,.36],q=rng(91);
  // local: a = along the stove (towards the door wall), y = up, f = out into the room
  const at=(a,y,f,rx=0,rz=0)=>g.at(sx-f,y,sz+a,rx,ry,rz),W=(a,y,f)=>[sx-f,y,sz+a],B=(a,y,f,w,h,d,o={})=>at(a,y,f).box(w,h,d,{r:.012,seg:.055,c:IR,m:M.METAL,jit:.1,...o}),tb=(p,r,o={})=>g.at().tube(p.map(v=>W(...v)),r,{n:14,rs:7,c:IR,m:M.METAL,...o});
  g.at(sx,.006,sz).box(.86,.008,1.02,{r:.002,seg:.09,c:hex('#5b5048'),m:M.METAL});           // tin sheet on the floor
  for(const a of[-.34,.34])for(const f of[-.2,.2])tb([[a*.94,.22,f*.92],[a*1.08,.15,f*1.1],[a*.98,.07,f*1.02],[a*1.12,.02,f*1.18]],u=>.026-.010*u,{n:10});
  B(0,.45,0,.78,.48,.50,{r:.02});B(0,.215,0,.82,.03,.54);B(0,.705,0,.88,.035,.60,{r:.014});
  for(const [a,f] of[[-.22,.13],[-.22,-.13],[.05,.13],[.05,-.13]]){at(a,.722,f).lathe([[.001,.007],[.09,.007],[.096,.003],[.105,.003],[.108,0]],{n:26,c:IR,m:M.METAL});at(a+.045,.731,f).box(.05,.005,.012,{r:.001,seg:.05,c:[.02,.02,.02],m:M.METAL})}
  // firebox door, ash door with its glowing slots, oven door
  B(-.24,.55,.256,.24,.19,.022,{r:.009});B(-.24,.55,.272,.17,.12,.012,{r:.005});B(-.24,.335,.256,.24,.15,.022,{r:.009});
  for(let i=0;i<5;i++)B(-.30+i*.03,.335,.2685,.012,.075,.004,{r:.001,c:hex('#3a1a0c'),m:M.EMBER});
  B(.14,.46,.256,.42,.40,.022,{r:.011});B(.14,.46,.27,.32,.29,.012,{r:.006});g.at(sx-.279,.50,sz+.14,0,0,Math.PI/2).lathe([[.001,.008],[.034,.008],[.04,0]],{n:18,c:NI,m:M.METAL});
  tb([[-.05,.61,.27],[-.03,.61,.315],[.14,.61,.322],[.31,.61,.315],[.33,.61,.27]],.009,{c:NI});for(const y of[.55,.335])tb([[-.15,y,.27],[-.15,y,.31],[-.15,y+.05,.318]],.008,{n:8,c:NI});
  for(const [a,y] of[[-.35,.60],[-.35,.50],[.345,.58],[.345,.34]])at(a,y,.268).ball(.012,.03,.012,{sub:6,c:IR,m:M.METAL});
  tb([[-.42,.69,.29],[-.43,.665,.345],[0,.665,.352],[.43,.665,.345],[.42,.69,.29]],.010,{n:26,c:NI});
  // splash back and warming shelf
  B(0,.94,-.262,.80,.44,.022,{r:.008});B(0,1.165,-.17,.84,.022,.22,{r:.009});for(const a of[-.36,.36])tb([[a,.98,-.245],[a,1.09,-.21],[a,1.155,-.09]],.010,{n:10});
  // flue: up, a dent, through the roof in a tin collar
  {const pa=.335,pf=-.13,px=sx-pf,pz=sz+pa,rt=roofAt(px);g.at().tube([[px,.72,pz],[px-.006,1.3,pz+.004],[px+.012,1.9,pz-.008],[px+.004,rt+.62,pz]],u=>.062+.003*Math.sin(u*40)*(Math.abs((u*4)%1-.5)>.42?1:0),{n:44,rs:16,c:hex('#4a423c'),m:M.METAL});for(const y of[1.02,1.62,2.12])g.at(px+(y>1.5?.007:-.002),y,pz-(y>1.5?.004:-.002)).lathe([[.064,-.014],[.071,-.008],[.071,.008],[.064,.014]],{n:18,c:hex('#5a4a3e'),m:M.METAL});
    g.at(px,rt-.035,pz,0,0,-Math.atan(ROOF.s)).box(.30,.006,.30,{r:.001,seg:.05,c:RUST,m:M.METAL});g.at(px,rt+.66,pz).lathe([[.001,.09],[.12,.015],[.115,0],[.001,.01]],{n:16,c:RUST,m:M.METAL})}
  // what's on it: a kettle, the coffee pot, a skillet with a spoon
  const EN=hex('#33404b'); // (the kettle can be picked up, so the page makes it)
  at(.05,.732,-.13).lathe([[.001,0],[.070,0],[.073,.015],[.054,.17],[.05,.175],[.046,.19],[.012,.205],[.012,.222],[.001,.225]],{n:20,sub:2,c:EN,m:M.METAL});tb([[.05,.79,-.07],[.05,.85,-.03],[.05,.905,-.015]],u=>.015-.006*u,{n:8,c:EN});tb([[.05,.90,-.18],[.05,.90,-.24],[.05,.81,-.245],[.05,.775,-.195]],.006,{n:12,c:EN});
  const skillet=(p,r,hang)=>{hang?g.at(p[0],p[1],p[2],0,0,Math.PI/2):g.at(...p);g.lathe([[.001,.010],[r*.82,.010],[r,.046],[r*1.03,.046],[r*.86,0],[.001,0]],{n:24,sub:2,c:IRON,m:M.METAL})};
  skillet(W(.05,.732,.13),.115,false);tb([[.05,.765,.24],[.055,.772,.31],[.062,.775,.385]],.010,{n:8,c:IRON});
  // the rail above, and what hangs from it
  const wx=2.565,ry0=1.80,rail=u=>ry0-.012*Math.sin(u*3.1);g.at(wx+.012,ry0,sz-.13,.012,0,0).box(.030,.085,1.0,{r:.009,seg:.07,c:DARK,m:M.PLANK,jit:.15,wob:.01});
  const hook=z=>g.at().tube([[wx,ry0+.012,z],[wx-.045,ry0+.002,z],[wx-.055,ry0-.022,z],[wx-.04,ry0-.034,z],[wx-.027,ry0-.022,z]],.0036,{n:10,rs:5,c:IRON,m:M.METAL});
  const hx=wx-.040,hy=ry0-.034;
  const hp=(z,r,L)=>{hook(z);skillet([hx+.022,hy-L-r,z],r,true);g.at().tube([[hx+.012,hy-L-.004,z],[hx-.004,hy-L*.5,z],[hx,hy+.004,z]],.0092,{n:8,rs:6,c:IRON,m:M.METAL})};
  hp(sz-.48,.115,.15);hp(sz-.24,.09,.13);
  const stick=(z,L,r,c,m)=>{hook(z);g.at().tube([[hx,hy+.006,z],[hx-.004,hy-L*.5,z+.004],[hx+.004,hy-L,z]],r,{n:10,rs:6,c,m})};
  stick(sz-.08,.26,.0048,IRON,M.METAL);g.at(hx-.012,hy-.285,sz-.08,0,0,.25).lathe([[.001,0],[.026,.008],[.040,.032],[.041,.036],[.037,.033],[.024,.012],[.001,.005]],{n:16,c:IRON,m:M.METAL});  // ladle
  stick(sz+.01,.22,.0048,IRON,M.METAL);g.at(hx+.002,hy-.268,sz+.01,.0,.0,.05).box(.004,.105,.074,{r:.001,seg:.03,c:IRON,m:M.METAL});                         // turner
  stick(sz+.10,.20,.0046,IRON,M.METAL);for(const s of[-1,1])g.at().tube([[hx+.004,hy-.19,sz+.10],[hx+.002,hy-.215,sz+.10+s*.014],[hx,hy-.31,sz+.10+s*.013]],u=>.0040-.0018*u,{n:8,rs:5,c:IRON,m:M.METAL}); // meat fork
  stick(sz+.19,.23,.0070,hex('#7d6040'),M.PLANK);g.at(hx+.003,hy-.262,sz+.19).ball(.009,.042,.027,{sub:9,c:hex('#7d6040'),m:M.PLANK});                           // wooden spoon
  // split kindling leaning by its side
  for(let i=0;i<6;i++)g.at().log([2.0+q()*.36,0,1.17+q()*.05],[2.1+q()*.32,.34+q()*.16,1.255],.012+q()*.009,{c:hex('#7a6246'),rs:5,seg:.12,jit:.3})}

// ---- everything a hunter left behind
function furnish(g,fx,R,rr){const CAN=['#7a6a55','#5d6a60','#7c4a36','#8a8068','#4f5660'].map(hex),BONE=hex('#b5a486');
  const can=(x,y,z,r,h,c,m=M.METAL)=>g.at(x,y,z,0,rr(0,6)).lathe([[.001,0],[r,0],[r,h*.05],[r*.97,h*.1],[r*.97,h*.9],[r,h*.95],[r*.98,h],[r*.9,h*.97],[.001,h*.96]],{n:14,c,m});
  const lantern=(x,y,z,lit)=>{g.at(x,y,z).lathe([[.001,0],[.075,0],[.08,.012],[.078,.045],[.05,.062],[.032,.068],[.03,.085],[.001,.085]],{n:20,sub:2,c:RUST,m:M.METAL});
    g.at(x,y,z).lathe([[.001,.33],[.018,.33],[.03,.305],[.052,.29],[.05,.275],[.03,.268],[.001,.268]],{n:18,c:RUST,m:M.METAL});for(const s of[-1,1])g.at().tube([[x+s*.066,y+.04,z],[x+s*.074,y+.16,z],[x+s*.045,y+.285,z]],.0055,{n:8,rs:5,c:RUST,m:M.METAL});
    g.at().tube([[x-.055,y+.28,z],[x-.06,y+.36,z+.02],[x,y+.415,z+.03],[x+.06,y+.36,z+.02],[x+.055,y+.28,z]],.003,{n:14,rs:4,c:IRON,m:M.METAL});
    const gl=[[.030,.088],[.050,.12],[.057,.165],[.050,.215],[.034,.262]];if(lit){g.occFrom=g.i.length;g.at(x,y,z).lathe(gl,{n:22,sub:3,c:hex('#f3d9ae'),m:M.SHADE,vs:1});g.occTo=g.i.length}else g.at(x,y,z).lathe(gl,{n:18,sub:2,c:[.10,.095,.085],m:M.METAL})};
  // mantel
  lantern(fx-.78,1.46,-1.62,false);can(fx+.86,1.46,-1.6,.042,.10,CAN[3]);can(fx+.75,1.46,-1.66,.038,.085,CAN[2]);
  for(const [x,h] of[[.42,.05],[.5,.09],[.57,.035]]){g.at(fx+x,1.462,-1.6+rr(-.03,.03)).lathe([[.001,h],[.017,h-.004],[.021,h*.6],[.024,h*.3],[.034,0]],{n:12,c:hex('#c9b994'),m:M.SMOOTH})}
  g.at(fx-.45,1.5,-1.6,0,.35,.0).box(.15,.07,.10,{r:.006,c:hex('#5a4630'),m:M.PLANK}); // a tin box of matches
  // old photographs: two on the mantel, two tacked up by the bed
  const photo=(w,h,kind,put)=>{put().box(w+.034,h+.034,.012,{r:.004,seg:.05,c:kind%2?hex('#4a3422'):hex('#5d452c'),m:M.PLANK});const A=w/h,px=1/60;
    put().grid(Math.round(58*Math.min(1,A)),Math.round(58*Math.min(1,1/A)),(u,v)=>[(u-.5)*w,(v-.5)*h,.0085],{m:M.SMOOTH,col:(u,v)=>{const X=(u-.5)*A,n=fbm2(u*7+kind*9,v*7,3);let q=.60+.18*v+.08*n;const ink=(d,c)=>{q=lerp(q,c+.05*n,smooth(px,-px,d))},el=(cx,cy,rx,ry)=>(Math.hypot((X-cx)/rx,(v-cy)/ry)-1)*Math.min(rx,ry),bx2=(cx,cy,rx,ry)=>Math.max(Math.abs(X-cx)-rx,Math.abs(v-cy)-ry),tri=(cx,cy,w2,h2)=>Math.max(cy-v,Math.abs(X-cx)-w2*(1-(v-cy)/h2));
      const hill=.40+.10*noise2(u*2.4+kind*5,2);ink(v-hill-.14,.44);ink(v-hill,.74);
      const man=(a,y,k)=>{ink(bx2(a-.035*k,y+.15*k,.026*k,.16*k),.14);ink(bx2(a+.035*k,y+.15*k,.026*k,.16*k),.14);ink(bx2(a,y+.40*k,(.085-.02*(v-y)/k)*k,.13*k),.20);ink(el(a,y+.60*k,.045*k,.058*k),.52);ink(el(a,y+.575*k,.036*k,.036*k),.24);ink(el(a,y+.645*k,.088*k,.014*k),.12);ink(bx2(a,y+.67*k,.045*k,.028*k),.12)};
      const sit=(a,y,k)=>{ink(el(a+.02*k,y+.13*k,.13*k,.14*k),.22);ink(el(a,y+.26*k,.095*k,.17*k),.22);ink(el(a,y+.23*k,.050*k,.15*k),.80);for(const s of[-1,1])ink(bx2(a+s*.045*k,y+.08*k,.024*k,.085*k),.78);for(const s of[-1,1])ink(tri(a+s*.062*k,y+.52*k,.034*k,.105*k),.16);ink(el(a,y+.47*k,.088*k,.082*k),.20);ink(el(a,y+.445*k,.060*k,.062*k),.80);ink(el(a,y+.435*k,.017*k,.013*k),.05);for(const s of[-1,1])ink(el(a+s*.034*k,y+.485*k,.009*k,.009*k),.05)};
      if(kind===0){man(-.12,.12,1.05);sit(.20,.12,.72)}
      if(kind===1){ink(bx2(0,.36,.36,.13),.26+.07*Math.sin(v*120));ink(tri(0,.47,.48,.26),.84);ink(bx2(-.02,.32,.05,.09),.07);ink(bx2(.20,.37,.05,.045),.72);ink(bx2(.28,.62,.03,.12),.2)}
      if(kind===2){man(-.36,.10,1.0);man(-.04,.12,1.08);man(.30,.10,.94)}
      if(kind===3)sit(0,.10,1.42);
      const e=Math.min(u,1-u,v,1-v);q=lerp(.82,q,smooth(.045,.065,e))*(.80+.2*smooth(0,.3,e));q=clamp(q);return[q*.86,q*.72,q*.52].map(c=>c*c*.95)}})};
  photo(.115,.15,0,()=>g.at(fx+.24,1.553,-1.615,-.16,-.10,.02));photo(.14,.10,1,()=>g.at(fx-.22,1.528,-1.61,-.16,.14,-.02));photo(.18,.13,2,()=>g.at(2.572,1.60,.62,0,-Math.PI/2,.03));photo(.12,.15,3,()=>g.at(2.572,1.55,.86,0,-Math.PI/2,-.045));
  // sparks have been jumping out onto the boards for years
  {const q=rng(97);for(let i=0;i<26;i++){const a=(q()-.5)*1.7,r=.92+q()*q()*.75,s=.006+.013*q()*q();g.at(fx+a,.0012+i*.00003,-1.95+r,0,q()*6,0,[1+q()*.8,1,1]).lathe([[.0001,.001],[s,.0008],[s*1.5,0]],{n:9,c:[.012,.009,.007],m:M.SMOOTH})}}
  // antlers over the fire
  const ax=fx,ay=1.87,az=-1.60;g.at(ax,ay-.05,az-.055,0,0,Math.PI/4*0).box(.24,.32,.045,{r:.02,seg:.06,c:DARK,m:M.PLANK,wob:.02});g.at(ax,ay,az-.01).ball(.055,.075,.045,{sub:9,c:BONE,m:M.SMOOTH});
  for(const s of[-1,1]){const p=(a,b,c)=>[ax+s*a,ay+b,az+c];const beam=[p(.03,.05,0),p(.14,.11,.03),p(.29,.22,.09),p(.36,.39,.16),p(.30,.55,.22)];const o={n:20,rs:8,c:hex('#8a7352'),m:M.LOG,us:.6,col:u=>[lerp(.26,.52,u),lerp(.18,.42,u),lerp(.11,.29,u)]};g.at().tube(beam,u=>.021*(1-u*.8)+.002,o);
    for(const [t,q] of[[p(.10,.095,.02),p(.09,.17,.17)],[p(.22,.165,.06),p(.18,.33,.15)],[p(.315,.26,.105),p(.27,.42,.12)],[p(.362,.40,.165),p(.43,.55,.17)]])g.tube([t,[(t[0]+q[0])/2+s*.012,(t[1]+q[1])/2-.012,(t[2]+q[2])/2+.01],q],u=>.013*(1-u*.88)+.0015,{...o,n:8,rs:6})}
  // pokers against the stones
  for(let i=0;i<2;i++)g.at().log([fx+1.02+i*.06,.0,-1.42],[fx+.98+i*.05,.82,-1.58],.0075,{c:IRON,m:M.METAL,rs:7});
  // chopping stump and axe
  g.at().log([-2.22,0,-1.9],[-2.22,.40,-1.9],.2,{c:hex('#5b4a38'),rs:18,seg:.08,wob:.1,capc:hex('#8f7655')});g.at().tube([[-2.2,.47,-1.92],[-2.08,.66,-1.80],[-1.95,.86,-1.70],[-1.86,1.0,-1.62]],u=>.016+.003*Math.sin(u*6),{n:14,rs:8,c:hex('#8d6b45'),m:M.PLANK});g.at(-2.19,.455,-1.93,.0,-.75,.55).box(.17,.10,.03,{r:.008,seg:.05,c:IRON,m:M.METAL});
  // crooked shelf right of the chimney with pots and tins, pans hung under it
  g.at(1.75,1.62,-2.15,0,0,-.018).box(1.5,.035,.26,{r:.009,seg:.08,c:WOOD2,m:M.PLANK,jit:.2});for(const x of[1.15,2.35])g.at(x,1.51,-2.2,.0,0,0).box(.045,.2,.16,{r:.009,c:DARK,m:M.PLANK});
  for(let i=0;i<9;i++)can(1.13+i*.105+rr(-.012,.012),1.643-i*.0019,-2.15+rr(-.04,.04),rr(.034,.05),rr(.07,.15),CAN[(R()*5)|0]);
  g.at(2.26,1.63,-2.14).lathe([[.001,0],[.085,0],[.09,.02],[.085,.1],[.055,.17],[.045,.175],[.04,.2],[.012,.21],[.012,.23],[.001,.232]],{n:20,sub:2,c:hex('#3f4a55'),m:M.METAL});g.at().tube([[2.33,1.68,-2.12],[2.40,1.74,-2.1],[2.42,1.80,-2.1]],u=>.018-.008*u,{n:8,rs:7,c:hex('#3f4a55'),m:M.METAL});
  const trap=(x,y,z,s,t)=>{const c=Math.cos(t),n=Math.sin(t),P=(a,b,d=0)=>[x+(a*c-b*n)*s,y+(a*n+b*c)*s,z+d*s],o={c:hex('#43352b'),m:M.METAL,rs:6};
    for(const k of[-1,1]){const arc=[];for(let i=0;i<=8;i++){const a=i/8*Math.PI;arc.push(P(Math.cos(a)*.085,k*Math.sin(a)*.075,.012))}g.at().tube(arc,.0052,{...o,n:20});for(let i=1;i<8;i++){const a=i/8*Math.PI;g.at(...P(Math.cos(a)*.079,k*Math.sin(a)*.069,.012)).ball(.005,.005,.009,{sub:4,c:o.c,m:o.m})}g.at().tube([P(k*.08,0),P(k*.12,.018,.012),P(k*.17,0,.004),P(k*.12,-.018,-.006),P(k*.08,0)],.0055,{...o,n:14})}
    g.at().tube([P(-.09,0),P(0,0,.004),P(.09,0)],.007,{...o,n:8});g.at(...P(0,0,.014),Math.PI/2).lathe([[.001,.003],[.022,.003],[.024,0]],{n:12,c:o.c,m:o.m});
    for(let i=0;i<9;i++){const yy=y+.10*s+i*.021,l=[];for(let j=0;j<8;j++){const a=j/8*6.283;l.push(i%2?[x+.0055*Math.cos(a),yy+.0135*Math.sin(a),z]:[x,yy+.0135*Math.sin(a),z+.0055*Math.cos(a)])}g.at().tube(l,.0022,{...o,closed:true,n:10,rs:4})}g.at(x,y+.10*s+.19,z).ball(.006,.006,.012,{sub:5,c:IRON,m:M.METAL})};
  trap(1.32,1.20,-2.255,1,.15);trap(1.66,1.13,-2.25,1.12,-.2);trap(1.98,1.22,-2.255,.9,.08);
  // two-man saw and an old map left of the chimney
  g.at(-1.86,1.72,-2.262,0,0,.06).grid(40,3,(u,v)=>{const x=(u-.5)*1.15,tooth=v===0?-.022*Math.abs(((u*40)%2)-1):0;return[x,-.05-.045*(1-(2*u-1)**2)+v*(.10+.035*(1-(2*u-1)**2))+tooth,0]},{c:hex('#5a4a3e'),m:M.METAL});for(const s of[-1,1])g.at(-1.86+s*.585,1.76+s*.035,-2.255).log([0,-.09,0],[0,.1,0],.015,{c:DARK,rs:8});
  g.at(-1.95,1.22,-2.262,0,0,-.03).grid(30,22,(u,v)=>[(u-.5)*.5,(v-.5)*.36,.004*Math.sin(u*7)],{m:M.SMOOTH,col:(u,v)=>{const h=fbm2(u*3.2+5,v*2.6,3)*5,l=Math.abs(h-Math.round(h))<.10,riv=Math.abs(v-.45-.12*Math.sin(u*6))<.02,e=Math.min(u,1-u,v,1-v),fold=Math.abs(u-.5)<.02||Math.abs(v-.5)<.03;let c=hex('#b39b6c');if(l)c=hex('#7a5a38');if(riv)c=hex('#5a6d72');return c.map(x=>x*(.72+.28*smooth(0,.12,e))*(fold?.8:1))}});
  // ---- the bed: peeled poles, a sagging mattress, wool and patchwork
  const {x:bx,w:BW,z0,z1}=BED,POLE=hex('#8a6a48');for(const [x,z,h] of[[bx-BW/2,z1,1.08],[bx+BW/2,z1,1.12],[bx-BW/2,z0,.74],[bx+BW/2,z0,.70]])g.at().log([x,0,z],[x+rr(-.02,.02),h,z+rr(-.02,.02)],.052,{c:POLE,rs:12,seg:.08,wob:.13});
  for(const y of[.52,.76,.99])g.at().log([bx-BW/2,y,z1],[bx+BW/2,y+rr(-.03,.03),z1],.036,{c:POLE,seg:.08,wob:.14});g.at().log([bx-BW/2,.60,z0],[bx+BW/2,.58,z0],.036,{c:POLE,seg:.08,wob:.14});
  for(const s of[-1,1])g.at().log([bx+s*BW/2,.31,z0],[bx+s*BW/2,.31,z1],.055,{c:POLE,seg:.1,wob:.1});
  g.at(bx,.42,(z0+z1)/2).box(BW-.08,.24,z1-z0-.12,{r:.08,seg:.09,c:hex('#a39476'),m:M.WEAVE,wob:.02});
  const duv=(lift,za,zb,hw,drop,sd,amp)=>(u,v)=>{const s=(u-.5)*2,a=Math.abs(s),z=lerp(za,zb,v)+.02*Math.sin(s*5+sd);const flat=.8;let x,y;if(a<flat){x=s/flat*hw;y=0}else{const q=(a-flat)/(1-flat);x=Math.sign(s)*(hw+.045*Math.sin(Math.min(1,q*2)*1.57));y=-drop*(1+.22*Math.sin(z*5+s*2+sd))*Math.pow(q,1.25)}
    const puff=amp*(fbm2(x*3.6+sd,z*3.6,3)*1.9+.35*Math.sin(z*8+fbm2(x*2,z*2+sd,2)*7))-.03*Math.exp(-((x*1.7)**2+(z+.1)**2)*2);const end=smooth(0,.05,v)*smooth(1,.95,v);x+=Math.sign(s)*(a>flat?amp*.9*fbm2(z*6+sd,2,2):0);return[bx+x,.55+lift*end+puff*end+y,z]};
  const PC=['#6d3a30','#8a7a5c','#3f4c56','#75603f','#5c4a52','#4d5a45','#9a8662','#54382c'].map(hex);const qr=rng(41),QC=Array.from({length:400},()=>PC[(qr()*8)|0]);
  g.at().grid(60,60,duv(.08,z0+.06,z1-.62,BW/2+.01,.30,3,.055),{m:M.WEAVE,us:1.6,vs:1.5,flip:true,col:(u,v)=>{const a=u*11,b=v*11,i=(a|0)+(b|0)*12,fu=a%1,fv=b%1,seam=Math.min(fu,fv,1-fu,1-fv)<.05;if(v>.93)return hex('#a99c80');const c=((i*7)%5===0&&fu+fv>1)?QC[i+140]:QC[i];return c.map(x=>x*(seam?.6:1)*.95)}});
  for(const [x,z,ry,s] of[[bx-.25,z1-.33,.12,1],[bx+.33,z1-.30,-.22,.95]])for(const up of[1,-.5])g.at(x,.625,z,-.28,ry).grid(24,24,(u,v)=>{const a=(u-.5)*2,b=(v-.5)*2,k=Math.pow(Math.max(0,(1-a**4)*(1-b**4)),.5);return[a*.30*s*(1-.1*b*b),up*k*(.075+.03*fbm2(a*3+x,b*3,2)),b*.2*s*(1-.1*a*a)]},{m:M.WEAVE,us:1.5,vs:1,flip:up>0,col:u=>hex(Math.abs((u*16)%1-.5)<.14?'#5d6672':'#b5a88c')});
  // ---- a crate for a nightstand, the lantern, a mug and a book
  const lx=LAMP.x,lz=LAMP.z;for(let i=0;i<4;i++)for(const s of[-1,1])g.at(lx,.075+i*.115,lz+s*.19,0,0,rr(-.012,.012)).box(.42,.10,.018,{r:.004,c:WOOD2,m:M.PLANK,jit:.25});for(let i=0;i<4;i++)for(const s of[-1,1])g.at(lx+s*.205,.075+i*.115,lz,rr(-.01,.01)).box(.018,.10,.36,{r:.004,c:WOOD2,m:M.PLANK,jit:.25});for(let i=0;i<3;i++)g.at(lx-.14+i*.14,.482,lz,0,rr(-.02,.02)).box(.135,.022,.41,{r:.004,seg:.05,c:WOOD,m:M.PLANK,jit:.2});
  lantern(lx,.494,lz,true);const mug=(x,y,z,c)=>{g.at(x,y,z).lathe([[.001,.008],[.036,0],[.039,.008],[.039,.08],[.036,.083],[.035,.015],[.001,.012]],{n:18,sub:2,c,m:M.METAL});g.at().tube([[x+.037,y+.065,z],[x+.066,y+.06,z],[x+.064,y+.025,z],[x+.037,y+.018,z]],.0045,{n:10,rs:5,c,m:M.METAL})};mug(lx+.12,.494,lz-.12,hex('#8b8d88'));
  g.at(lx-.12,.506,lz-.11,0,.5).box(.11,.026,.16,{r:.003,c:hex('#4a3527'),m:M.WEAVE});
  // ---- worn leather chair, a hide thrown over it
  {const {x:cx,z:cz}=CHAIR,yaw=Math.PI-.62,c=Math.cos(yaw),s=Math.sin(yaw),P=(x,y,z,rx=0,rz=0)=>g.at(cx+x*c+z*s,y,cz-x*s+z*c,rx,yaw,rz),o={c:hex('#5a3a26'),m:M.SMOOTH,seg:.05,jit:.06,us:2.2};
    P(0,.26,0,0,.012).box(.72,.18,.70,{...o,r:.05,wob:.02});P(0,.40,.04).box(.52,.14,.60,{...o,r:.065,wob:.035});P(0,.72,-.29,-.22,.02).box(.70,.72,.18,{...o,r:.085,wob:.035});for(const q of[-1,1]){P(q*.34,.44,.02,0,q*.03).box(.14,.36,.68,{...o,r:.065,wob:.028});for(const z of[-.28,.28])P(q*.28,.08,z).box(.05,.17,.05,{c:DARK,m:M.PLANK})}
    const cv=new T.CatmullRomCurve3([[0,1.09,-.42],[0,1.10,-.32],[0,.85,-.185],[0,.56,-.09],[0,.51,.1],[0,.495,.33],[0,.40,.37]].map(q=>new T.Vector3(...q)));P(0,0,0);for(const f of[false,true])g.grid(26,46,(u,v)=>{const p=cv.getPoint(v),a=(u-.5)*2,w=.25+.05*Math.sin(v*9+1)+.05*noise2(v*7,u*2+3),k=Math.sqrt(Math.max(0,1-a**4));return[a*w+.02*Math.sin(v*5),p.y+.026*k+.01*fbm2(u*9,v*20,2),p.z+(v<.55?.035:0)*k]},{m:M.SHAG,us:1.2,vs:2.6,flip:f,col:(u,v)=>{const k=smooth(.0,.32,Math.abs(u-.5));return[lerp(.12,.42,k),lerp(.075,.31,k),lerp(.04,.20,k)]}})}
  // elk hide on the floor in front of the fire
  {const lob=a=>{const L=(c,w,h)=>h*Math.exp(-((((a-c+Math.PI*3)%6.28318-Math.PI)/w)**2));return 1+L(.62,.17,.42)+L(2.5,.17,.42)+L(3.75,.17,.38)+L(5.65,.17,.38)+L(Math.PI,.22,.42)+L(0,.10,.2)+.05*noise2(Math.cos(a)*4+7,Math.sin(a)*4)};
    g.at(-.18,.004,-.38,0,.12).grid(26,110,(u,v)=>{const a=v*6.28318,k=lob(a)*u,e=Math.sqrt(Math.max(0,1-u**8));return[Math.cos(a)*.82*k,(.02+.008*fbm2(Math.cos(a)*k*6,Math.sin(a)*k*6,2))*e+.001,Math.sin(a)*.62*k]},{m:M.SHAG,us:2,vs:6,flip:true,col:(u,v)=>{const a=v*6.28318,sp=Math.exp(-((Math.sin(a)*u*3.2)**2)),n=.5+.5*fbm2(Math.cos(a)*u*3+4,Math.sin(a)*u*3,3),e=smooth(.72,1,u);return[lerp(lerp(.33,.10,sp),.44,e*.7)*(.7+.5*n),lerp(lerp(.21,.06,sp),.33,e*.7)*(.7+.5*n),lerp(lerp(.115,.032,sp),.22,e*.7)*(.7+.5*n)]}})}
  // a sawn round to sit on by the stove, a mug left on it
  g.at().log([1.52,0,1.15],[1.52,.42,1.15],.15,{c:hex('#5b4a38'),rs:16,seg:.09,wob:.12,capc:hex('#7d6a50')});
  // a pelt laced on a willow hoop, right of the door
  {const px=.83,py=1.46,pz=2.245,E=(a,k)=>[px+Math.cos(a)*.185*k,py+Math.sin(a)*.27*k];const ho=[];for(let i=0;i<18;i++){const [x,y]=E(i/18*6.283,1+.03*noise2(i,5));ho.push([x,y,pz])}g.at().tube(ho,.0085,{n:50,rs:6,closed:true,c:hex('#6d5238'),m:M.LOG});
    const ed=a=>.80+.05*Math.cos(a*14)+.03*noise2(a*3,2);g.at().grid(14,64,(u,v)=>{const a=v*6.28318,[x,y]=E(a,ed(a)*u);return[x,y,pz-.006-.012*(1-u*u)]},{m:M.SHAG,us:1,vs:4,flip:true,col:(u,v)=>{const k=smooth(.62,1,u),n=.8+.4*fbm2(u*4,v*20,2);return[lerp(.15,.36,k)*n,lerp(.085,.25,k)*n,lerp(.045,.15,k)*n]}});
    for(let i=0;i<14;i++){const a=(i+.0)/14*6.283,p=E(a,ed(a)-.02),q=E(a+.10,1),r=E(a+.2,ed(a+.2)-.02);g.at().log([...p,pz-.006],[...q,pz-.008],.0016,{c:hex('#8d7b58'),rs:4,seg:1,m:M.SMOOTH});g.log([...q,pz-.008],[...r,pz-.006],.0016,{c:hex('#8d7b58'),rs:4,seg:1,m:M.SMOOTH})}}
  // a horseshoe over the door
  {const h=[];for(let i=0;i<=12;i++){const a=-.72+i/12*4.58;h.push([Math.cos(a)*.052*(1-.10*Math.cos(2*a)),2.36-Math.sin(a)*.062,2.275])}g.at().tube(h,.0085,{n:26,rs:6,c:RUST,m:M.METAL})}
  // wool socks drying off the mantel
  for(const [x,l,c] of[[fx-.70,.24,'#8d8570'],[fx-.585,.22,'#8d8570'],[fx+.66,.20,'#6d3a30']]){const z=-1.405;g.at().tube([[x,1.33,z],[x+.004,1.33-l*.5,z+.006],[x,1.33-l,z],[x+.022,1.33-l-.045,z+.012],[x+.085,1.33-l-.062,z+.026]],u=>(.030+.006*Math.sin(u*9))*Math.min(1,(1.02-u)*7)*(u<.12?1.12:1),{n:22,rs:9,c:hex(c),m:M.KNIT,us:.5,col:u=>hex(u>.05&&u<.14||u>.86?'#5f2f28':c)});g.at(x,1.345,z-.004).ball(.005,.005,.014,{sub:5,c:IRON,m:M.METAL})}
  // Balto's tin bowl, and his sack of feed
  g.at(BOWL.x,0,BOWL.z).lathe([[.001,.006],[.078,.006],[.082,0],[.118,.072],[.124,.076],[.122,.080],[.114,.074],[.080,.012],[.001,.012]],{n:30,sub:2,c:hex('#7d7f7c'),m:M.METAL});
  g.at(SACK.x,0,SACK.z).grid(26,30,(u,v)=>{const a=v*6.28318,y=.36*Math.min(1,u*1.12),r=(.135+.022*Math.sin(u*3)-.03*smooth(.5,.86,u)+.02*smooth(.86,1,u))*(1+.09*fbm2(Math.cos(a)*2+3,Math.sin(a)*2+u*3,2))*smooth(-.02,.08,u);return[Math.cos(a)*r,y-.03*smooth(.92,1,u)+.012*Math.sin(a*3)*u,Math.sin(a)*r*.86]},{c:hex('#8a7650'),m:M.WEAVE,us:1.4,vs:2.6,flip:false});
  g.at(SACK.x,.315,SACK.z).ball(.112,.03,.095,{sub:8,c:hex('#5a3d22'),m:M.SHAG});
  // trunk and rope in the other corner
  g.at(-2.16,.24,1.98,0,.05).box(.74,.42,.44,{r:.015,seg:.08,c:hex('#5e4a36'),m:M.PLANK,jit:.1});g.at(-2.16,.465,1.98,0,.05).box(.77,.07,.47,{r:.03,seg:.08,c:hex('#554230'),m:M.PLANK});for(const x of[-.27,.27])g.at(-2.16+x,.26,1.98,0,.05).box(.035,.5,.485,{r:.004,seg:.1,c:RUST,m:M.METAL});g.at(-2.16,.40,1.735,0,.05).box(.07,.09,.02,{r:.005,c:RUST,m:M.METAL});
  {const p=[];for(let i=0;i<=70;i++){const a=i/70*6.283*5;p.push([-2.12+Math.cos(a)*(.13+.006*i/14),.515+i*.0011,1.98+Math.sin(a)*(.13+.006*i/14)])}g.at().tube(p,.0115,{n:150,rs:5,c:hex('#8d7850'),m:M.KNIT,us:8})}
  // snowshoes and a fishing rod on the left wall
  for(const [z,t] of[[.42,.10],[.74,-.08]]){const X=-2.545,cy=1.52,pt=(a,b)=>{const c=Math.cos(t),s=Math.sin(t);return[X,cy+b*c-a*s,z+a*c+b*s]};const rim=[];for(let i=0;i<16;i++){const a=i/16*6.283,b=Math.cos(a),w=Math.sin(a)*.115*(b<-.3?1-(-b-.3)*1.15:1);rim.push(pt(w,b*.36))}g.at().tube(rim,.0095,{n:44,rs:6,closed:true,c:hex('#8a6a42'),m:M.PLANK});g.tube([pt(-.005,-.34),pt(-.004,-.46),pt(0,-.56)],.009,{n:6,rs:6,c:hex('#8a6a42'),m:M.PLANK});for(const b of[-.12,.14])g.log(pt(-.108,b),pt(.108,b),.008,{c:hex('#8a6a42'),rs:6,m:M.PLANK});
    for(let i=-7;i<=7;i++)for(const d of[-1,1]){const seg=[];for(let q=0;q<=30;q++){const y=-.33+.66*q/30,x=i*.042+d*(y)*.55,lim=.108*Math.sqrt(Math.max(0,1-(y/.36)**2))*(y<-.11?1-(-y/.36-.3)*1.1:1);if(Math.abs(x)<lim)seg.push([x,y])}if(seg.length>1){const a=seg[0],b=seg.at(-1);g.log(pt(...a),pt(...b),.0022,{c:hex('#a08a5e'),rs:4,seg:1,m:M.SMOOTH})}}}
  g.at().tube([[-2.5,.02,1.36],[-2.52,1.2,1.33],[-2.54,2.3,1.27]],u=>.011*(1-u*.8)+.0015,{n:16,rs:6,c:hex('#7a5a34'),m:M.PLANK});g.at(-2.47,.46,1.355,0,0,Math.PI/2).lathe([[.001,.02],[.04,.02],[.042,.012],[.03,.0],[.042,-.012],[.04,-.02],[.001,-.02]],{n:14,c:IRON,m:M.METAL});
  // shelf over the trunk: books gone soft, a jar of nails
  g.at(-2.42,1.16,1.86,0,0,.0).box(.24,.03,.78,{r:.008,seg:.08,c:WOOD2,m:M.PLANK});{let z=1.52;for(let i=0;i<9;i++){const w=rr(.02,.045),h=rr(.15,.22);g.at(-2.43,1.176+h/2,z+w/2,i===8?.25:rr(-.02,.03)).box(.14,h,w-.002,{r:.004,seg:.08,c:['#4f3024','#37404a','#5f5136','#3f4a38','#6e6048'].map(hex)[(R()*5)|0],m:M.WEAVE,jit:.2});z+=w}}can(-2.42,1.175,2.12,.045,.12,CAN[3]);
  // pegs by the door, and a board for wet boots
  for(const [y,w,xs] of[[PEGS.y+.21,.54,[-.2,.0,.2]],[PEGS.y-.06,.30,[0]]]){g.at(PEGS.x,y,PEGS.z,0,0,.014).box(w,.10,.032,{r:.008,seg:.07,c:DARK,m:M.PLANK,jit:.1});for(const x of xs)g.at().tube([[PEGS.x+x,y-.01,PEGS.z-.01],[PEGS.x+x,y,PEGS.z-.06],[PEGS.x+x+.008,y+.035,PEGS.z-.09]],u=>.012-.005*u,{n:8,rs:7,c:hex('#a8977a'),m:M.SMOOTH})}
  g.at(PEGS.x+.02,.016,2.1,0,.02).box(.56,.022,.30,{r:.006,seg:.07,c:WOOD2,m:M.PLANK,jit:.2});
  // dry kindling in a dented bucket
  g.at(-1.98,0,-1.48).lathe([[.001,.01],[.12,.01],[.155,.26],[.162,.265],[.15,.26],[.115,.03],[.001,.03]],{n:20,sub:2,c:hex('#4a4a48'),m:M.METAL});for(let i=0;i<16;i++){const a=rr(0,6.28),r=rr(0,.09);g.at().log([-1.98+Math.cos(a)*r*.6,.04,-1.48+Math.sin(a)*r*.6],[-1.98+Math.cos(a)*(r+.06),rr(.32,.46),-1.48+Math.sin(a)*(r+.06)],rr(.006,.012),{c:hex('#8a6f4c'),rs:5,seg:.2,jit:.3})}
}

// ---- the bed furs: thick pelts sewn together, with a pale sheepskin turned back under your chin. The page grows the hair.
// a cathedral wireless from the thirties, on the sill of the big window. The page lights its dial.
function wireless(g){const {x,y,z,yaw}=RADIO,n0=g.count,W=.128,D=.078,H=.165,A=.135,WD=hex('#6a4226'),WL=hex('#8a5c36'),top=q=>H+A*Math.pow(Math.max(0,1-Math.abs(q)**2.3),.55),at=(a=0,b=0,c=0)=>g.at(a,b,c);
  at(0,.012,0).box(W*2+.026,.024,D*2+.022,{r:.006,seg:.03,c:WD,m:M.PLANK});
  const out=(u,k=1)=>{const L=[H-.02,.42,H-.02],t=u*(L[0]+L[1]+L[2]);if(t<L[0])return[-W*k,.02+t];if(t>L[0]+L[1])return[W*k,.02+(L[0]+L[1]+L[2]-t)];const a=Math.PI*(1-(t-L[0])/L[1]);return[W*k*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.8),H+A*k*Math.pow(Math.sin(a),.8)]};
  at().grid(60,8,(u,v)=>{const p=out(u);return[p[0],p[1],D-v*2*D]},{m:M.PLANK,us:.5,vs:.3,c:WL,flip:false});at().grid(60,8,(u,v)=>{const p=out(u,.97);return[p[0],p[1],D-v*2*D]},{m:M.PLANK,us:.5,vs:.3,c:WD,flip:true});
  for(const [s,f] of[[D-.003,false],[-D+.003,true]])at().grid(30,22,(u,v)=>{const q=(u-.5)*1.99;return[q*W,.02+v*(top(q)-.024),s]},{m:M.PLANK,us:.4,vs:.5,c:s>0?WL:WD,flip:f});
  at().tube(Array.from({length:15},(_,i)=>{const p=out(i/14,.985);return[p[0],p[1],D+.001]}),.0058,{n:60,rs:7,c:WD,m:M.PLANK});
  const gx=q=>.082*q,gt=q=>.148+.112*Math.pow(Math.max(0,1-Math.abs(q)**2.2),.55);at().grid(24,18,(u,v)=>{const q=(u-.5)*1.98;return[gx(q),.138+v*(gt(q)-.138),D-.0005]},{m:M.WEAVE,us:.12,vs:.12,c:hex('#a48a58')});
  for(const q of[-.55,0,.55])at().tube([[gx(q),.138,D+.002],[gx(q)*.93,(.138+gt(q))/2,D+.0045],[gx(q)*.55,gt(q)-.002,D+.002]],.0038,{n:12,rs:6,c:WD,m:M.PLANK});at().tube([-1,-.8,-.4,0,.4,.8,1].map(q=>[gx(q),gt(q),D+.002]),.0042,{n:40,rs:6,c:WD,m:M.PLANK});at(0,.136,D+.001).box(.17,.008,.008,{r:.003,seg:.03,c:WD,m:M.PLANK});
  at(0,.082,D+.0015).box(.124,.060,.007,{r:.003,seg:.02,c:hex('#a07c3c'),m:M.METAL});for(const [q,r] of[[-.082,.0115],[0,.0145],[.082,.0115]])g.at(q,.040,D,Math.PI/2).lathe([[.001,.019],[r*.8,.019],[r,.016],[r*1.06,.002],[r*1.15,0]],{n:16,sub:1,c:hex('#2c1a10'),m:M.SMOOTH});
  const c=Math.cos(yaw),s=Math.sin(yaw);for(let i=n0;i<g.count;i++){const k=i*3,[a,b,d]=g.p.slice(k,k+3),[e,f,h]=g.n.slice(k,k+3);g.p[k]=x+a*c+d*s;g.p[k+1]=y+b;g.p[k+2]=z-a*s+d*c;g.n[k]=e*c+h*s;g.n[k+1]=f;g.n[k+2]=-e*s+h*c}}
// a patchwork quilt, much mended, folded over the foot of the bed
function quilt(g){const {x:bx,w:BW,z0}=BED,PC=['#7d3f33','#93835f','#46545f','#8a6d3e','#66504f','#55634b','#a8946c','#5d3d2f','#6f7a80'].map(hex),q=rng(63),A=Array.from({length:300},()=>PC[(q()*9)|0]),L=.92,hw=BW/2+.03;
  g.at().grid(112,66,(u,v)=>{const q0=(u-.5)*2,a=Math.abs(q0),sg=Math.sign(q0),f=.72,sv=v*L,top=.42;let x,dy=0;if(a<f)x=q0/f*hw;else{const t=(a-f)/(1-f);x=sg*(hw+.065*Math.sin(Math.min(1,t*1.8)*1.57)+.012*Math.sin(v*23)*t);dy=.27*Math.pow(t,1.25)*(1+.12*Math.sin(v*9+sg))}
      let y,z;const sag=.012*noise2(u*7,v*7)+.03*smooth(0,.05,sv);if(sv<top){z=z0+top-sv;y=.79+sag}else{const t=sv-top,r=.07,b=Math.min(1.5708,t/r);z=z0-Math.sin(b)*r-.026*Math.sin(u*19+v*3)*smooth(.05,.3,t);y=.79+sag-(1-Math.cos(b))*r-Math.max(0,t-r*1.5708)}
      return[bx+x,y-dy*(sv<top?1:Math.max(.25,1-(sv-top)*1.6)),z]},{m:M.WEAVE,us:1.9,vs:1.2,col:(u,v)=>{const a=u*14,b=v*7,i=(a|0)+(b|0)*15,fu=a%1,fv=b%1,tri=(i*7)%4===0&&fu+fv>1,st=Math.min(fu,fv,1-fu,1-fv),bd=Math.min(u*1.6,(1-u)*1.6,v,1-v);let c=tri?A[i+140]:A[i%140];if(bd<.022)c=hex('#5a3328');else if(i===38||i===67){const e=Math.max(Math.abs(fu-.5),Math.abs(fv-.5));if(e<.36)c=hex('#4b5a72');if(Math.abs(e-.36)<.06)c=hex('#a08e68')}return c.map(k=>k*(st<.07?.55:1)*(.95+.3*fbm2(u*9,v*9,3)))}});
  let up=0;for(let i=g.count-113*67;i<g.count;i+=17)up+=g.n[i*3+1];return up}
export function furs(){const g=new Mesh(),{x:bx,w:BW,z0,z1}=BED;
  const lay=(lift,za,zb,hw,drop,sd,amp,round)=>(u,v)=>{const s=(u-.5)*2,a=Math.abs(s),z=lerp(za,zb,v)+.03*noise2(s*2+sd,v*3),flat=.74;let x,y;if(a<flat){const q=s/flat;x=q*hw;y=-.035*q*q*q*q}else{const q=(a-flat)/(1-flat);x=Math.sign(s)*(hw+.075*Math.sin(Math.min(1,q*1.6)*1.57));y=-.035-drop*(1+.16*Math.sin(z*4.3+s*2+sd)+.10*noise2(z*7,s+sd))*Math.pow(q,1.35)}
    const e=smooth(0,round,v)*smooth(1,1-round,v),nest=smooth(.34,.68,Math.hypot(bx+x-BEDDOG.x,z-BEDDOG.z)),puff=amp*lerp(.35,1+1.5*fbm2(x*2.6+sd,z*2.6,3)+.35*Math.sin(z*6+fbm2(x*2,z*2+sd,2)*5),nest);return[bx+x,.555+(lift+puff*(a<flat?1:1-(a-flat)/(1-flat)))*Math.sqrt(e)+y,z]};
  const len=(from,f)=>{for(let i=from;i<g.count;i++)g.m[i]=f(g.p[i*3],g.p[i*3+1],g.p[i*3+2])*25},mix3=(a,b,k)=>a.map((q,i)=>lerp(q,b[i],k));
  const BEAR=hex('#3b342c'),BEAR2=hex('#75695a'),WOLF=hex('#a09b92'),WOLF2=hex('#3a3836'),FOX=hex('#8a7358');
  let n=g.count;g.at().grid(72,70,lay(.125,z0+.03,z1-.56,BW/2+.02,.33,3,.055,.09),{m:0,us:1.95,vs:1.75,flip:true,col:(u,v)=>{const a=u*3+.25*noise2(v*4,1),b=v*2.6+.25*noise2(u*4,7),i=Math.floor(a)+Math.floor(b)*4,fa=a-Math.floor(a),fb=b-Math.floor(b),sp=Math.exp(-(((fa-.5)*4.2)**2)),e=Math.min(fa,1-fa,fb,1-fb),k=.5+.5*fbm2(u*14,v*14,3);const c=[mix3(BEAR2,BEAR,.35+.6*sp),mix3(WOLF,WOLF2,sp*.85),mix3(BEAR2,BEAR,.75),mix3(FOX,BEAR,.25+.6*sp)][((i*5+2)%4+4)%4];return c.map(q=>q*(.62+.6*k)*(e<.035?.55:1))}});
  len(n,()=>.95);
  // turned-back edge, rolled and pale
  n=g.count;g.at().grid(64,26,(u,v)=>{const s=(u-.5)*2,a=v*6.28318,k=Math.sqrt(Math.max(0,1-Math.abs(s)**7)),x=s*(BW/2+.075),dr=-.20*smooth(.80,1,Math.abs(s)),z=z1-.60+.03*noise2(s*3,4);return[bx+x,.555+.165+dr+.03*noise2(s*2.4,9)+Math.sin(a)*.062*k,z+Math.cos(a)*.115*k]},{m:0,us:1.4,vs:.6,flip:false,col:(u,v)=>{const k=.8+.35*fbm2(u*16,v*6,3);return hex('#b9aa8c').map(q=>q*k)}});
  {const m=n+13;const c=new T.Vector3(bx,.72,z1-.60);let out=0;for(let i=n;i<g.count;i+=9){out+=(g.p[i*3+1]-c.y)*g.n[i*3+1]}if(out<0)for(let i=n;i<g.count;i++)for(let d=0;d<3;d++)g.n[i*3+d]*=-1}
  len(n,()=>.62);return g}
