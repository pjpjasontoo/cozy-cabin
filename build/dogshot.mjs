import fs from 'node:fs';process.argv[2]='none';
import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:900,height:640}});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
await p.goto('http://localhost:8137/?test');await p.waitForFunction(()=>window.cabin&&!document.getElementById('go').hidden,null,{timeout:120000});
await p.evaluate(()=>{const c=cabin;c.R.setAnimationLoop(null);let t=performance.now();const real=c.R.render.bind(c.R);window.run=(s,mv)=>{c.R.render=()=>{};for(let i=0;i<s*30;i++){mv?.(i/30);c.frame(t+=33.3)}c.R.render=real;c.frame(t+=1)};
 window.view=(ox,oy,oz,ty)=>{const d=c.dog.g.position,e=c.V(d.x+ox,d.y+oy,d.z+oz);const k=c.cam.clone();k.position.copy(e);k.lookAt(d.x,d.y+ty,d.z);k.fov=36;k.updateProjectionMatrix();k.updateMatrixWorld();c.U.uHead.value.copy(e);real(c.scene,k)};document.body.classList.add('in');c.begin();run(1)});
const snap=async n=>{const d=await p.evaluate(()=>document.getElementById('view').toDataURL('image/png'));fs.writeFileSync('shots/'+n+'.png',Buffer.from(d.split(',')[1],'base64'))};
const shot=async(n,a)=>{const d=await p.evaluate(a=>{view(...a);return document.getElementById('view').toDataURL('image/png')},a);fs.writeFileSync('shots/'+n+'.png',Buffer.from(d.split(',')[1],'base64'))};
await p.evaluate(()=>{window.look=(e,t,f=40)=>{const c=cabin,k=c.cam.clone();k.position.set(...e);k.lookAt(...t);k.fov=f;k.updateProjectionMatrix();k.updateMatrixWorld();c.U.uHead.value.copy(k.position);c.R.render(c.scene,k)}});
const at=async(n,...a)=>{const d=await p.evaluate(a=>{look(...a);return document.getElementById('view').toDataURL('image/png')},a);fs.writeFileSync('shots/'+n+'.png',Buffer.from(d.split(',')[1],'base64'))};
await p.evaluate(()=>run(4));await shot('d_out',[1.5,.6,1.2,.42]);
await p.evaluate(()=>{const c=cabin;c.goTo(0,3.2);run(5);c.swing(true);run(1.5);c.goTo(-.7,.6)});
for(let i=0;i<200;i++){const s=await p.evaluate(()=>{run(.1);return[cabin.dog.state,cabin.dog.t]});if(s[0]==='shake'){break}}
await shot('d_sh0',[1.6,.75,.35,.42]);await p.evaluate(()=>run(1.0));await shot('d_sh1',[1.6,.75,.35,.42]);await p.evaluate(()=>run(.43));await shot('d_sh2',[1.6,.75,.35,.42]);await p.evaluate(()=>run(1.2));await shot('d_sh3',[1.6,.75,.35,.42]);
await p.evaluate(()=>{cabin.dress();run(3)});await at('g_hung',[-.5,1.45,.5],[-.82,1.1,2.2],50);
await p.evaluate(()=>{const c=cabin,g=new c.worn.body.constructor(c.worn.on,c.worn.mat),h=new c.worn.body.constructor(c.worn.off,c.worn.mat);g.position.set(-.35,1.2,0);h.position.set(-.1,1.2,0);g.rotation.y=.5;h.rotation.y=.5;c.scene.add(g,h);window.gg=[g,h]});await at('g_hands',[-.2,1.4,-.75],[-.15,1.17,.05],42);await p.evaluate(()=>gg.forEach(g=>cabin.scene.remove(g)));
await p.evaluate(()=>{cabin.feed();run(22);cabin.feed();run(22);cabin.feed();run(24)});await at('g_fire',[-.3,1.0,.6],[-.15,.55,-1.8],46);await shot('d_lie',[1.5,.8,.9,.15]);await at('g_table',[.7,1.5,.7],[2.1,.7,1.9],55);await at('g_left',[.4,1.6,-.3],[-2.5,.9,1.2],60);
await b.close();
