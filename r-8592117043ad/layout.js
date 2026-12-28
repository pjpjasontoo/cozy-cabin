// Shared by the build scripts and the live page: where things are, and the shape of the land.
export function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const h2=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function noise2(x,y){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
  return lerp(lerp(h2(i,j),h2(i+1,j),u),lerp(h2(i,j+1),h2(i+1,j+1),u),v)*2-1}
export const fbm2=(x,y,o=4)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*noise2(x,y);x=x*2.03+17.1;y=y*2.03-9.7;a*=.5}return s};

export const ROOF={top:3.12,s:.30};            // underside of the boards at the ridge, and how fast it falls away
export const roofAt=x=>ROOF.top-ROOF.s*Math.abs(x);
export const IN={x:2.6,z:2.3};               // inside faces of the walls
export const FIRE={x:-.15,y:.42,z:-1.9};
export const LAMP={x:.97,y:.70,z:.42};
export const START={x:7.6,z:7.4};
export const DOOR={x:0,w:.94,h:2.06,z:2.4};
export const WINDOWS=[                       // wall, centre along the wall, width, bottom, top
  {wall:'l',c:-1.12,w:1.7,y0:.80,y1:1.98},
  {wall:'r',c:-.35,w:1.15,y0:1.06,y1:1.88},
  {wall:'f',c:-1.62,w:.9,y0:.95,y1:1.98},
  {wall:'f',c:1.62,w:.9,y0:.95,y1:1.98}];
const az=-75*Math.PI/180,el=9.6*Math.PI/180,elL=21*Math.PI/180;
export const MOONAZ=az;
export const MOON=[Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)];
export const MOONL=[Math.sin(az)*Math.cos(elL),Math.sin(elL),-Math.cos(az)*Math.cos(elL)]; // the light comes from a little higher than the disc, so the snow glows
export const BED={x:1.89,w:1.3,z0:-1.45,z1:.72};
export const REST={bed:{x:1.88,y:.98,z:.2,turn:.62,up:[.55,-.1]},chair:{x:-1.42,y:1.14,z:.42,turn:-.52,up:[-.55,.75]}}; // where your head goes
export const CHAIR={x:-1.45,z:.38};
export const DOGSPOT={x:-.22,z:-.52,yaw:1.0};
export const PEGS={x:-.82,y:1.72,z:2.24};
export const STOVE={x:2.20,z:1.70};
export const DRESS={x:-.82,z:1.66};         // where you stand to take your things off
export const BOWL={x:.93,z:1.97};
export const SACK={x:1.27,z:2.07};
export const BEDDOG={x:1.70,z:-.80,y:.708,yaw:.75}; // where Balto curls up when you pat the bed
export const RADIO={x:-2.475,y:.822,z:-1.56,yaw:1.20}; // on the sill of the big window
export const PILE={x:-1.42,z:-1.78};

const P=[[9.6,8.6],[4.6,7.9],[.3,7.4],[0,3.2]];
export function pathPoint(t){const u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;return[a*P[0][0]+b*P[1][0]+c*P[2][0]+d*P[3][0],a*P[0][1]+b*P[1][1]+c*P[2][1]+d*P[3][1]]}
const PS=[];for(let i=0;i<=40;i++)PS.push(pathPoint(i/40));
export function pathDist(x,z){let m=1e9;for(const p of PS){const d=(p[0]-x)**2+(p[1]-z)**2;if(d<m)m=d}return Math.sqrt(m)}
export function ground(x,z){
  const dx=Math.max(Math.abs(x)-2.85,0),dz=Math.max(Math.abs(z)-2.55,0),d=Math.hypot(dx,dz),r=Math.hypot(x,z);
  let h=-.27+.16*fbm2(x*.22+3,z*.22,3)*smooth(1,6,d)+.05*fbm2(x*.9,z*.9+7,3)*smooth(.2,1.5,d);
  h+=.2*Math.exp(-d*1.7)*(1-Math.exp(-(pathDist(x,z)**2)*1.1));
  h+=smooth(16,60,r)*3.2*(.6+fbm2(x*.05,z*.05,2));
  const p=pathDist(x,z);h+=-.13*Math.exp(-p*p*4.2)+.05*Math.exp(-((p-.85)**2)*9);
  if(d===0)h=-.5;return h}
export const onPorch=(x,z)=>Math.abs(x)<.95&&z>2.45&&z<3.55;
export const inside=(x,z)=>Math.abs(x)<IN.x+.1&&Math.abs(z)<IN.z+.12;
export const floorAt=(x,z)=>inside(x,z)||(Math.abs(x)<.47&&z<2.6&&z>0)?0:onPorch(x,z)?-.09:ground(x,z);

// Solid things you can't walk through: x0,x1,z0,z1
export const SOLID=[
  [-2.95,-2.5,-2.7,2.7],[2.5,2.95,-2.7,2.7],[-2.95,2.95,-2.7,-2.2],
  [-2.95,-.47,2.3,2.55],[.47,2.95,2.3,2.55],
  [-1.08,.80,-2.3,-1.12],[1.16,2.6,-1.55,.80],[.74,1.2,.2,.66],
  [-1.86,-1.04,0,.80],[-2.6,-1.12,-2.3,-1.5],[1.84,2.6,1.2,2.3],[1.37,1.67,1.0,1.3],[-2.6,-1.62,1.62,2.3]];
export function trees(){const r=rng(77),out=[];let g=0;
  while(out.length<210&&g++<9000){const a=r()*6.283,d=8.5+Math.pow(r(),1.35)*44,x=Math.sin(a)*d,z=-Math.cos(a)*d;
    if(pathDist(x,z)<3||Math.hypot(x-START.x,z-START.z)<3.6)continue;
    const s=.75+r()*.75+(d>20?.25:0),H=5.2*s;let bad=false;
    // keep the moon clear from the bed, the start, and the walk in
    for(const [ox,oz] of [[1.9,.2],[7.6,7.4],[4,7.4],[0,4],[0,0]]){const vx=x-ox,vz=z-oz,L=Math.hypot(vx,vz),da=Math.atan2(vx,-vz)-az;
      if(Math.abs(da)<.075+1.5*s/L&&H/L>Math.tan(el)-.085)bad=true}
    // keep the first view of the cabin open
    for(let t=0;t<1;t+=.1)if(Math.hypot(x-lerp(START.x,0,t),z-lerp(START.z,1,t))<3.4)bad=true;
    if(bad||out.some(o=>Math.hypot(o.x-x,o.z-z)<1.5*(o.s+s)*.62))continue;
    out.push({x,z,s,r:r()*6.283,k:r()*3|0})}
  return out}
