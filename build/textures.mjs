// Tileable surface detail: R = brightness, G/B = surface direction. Eight 512px layers in a strip.
import zlib from 'node:zlib';import fs from 'node:fs';import {rng} from '../site/layout.js';
const S=512,L=8,H=[],Lum=[];const mod=(a,n)=>((a%n)+n)%n;
const hash=(x,y,s)=>{let h=Math.imul(x+s*131,374761393)+Math.imul(y+s*17,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const pn=(x,y,px,py,s)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),h=(a,b)=>hash(mod(a,px),mod(b,py),s);const a=h(i,j),b=h(i+1,j),c=h(i,j+1),d=h(i+1,j+1);return(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1};
const fb=(u,v,fx,fy,o,s)=>{let a=.5,r=0;for(let i=0;i<o;i++){r+=a*pn(u*fx,v*fy,fx,fy,s+i);fx*=2;fy*=2;a*=.5}return r};
const st=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const kr=rng(61),KN=Array.from({length:6},()=>[kr(),kr(),.018+kr()*.022]);
const F=[
 (u,v)=>{let w=v*9+fb(u,v,2,3,3,1)*1.9,kn=0;for(const [a,b,r] of KN){let du=Math.abs(u-a),dv=Math.abs(v-b);du=Math.min(du,1-du);dv=Math.min(dv,1-dv);const d=Math.hypot(du*.55,dv)/r;w+=2.2*Math.exp(-d*d*.5)*(v>b?1:-1);kn=Math.max(kn,st(1.0,.55,d))}const ring=Math.abs(((w%1)+1)%1-.5)*2,g=fb(u,v,3,70,3,9),cr=st(.30,.52,fb(u,v,2,26,3,20)),wh=pn(u*90,v*90,90,90,29)>.86?1:0,sc=st(.36,.5,fb(u,v,14,3,3,33));return[ring*.35+g*.9-cr*1.5-kn*.4-wh*.8-sc*.4,.50+.13*(ring-.5)+.26*g-.30*cr-.17*kn-.18*wh+.07*sc]},
 (u,v)=>{const g=fb(u,v,3,16,4,31),c=st(.20,.40,fb(u,v,2,9,3,40)),k=st(.36,.56,fb(u,v,4,3,2,47)),ax=fb(u,v,9,2,3,52);return[g*1.2-c*2.4-k*.7+ax*.5,.55+.27*g-.33*c-.2*k+.10*ax]},
 (u,v)=>{const g=fb(u,v,5,5,6,60),p=st(.3,.6,fb(u,v,24,24,2,70));return[g*1.7-p*.5,.5+.3*g-.1*p]},
 (u,v)=>{const g=fb(u,v,5,5,3,80),f=fb(u,v,90,90,2,85);const sp=pn(u*256,v*256,256,256,89)>.93?.4:0;return[g*.9+f*.35,.5+.05*g+.05*f+sp*.3]},
 (u,v)=>{const nx=14,ny=18,X=u*nx,Y=v*ny,fx=X-Math.floor(X)-.5,s=Math.abs(fx)*2,y=((Y+s*.55)%1+1)%1-.5;const loop=Math.sqrt(Math.max(0,1-(y*2)**2))*Math.sqrt(Math.max(0,1-(Math.abs(s-.5)*2)**2.4));const f=fb(u,v,60,90,2,95);return[loop*3.2+f*.4,.24+.36*loop+.09*f]},
 (u,v)=>{const n=72,a=Math.sin(u*n*6.28318),b=Math.sin(v*n*6.28318),k=(Math.floor(u*n*2)+Math.floor(v*n*2))%2;const h=k?Math.abs(a):Math.abs(b);const f=fb(u,v,12,12,4,101);return[h*.3+f*.7,.42+.12*h+.16*f]},
 (u,v)=>{const w=fb(u,v,8,8,2,110)*.05,g=fb(u+w,v+w*.6,46,22,4,113);return[g*2.6,.47+.42*g]},
 (u,v)=>{const g=fb(u,v,8,8,4,130);return[g*.25,.5+.06*g]}];
const px=Buffer.alloc((S*3+1)*S*L);
for(let l=0;l<L;l++){const h=new Float32Array(S*S),m=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const r=F[l](x/S,y/S);h[y*S+x]=r[0];m[y*S+x]=r[1]}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const at=(a,b)=>h[mod(b,S)*S+mod(a,S)],dx=(at(x+1,y)-at(x-1,y))*1.6,dy=(at(x,y+1)-at(x,y-1))*1.6,k=1/Math.hypot(dx,dy,1),o=(l*S+y)*(S*3+1)+1+x*3;
    px[o]=Math.max(0,Math.min(255,m[y*S+x]*255));px[o+1]=128-dx*k*127;px[o+2]=128-dy*k*127}}
const crcT=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0});const crc=b=>{let c=~0;for(const x of b)c=crcT[(c^x)&255]^c>>>8;return(~c)>>>0};
const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(b.length+8);o.writeUInt32BE(d.length);b.copy(o,4);o.writeUInt32BE(crc(b),b.length+4);return o};
const ih=Buffer.alloc(13);ih.writeUInt32BE(S);ih.writeUInt32BE(S*L,4);ih[8]=8;ih[9]=2;
fs.writeFileSync('site/data/surfaces.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(px,{level:9})),ch('IEND',Buffer.alloc(0))]));console.log('png',fs.statSync('site/data/surfaces.png').size);
