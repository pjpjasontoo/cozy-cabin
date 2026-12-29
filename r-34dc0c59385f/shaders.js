import * as T from './lib/three.module.js';
import {FIRE,LAMP,MOON,MOONL,ROOF} from './layout.js';
const v3=(a)=>`vec3(${a.map(x=>x.toFixed(4)).join(',')})`;
// one set of dials shared by everything in the scene
export const U={uTime:{value:0},uFire:{value:1},uLamp:{value:1},uExpo:{value:1.5},uTex:{value:null},uHead:{value:new T.Vector3()},uSize:{value:1},uCoal:{value:1},uDawn:{value:0},uPalm:{value:new T.Vector3(0,-9,0)},uFold:{value:0},uLump:{value:0},uCube:{value:null},uSkin:{value:new T.Color('#b98a6a')},uPx:{value:800}};
export const COMMON=/*glsl*/`
precision highp float;precision highp sampler2DArray;
uniform float uTime,uFire,uLamp,uExpo,uCoal,uDawn;uniform vec3 uHead;
const vec3 FIREC=vec3(1.0,.42,.13)*2.5;const vec3 LAMPC=vec3(1.0,.60,.27)*2.7;
#define MOONC mix(vec3(.0357,.0462,.0777),vec3(.52,.36,.27),uDawn)
const vec3 MOONDIR=${v3(MOONL)};const vec3 MOONAT=${v3(MOON)};
const vec3 FIREP=${v3([FIRE.x,FIRE.y+.06,FIRE.z+.12])};const vec3 LAMPP=${v3([LAMP.x,LAMP.y,LAMP.z])};
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
vec3 haze(vec3 c,float d){return mix(c,mix(vec3(.0030,.0043,.0088),vec3(.30,.215,.20),uDawn),1.-exp(-d*.016));}
vec3 film(vec3 c){c*=uExpo;c=c*(1.+c*.12)/(1.+c*.82);return c+(h12(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.0035*(.3+sqrt(max(c,0.)));}
`;
const END='gl_FragColor=vec4(max(film(col),0.),ALPHA);\n#include <colorspace_fragment>\n';
const end=(a='1.')=>END.replace('ALPHA',a);
const mk=(o)=>new T.ShaderMaterial({...o,uniforms:{...U,...(o.uniforms||{})}});
const BUMP=/*glsl*/`
uniform sampler2DArray uTex;
vec3 bump(vec3 N,vec3 P,vec2 uv,vec2 t,float k){vec3 dx=dFdx(P),dy=dFdy(P);vec2 a=dFdx(uv),b=dFdy(uv);vec3 p1=cross(dy,N),p2=cross(N,dx);vec3 Tn=p1*a.x+p2*b.x,B=p1*a.y+p2*b.y;float m=1./sqrt(max(max(dot(Tn,Tn),dot(B,B)),1e-12));return normalize(N+(Tn*t.x+B*t.y)*m*k);}
`;
export const baked=()=>mk({vertexShader:/*glsl*/`
attribute vec4 tint;attribute vec4 bake;varying vec3 vP,vN,vC;varying vec2 vU;varying vec4 vB;varying float vM;
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vC=tint.rgb*tint.rgb;vM=tint.a*25.5;vU=uv;vB=pow(bake,vec4(2.5))*vec4(6.,6.,3.,1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:COMMON+BUMP+/*glsl*/`varying vec3 vP,vN,vC;varying vec2 vU;varying vec4 vB;varying float vM;
void main(){float m=floor(vM+.5);vec3 N=normalize(vN),V=normalize(cameraPosition-vP);float layer=m<7.5?m:7.;vec3 t=texture(uTex,vec3(vU,layer)).rgb;
 float dist=length(cameraPosition-vP);float bk=m==0.?.5:m==1.?.9:m==2.?1.1:m==3.?.55:m==4.?1.2:m==6.?1.:m==5.?.55:.25;vec3 Nb=bump(N,vP,vU,t.gb*2.-1.,bk*smoothstep(14.,2.,dist));
 vec3 alb=vC*(t.r*2.);vec3 Lf=normalize(FIREP-vP),Ll=normalize(LAMPP-vP);vec3 dN=Nb-N;
 float in_=step(max(abs(vP.x)-2.72,abs(vP.z)-2.40),0.)*step(vP.y,${(ROOF.top-.02).toFixed(3)}-${ROOF.s.toFixed(3)}*abs(vP.x));float f=(max(vB.x*(1.+1.5*dot(dN,Lf)),0.)+.016*vB.w*in_)*uFire,l=max(vB.y*(1.+1.3*dot(dN,Ll)),0.)*uLamp,k=max(vB.z*(1.+1.6*dot(dN,MOONDIR)),0.)*(1.+in_*uDawn*9.)+in_*uDawn*.05*vB.w;
 float ao=mix(1.,vB.w,.35);vec3 col=alb*(FIREC*f+LAMPC*l+MOONC*k)*ao;
 // sheen: varnished wood, metal, glazed things catch the light
 float g=m==0.?.16:m==10.?1.4:m==7.?.35:m==1.?.05:m==2.?.05:m==3.?.05:.0;float sp=m==10.?60.:m==0.?26.:34.;
 if(g>0.){vec3 H=normalize(Lf+V);float a=pow(max(dot(Nb,H),0.),sp);H=normalize(Ll+V);float b=pow(max(dot(Nb,H),0.),sp);H=normalize(MOONDIR+V);float c=pow(max(dot(Nb,H),0.),sp);vec3 tint=m==10.?mix(vec3(1.),vC*2.,.6):vec3(1.);col+=g*tint*(FIREC*f*a*1.3+LAMPC*l*b*1.6+MOONC*k*c*2.);
  float fr=pow(1.-max(dot(N,V),0.),4.);col+=fr*g*.35*tint*(FIREC*f+LAMPC*l)*.6;}
 if(m==3.){float s=h13(floor(vP*210.));float gl=step(.9965,s)*smoothstep(7.,1.5,dist)*max(0.,sin(s*9000.+dot(V,vec3(41.,37.,53.))*3.));col+=(MOONC*k+FIREC*f+LAMPC*l)*gl*5.;col+=vec3(.0010,.0018,.0040)*min(k,1.);}
 if(m==8.){float up=vU.y;vec2 fl=vec2(dot(vP-LAMPP,normalize(cross(vec3(0.,1.,0.),V))),vP.y-LAMPP.y+.055);float wk=exp(-pow(fl.x*62.,2.)-pow((fl.y-.012)*(fl.y<.012?60.:24.),2.));col*=.35;col+=(vec3(1.,.50,.16)*.42+vec3(1.4,1.0,.5)*wk*1.6+vec3(1.,.55,.2)*exp(-length(fl)*20.)*.5)*uLamp*(.94+.06*sin(uTime*9.+sin(uTime*5.)*2.));}
 if(m==9.){float n=fbm(vU*vec2(9.,7.)+vec2(uTime*.05,0.)),q=fbm(vU*vec2(24.,19.)-uTime*.11);float heat=smoothstep(.42,.75,n*.6+q*.5)*(.55+.45*sin(uTime*.9+n*19.)*sin(uTime*.37+q*11.));heat*=smoothstep(.62,.18,vP.y);col+=vec3(1.5,.30,.045)*heat*heat*2.0*uCoal+vec3(.3,.03,.0)*heat*uCoal;}
 col=haze(col,max(dist-9.,0.)*step(2.7,max(abs(vP.x),abs(vP.z))));${end()}}`});
// light for things that move: worked out from where they are
const MOVING=/*glsl*/`
vec3 moving(vec3 P,vec3 N,float wrap){float in_=smoothstep(2.75,2.2,P.z)*step(abs(P.x),2.75)*step(-2.6,P.z);vec3 d=FIREP-P;float r=dot(d,d);float a=max((dot(N,d)/sqrt(r)+wrap)/(1.+wrap),0.);vec3 f=FIREC*uFire*(1.15*a/max(r,.16)+.045+.03*N.z*-1.);
 d=LAMPP-P;r=dot(d,d);a=max((dot(N,d)/sqrt(r)+wrap)/(1.+wrap),0.);vec3 l=LAMPC*uLamp*(.75*a/max(r,.16)+.13+.04*N.y);
 vec3 m=MOONC*(max((dot(N,MOONDIR)+wrap)/(1.+wrap),0.)*.95+.26+.1*N.y);vec3 spill=(LAMPC*uLamp*.10+FIREC*uFire*.04)*max(0.,-N.z*.6+.4)*exp(-max(P.z-2.4,0.)*.6);
 return mix(m+spill,f+l+MOONC*(.03+uDawn*(.10+.10*max(dot(N,normalize(vec3(-.8,.5,.1))),0.))),in_);}
`;
export const pine=()=>mk({alphaToCoverage:true,vertexShader:/*glsl*/`
attribute vec4 tint;varying vec3 vP,vN,vC;varying vec2 vU;varying float vA,vM;uniform float uTime;
void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);float s=position.y*position.y*.0012;w.x+=s*sin(uTime*.7+w.x*.4);w.z+=s*sin(uTime*.53+w.z*.5);vP=w.xyz;vU=uv;vM=tint.a*25.5;vN=normalize(mat3(instanceMatrix)*normal);vC=tint.rgb*tint.rgb;float r=length(position.xz)/(1.5*(1.03-position.y/5.4)+.12);vA=clamp(.16+.9*r*r,0.,1.)*clamp(.6+position.y*.12,0.,1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:COMMON+/*glsl*/`varying vec3 vP,vN,vC;varying vec2 vU;varying float vA,vM;
void main(){vec3 N=normalize(vN);float d=length(cameraPosition-vP);vec3 alb=vC;float a=1.;
 if(vM<3.5&&vM>2.5){float L=vC.z*2.,s=abs(vU.y-.5)*2.,sg=sign(vU.y-.5),sd=vC.y*40.;
  // side twigs, each carrying needles
  float tw=vU.x*L*11.-s*1.5+sg*.25+sd;float id=floor(tw),f=abs(fract(tw)-.5)*2.;float len=(.72+.5*h12(vec2(id,sg+sd)))*smoothstep(1.04,.72,vU.x)*smoothstep(-.12,.25,vU.x);float twig=len-s;float nd=fract(s*L*17.+f*1.3+id*.37);
  float w=mix(.95,.38,s/max(len,.05))-.30*nd*smoothstep(16.,3.,d);float cut=min(twig*5.,(w-f)*2.2+ (1.-smoothstep(.06,.16,s))*1.5);cut=min(cut,(1.-vU.x)*14.);a=clamp(cut/max(fwidth(cut),.02)+.5,0.,1.);a=mix(a,smoothstep(1.05,.8,s+.25*vn(vec2(id,sd))),smoothstep(14.,30.,d));if(a<.08)discard;
  float sn=vn(vec2(vU.x*L*5.+sd,vU.y*2.6+sd))*.65+vn(vec2(vU.x*L*17.,vU.y*9.)+sd)*.35;float snow=smoothstep(.36,.54,sn+.22*(1.-f)-.30*s+.12*N.y)*step(0.,float(gl_FrontFacing)-.5);
  vec3 gr=vec3(.022,.048,.036)*(vC.x*2.)*(.6+.8*nd);alb=mix(gr,vec3(.80,.85,.95)*(.82+.25*sn),snow*.93);N=normalize(N+vec3(vn(vU*31.+sd)-.5,snow*.25,vn(vU*37.-sd)-.5)*.55);if(!gl_FrontFacing)alb*=.45;}
 float n=dot(N,MOONDIR);vec3 V=normalize(cameraPosition-vP);float thru=pow(max(dot(-V,MOONDIR),0.),6.)*.6;
 vec3 col=alb*MOONC*(max(n*.8+.2,0.)*1.25+.20+.16*N.y+thru)*vA;float w2=exp(-max(length(vec2(max(abs(vP.x)-2.7,0.),max(abs(vP.z)-2.4,0.)))-1.,0.)*.5);col+=alb*(LAMPC*uLamp*.05+FIREC*uFire*.02)*w2;col=haze(col,max(d-7.,0.));${end('a')}}`,side:T.DoubleSide});
export const sky=()=>mk({side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
fragmentShader:COMMON+/*glsl*/`varying vec3 vD;
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);float az=atan(d.x,-d.z);vec3 col=mix(vec3(.0034,.0047,.0092),vec3(.0011,.0016,.0040),pow(y,.45));
 // a lid of snow cloud, with a few thin places
 vec2 cu=d.xz/(d.y+.16)*1.3;float cl=fbm(cu+uTime*.006);col*=.72+.75*smoothstep(.35,.80,cl);
 for(int i=0;i<2;i++){float fi=float(i);float h=mix(.135,.062,fi)*(.45+.95*fbm(vec2(az*mix(2.2,4.5,fi)+fi*7.3+20.,fi*3.)));h-=.05*exp(-pow((az-.977)*3.,2.))*(1.-fi*.5);if(d.y<h){float e=fbm(vec2(az*26.,d.y*60.));float sh=smoothstep(.35,.7,fbm(vec2(az*9.+d.y*16.,d.y*30.))+.2*(d.y/h));vec3 c=mix(vec3(.0018,.0026,.0054),vec3(.0068,.0090,.0158),sh*(1.-fi*.45));if(fi>.5)c*=.7+.4*e;col=mix(c,vec3(.0034,.0047,.0092),mix(.42,.12,fi)*(1.-d.y/h*.6));}}
 if(uDawn>.002){float an=dot(normalize(d.xz+1e-5),normalize(MOONDIR.xz));float near=exp(-(1.-an)*2.6);vec3 dc=mix(vec3(.40,.27,.23),vec3(.10,.125,.215),smoothstep(.02,.55,y));dc+=vec3(.62,.27,.09)*near*exp(-y*6.5)+vec3(.16,.07,.05)*exp(-y*4.);dc*=.86+.30*smoothstep(.35,.8,cl);
  for(int i=0;i<2;i++){float fi=float(i);float h=mix(.135,.062,fi)*(.45+.95*fbm(vec2(az*mix(2.2,4.5,fi)+fi*7.3+20.,fi*3.)));h-=.05*exp(-pow((az-.977)*3.,2.))*(1.-fi*.5);if(d.y<h){float sh=smoothstep(.35,.7,fbm(vec2(az*9.+d.y*16.,d.y*30.))+.2*(d.y/h));dc=mix(mix(vec3(.115,.115,.165),vec3(.30,.235,.24),sh),dc,mix(.45,.12,fi));}}
  col=mix(col,dc,uDawn);}
 ${end()}}`});
export const stars=()=>mk({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute float s;varying float vS;uniform float uTime,uPx;void main(){vS=s*(.75+.25*sin(uTime*(1.+s*3.)+s*500.));vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_PointSize=(1.6+s*2.6)*uPx/1000.;}`,
fragmentShader:COMMON+`varying float vS;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,r)*vS*vS*.16;gl_FragColor=vec4(vec3(.8,.88,1.)*a*.95*(1.-uDawn),1.);
#include <colorspace_fragment>
}`});
export const snow=(box)=>mk({transparent:true,depthWrite:false,uniforms:{uBox:{value:box}},vertexShader:/*glsl*/`
attribute vec4 r;uniform float uTime,uPx,uLamp,uFire,uBox;uniform vec3 uHead;varying float vA;varying vec3 vW;
void main(){float sp=.42+.38*r.w;vec3 q=r.xyz*uBox+vec3(-uTime*.17,-uTime*sp,uTime*.07);q.x+=.22*sin(uTime*(.5+r.w)+r.x*60.);q.z+=.22*cos(uTime*(.43+r.x)+r.y*60.);vec3 c=uHead+vec3(0.,uBox*.18,0.);vec3 w=mod(q-c,uBox)-uBox*.5+c;
 float roof=${(ROOF.top+.33).toFixed(3)}-${ROOF.s.toFixed(3)}*abs(w.x);bool in_=abs(w.x)<3.07&&abs(w.z)<3.02&&w.y<roof;vec4 mv=viewMatrix*vec4(w,1.);gl_Position=in_?vec4(2.,2.,2.,1.):projectionMatrix*mv;float sz=.009+.012*r.w*r.w;float px=sz*projectionMatrix[1][1]*uPx/max(-mv.z,.05);gl_PointSize=clamp(px,1.6,42.);float d=length(w-uHead);vA=smoothstep(uBox*.5,uBox*.32,d)*smoothstep(.12,.7,d)*min(1.,px/1.6);
 float wd=length(vec2(max(abs(w.x)-2.7,0.),max(abs(w.z)-2.4,0.)));vW=vec3(1.,.6,.3)*(uLamp*.5+uFire*.16)*exp(-wd*1.1)*smoothstep(3.2,1.8,w.y);}`,
fragmentShader:COMMON+/*glsl*/`varying float vA;varying vec3 vW;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.15,r)*vA*.85;if(a<.01)discard;vec3 col=mix(vec3(.098,.113,.150),vec3(.40,.34,.33),uDawn)+vW*.5;${end('a')}}`});
// window glass: with the lamp on you mostly see the room reflected; with it off you see the night
export const glass=()=>mk({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uIn:{value:new T.Vector3()},uSize:{value:new T.Vector2(1,1)}},vertexShader:`varying vec3 vP;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:COMMON+/*glsl*/`uniform samplerCube uCube;uniform vec3 uIn;uniform vec2 uSize;varying vec3 vP;varying vec2 vU;
void main(){vec3 V=normalize(vP-cameraPosition);float side=dot(V,uIn);vec2 e=min(vU,1.-vU)*uSize;float edge=min(e.x,e.y);float fr=fbm(vU*uSize*16.)*.6+fbm(vU*uSize*55.)*.4;vec2 fq=vU*uSize*9.+vec2(fr*1.7,fr*-1.3);float fern=pow(1.-abs(2.*fbm(fq*vec2(1.,2.6)+3.)-1.),5.)+.7*pow(1.-abs(2.*fbm(fq.yx*vec2(1.2,3.1)+11.)-1.),6.);float frost=max(smoothstep(.19,.0,edge-.10*fr+e.y*.15)*smoothstep(.25,.6,fr+.2),fern*.62*smoothstep(.34,.02,edge-.12*fr+e.y*.12));
 vec3 col;float a;
 if(side<0.){vec3 R=reflect(V,uIn);vec3 bmax=vec3(2.6,2.8,2.3),bmin=vec3(-2.6,0.,-2.3);vec3 k=max((bmax-vP)/R,(bmin-vP)/R);float t=min(min(k.x,k.y),k.z);vec3 dir=vP+R*t-vec3(0.,1.35,.1);vec3 c=texture(uCube,vec3(-dir.x,dir.y,dir.z)).rgb;c=c*c;float F=.35+.65*pow(1.-abs(side),3.);
  float lm=smoothstep(0.,1.,uLamp);col=c*vec3(1.15,.95,.72)*(1.5*F+.45)*lm+c*vec3(1.,.4,.12)*.05*F*uFire*(1.-lm);col+=vec3(.02,.011,.005)*lm;a=mix(.05,.86,lm);
  vec3 fc=(LAMPC*uLamp*.05+FIREC*uFire*.02+MOONC*.35);col+=fc*frost*.55;a=max(a,frost*.62);}
 else{col=vec3(1.,.62,.3)*(uLamp*.10+uFire*.02)+MOONC*frost*.5;a=.10+frost*.5;}
 ${end('a')}}`});
export const flame=()=>mk({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:/*glsl*/`
attribute vec4 f;attribute vec3 o;uniform vec3 uHead;uniform float uTime,uFire,uSize;varying vec2 vU;varying float vS;
void main(){vec3 c=o;float grow=f.w>.5?clamp((uSize-1.04)*3.2,0.,1.):1.;vec2 d=normalize(uHead.xz-c.xz);vec2 r=vec2(d.y,-d.x);float h=f.y*(.80+.18*uFire)*mix(1.,uSize,.75)*grow*smoothstep(.02,.40,uSize);vec3 w=c+vec3(r.x,0.,r.y)*position.x*f.x*mix(1.,uSize,.35)*grow+vec3(0.,(position.y+.5)*h,0.);vU=vec2(position.x+.5,position.y+.5);vS=f.z;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
fragmentShader:COMMON+/*glsl*/`varying vec2 vU;varying float vS;
void main(){vec2 u=vU;float t=uTime*(1.15+.25*fract(vS*3.7));vec2 q=vec2((u.x-.5)*2.,u.y);float n=fbm(vec2(q.x*1.7+vS*13.,u.y*2.1-t*1.25));float n2=fbm(vec2(q.x*4.2-vS*7.,u.y*3.6-t*2.3));q.x+=(n-.47)*1.5*u.y+(n2-.47)*.55*u.y;
 float w=mix(.62,.05,pow(u.y,.8))*(.75+.5*n);float body=smoothstep(w,w*.12,abs(q.x));float top=smoothstep(1.,.35,u.y+(n2-.5)*.75);float base=smoothstep(0.,.10,u.y);float I=body*top*base;I*=.55+.75*n2;
 float edge=smoothstep(.0,.12,u.x)*smoothstep(1.,.88,u.x)*smoothstep(1.,.86,u.y);I=clamp(I*edge*1.25,0.,1.);
 vec3 col=vec3(1.25,.27,.035)*pow(I,1.1)*1.5+vec3(1.1,.62,.14)*pow(I,2.4)*2.4+vec3(.8,.7,.42)*pow(I,6.)*1.6;col+=vec3(.05,.12,.5)*base*body*smoothstep(.16,.0,u.y)*.35;col*=(.72+.4*uFire);${end('I*.42')}}`});
export const glow=()=>mk({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uCol:{value:new T.Vector3(1,.4,.1)},uAmt:{value:.2},uR:{value:1}},vertexShader:`uniform float uR;varying vec2 vU;void main(){vU=position.xy*2.;vec4 c=viewMatrix*modelMatrix*vec4(0,0,0,1);c.xy+=position.xy*2.*uR;gl_Position=projectionMatrix*c;}`,
fragmentShader:COMMON+`uniform vec3 uCol;uniform float uAmt;varying vec2 vU;void main(){float r=length(vU);float a=pow(max(0.,1.-r),2.4)*uAmt;gl_FragColor=vec4(uCol*a+(h12(gl_FragCoord.xy)-.5)*.002*step(r,1.),1.);
#include <colorspace_fragment>
}`});
export const sparks=()=>mk({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uPop:{value:-9}},vertexShader:/*glsl*/`
attribute vec4 r;uniform float uTime,uPx,uPop;varying float vA;void main(){float burst=step(.45,r.w);float life=mix(3.2+2.*r.x,.9+.5*r.x,burst);float t=mix(mod(uTime+r.y*9.,life+2.5),uTime-uPop,burst);float k=t/life;vec3 p=vec3(${FIRE.x.toFixed(3)}+(r.x-.5)*.34,.34+r.z*.1,${(FIRE.z+.05).toFixed(3)}+(r.y-.5)*.14);p.y+=t*mix(.34,.55+.5*r.z,burst)-mix(0.,.32,burst)*t*t;p.x+=sin(t*5.+r.x*30.)*.025+mix(0.,(r.y-.5)*.55,burst)*t;p.z+=mix(0.,(r.x-.3)*.30,burst)*t;vA=(k>=0.&&k<1.)?(1.-k)*(.5+.5*sin(t*40.*r.x)):0.;if(p.y>.84&&p.z<-1.62)vA=0.;vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(.0045*projectionMatrix[1][1]*uPx/-mv.z,1.5,9.);}`,
fragmentShader:COMMON+`varying float vA;void main(){float a=smoothstep(1.,.2,length(gl_PointCoord-.5)*2.)*vA;if(a<.01)discard;gl_FragColor=vec4(vec3(1.,.42,.09)*a*1.6,1.);
#include <colorspace_fragment>
}`});
export const smoke=()=>mk({transparent:true,depthWrite:false,vertexShader:/*glsl*/`
attribute vec4 r;uniform float uTime;uniform vec3 uHead;varying vec2 vU;varying float vA,vS;void main(){float k=fract(uTime*.045+r.x);vec3 c=vec3(${FIRE.x.toFixed(3)},4.5,-2.02)+vec3(-k*k*2.6-k*.4,k*4.2,k*.9);c.x+=.25*sin(k*7.+r.y*6.);vec3 f=normalize(uHead-c),x=normalize(cross(vec3(0,1,0),f)),y=cross(f,x);float s=.28+k*1.5;float a=r.z*6.28+k*1.2;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy;vU=position.xy*2.;vS=r.y;vA=smoothstep(0.,.08,k)*pow(1.-k,1.5);gl_Position=projectionMatrix*viewMatrix*vec4(c+(x*q.x+y*q.y)*s*2.,1.);}`,
fragmentShader:COMMON+/*glsl*/`varying vec2 vU;varying float vA,vS;void main(){float r=length(vU);float n=fbm(vU*1.8+vS*20.+uTime*.05);float a=smoothstep(1.,.1,r+(n-.5)*.9)*vA*.26;if(a<.004)discard;vec3 col=vec3(.017,.021,.032)*(.7+.6*n);${end('a')}}`});
const SK=/*glsl*/`
#include <common>
#include <skinning_pars_vertex>
`;
export const fur=()=>mk({alphaToCoverage:true,uniforms:{uBreath:{value:0},uGround:{value:0},uSnow:{value:1}},vertexShader:SK+/*glsl*/`
attribute vec4 coat;attribute float shell;uniform float uBreath,uGround;uniform vec3 uPalm;varying vec3 vP,vN,vC,vR;varying float vH,vL;
void main(){float len=coat.a*.024;vec3 transformed=position,objectNormal=normal;float ribs=smoothstep(.25,.0,abs(position.z-.04))*smoothstep(.36,.46,position.y);transformed+=normal*uBreath*ribs*.012;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);vec3 N=normalize(mat3(modelMatrix)*objectNormal);vec3 back=mat3(modelMatrix)*(skinMatrix*vec4(0.,-.25,-1.,0.)).xyz;back-=N*dot(back,N);float h=shell;len*=mix(.30,1.,smoothstep(.035,.105,distance(w.xyz,uPalm)));w.xyz+=N*len*h*(1.-.28*h)+back*len*h*h*.75;w.y=max(w.y,uGround+.004+.004*h);vP=w.xyz;vN=N;vC=coat.rgb;vR=position;vH=h;vL=coat.a;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:COMMON+MOVING+/*glsl*/`uniform float uGround,uSnow;varying vec3 vP,vN,vC,vR;varying float vH,vL;
void main(){float a=1.;float n=1.;if(vH>0.){if(vL<.03)discard;vec3 g=vR*vec3(400.,400.,150.);float c=h13(floor(g)),c2=h13(floor(g*.42+7.));n=c*.75+c2*.25;vec3 fr=fract(g)-.5;float th=n*1.2-vH-dot(fr.xy,fr.xy)*.9*vH;a=smoothstep(-.02,.16,th);if(a<.05)discard;}
 vec3 N=normalize(vN);vec3 V=normalize(cameraPosition-vP);float clump=.70+.34*vn(vR.zy*vec2(24.,58.)+vR.x*40.)+.30*vn(vec2(vR.z*70.+vR.x*30.,(vR.y+vR.x)*260.));vec3 alb=vC*clump*mix(.52,1.10,vH+(vL<.3?.45*(1.-vH):0.));if(uSnow>.01){float s=vn(vR.zy*31.+vR.x*47.)*.55+vn(vR.zx*74.+vR.y*50.)*.45;float up=N.y*.42+smoothstep(.42,.60,vR.y)*.30+.1;float k=smoothstep(1.02-uSnow*.62,1.14-uSnow*.62,s+up*.75)*smoothstep(.1,.45,vH+(vL<.3?.4:0.));alb=mix(alb,vec3(.86,.89,.95)*(.85+.3*s),k*.96);}vec3 L=moving(vP,N,.35);float rim=pow(1.-max(dot(N,V),0.),2.5);vec3 col=alb*L*(1.+rim*.7)+L*rim*.02*vH;
 col*=mix(.45,1.,smoothstep(.0,.16,vP.y-uGround));${end('a')}}`});
export const eye=()=>mk({uniforms:{uOpen:{value:1}},vertexShader:SK+/*glsl*/`varying vec3 vP,vN,vL;attribute vec3 loc;attribute float kind;varying float vK;void main(){vec3 transformed=position,objectNormal=normal;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);vL=loc;vK=kind;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:COMMON+MOVING+/*glsl*/`uniform float uOpen;varying vec3 vP,vN,vL;varying float vK;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),L=moving(vP,N,.3);vec3 l=normalize(vL);vec3 col;
 if(vK<.5){float lid=mix(-.5,.46,uOpen);if(l.y>lid||l.y<-.62)col=mix(vec3(.012),vec3(.21,.205,.20),smoothstep(.0,.22,abs(l.y-lid)))*L;else{float r=length(l.xy-vec2(0.,.03));vec3 iris=mix(vec3(.25,.52,.80),vec3(.55,.78,.95),smoothstep(.2,.55,r));vec3 c=mix(vec3(.004),iris,smoothstep(.24,.29,r));c=mix(c,vec3(.02),smoothstep(.52,.60,r));col=c*L*1.25;vec3 H=normalize(normalize(FIREP-vP)+V);col+=L*pow(max(dot(N,H),0.),90.)*2.5;H=normalize(normalize(LAMPP-vP)+V);col+=L*pow(max(dot(N,H),0.),90.)*1.5;}}
 else{vec3 H=normalize(normalize(FIREP-vP)+V);col=vec3(.012)*L+L*pow(max(dot(N,H),0.),14.)*.08;}${end()}}`});
// clothes, hands and anything else you carry
export const gear=()=>mk({uniforms:{uSnow:{value:1}},vertexShader:`attribute vec4 coat;varying vec3 vP,vN,vO,vNo;varying vec4 vC;void main(){vO=position;vNo=normal;vC=coat;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:COMMON+BUMP+MOVING+/*glsl*/`uniform float uSnow;varying vec3 vP,vN,vO,vNo;varying vec4 vC;void main(){float k=floor(vC.a+.5);vec3 a=abs(vNo);vec2 uv=a.x>a.z&&a.x>a.y?vO.zy:a.y>a.z?vO.xz:vO.xy;float sc=k<4.5?3.2:k<5.5?2.4:3.;vec3 t=texture(uTex,vec3(uv*sc,min(k,7.))).rgb;vec3 N0=normalize(vN);vec3 N=bump(N0,vP,uv*sc,t.gb*2.-1.,k>7.5?.12:.9);
 vec3 alb=vC.rgb*(k>7.5?.9+.2*t.r:t.r*2.1);float n=vn(vO.xy*17.+vO.z*15.)*.45+vn(vO.xy*61.+vO.z*47.)*.3+vn(vO.zy*170.+vO.x*140.)*.25;float s=smoothstep(1.02-uSnow*.42,1.40-uSnow*.46,n+max(N0.y,0.)*.30+.06)*smoothstep(0.,.08,uSnow)*step(k,7.5);alb=mix(alb,vec3(.62,.65,.71),s*.93);
 vec3 L=moving(vP,N,k>7.5?.45:.3);vec3 col=alb*L;if(k>7.5){float fr=pow(1.-max(dot(N,normalize(cameraPosition-vP)),0.),2.);col+=alb*vec3(1.,.35,.2)*L*fr*.35;}if(k>6.5&&k<7.5){vec3 H=normalize(normalize(FIREP-vP)+normalize(cameraPosition-vP));col+=L*pow(max(dot(N,H),0.),18.)*.12;}${end()}}`,side:T.DoubleSide});
// bare skin over jointed bones: nails, folds, blood under the surface. uSkin is the one place its colour lives
export const skin=()=>mk({uniforms:{uB:{value:Array.from({length:32},()=>new T.Matrix4())},uCurl:{value:0}},vertexShader:`attribute vec4 hw,hb,aF,aM;uniform mat4 uB[32];varying vec3 vP,vN,vR;varying vec4 vF,vM;void main(){mat4 A=uB[int(hb.x)]*hw.x+uB[int(hb.y)]*hw.y+uB[int(hb.z)]*hw.z+uB[int(hb.w)]*hw.w;vR=position;vF=aF;vM=aM;vec4 w=modelMatrix*(A*vec4(position,1.));vP=w.xyz;vN=normalize(mat3(modelMatrix)*(mat3(A)*normal));gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:COMMON+MOVING+/*glsl*/`uniform vec3 uSkin;uniform float uCurl;varying vec3 vP,vN,vR;varying vec4 vF,vM;
// skin's fine net of lines: distance to the nearest edges of small uneven cells
float net(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h12(i+g),h12(i+g+41.7));float d=length(g+o*.9-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return smoothstep(0.,.35,b-a);}
float line(float x,float w){return exp(-x*x/(w*w));}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);float dist=length(cameraPosition-vP),q=vF.x,back=smoothstep(-.1,.5,vF.w),pal=vM.z;
 float wob=(vn(vR.xz*95.)-.5)*.8+(vn(vR.xz*300.)-.5)*.2,px=max(length(fwidth(vR)),1e-6);
 // folds over the knuckles, creases beneath the joints, and the lines of the palm (heights in metres)
 float k1=line(q-1.,.13),k2=line(q-2.,.12),fold=(k1+k2*.7)*back*(1.-.75*uCurl);float w=abs(sin((q*(q<1.5?.034:.024))*1750.+wob*7.+vF.y*vF.y*.7)),fine=smoothstep(.0007,.00022,px);fold*=fine*smoothstep(.12,.55,vn(vec2(vF.y*2.6,q*26.)));float h=-fold*pow(1.-w,2.)*.00030;
 float cr=line(q-1.+wob*.05,.030)+line(q-1.07+wob*.06,.022)*.6+line(q-2.+wob*.05,.034)+line(q-.36+wob*.06,.030)*.8;cr*=smoothstep(.2,.7,pal)*step(.2,q);
 vec2 r=vR.xz;float hand=smoothstep(.05,-.05,q)*smoothstep(.4,.8,pal);float life=line(length(r-vec2(-.052,.030))-.041-wob*.003,.0009),head=line(r.y-.018-(r.x+.02)*.42-wob*.004,.0010)*smoothstep(-.032,-.024,r.x)*smoothstep(.034,.018,r.x),heart=line(r.y-.004-pow(max(r.x+.022,0.),1.6)*2.3-wob*.003,.0010)*smoothstep(-.020,-.010,r.x);float pl=max(max(life*smoothstep(.066,.055,r.y)*smoothstep(-.004,.004,r.y),head),heart)*hand;
 float wr=(line(r.y-.0745-wob*.003,.0009)+line(r.y-.0805-wob*.003,.0008)*.7)*smoothstep(.3,.8,pal);float crease=min(1.,cr+pl+wr);h-=crease*.00022;
 float near=smoothstep(.00042,.00012,px);float cell=near>.01?net(vec2(vR.x+vR.y*.7,vR.z*.75)*980.):.7;h+=(cell-.7)*.000016*near*(1.-.4*pal);
 // the nail
 float e=pow(abs(vF.y),2.6)+pow(abs(vF.z),3.),aa=max(fwidth(e),.02),nail=(1.-smoothstep(1.-aa,1.+aa,e))*step(0.,vF.w)*step(1.8,q);float rim=exp(-pow((e-1.12)/.22,2.))*step(0.,vF.w)*step(1.8,q);h=mix(h,0.,nail);h-=rim*.00030*smoothstep(1.1,.2,vF.z);
 vec3 dx=dFdx(vP),dy=dFdy(vP),p1=cross(dy,N),p2=cross(N,dx);float det=dot(dx,p1);vec3 g=sign(det)*(dFdx(h)*p1+dFdy(h)*p2);g/=max(abs(det),1e-9);g/=1.+length(g)*1.3;N=normalize(N-g);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.05);
 // colour: a little uneven, redder where the blood is close, paler in the palm
 float m=vn(vR.xz*75.+vR.y*40.)*.6+vn(vR.xz*210.+3.)*.4;vec3 alb=uSkin*(.88+.26*m);alb=mix(alb,alb*vec3(.93,1.0,1.10),smoothstep(.55,.75,vn(vR.xz*48.+11.))*(1.-pal)*.5);alb=mix(alb,alb*vec3(1.08,.80,.76),vM.y*(.45+.35*m));alb=mix(alb,alb*vec3(1.09,1.05,1.0),pal*.55);alb*=1.-.05*smoothstep(.62,.8,vn(vR.xz*520.))*(1.-pal);alb*=mix(1.,.93,(1.-cell)*near*.6);alb=mix(alb,alb*vec3(.66,.50,.44),max(crease*.42,fold*pow(1.-w,2.)*.60));
 vec3 bed=uSkin*vec3(1.12,1.0,1.0);bed=mix(bed,uSkin*vec3(1.25,1.3,1.35),smoothstep(-.52,-.62,vF.z+vF.y*vF.y*.35)*.6);bed=mix(bed,uSkin*vec3(1.4,1.62,1.9),smoothstep(.60,.68,vF.z+vF.y*vF.y*.22));alb=mix(alb,bed,nail);alb*=1.-rim*.34;
 float ao=mix(vM.x,1.,.12);ao*=1.-uCurl*.55*pal*smoothstep(-.3,.6,1.-abs(q-1.)*.4);
 // light goes a little way in: the edge of the shadow is warm
 vec3 L=moving(vP,N,.22),S=moving(vP,normalize(vN),.75);vec3 col=alb*mix(L,S*vec3(1.05,.62,.50),vec3(.34,.20,.16))*ao;float fr=pow(1.-max(dot(N,V),0.),3.);col+=alb*vec3(1.,.42,.26)*S*fr*.22*ao;
 // the sheen of firelight and lamplight on it
 float gl=mix(26.,95.,nail),sa=mix(.055,.26,nail)*(.75+.5*m)*mix(1.,.7,crease)*ao;vec3 Lf=FIREP-vP,Ll=LAMPP-vP;float rf=dot(Lf,Lf),rl=dot(Ll,Ll);Lf/=sqrt(rf);Ll/=sqrt(rl);
 col+=FIREC*uFire*1.15/max(rf,.16)*pow(max(dot(N,normalize(Lf+V)),0.),gl)*sa*step(0.,dot(N,Lf))*(1.+2.*fr)+LAMPC*uLamp*.75/max(rl,.16)*pow(max(dot(N,normalize(Ll+V)),0.),gl)*sa*step(0.,dot(N,Ll))*(1.+2.*fr);${end()}}`,side:T.DoubleSide});
// your own body, bent at the waist, hips and knees; whatever is under the covers is left out
export const sleeper=()=>{const m=gear();m.uniforms.uSnow.value=0;m.uniforms.uB={value:Array.from({length:6},()=>new T.Matrix4())};m.uniforms.uClip={value:0};
 m.vertexShader=`attribute vec4 coat;attribute vec3 bend;uniform mat4 uB[6];varying vec3 vP,vN,vO,vNo;varying vec4 vC;void main(){vO=position;vNo=normal;vC=coat;int k=position.x>0.?0:1;vec4 p=vec4(position,1.);mat4 A=uB[0]*(1.-bend.x)+uB[1]*bend.x;A=A*(1.-bend.y)+uB[2+k]*bend.y;A=A*(1.-bend.z)+uB[4+k]*bend.z;vec4 w=A*p;vP=w.xyz;vN=normalize(mat3(A)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
 m.fragmentShader=m.fragmentShader.replace('uniform float uSnow;','uniform float uSnow,uFold,uClip;').replace('vec3 alb=vC.rgb*(','vec3 cc=vC.rgb;if(k<5.5&&k>4.5&&cc.r>cc.b*2.2&&cc.r>cc.g*2.){vec2 q=abs(fract(vec2(vO.x,vO.y-vO.z*.8)*vec2(22.,24.)+vec2(.5,.1))-.5),w=fwidth(vO.xy)*24.;vec2 s=1.-smoothstep(vec2(.21)-w,vec2(.21)+w,q);cc*=mix(mix(1.,.45,max(s.x,s.y)),.12,s.x*s.y);cc*=mix(1.,.35,1.-smoothstep(.003,.006,abs(vO.x)));}vec3 alb=cc*(').replace('void main(){','void main(){if(uClip>.5&&vP.z<.13-uFold*mix(1.,.62,clamp((vP.x-1.24)/1.3,0.,1.))&&vP.y<1.3)discard;');return m};
// firewood, from fresh to glowing
export const wood=()=>mk({uniforms:{uBurn:{value:0}},vertexShader:`varying vec3 vP,vN,vO;varying vec2 vU;varying float vCap;void main(){vO=position;vU=uv;vCap=step(.8,abs(normal.x));vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:COMMON+BUMP+MOVING+/*glsl*/`uniform float uBurn;varying vec3 vP,vN,vO;varying vec2 vU;varying float vCap;void main(){float ang=atan(vO.y,vO.z)/6.2832;vec2 uv=vCap>.5?vO.yz*1.5:vec2(vO.x*1.3,ang);vec3 t=texture(uTex,vec3(uv,vCap>.5?7.:1.)).rgb;vec3 N=normalize(vN);if(vCap<.5)N=bump(N,vP,uv,t.gb*2.-1.,.9);
 float rg=vCap*(.8+.2*sin(length(vO.yz)*420.));vec3 fresh=mix(vec3(.066,.046,.033)*t.r*2.2,vec3(.17,.105,.055)*rg,vCap);float split=smoothstep(.15,.18,ang)*smoothstep(.36,.33,ang)*(1.-vCap);fresh=mix(fresh,vec3(.15,.088,.042)*t.r*2.,split);
 vec3 alb=mix(fresh,vec3(.018,.014,.012),smoothstep(.0,.35,uBurn));vec3 col=alb*moving(vP,N,.25);
 float n=fbm(vec2(vO.x*22.,ang*9.)+uTime*.04),q=fbm(vec2(vO.x*60.,ang*24.)-uTime*.1);float heat=smoothstep(.75-uBurn*.42,1.0-uBurn*.35,n*.7+q*.5+.12*uBurn)*(.7+.3*sin(uTime*1.3+n*15.))*smoothstep(.02,.3,uBurn);col+=vec3(1.5,.30,.045)*heat*heat*2.6*uCoal+vec3(.3,.03,0.)*heat*min(uCoal*1.6,1.);${end()}}`});
// the cloud of snow a dog throws off
export const flurry=()=>mk({transparent:true,depthWrite:false,uniforms:{uT0:{value:-99},uAt:{value:new T.Vector4()}},vertexShader:/*glsl*/`attribute vec4 r;attribute vec3 r2;uniform float uTime,uPx,uT0;uniform vec4 uAt;varying float vA;varying vec3 vW;
void main(){float st=r.x*1.5;float t=uTime-uT0-st;float life=.55+.4*r.y;float along=mix(.38,-.42,clamp(r.x*1.15+r.z*.25-.12,0.,1.));float a=r2.x*6.2832;vec3 dir=vec3(cos(a),abs(sin(a))*.9+.1,(r2.y-.5)*.9);vec3 p=vec3(0.,.50,along)+vec3(dir.x*.14,dir.y*.13,0.);p+=dir*(1.0+1.5*r.w)*t*vec3(1.,.95,1.);p.y-=2.6*t*t;float c=cos(uAt.w),s=sin(uAt.w);vec3 w=uAt.xyz+vec3(p.x*c+p.z*s,max(p.y,.01),-p.x*s+p.z*c);vW=w;vA=(t>0.&&t<life*1.5)?smoothstep(life*1.5,life*.7,t):0.;vec4 mv=viewMatrix*vec4(w,1.);gl_Position=vA>0.?projectionMatrix*mv:vec4(2.,2.,2.,1.);gl_PointSize=clamp((.006+.016*r2.z*r2.z)*projectionMatrix[1][1]*uPx/max(-mv.z,.05),1.5,40.);}`,
fragmentShader:COMMON+MOVING+/*glsl*/`varying float vA;varying vec3 vW;void main(){float a=smoothstep(1.,.2,length(gl_PointCoord-.5)*2.)*vA*.9;if(a<.01)discard;vec3 col=vec3(.8,.84,.92)*(moving(vW,vec3(0.,.8,.6),.8)+.03);${end('a')}}`});
export const shadow=()=>mk({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{uA:{value:.6}},vertexShader:`varying vec2 vU;void main(){vU=position.xz*2.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,fragmentShader:`uniform float uA;varying vec2 vU;void main(){float a=smoothstep(1.,.15,length(vU))*uA;gl_FragColor=vec4(0.,0.,0.,a);}`});
export const fade=()=>new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{a:{value:0}},vertexShader:`void main(){gl_Position=vec4(position.xy*2.,0.,1.);}`,fragmentShader:`uniform float a;void main(){gl_FragColor=vec4(0.,0.,0.,a);}`});
// bed furs: the same light as the room, grown into hair in layers
export const pelt=()=>mk({alphaToCoverage:true,side:T.DoubleSide,vertexShader:/*glsl*/`
attribute vec4 tint,bake;attribute float shell;uniform float uFold,uLump;varying vec3 vP,vN,vC;varying vec2 vU;varying vec4 vB;varying float vH,vL;
// the same sum as fold() in bed.js
vec3 fold(vec3 p){float y0=p.y,s=smoothstep(-1.05,.02,p.z),w=mix(1.,.62,clamp((p.x-1.24)/1.3,0.,1.)),b=s*smoothstep(.38,.70,p.y);p.z-=uFold*s*w;p.y+=uFold*b*(.42*s*(1.-s)-.075*s+.022*sin(p.z*31.+p.x*6.));float c=(p.x-mix(2.14,1.89,smoothstep(-.75,-.30,p.z)))/.25;p.y+=uLump*.115*exp(-c*c)*smoothstep(-1.02,-.72,p.z)*smoothstep(.45,.68,y0);return p;}
void main(){float len=tint.a*1.02*.050;float h=shell;vec3 N=normalize(normal);vec3 lay=vec3(.25*sin(position.z*9.+position.x*4.),-.55,-.75+.4*sin(position.x*7.));lay-=N*dot(lay,N);vec3 p=(uFold+uLump>0.?fold(position):position)+N*len*h*(1.-.30*h)+lay*len*h*h*.62;vP=p;vN=N;vC=tint.rgb*tint.rgb;vU=uv;vH=h;vL=tint.a;vB=pow(bake,vec4(2.5))*vec4(6.,6.,3.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:COMMON+/*glsl*/`varying vec3 vP,vN,vC;varying vec2 vU;varying vec4 vB;varying float vH,vL;
void main(){float d=length(cameraPosition-vP);float tuft=vn(vU*vec2(26.,19.))*.6+vn(vU*vec2(63.,47.)+4.)*.4;float a=1.,n=1.;if(vH>0.){vec2 g=vU*300.;float c=h12(floor(g)),c2=h12(floor(g*.37)+9.);n=c*.6+c2*.4;vec2 f=fract(g)-.5;float th=n*.75+tuft*.62-vH-dot(f,f)*.8*vH*smoothstep(3.,.8,d);a=smoothstep(-.02,.15,th);if(a<.05)discard;}
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP),Lf=normalize(FIREP-vP),Ll=normalize(LAMPP-vP);vec3 q=vec3(tuft-.5,0.,vn(vU*31.+7.)-.5)*.9;
 float f=max(vB.x*(1.+dot(q,Lf)),0.)*uFire+.012*vB.w*uFire,l=max(vB.y*(1.+dot(q,Ll)),0.)*uLamp,k=vB.z*(1.+uDawn*9.)+uDawn*.05*vB.w;vec3 L=FIREC*f+LAMPC*l+MOONC*k;
 vec3 alb=vC*mix(.30,1.32,vH)*(.72+.55*n)*(.75+.5*tuft);float rim=pow(1.-abs(dot(N,V)),2.5);vec3 col=alb*L*(1.+rim*.8)+L*rim*.018*vH;${end('a')}}`});
export const plaque=()=>mk({uniforms:{uMap:{value:null}},vertexShader:`varying vec3 vP,vN;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vU=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:COMMON+MOVING+`uniform sampler2D uMap;varying vec3 vP,vN;varying vec2 vU;void main(){vec3 t=texture2D(uMap,vU).rgb;vec3 col=t*t*moving(vP,normalize(vN),.4);${end()}}`});
export const kibble=()=>mk({uniforms:{uWet:{value:0}},vertexShader:`attribute vec3 tone;varying vec3 vP,vN,vT,vO;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;vO=position;vT=tone;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:COMMON+MOVING+`uniform float uWet;varying vec3 vP,vN,vT,vO;void main(){vec3 N=normalize(vN);float n=vn(vO.xy*420.+vO.z*300.)*.6+vn(vO.zy*900.)*.4;vec3 L=moving(vP,N,.35);vec3 col=vT*(.72+.55*n)*L*mix(.45,1.,smoothstep(-.7,.5,N.y));vec3 H=normalize(normalize(LAMPP-vP)+normalize(cameraPosition-vP));col+=L*uWet*pow(max(dot(N,H),0.),22.)*.16;${end()}}`});

// a curl of steam, or a wisp of smoke from a wick
export const steam=()=>mk({transparent:true,depthWrite:false,uniforms:{uFrom:{value:new T.Vector3()},uAmt:{value:0},uBig:{value:1}},vertexShader:/*glsl*/`
attribute vec4 r;uniform float uTime,uAmt,uBig;uniform vec3 uHead,uFrom;varying vec2 vU;varying float vA,vS;varying vec3 vW;void main(){float k=fract(uTime*.30+r.x);vec3 c=uFrom+vec3(.018*sin(k*7.+r.y*6.+uTime*.4)*k*2.,k*.30,.018*cos(k*6.+r.z*6.)*k*2.)*uBig;vec3 f=normalize(uHead-c),x=normalize(cross(vec3(0,1,0),f)),y=cross(f,x);float s=(.014+k*.060)*uBig;float a=r.z*6.28+k*1.5;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy;vU=position.xy*2.;vS=r.y;vW=c;vA=smoothstep(0.,.12,k)*pow(1.-k,1.6)*uAmt;gl_Position=projectionMatrix*viewMatrix*vec4(c+(x*q.x+y*q.y)*s*2.,1.);}`,
fragmentShader:COMMON+MOVING+/*glsl*/`varying vec2 vU;varying float vA,vS;varying vec3 vW;void main(){float r=length(vU);float n=fbm(vU*1.7+vS*20.+uTime*.12);float a=smoothstep(1.,.1,r+(n-.5)*1.0)*vA*.20;if(a<.003)discard;vec3 col=vec3(.62)*(moving(vW,vec3(0.,1.,0.),1.)+.004);${end('a')}}`});
