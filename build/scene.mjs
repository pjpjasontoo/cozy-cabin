import * as T from 'three';
import {Mesh,M,hex} from './geo.mjs';
import {rng,fbm2,noise2,ground,pathPoint,WINDOWS,DOOR,FIRE,LAMP,smooth,lerp,clamp,trees} from '../site/layout.js';
const R=rng(11),rr=(a,b)=>a+(b-a)*R();
const WOOD=hex('#c08a50'),WOOD2=hex('#a4703f'),DARK=hex('#75492a'),LOGC=hex('#bd8850');
export function cabin(){const g=new Mesh();
  // ---- log walls
  const rad=.128,sp=.22,rows=12,y0=-.12;
  const cut=(iv,a,b)=>iv.flatMap(([s,e])=>b<=s||a>=e?[[s,e]]:[[s,a],[b,e]].filter(([p,q])=>q-p>.03));
  const wall=(w,half,y,fixed,over)=>{let iv=[[-half-over,half+over]];
    for(const W of WINDOWS)if(W.wall===w&&y>W.y0-.09&&y<W.y1+.09)iv=cut(iv,W.c-W.w/2-.03,W.c+W.w/2+.03);
    if(w==='f'&&y<DOOR.h+.09)iv=cut(iv,-DOOR.w/2-.03,DOOR.w/2+.03);
    for(const [a,b] of iv){if(w==='l'||w==='r')g.log([fixed,y,a],[fixed,y,b],rad,{c:LOGC});else g.log([a,y,fixed],[b,y,fixed],rad,{c:LOGC})}};
  g.at();
  for(let i=0;i<rows;i++){const y=y0+i*sp;wall('l',2.4,y+sp/2,-2.71,.24);wall('r',2.4,y+sp/2,2.71,.24);wall('f',2.7,y,2.41,.24);wall('b',2.7,y,-2.41,.24)}
  // gable ends
  for(let y=y0+rows*sp;y<4.3;y+=sp){const h=(4.40-y)/.78;if(h>.12)for(const z of[2.41,-2.41])g.log([-h,y,z],[h,y,z],rad,{c:LOGC})}
  // chinking behind the logs
  const CH=hex('#8d7a62');
  const slab=(x0,x1,ya,yb,z0,z1)=>{if(x1-x0<.01||yb-ya<.01||z1-z0<.01)return;g.at((x0+x1)/2,(ya+yb)/2,(z0+z1)/2).box(x1-x0,yb-ya,z1-z0,{r:.002,seg:.25,c:CH,m:M.STONE,jit:0})};
  const chink=(w,half,f)=>{const H=2.5,ho=WINDOWS.filter(q=>q.wall===w).map(q=>[q.c-q.w/2,q.c+q.w/2,q.y0,q.y1]);if(w==='f')ho.push([-DOOR.w/2,DOOR.w/2,-.3,DOOR.h]);ho.sort((a,b)=>a[0]-b[0]);
    let s=-half;const put=(a,b,c,d)=>w==='l'||w==='r'?slab(f-.05,f+.05,c,d,a,b):slab(a,b,c,d,f-.05,f+.05);
    for(const [a,b,c,d] of ho){put(s,a,-.3,H);put(a,b,-.3,c);put(a,b,d,H);s=b}put(s,half,-.3,H)};
  chink('l',2.45,-2.71);chink('r',2.45,2.71);chink('f',2.75,2.41);chink('b',2.75,-2.41);
  for(const z of[2.41,-2.41])for(let y=2.4;y<4.3;y+=.12){const h=(4.36-y-.13)/.78;slab(-h,h,y,y+.13,z-.05,z+.05)}
  // ---- floor
  for(let x=-2.62,i=0;x<2.6;x+=.175,i++){let z=-2.32;const cutz=rr(-1.2,1.4);for(const [a,b] of[[z,cutz],[cutz,2.36]])g.at(x+.0875,-.03,(a+b)/2).box(.172,.06,b-a-.003,{r:.004,seg:.085,c:WOOD2,m:M.PLANK,jit:.16,skip:'-y'})}
  g.at(0,-.16,0).box(5.3,.2,4.7,{r:.002,seg:.6,c:[.1,.07,.05],m:M.SMOOTH});
  g.at(0,-.04,2.42).box(DOOR.w,.07,.34,{seg:.1,c:DARK,m:M.PLANK}); // threshold
  // ---- roof boards, rafters, beams
  const pitch=Math.atan(.78),cs=Math.cos(pitch),Lr=2.97/cs;
  for(const s of[-1,1]){for(let d=.0;d<Lr-.05;d+=.19){const m=d+.095,x=s*m*cs,y=4.52-m*Math.sin(pitch);for(const [a,b] of[[-2.85,rr(-1.3,.2)],[0,2.95]].map((q,i,A)=>i?[A[0][1],2.95]:q))g.at(x,y,(a+b)/2,0,0,-s*pitch).box(.187,.04,b-a-.003,{r:.003,seg:.12,c:WOOD,m:M.PLANK,jit:.12})}
    for(let z=-2.05;z<2.3;z+=.82)g.at(s*Lr/2*cs,4.43-Lr/2*Math.sin(pitch),z,0,0,-s*pitch).box(Lr,.12,.075,{seg:.1,c:DARK,m:M.PLANK});
    g.at(s*Lr/2*cs,4.47-Lr/2*Math.sin(pitch),2.97,0,0,-s*pitch).box(Lr+.06,.2,.05,{seg:.12,c:DARK,m:M.PLANK});
    g.at(s*Lr/2*cs,4.47-Lr/2*Math.sin(pitch),-2.87,0,0,-s*pitch).box(Lr+.06,.2,.05,{seg:.2,c:DARK,m:M.PLANK});
    for(const z of[2.41,-2.41])g.at(s*Lr/2*cs-s*.1,4.33-Lr/2*Math.sin(pitch),z,0,0,-s*pitch).box(Lr-.12,.27,.31,{seg:.12,c:DARK,m:M.PLANK});
    // snow blanket
    g.at(s*(Lr/2-.0)*cs+s*.09,4.52-Lr/2*Math.sin(pitch)+.155,.05,0,0,-s*pitch).box(Lr+.16,.25,6.05,{r:.12,seg:.16,c:[.86,.9,.97],m:M.SNOW,wob:.05,jit:0});
    // icicles
    for(let z=-2.7;z<2.95;z+=rr(.07,.24)){const l=rr(.05,.3)*(R()<.3?1.4:1);g.at(s*3.04,2.2,z).lathe([[.013,0],[.009,-l*.45],[.001,-l]],{n:6,c:[.75,.85,1],m:M.METAL})}}
  g.at().log([0,4.42,-2.8],[0,4.42,2.92],.09,{c:DARK});
  g.at().log([0,4.7,-2.95],[0,4.7,3.05],.13,{c:[.86,.9,.97],m:M.SNOW,capc:[.86,.9,.97],jit:0,wob:.2});
  for(const z of[-.85,1.0])g.at().log([-2.7,2.5,z],[2.7,2.5,z],.1,{c:DARK,rs:14,seg:.09});
  // ---- window frames, sills, snow on the sills
  for(const W of WINDOWS){const rot=W.wall==='r'?-Math.PI/2:W.wall==='l'?Math.PI/2:Math.PI,f=W.wall==='r'?2.71:W.wall==='l'?-2.71:2.41;
    const h=W.y1-W.y0,cy=(W.y0+W.y1)/2;const P=(lx,y,lz,w,hh,d,o={})=>{const c=Math.cos(rot),s=Math.sin(rot),ox=lx*c+lz*s,oz=-lx*s+lz*c;
      const cx=W.wall==='f'?W.c:f,cz=W.wall==='f'?f:W.c;g.at(cx+ox,y,cz+oz,0,rot,0).box(w,hh,d,{seg:.09,r:.006,c:WOOD,m:M.PLANK,jit:.05,...o})}; // local +z = into the room
    for(const s of[-1,1])P(s*W.w/2,cy,0,.05,h+.05,.3);
    P(0,W.y1,0,W.w+.05,.05,.3);P(0,W.y0,0,W.w+.05,.05,.3);
    P(0,W.y0-.0,.19,W.w+.26,.04,.17);                                  // inner sill
    for(const s of[-1,1]){P(s*(W.w/2+.055),cy,.15,.1,h+.2,.035);P(s*(W.w/2+.055),cy,-.15,.1,h+.2,.035,{c:DARK})}
    P(0,W.y1+.1,.15,W.w+.24,.2,.04);P(0,W.y1+.1,-.15,W.w+.24,.2,.05,{c:DARK});P(0,W.y0-.11,.15,W.w+.2,.2,.034);P(0,W.y0-.11,-.15,W.w+.2,.2,.034,{c:DARK});
    const nx=W.w>1.4?3:2;for(let i=1;i<nx;i++)P(-W.w/2+W.w*i/nx,cy,0,.03,h,.045);P(0,cy+(W.wall==='r'?.18:0),0,W.w,.03,.045);
    P(0,W.y0+.055,-.17,W.w+.12,.1,.17,{c:[.86,.9,.97],m:M.SNOW,r:.045,wob:.02,jit:0});
    // curtains on the big window and the bed window
    if(W.wall!=='f'){const top=W.y1+.13,bot=W.y0-.16;for(const s of[-1,1]){const w0=.2,cx=s*(W.w/2+.1);const cc=hex('#8f2f28');
        const fn=(u,v)=>{const pin=.62+.38*Math.abs(v-.62)/.62,q=(u-.5)*w0*2*pin+cx+s*.03*(1-pin),fold=.022*Math.sin(u*31+Math.sin(v*3)*.6)*(.7+.3*v)+.245;
          const c=Math.cos(rot),sn=Math.sin(rot),X=q*c+fold*sn,Z=-q*sn+fold*c;return[f+X,lerp(top,bot,v),W.c+Z]};
        const pl=(u,v)=>{const a=((u*4)%1)<.28,b=((v*(top-bot)*7)%1)<.28;const k=(a?.55:1)*(b?.6:1);return a&&b?hex('#d9b98a').map(x=>x*.6):cc.map(x=>x*k)};
        g.at().grid(40,28,fn,{m:M.WEAVE,us:.6,vs:1.4,col:pl});g.grid(40,28,fn,{m:M.WEAVE,us:.6,vs:1.4,col:pl,flip:true})}
      const e=W.w/2+.36;g.log([f+(W.wall==='r'?-1:1)*.245,top+.02,W.c-e],[f+(W.wall==='r'?-1:1)*.245,top+.02,W.c+e],.012,{c:[.09,.07,.06],m:M.METAL,rs:8,capc:[.09,.07,.06]})}}
  // door frame
  for(const s of[-1,1]){g.at(s*(DOOR.w/2+.02),DOOR.h/2,2.41).box(.05,DOOR.h,.3,{c:WOOD,m:M.PLANK});for(const z of[2.26,2.57])g.at(s*(DOOR.w/2+.075),DOOR.h/2+.02,z).box(.11,DOOR.h+.12,.04,{c:z<2.4?WOOD:DARK,m:M.PLANK})}
  g.at(0,DOOR.h+.02,2.41).box(DOOR.w+.08,.05,.3,{c:WOOD,m:M.PLANK});for(const z of[2.26,2.57])g.at(0,DOOR.h+.09,z).box(DOOR.w+.3,.13,.045,{c:z<2.4?WOOD:DARK,m:M.PLANK});
  // porch step
  for(let i=0;i<6;i++)g.at(0,-.12,2.66+i*.16).box(1.9,.06,.152,{seg:.1,c:DARK,m:M.PLANK,jit:.1});
  g.at(0,-.25,3.05).box(1.8,.2,.85,{seg:.3,c:DARK,m:M.PLANK});
  g.at(.72,-.05,3.25,0,.3).box(.6,.07,.5,{r:.034,seg:.05,c:[.86,.9,.97],m:M.SNOW,wob:.03,jit:0});g.at(-.78,-.05,3.0).box(.4,.08,.8,{r:.039,seg:.05,c:[.86,.9,.97],m:M.SNOW,wob:.03,jit:0});
  g.at(.0,-.083,3.0).box(.78,.022,.46,{r:.01,seg:.06,c:hex('#5e4a35'),m:M.SHAG,us:2}); // mat
  // wreath above the inside of nothing, a sprig on the outside wall instead
  // ---- fireplace
  const fx=FIRE.x,ow=.43,oy0=.16,oy1=.86,zf=-1.62,MORT=hex('#4a4038');
  const core=(x0,x1,ya,yb,z0,z1,c=MORT)=>g.at((x0+x1)/2,(ya+yb)/2,(z0+z1)/2).box(x1-x0,yb-ya,z1-z0,{r:.003,seg:.09,c,m:M.STONE,jit:0});
  core(fx-.9,fx-ow,0,1.32,-2.3,zf);core(fx+ow,fx+.9,0,1.32,-2.3,zf);core(fx-ow,fx+ow,oy1,1.32,-2.3,zf);
  const SOOT=hex('#2b211b');core(fx-ow,fx+ow,oy0,oy1,-2.3,-2.18,SOOT);core(fx-ow,fx+ow,.0,oy0,-2.3,zf,SOOT);
  for(let r=0;r<8;r++)for(let k=-2;k<=2;k++)g.at(fx+k*.17+(r%2?.085:0),oy0+.045+r*.088,-2.172).box(.16,.078,.03,{r:.008,seg:.05,c:hex('#5b3a2c'),m:M.STONE,jit:.25,us:2});
  core(fx-.52,fx+.52,1.32,4.9,-2.3,-1.74);
  const stones=(x0,x1,ya,yb,z,face,ry,back)=>{let y=ya;while(y<yb-.03){let h=Math.min(rr(.11,.21),yb-y);if(yb-y-h<.07)h=yb-y;let x=x0;while(x<x1-.02){let w=Math.min(rr(.13,.34),x1-x);if(x1-x-w<.09)w=x1-x;
      const cx=x+w/2,cy=y+h/2;const hole=face==='f'&&cx>fx-ow&&cx<fx+ow&&cy<oy1+.02;
      if(!hole){const c=[hex('#8d8276'),hex('#7b7470'),hex('#9a8871'),hex('#6d655f'),hex('#a2937c')][R()*5|0];
        g.at(ry?z:cx,cy,ry?cx:z,0,ry||0,rr(-.03,.03)).box(w-.018,h-.018,.1+rr(0,.04),{r:.036,seg:.1,c,m:M.STONE,wob:.02,jit:.12,us:1.3,skip:back||'-z'})}
      x+=w}y+=h}};
  stones(fx-.92,fx-ow,.16,1.3,zf,'l');stones(fx+ow,fx+.92,.16,1.3,zf,'l');stones(fx-ow,fx+ow,oy1+.02,1.3,zf,'l');
  stones(fx-.54,fx+.54,1.44,4.0,-1.74,'l');
  stones(-2.28,zf,0,1.3,fx-.9,'s',Math.PI/2,'+z');stones(-2.28,zf,0,1.3,fx+.9,'s',Math.PI/2);
  stones(-2.28,-1.76,1.44,3.95,fx-.52,'s',Math.PI/2,'+z');stones(-2.28,-1.76,1.44,3.95,fx+.52,'s',Math.PI/2);
  // chimney outside
  for(const [z,bk] of[[-1.72,'-z'],[-2.32,'+z']])stones(fx-.54,fx+.54,4.0,5.25,z,'l',0,bk);for(const x of[fx-.5,fx+.5])stones(-2.3,-1.74,3.9,5.25,x,'s',Math.PI/2,x<fx?'+z':'-z');
  core(fx-.5,fx+.5,4.9,5.22,-2.3,-1.74);g.at(fx,5.3,-2.02).box(1.22,.1,.8,{r:.02,c:hex('#7b7470'),m:M.STONE,wob:.01});g.at(fx,5.4,-2.02).box(1.16,.17,.76,{r:.08,seg:.08,c:[.86,.9,.97],m:M.SNOW,wob:.03});g.at(fx,5.46,-2.02).box(.4,.2,.36,{r:.03,c:hex('#3a332e'),m:M.STONE});
  // hearth
  for(let i=0;i<5;i++)for(let j=0;j<2;j++)g.at(fx-.88+i*.44,.08,-1.45+j*.23).box(.43,.16,.222,{r:.022,seg:.05,c:hex('#83786c'),m:M.STONE,wob:.008,jit:.14,us:1.3});
  // mantel
  g.at(fx,1.38,-1.62).box(2.06,.13,.36,{r:.02,seg:.05,c:hex('#6d4322'),m:M.PLANK,wob:.008});
  for(const s of[-1,1])g.at(fx+s*.74,1.26,-1.55).box(.11,.14,.2,{r:.02,c:DARK,m:M.PLANK});
  // grate and burning logs
  for(let i=0;i<6;i++)g.at().log([fx-.25+i*.1,.225,-2.12],[fx-.25+i*.1,.225,-1.72],.009,{c:[.03,.03,.03],m:M.METAL,rs:6});
  for(const z of[-2.05,-1.76]){g.at().log([fx-.3,.21,z],[fx+.3,.21,z],.01,{c:[.03,.03,.03],m:M.METAL,rs:6});for(const s of[-1,1])g.log([fx+s*.28,.16,z],[fx+s*.28,.24,z],.012,{c:[.03,.03,.03],m:M.METAL,rs:6})}
  g.at(fx,.17,-1.93).ball(.34,.05,.2,{c:[.09,.07,.06],m:M.EMBER,sub:16,us:3,vs:3});
  const FL=[[[-.29,.285,-2.0],[.3,.29,-1.97],.062],[[-.28,.28,-1.83],[.26,.275,-1.86],.055],[[-.2,.36,-2.04],[.24,.385,-1.84],.052],[[.2,.375,-2.03],[-.17,.43,-1.88],.045]];
  for(const [a,b,r] of FL)g.at().log([a[0]+fx,a[1],a[2]],[b[0]+fx,b[1],b[2]],r,{c:hex('#2e1d13'),m:M.EMBER,seg:.03,rs:14,capc:hex('#5d3a20'),wob:.12});
  // things on the mantel: candles, clock, pine garland
  for(const [x,h] of[[-.86,.17],[-.76,.12],[-.8,.075],[.92,.14],[.83,.09]]){g.at(fx+x,1.445,-1.62+(h<.1?.07:0)).lathe([[.001,h],[.018,h+.002],[.021,h-.006],[.021,0]],{n:14,sub:2,c:hex('#e9dcc0'),m:M.SMOOTH});g.lathe([[.001,.008],[.036,.008],[.038,.0]],{n:14,c:hex('#8a6a35'),m:M.METAL})}
  g.at(fx-.02,1.56,-1.68);g.box(.2,.2,.08,{r:.03,c:DARK,m:M.PLANK});g.at(fx-.02,1.57,-1.636,Math.PI/2).lathe([[.001,.006],[.07,.006],[.078,.012],[.082,0]],{n:24,c:hex('#e8dcc4'),m:M.SMOOTH});
  g.at(fx-.02,1.59,-1.624).box(.006,.05,.004,{r:.001,c:[.02,.02,.02],m:7});g.at(fx+.0,1.57,-1.624,0,0,1.9).box(.005,.055,.004,{r:.001,c:[.02,.02,.02],m:7});
  const NEED=hex('#2f4a26');for(let i=0;i<150;i++){const t=i/149,x=fx+lerp(-1.0,1.0,t),y=1.335-.11*Math.abs(Math.sin(t*Math.PI*3))+rr(-.02,.02);g.at(x,y,-1.425+rr(-.015,.02),rr(-1,1),rr(-3,3),rr(-1.3,1.3)).lathe([[.024,0],[.014,.05],[.001,.11]],{n:5,c:NEED.map(q=>q*rr(.6,1.4)),m:M.SHAG,us:.2,vs:.3})}
  for(let i=0;i<14;i++){const t=(i+.5)/14;g.at(fx+lerp(-.98,.98,t),1.33-.11*Math.abs(Math.sin(t*Math.PI*3)),-1.385).ball(.015,.015,.015,{sub:7,c:hex('#a3201c'),m:M.METAL})}
  // small landscape picture above the mantel
  g.at(fx,2.02,-1.665).box(.66,.48,.035,{r:.01,c:DARK,m:M.PLANK});g.at(fx,2.02,-1.644).grid(44,32,(u,v)=>[(u-.5)*.56,(v-.5)*.38,0],{m:M.WEAVE,us:1,vs:.7,col:(u,v)=>{const ridge=.52+.16*fbm2(u*4,1,3)+.12*Math.exp(-((u-.62)**2)*30),hill=.3+.08*Math.sin(u*5+1),d=Math.hypot((u-.25)*1.45,v-.78);if(d<.07)return hex('#f2e3b4');return v<hill?hex('#d5d9dd').map(q=>q*(.6+v)):v<ridge?hex('#54688a'):hex('#c98a5a').map((q,i)=>lerp(q,hex('#33466b')[i],smooth(.5,1,v)))}});
  // fire tools
  for(let i=0;i<3;i++)g.at().log([1.2+i*.045,.17,-1.28],[1.22+i*.04,.86,-1.5],.007,{c:[.05,.045,.04],m:M.METAL,rs:7});
  // ---- firewood rack in the back-left corner
  for(const x of[-2.45,-1.38]){g.at(x,.45,-2.0).box(.05,.9,.4,{c:DARK,m:M.PLANK})}g.at(-1.915,.06,-2.0).box(1.05,.05,.38,{c:DARK,m:M.PLANK});
  for(let r=0;r<6;r++)for(let i=0;i<8-(r%2);i++){if(r===5&&R()<.4)continue;const x=-2.36+i*.126+(r%2?.063:0),q=.058+rr(-.006,.004);g.at().log([x,.146+r*.11,-2.17+rr(0,.03)],[x,.146+r*.11,-1.82+rr(-.02,.03)],q,{c:hex('#5f4430'),jit:.25,seg:.12,rs:10,capc:hex('#c0935e')})}
  // shelf above with crockery
  g.at(-1.9,1.48,-2.14).box(1.2,.04,.26,{c:WOOD,m:M.PLANK});g.at(-1.9,1.9,-2.14).box(1.2,.04,.24,{c:WOOD,m:M.PLANK});for(const x of[-2.35,-1.45])g.at(x,1.68,-2.2).box(.035,.5,.13,{c:DARK,m:M.PLANK});
  const jar=(x,y,z,r,h,c,m=7)=>g.at(x,y,z).lathe([[.001,0],[r*.8,0],[r,h*.12],[r,h*.75],[r*.7,h*.9],[r*.72,h],[r*.6,h],[.001,h*.97]],{n:16,sub:2,c,m});
  const JC=['#b9b2a0','#7c8f8a','#a5563b','#d2c19a','#4d5f73','#8a7a4c'].map(hex);for(let i=0;i<7;i++)jar(-2.38+i*.155,1.5,-2.15,rr(.04,.058),rr(.09,.2),JC[i%6]);for(let i=0;i<5;i++)jar(-2.33+i*.2,1.92,-2.15,rr(.045,.065),rr(.1,.2),JC[(i+3)%6]);
  // basket with wool
  g.at(-1.33,0,-1.5).lathe([[.001,.01],[.15,.01],[.19,.12],[.2,.24],[.212,.25],[.2,.26],[.185,.25],[.17,.12],[.14,.05],[.001,.05]],{n:26,sub:2,c:hex('#a9824d'),m:M.KNIT,us:3,vs:5});
  for(const [x,z,r,c] of[[-1.4,-1.53,.085,'#c9b48c'],[-1.26,-1.55,.08,'#93402f'],[-1.33,-1.42,.078,'#5c7480']])g.at(x,.23,z,.4,.8).ball(r,r,r,{sub:14,c:hex(c),m:M.KNIT,us:3,vs:3});
  // ---- bed, head against the front wall
  const bx=-1.89,BW=1.32,z0=.12,z1=2.24;
  for(const [x,z,h] of[[bx-BW/2,z1-.02,1.12],[bx+BW/2,z1-.02,1.12],[bx-BW/2,z0,.72],[bx+BW/2,z0,.72]])g.at().log([x,0,z],[x,h,z],.05,{c:WOOD,rs:14,seg:.08});
  for(const y of[.5,.78,1.0])g.at().log([bx-BW/2,y,z1-.02],[bx+BW/2,y,z1-.02],.034,{c:WOOD,seg:.08});g.at().log([bx-BW/2,.58,z0],[bx+BW/2,.58,z0],.036,{c:WOOD,seg:.08});
  for(const s of[-1,1])g.at(bx+s*BW/2,.27,(z0+z1)/2).box(.05,.18,z1-z0-.06,{c:WOOD,m:M.PLANK});
  g.at(bx,.41,(z0+z1)/2).box(BW-.06,.24,z1-z0-.1,{r:.07,seg:.09,c:hex('#cfc4b0'),m:M.WEAVE});
  // duvet
  const duv=(lift,z00,z11,hw,drop,sd,amp)=>(u,v)=>{const s=(u-.5)*2,z=lerp(z00,z11,v),a=Math.abs(s);const flat=.8;let x,y;if(a<flat){x=s/flat*hw;y=0}else{const q=(a-flat)/(1-flat);x=Math.sign(s)*(hw+.045*Math.sin(Math.min(1,q*2)*1.57));y=-drop*Math.pow(q,1.25)}
    const puff=amp*(fbm2(x*3.1+sd,z*3.1,3)*1.3+.5*Math.sin(z*9+fbm2(x*2,z*2+sd,2)*4)*.35)+.035*(1-(x/hw)**2);const end=smooth(0,.05,v)*smooth(1,.95,v);
    x+=Math.sign(s)*(a>flat?amp*.8*fbm2(z*5+sd,2,2):0);return[bx+x,.545+lift*end+puff*end+y,z]};
  const D=duv(.075,.2,1.62,.665,.27,3,.05);g.at().grid(52,60,D,{c:hex('#c7b493'),m:M.WEAVE,us:1.6,vs:1.5,flip:true,col:(u,v)=>v>.86?hex('#e2d9c6'):hex('#8c3a30').map(q=>q*(((u*9)%1<.22?.62:1)*((v*10)%1<.22?.62:1)))});
  // chunky throw over the foot of the bed
  const D2=duv(.115,.24,.82,.685,.31,3,.05);g.at().grid(52,34,D2,{c:hex('#cdbfa6'),m:M.KNIT,us:3.6,vs:1.4,flip:true});
  for(const [x,z,ry,c,s] of[[bx-.31,1.93,.05,'#e6dcc9',1],[bx+.31,1.93,-.07,'#e6dcc9',1],[bx+.04,1.72,.12,'#5c6f5a',.72]])g.at(x,.62,z,-.32,ry).grid(26,26,(u,v)=>{const a=(u-.5)*2,b=(v-.5)*2,k=Math.pow(Math.max(0,(1-a**4)*(1-b**4)),.5);return[a*.29*s*(1-.08*b*b),k*.095+.012*fbm2(a*3+x,b*3,2)*k,b*.2*s*(1-.08*a*a)]},{c:hex(c),m:s<1?M.KNIT:M.WEAVE,us:1.5,vs:1,flip:true}).grid(14,14,(u,v)=>{const a=(u-.5)*2,b=(v-.5)*2,k=Math.pow(Math.max(0,(1-a**4)*(1-b**4)),.5);return[a*.29*s*(1-.08*b*b),-k*.05,b*.2*s*(1-.08*a*a)]},{c:hex(c),m:M.WEAVE});
  // ---- nightstand, lamp, mug, book
  g.at(LAMP.x,.5,1.98).box(.46,.035,.42,{r:.01,c:WOOD,m:M.PLANK,seg:.04});g.at(LAMP.x,.4,1.98).box(.4,.15,.36,{c:WOOD2,m:M.PLANK});g.at(LAMP.x,.4,1.792).box(.34,.11,.015,{c:WOOD,m:M.PLANK});g.at(LAMP.x,.4,1.775).ball(.014,.014,.014,{sub:8,c:hex('#8a6a35'),m:M.METAL});
  for(const a of[-1,1])for(const b of[-1,1])g.at(LAMP.x+a*.17,.17,1.98+b*.15).box(.035,.34,.035,{c:WOOD2,m:M.PLANK});g.at(LAMP.x,.14,1.98).box(.36,.025,.32,{c:WOOD2,m:M.PLANK});
  const lx=LAMP.x,lz=LAMP.z;g.at(lx,.518,lz).lathe([[.001,.0],[.07,0],[.075,.012],[.055,.03],[.075,.09],[.085,.14],[.065,.2],[.025,.245],[.014,.26],[.012,.33],[.001,.33]],{n:24,sub:3,c:hex('#4f6a66'),m:M.METAL});
  g.occFrom=g.i.length;const sh=[[.15,.29],[.095,.5]];g.at(lx,.518,lz).lathe(sh,{n:32,sub:8,c:hex('#f3d9ae'),m:M.SHADE,us:1,vs:4});g.lathe(sh,{n:32,sub:8,c:hex('#f3d9ae'),m:M.SHADE,us:1,vs:4,inner:true});g.occTo=g.i.length;
  g.at(-1.02,.518,1.85).lathe([[.001,.008],[.03,.0],[.036,.01],[.038,.085],[.034,.088],[.033,.02],[.001,.02]],{n:18,sub:2,c:hex('#b9b2a0'),m:M.SMOOTH});
  g.at(-.735,.53,1.86,0,.4).box(.12,.024,.17,{r:.003,c:hex('#39506b'),m:M.WEAVE});g.at(-.735,.552,1.862,0,.25).box(.11,.02,.155,{r:.003,c:hex('#8b3b2e'),m:M.WEAVE});
  // ---- armchair, angled to the fire
  {const cx=1.7,cz=.8,yaw=Math.PI+.62,cc=hex('#5e6e58'),P=(x,y,z,rx=0,rz=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return g.at(cx+x*c+z*s,y,cz-x*s+z*c,rx,yaw,rz)};const o={c:cc,m:M.WEAVE,seg:.05,jit:.03,us:1.4};
    P(0,.27,0).box(.74,.2,.74,{...o,r:.05});P(0,.42,.03).box(.54,.15,.62,{...o,r:.065,wob:.012});P(0,.72,-.3,-.2).box(.72,.74,.2,{...o,r:.09,wob:.012});P(0,.66,-.2,-.2).box(.52,.46,.14,{...o,r:.065,wob:.014});
    for(const s of[-1,1]){P(s*.35,.45,.02).box(.15,.38,.7,{...o,r:.07,wob:.01});for(const z of[-.3,.3])P(s*.3,.085,z).box(.05,.17,.05,{c:DARK,m:M.PLANK})}
    // sheepskin over the back and seat
    const Q=[[0,1.11,-.44],[0,1.115,-.33],[0,.85,-.185],[0,.56,-.1],[0,.535,.1],[0,.525,.34],[0,.43,.375]];const cv=new T.CatmullRomCurve3(Q.map(q=>new T.Vector3(...q)));
    P(0,0,0);g.grid(24,46,(u,v)=>{const p=cv.getPoint(v),a=(u-.5)*2,w=.23+.03*Math.sin(v*11)+.02*noise2(v*9,u*2),k=Math.sqrt(Math.max(0,1-a**4));return[a*w,p.y+.022*k+.008*fbm2(u*9,v*20,2),p.z+(v<.55?.03:.0)*k]},{c:hex('#ddd3c1'),m:M.SHAG,us:1.2,vs:2.6,flip:false,});g.grid(24,46,(u,v)=>{const p=cv.getPoint(v),a=(u-.5)*2,w=.23+.03*Math.sin(v*11)+.02*noise2(v*9,u*2),k=Math.sqrt(Math.max(0,1-a**4));return[a*w,p.y+.022*k+.008*fbm2(u*9,v*20,2),p.z+(v<.55?.03:.0)*k]},{c:hex('#ddd3c1'),m:M.SHAG,us:1.2,vs:2.6,flip:true})}
  // ---- bookcase along the right wall
  {const X=2.41,za=.4,zb=2.2,H=1.02;for(const z of[za,(za+zb)/2,zb])g.at(X,H/2,z).box(.3,H,.035,{c:WOOD2,m:M.PLANK});for(const y of[.05,.38,.7,H])g.at(X,y,(za+zb)/2).box(.32,.035,zb-za+.03,{c:WOOD2,m:M.PLANK,seg:.07});g.at(2.55,H/2,(za+zb)/2).box(.02,H,zb-za,{c:DARK,m:M.PLANK});
    const BC=['#6e2a24','#2f4256','#7a5a2c','#3f4f39','#8c7a5c','#4c2f3e','#a4643a','#27303a','#b5a27c'].map(hex);
    for(const y of[.068,.398,.718])for(const [a,b] of[[za+.03,(za+zb)/2-.03],[(za+zb)/2+.03,zb-.03]]){let z=a;const stop=b-rr(0,.32);while(z<stop){const w=rr(.018,.05),h=rr(.17,.265);if(z+w>b)break;const lean=R()<.06?.12:0;g.at(X-.02+rr(-.012,.012),y+h/2,z+w/2,lean).box(rr(.13,.18),h,w-.002,{r:.004,seg:.09,c:BC[R()*9|0],m:M.WEAVE,jit:.2});z+=w}}
    // lantern, plant, stacked books on top
    g.at(2.4,1.04,.62).lathe([[.001,.0],[.06,0],[.06,.02],[.05,.03]],{n:12,c:[.05,.045,.04],m:M.METAL});
    jar(2.4,1.037,1.95,.085,.15,hex('#a5563b'));for(let i=0;i<46;i++){const a=rr(0,6.28),t=rr(.15,1.0),L=rr(.14,.3);g.at(2.4,1.16,1.95,0,a,-t).grid(6,2,(u,v)=>[(v-.5)*.05*Math.sin(Math.min(1,u*1.05)*3.1)*1.0,u*L,-.0-.08*u*u],{c:NEED.map(q=>q*rr(.8,1.8)),m:7}).grid(6,2,(u,v)=>[(v-.5)*.05*Math.sin(Math.min(1,u*1.05)*3.1),u*L,-.08*u*u],{c:NEED.map(q=>q*rr(.8,1.8)),m:7,flip:true})}
    for(let i=0;i<3;i++)g.at(2.4,1.052+i*.032,1.2,0,rr(-.3,.3)).box(.16,.03,.23,{r:.004,c:BC[(i*4+1)%9],m:M.WEAVE});
    g.at(2.4,1.037,.62);g.lathe([[.001,.13],[.02,.132],[.022,.125],[.022,.02]],{n:12,sub:2,c:hex('#e9dcc0'),m:7});}
  // rug: an oval braided rug under a shaggy centre
  g.at(.05,.004,-.42).grid(30,90,(u,v)=>{const a=v*6.28318,k=u,e=Math.sqrt(Math.max(0,1-u**10));return[Math.cos(a)*1.12*k,.022*e+.003*Math.sin(u*62)*e,Math.sin(a)*.78*k]},{m:M.SHAG,us:2,vs:9,flip:true,col:(u)=>{const i=(u*9.99)|0;return hex(['#cbbda0','#cbbda0','#8c3a30','#cbbda0','#4d5f5c','#cbbda0','#8c3a30','#b99a62','#cbbda0','#6d2c26'][i])}});
  // hooks by the door with a scarf and a hat
  g.at(.80,1.72,2.245).box(.42,.08,.03,{c:DARK,m:M.PLANK});for(let i=0;i<3;i++)g.at().log([.66+i*.14,1.71,2.24],[.66+i*.14,1.735,2.16],.01,{c:WOOD,rs:8,m:M.PLANK});
  for(const s of[0,1])g.at().grid(8,40,(u,v)=>[.62+u*.09+.012*Math.sin(v*7+s*2),1.735-v*(.72-s*.17),2.2-s*.035+.01*Math.sin(u*9+v*5)-.02*Math.sin(Math.min(1,v*6)*1.57)],{m:M.KNIT,us:.5,vs:3.6,col:(u,v)=>hex(((v*9)%1)<.35?'#d8c8a4':'#9a3a2c'),flip:true});
  g.at(.94,1.66,2.17,.25).lathe([[.001,.14],[.045,.13],[.085,.085],[.1,.02],[.105,-.03],[.09,-.035]],{n:22,sub:3,c:hex('#46606b'),m:M.KNIT,us:1.4,vs:3});g.at(.94,1.81,2.135).ball(.034,.034,.034,{sub:9,c:hex('#ddd3c1'),m:M.SHAG});
  // ---- outside: woodpile against the left wall, drifted snow
  for(let r=0;r<5;r++)for(let i=0;i<11-r%2;i++){const z=-1.9+i*.165+(r%2?.08:0);g.at().log([-3.38,-.08+r*.145,z],[-2.92,-.08+r*.145,z],.076,{c:hex('#5f4430'),jit:.25,seg:.2,rs:9,capc:hex('#b98d5c')})}
  g.at(-3.14,.65,-1.08).box(.56,.15,1.95,{r:.07,seg:.08,c:[.86,.9,.97],m:M.SNOW,wob:.04,jit:0});
  // fence along the walk
  let prev=null;for(let i=0;i<7;i++){const t=.16+i*.115,[x,z]=pathPoint(t),[x2,z2]=pathPoint(t+.01),L=Math.hypot(x2-x,z2-z),nx=(z2-z)/L,nz=-(x2-x)/L,px=x+nx*1.5,pz=z+nz*1.5,y=ground(px,pz);
    g.at().log([px,y-.2,pz],[px+rr(-.03,.03),y+.72,pz],.055,{c:hex('#5f4430'),rs:9});g.at(px,y+.75,pz).ball(.085,.055,.085,{sub:8,c:[.86,.9,.97],m:M.SNOW});
    if(prev)for(const h of[.3,.58]){const a=[prev[0],prev[1]+h,prev[2]],b=[px,y+h,pz];g.at().log(a,b,.034,{c:hex('#5f4430'),rs:8,seg:.25});g.log([a[0],a[1]+.035,a[2]],[b[0],b[1]+.035,b[2]],.028,{c:[.86,.9,.97],m:M.SNOW,capc:[.86,.9,.97],rs:7,seg:.25,wob:.3})}prev=[px,y,pz]}
  return g}

// The door is separate because it swings. Modelled shut, in place.
export function door(){const g=new Mesh(),w=DOOR.w-.012,h=DOOR.h-.02;const C=hex('#7d3527');
  for(let i=0;i<5;i++)g.at(-w/2+w*(i+.5)/5,h/2+.01,DOOR.z).box(w/5-.003,h,.045,{r:.006,seg:.08,c:C,m:M.PLANK,jit:.1});
  for(const z of[-.032,.032]){for(const y of[.32,1.72])g.at(0,y,DOOR.z+z).box(w-.06,.12,.022,{c:C.map(x=>x*.8),m:M.PLANK,seg:.08});g.at(0,1.02,DOOR.z+z,0,0,1.02).box(1.42,.11,.02,{c:C.map(x=>x*.8),m:M.PLANK,seg:.08});
    g.at(-w/2+.09,1.02,DOOR.z+z*1.3).box(.045,.2,.012,{r:.004,c:[.05,.045,.04],m:M.METAL});g.at(-w/2+.09,1.06,DOOR.z+z*2.3).ball(.026,.026,.026,{c:hex('#8a6a35'),m:M.METAL,sub:10})}
  for(let i=0;i<70;i++){const a=i/70*6.283,r=.15+rr(-.03,.03);g.at(Math.cos(a)*r,1.58+Math.sin(a)*r,DOOR.z+.06+rr(0,.025),rr(-.8,.8),0,a+1.57+rr(-1,1)).lathe([[.022,0],[.013,.05],[.001,.1]],{n:5,c:hex('#2f4a26').map(q=>q*rr(.6,1.5)),m:M.SHAG,us:.2,vs:.3})}
  for(const a of[1.3,1.57,1.85,4,5.4])g.at(Math.cos(a)*.15,1.58+Math.sin(a)*.15,DOOR.z+.1).ball(.017,.017,.017,{sub:7,c:hex('#a3201c'),m:M.METAL});
  return g}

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
