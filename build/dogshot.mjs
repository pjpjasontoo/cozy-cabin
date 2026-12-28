import fs from 'node:fs';process.argv[2]='none';
import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:900,height:640}});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
await p.goto('http://localhost:8137/?test');await p.waitForFunction(()=>window.cabin&&!document.getElementById('go').hidden,null,{timeout:120000});
await p.evaluate(()=>{const c=cabin;c.R.setAnimationLoop(null);let t=performance.now();const real=c.R.render.bind(c.R);window.run=(s,mv)=>{c.R.render=()=>{};for(let i=0;i<s*30;i++){mv?.(i/30);c.frame(t+=33.3)}c.R.render=real;c.frame(t+=1)};
 window.view=(ox,oy,oz,ty)=>{const d=c.dog.g.position,e=c.V(d.x+ox,d.y+oy,d.z+oz);const k=c.cam.clone();k.position.copy(e);k.lookAt(d.x,d.y+ty,d.z);k.fov=36;k.updateProjectionMatrix();k.updateMatrixWorld();c.U.uHead.value.copy(e);real(c.scene,k)};document.body.classList.add('in');c.begin();run(1)});
const snap=async n=>{const d=await p.evaluate(()=>document.getElementById('view').toDataURL('image/png'));fs.writeFileSync('shots/'+n+'.png',Buffer.from(d.split(',')[1],'base64'))};
const shot=async(n,a)=>{const d=await p.evaluate(a=>{view(...a);return document.getElementById('view').toDataURL('image/png')},a);fs.writeFileSync('shots/'+n+'.png',Buffer.from(d.split(',')[1],'base64'))};
await p.evaluate(()=>run(4));await shot('d_stand',[1.5,.5,1.4,.42]);await shot('d_front',[1.6,.75,-.9,.55]);
await p.evaluate(()=>{const c=cabin;c.goTo(0,3.2);run(1.2)});await shot('d_walk',[1.9,.5,.4,.4]);await p.evaluate(()=>run(1.0));await shot('d_walk2',[1.9,.5,.4,.4]);
await p.evaluate(()=>{cabin.goTo(-.9,.7);run(3)});console.log(await p.evaluate(()=>JSON.stringify([cabin.dog.state,cabin.dog.pos])));
for(let i=0;i<14;i++){const s=await p.evaluate(()=>{run(1.5);return cabin.dog.state});if(s==='lie')break}
await p.evaluate(()=>run(1.2));await shot('d_lie0',[-1.2,.9,1.3,.2]);await p.evaluate(()=>run(4));await shot('d_lie1',[-1.2,.9,1.3,.2]);await shot('d_lie2',[-1.7,.6,.3,.2]);await p.evaluate(()=>run(26));await shot('d_sleep',[-1.2,.9,1.3,.15]);await shot('d_sleep2',[-1.1,.45,.35,.12]);await shot('d_sleep3',[0.1,1.6,1.0,.1]);
console.log(await p.evaluate(()=>JSON.stringify([cabin.dog.state,cabin.dog.pos,cabin.dog.yaw,cabin.state])));await b.close();
