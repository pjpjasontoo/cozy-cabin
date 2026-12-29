// The bones of a right hand, palm down: fingers along -z, back of the hand up, thumb on the -x side, wrist at z = .08. Shared by the sculptor and the cabin.
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nz=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const V3={sub,dot,nz,cross,at:(a,d,s)=>a.map((v,i)=>v+d[i]*s)};
export const WRIST=[0,-.001,.080];
// at: where it starts, d: which way it points, u: which way the nail faces, L: lengths of its bones, r: thickness at each joint and the tip, nail: half width and half length
const F=(at,d,u,L,r,nail)=>{d=nz(d);const l=nz(cross(d,u));return{at,d,l,u:cross(l,d),L,r,nail,S:[0,L[0],L[0]+L[1],L[0]+L[1]+L[2]]}};
export const FINGERS=[
  F([-.0265,.0005,-.0080],[-.050,-.03,-1],[-.10,1,0],[.0445,.0260,.0190],[.0104,.0089,.0077,.0065],[.0056,.0078]),
  F([-.0045,.0025,-.0115],[.000,-.03,-1],[-.02,1,0],[.0490,.0305,.0200],[.0106,.0091,.0079,.0067],[.0058,.0082]),
  F([.0165,.0010,-.0075],[.055,-.03,-1],[.08,1,0],[.0450,.0285,.0195],[.0101,.0086,.0075,.0064],[.0054,.0078]),
  F([.0355,-.0025,.0020],[.125,-.03,-1],[.20,1,0],[.0355,.0205,.0175],[.0092,.0076,.0066,.0056],[.0045,.0066]),
  F([-.0210,-.0090,.0590],[-.62,-.13,-.77],[-.62,.72,.30],[.0440,.0330,.0225],[.0135,.0112,.0101,.0082],[.0070,.0092])];
// bones: 0 forearm, 1 hand, then for each finger three bones and, after them, three half-turned ones that keep the joints from pinching
export const BONES=32,bone=(f,j)=>2+f*3+j,half=(f,j)=>17+f*3+j;
// a pose is 21 numbers: [bend, spread, bend, bend] for each finger, then the thumb's [bend, spread, twist, bend, bend]
export const N=21;
