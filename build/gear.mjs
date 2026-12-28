// What you wear in from the cold: on your hands and body first, then hung by the door.
import fs from 'node:fs';import {cone,smin,mesh} from './sdf.mjs';import {hex} from './geo.mjs';import {fbm2,smooth} from '../site/layout.js';
const C={canvas:hex('#55523a'),canvas2:hex('#3f3d2c'),fur:hex('#8d7657'),red:hex('#7d2c24'),leather:hex('#5c3b24'),sole:hex('#1d1b19'),felt:hex('#8f8a7c'),pants:hex('#3a3a34'),skin:hex('#b98a6a'),plaid:hex('#7a2a22'),black:hex('#1c1a1a'),brown:hex('#4a3526')};
const K={knit:4,weave:5,shag:6,smooth:7};const box=(p,c,h,r)=>{const q=p.map((v,i)=>Math.abs(v-c[i])-h[i]+r);return Math.hypot(...q.map(v=>Math.max(v,0)))+Math.min(0,Math.max(...q))-r};
const ell=(p,c,r)=>{const k=Math.hypot(...p.map((v,i)=>(v-c[i])/r[i]));return(k-1)*Math.min(...r)};
const ring=(p,c,R,r,tilt=0)=>{const x=p[0]-c[0],y0=p[1]-c[1],z0=p[2]-c[2],y=y0*Math.cos(tilt)-z0*Math.sin(tilt),z=y0*Math.sin(tilt)+z0*Math.cos(tilt);return Math.hypot(Math.hypot(x,y)-R,z)-r};
const flat=(p,c,R,r)=>Math.hypot(Math.hypot((p[0]-c[0]),(p[2]-c[2])*1.15)-R,p[1]-c[1])-r;
// each part: distance, colour, surface
const make=(parts,lo,hi,h,blend=.012)=>{const f=p=>{let d=9;for(const q of parts)d=smin(d,q[0](p),blend);return d};const m=mesh(f,lo,hi,h);const col=[];for(const p of m.P){let b=9,w=parts[0];for(const q of parts){const d=q[0](p);if(d<b){b=d;w=q}}let c=typeof w[1]==='function'?w[1](p):w[1];const n=.86+.3*fbm2(p[0]*22+p[2]*13,p[1]*20-p[2]*9,3);col.push(...c.map(x=>Math.min(.95,x*n)),w[2])}return{p:m.P.flat(),n:m.Nn.flat(),c:col,i:m.I}};
const zip=c=>p=>Math.abs(p[0])<.007?C.black:(Math.abs(p[1]-c)<.007&&Math.abs(p[0])>.05?C.canvas2:C.canvas);
const G={};
G.parka=make([[p=>smin(cone(p,[-.15,-.17,-.075],[.15,-.17,-.075],.062,.062),box(p,[0,-.52,-.075],[.20+.03*smooth(-.3,-.85,p[1]),.37,.058],.05)+.006*Math.sin(p[0]*38+p[1]*5)*smooth(-.2,-.6,p[1]),.06),zip(-.60),K.weave],
 [p=>Math.min(...[1,-1].map(s=>smin(cone(p,[s*.19,-.19,-.075],[s*.255,-.44,-.085],.06,.052),cone(p,[s*.255,-.44,-.085],[s*.262,-.70,-.10],.052,.045),.02))),C.canvas,K.weave],[p=>Math.min(...[1,-1].map(s=>flat(p,[s*.262,-.715,-.10],.036,.017))),C.fur,K.shag],
 [p=>ell(p,[0,-.085,-.085],[.105,.115,.075]),C.canvas,K.weave],[p=>ring(p,[0,-.095,-.135],.088,.026,-.25)-.006*fbm2(p[0]*60,p[1]*60,2),C.fur,K.shag]],[-.34,-.96,-.22],[.34,.06,.01],.015);
G.hat=make([[p=>ell(p,[0,-.03,-.10],[.095,.085,.10]),C.brown,K.weave],[p=>flat(p,[0,-.055,-.10],.088,.028)-.006*fbm2(p[0]*70,p[2]*70,2),C.fur,K.shag],[p=>Math.min(...[1,-1].map(s=>box(p,[s*.093,-.125,-.10],[.014,.065,.045],.013))),C.fur,K.shag]],[-.14,-.21,-.23],[.14,.08,.03],.0095);
const mitt=p=>{let d=cone(p,[0,-.012,.03],[0,0,-.03],.037,.037);d=smin(d,Math.hypot(p[0],(p[1]+.004)/1.1,(p[2]+.018)/1.3)-.041,.03);return smin(d,smin(cone(p,[-.018,.026,.015],[-.022,.047,-.03],.016,.0145),d+1,.01),.014)};
G.glove=make([[p=>{const q=[p[0],-(p[2]+.045)*1.35,(p[1]+.12)];return mitt([q[0],q[1],q[2]])*.9},C.red,K.knit],[p=>cone(p,[0,-.02,-.045],[0,-.07,-.045],.03,.034),hex('#a5977c'),K.knit]],[-.08,-.26,-.12],[.08,.03,.02],.008);
const boot=(p,s,y0=0)=>{const x=p[0]-s,y=p[1]-y0,z=p[2];return{sole:box([x,y,z],[0,.014,-.03],[.047,.014,.142],.014),foot:smin(cone([x,y*1.12,z],[0,.062,-.115],[0,.07,.03],.046,.05),cone([x,y,z],[0,.10,.055],[0,.245,.06],.052,.056),.05),rim:Math.hypot(Math.hypot(x,z-.06)-.05,y-.262)-.014}};
const lace=p=>Math.abs(((p[1]*34)%1+1)%1-.5)<.16&&p[2]<.03&&p[1]>.10?C.felt:C.leather;
G.boot=make([[p=>boot(p,0).foot,lace,K.smooth],[p=>boot(p,0).sole,C.sole,K.smooth],[p=>boot(p,0).rim,C.felt,K.shag]],[-.09,-.02,-.20],[.09,.30,.15],.0095);
const plaid2=p=>{const b=((p[1]*15)%1+1)%1<.42,a=((p[0]*15+.21)%1+1)%1<.42,br=Math.abs(Math.abs(p[0])-.085)<.016;return br?C.brown:Math.abs(p[0])<.006?C.black:C.plaid.map(x=>x*(a&&b?.12:a||b?.45:1))};
G.coat=make([[p=>smin(ell(p,[0,1.17,.10],[.205,.24,.15]),box(p,[0,.90,.09],[.205,.24,.13],.11),.08),zip(.90),K.weave],[p=>flat(p,[0,1.385,.085],.105,.036)-.008*fbm2(p[0]*50,p[2]*50,2),C.fur,K.shag]],[-.27,.60,-.17],[.27,1.44,.30],.017,.01);
G.shirt=make([[p=>smin(ell(p,[0,1.17,.10],[.180,.215,.122]),box(p,[0,.98,.09],[.165,.17,.105],.09),.08),plaid2,K.weave],[p=>flat(p,[0,1.365,.09],.072,.018),C.plaid,K.weave],[p=>box(p,[0,.80,.09],[.168,.085,.108],.07),C.pants,K.weave],[p=>box(p,[0,.875,.09],[.170,.016,.110],.014),C.leather,K.smooth]],[-.23,.66,-.10],[.23,1.42,.27],.0115,.006);
// your whole body in one piece, for bed: shirt, shoulders, trousers and socks. Standing, facing -z; the page bends it.
const two=f=>p=>f([Math.abs(p[0]),p[1],p[2]]);
G.sleeper=make([[two(p=>smin(smin(ell(p,[0,1.17,.10],[.180,.215,.122]),box(p,[0,.98,.09],[.165,.17,.105],.09),.08),cone(p,[.06,1.325,.09],[.165,1.318,.085],.072,.070),.06)),C.plaid,K.weave],[p=>flat(p,[0,1.375,.09],.072,.018),C.plaid,K.weave],
 [two(p=>smin(box(p,[0,.835,.09],[.170,.085,.112],.08),smin(cone(p,[.092,.80,.085],[.097,.50,.08],.092,.071),cone(p,[.097,.50,.08],[.097,.20,.085],.069,.058),.03),.05)),C.pants,K.weave],
 [two(p=>smin(cone(p,[.097,.22,.085],[.097,.09,.085],.042,.040),cone(p,[.097,.055,.09],[.097,.048,-.065],.038,.034),.03)),p=>p[1]>.165&&p[1]<.19||p[2]<-.035?C.red:C.felt,K.knit]],[-.27,-.01,-.13],[.27,1.43,.27],.0115,.006);
G.thigh=make([[p=>cone(p,[0,0,0],[0,-.34,0],.088,.070),C.pants,K.weave]],[-.11,-.44,-.11],[.11,.11,.11],.015);
const sock=p=>p[1]>-.30&&p[1]<-.275||p[2]<-.115?C.red:C.felt;
G.shin=make([[p=>cone(p,[0,0,0],[0,-.235,0],.069,.060),C.pants,K.weave],[p=>smin(cone(p,[0,-.24,0],[0,-.41,.0],.043,.040),cone(p,[0,-.445,.01],[0,-.452,-.145],.038,.034),.03),sock,K.knit]],[-.09,-.51,-.20],[.09,.09,.09],.010,.004);
// arms run along +z, away from where you point
G.armOn=make([[mitt,C.red,K.knit],[p=>cone(p,[0,-.012,.05],[0,-.016,.075],.036,.038),hex('#a5977c'),K.knit],[p=>Math.hypot(Math.hypot(p[0],p[1]+.018)-.042,p[2]-.098)-.018-.005*fbm2(p[0]*90,p[1]*90,2),C.fur,K.shag],[p=>cone(p,[0,-.018,.11],[0,-.055,.33],.05,.066)+.003*Math.sin(p[2]*75),C.canvas,K.weave]],[-.10,-.14,-.10],[.10,.08,.40],.0082,.008);
const sleeve=[[p=>Math.hypot(Math.hypot(p[0],p[1]+.012)-.042,p[2]-.082)-.018-.005*fbm2(p[0]*90,p[1]*90,2),C.fur,K.shag],[p=>cone(p,[0,-.016,.10],[0,-.050,.32],.05,.066)+.003*Math.sin(p[2]*75),C.canvas,K.weave]];
const fy=[.026,.007,-.012,-.030],fl=[.93,1,.95,.8];const fist=p=>{let d=smin(cone(p,[.012,.012,-.028],[.0,.004,.045],.0215,.021),cone(p,[.012,-.022,-.026],[.0,-.014,.045],.0205,.0205),.022);d=smin(d,cone(p,[0,-.005,.045],[0,-.008,.085],.0235,.025),.02);
 fy.forEach((y,i)=>{const L=fl[i],a=[.016,y,-.040],b=[-.004,y-.001,-.040-.036*L],c=[-.030,y-.003,-.040-.024*L],e=[-.034,y-.003,-.022];d=smin(d,Math.min(cone(p,a,b,.0112,.0102),cone(p,b,c,.0102,.0094),cone(p,c,e,.0094,.0085)),.0065)});
 return smin(d,Math.min(cone(p,[-.006,.026,.022],[-.022,.040,-.006],.0145,.0118),cone(p,[-.022,.040,-.006],[-.024,.040,-.038],.0118,.0098)),.009)};
const pl=p=>{const a=((Math.atan2(p[0],p[1]+.02)*2.4)%1+1)%1<.42,b=((p[2]*24)%1+1)%1<.42;return C.plaid.map((x,i)=>x*(a&&b?.12:a||b?.45:1))};
G.armOff=make([[fist,C.skin,8],[p=>Math.max(cone(p,[0,-.012,.095],[0,-.05,.33],.036,.056),.082-p[2])+.0022*Math.sin(p[2]*90+p[0]*40),pl,K.weave]],[-.085,-.12,-.10],[.085,.07,.40],.0066,.004);
G.armCoat=make([[p=>Math.max(fist(p),p[2]-.075),C.skin,8],...sleeve],[-.10,-.14,-.10],[.10,.08,.40],.0066,.004);
// an open hand for stroking, joined to its own forearm at the wrist (z = .08)
const open=p=>{let d=smin(box(p,[.002,-.001,.012],[.036,.0125,.036],.012),cone(p,[0,-.001,.03],[0,0,.082],.026,.0225),.022);[[.029,.92],[.010,1],[-.009,.95],[-.027,.76]].forEach(([x,L])=>{const a=[x,.001,-.018],b=[x*1.10,.001,-.018-.040*L],c=[x*1.16,-.007,-.018-.078*L];d=smin(d,Math.min(cone(p,a,b,.0104,.0094),cone(p,b,c,.0094,.0076)),.006)});
 return smin(d,Math.min(cone(p,[-.022,-.005,.040],[-.050,-.008,.010],.0140,.0112),cone(p,[-.050,-.008,.010],[-.060,-.010,-.018],.0112,.0088)),.012)};
G.palm=make([[open,C.skin,8]],[-.09,-.04,-.12],[.06,.04,.12],.0058,.003);
// a right hand wrapped round a mug that stands on the origin: fingers round the far side, thumb along the near side, never through the wall
const CUPR=.0412,cy=(a,r,y)=>[Math.cos(a)*r,y,-Math.sin(a)*r];
const cup=p=>{let d=smin(cone(p,[.0585,.062,-.006],[.056,.052,.046],.0130,.0135),cone(p,[.0590,.020,-.006],[.056,.026,.046],.0135,.0140),.022);d=smin(d,cone(p,[.056,.040,.044],[.074,.026,.092],.0190,.0225),.024);
 [[.070,.93],[.0515,1],[.033,.97],[.0155,.86]].forEach(([y,L])=>{const a=cy(.10,.0585,y),b=cy(.62*L,.0535,y-.001),c=cy(1.08*L,.0515,y-.002),e=cy(1.42*L,.0505,y-.002);d=smin(d,Math.min(cone(p,a,b,.0104,.0098),cone(p,b,c,.0098,.0091),cone(p,c,e,.0091,.0080)),.005)});
 d=smin(d,Math.min(cone(p,[.056,.050,.042],[.036,.064,.050],.0140,.0116),cone(p,[.036,.064,.050],[.010,.0665,.0535],.0116,.0094)),.010);return Math.max(d,CUPR-Math.hypot(p[0],p[2]))};
G.cup=make([[cup,C.skin,8]],[-.03,-.02,-.085],[.11,.10,.13],.0052,.003);
G.foreOff=make([[p=>cone(p,[0,0,.0],[0,-.004,.05],.0222,.026),C.skin,8],[p=>Math.max(cone(p,[0,-.004,.03],[0,-.03,.25],.035,.055),.022-p[2])+.0022*Math.sin(p[2]*90+p[0]*40),pl,K.weave]],[-.08,-.11,-.04],[.08,.07,.33],.0076,.004);
G.upOn=make([[p=>cone(p,[0,0,.0],[0,0,.29],.068,.080)+.003*Math.sin(p[2]*70),C.canvas,K.weave]],[-.11,-.11,-.09],[.11,.11,.40],.014);
G.upOff=make([[p=>cone(p,[0,0,.0],[0,0,.29],.056,.064)+.002*Math.sin(p[2]*80),pl,K.weave]],[-.09,-.09,-.08],[.09,.09,.38],.0085);
const head={},parts=[];let at=0;const put=t=>{const b=Buffer.from(t.buffer,t.byteOffset,t.byteLength),pad=(4-b.length%4)%4;parts.push(b,Buffer.alloc(pad));const o=at;at+=b.length+pad;return[o,t.length]};
for(const k in G){const m=G[k];head[k]={p:put(new Float32Array(m.p)),n:put(new Float32Array(m.n)),c:put(new Float32Array(m.c)),i:put(new Uint32Array(m.i))};console.log(k,m.i.length/3)}
const js=Buffer.from(JSON.stringify(head)),p4=Buffer.alloc((4-js.length%4)%4,32),len=Buffer.alloc(4);len.writeUInt32LE(js.length+p4.length);fs.writeFileSync('site/data/gear.bin',Buffer.concat([len,js,p4,...parts]));console.log((fs.statSync('site/data/gear.bin').size/1e6).toFixed(2),'MB');
