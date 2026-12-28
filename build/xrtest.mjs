import fs from 'node:fs';import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1400,height:760}});p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,400))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,700)));
await p.addInitScript({content:fs.readFileSync('node_modules/iwer/build/iwer.js','utf8')+';window.dev=new IWER.XRDevice(IWER.metaQuest3);dev.installRuntime({forceInstall:true});dev.stereoEnabled=true;dev.position.set(0,1.65,0);'});
await p.goto('http://localhost:8137/?test');await p.waitForFunction(()=>window.cabin&&!document.getElementById('go').hidden,null,{timeout:120000});
console.log('VR button shown:',await p.isVisible('#vr'));await p.click('#vr');const w=ms=>p.waitForTimeout(ms);await w(3500);
const st=async t=>console.log(t,JSON.stringify(await p.evaluate(()=>({...cabin.state,pres:cabin.R.xr.isPresenting,dog:cabin.dog.state,dp:[cabin.dog.pos.x.toFixed(1),cabin.dog.pos.z.toFixed(1)],note:document.getElementById('note').textContent.slice(0,80),snd:cabin.snd.ready}))));
await st('start');await p.screenshot({path:'shots/x1.png'});
// walk with the left stick toward the porch, steering by head yaw
const face=(x,z)=>p.evaluate(([x,z])=>{const h=cabin.state.head,r=cabin.rig.rotation.y,a=Math.atan2(-(x-h[0]),-(z-h[2]))-r;dev.quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2))},[x,z]);
const go=async(x,z)=>{for(let i=0;i<60;i++){await face(x,z);await p.evaluate(()=>dev.controllers.left.updateAxes('thumbstick',0,-1));await w(200);const h=await p.evaluate(()=>cabin.state.head);if(Math.hypot(h[0]-x,h[2]-z)<.3)break}await p.evaluate(()=>dev.controllers.left.updateAxes('thumbstick',0,0))};
await go(-1.5,7);await go(0,5);await go(0,2.9);await p.screenshot({path:'shots/x2.png'});await go(0,.9);await st('inside');
const press=async(c,id)=>{await p.evaluate(([c,id])=>dev.controllers[c].updateButtonValue(id,1),[c,id]);await w(150);await p.evaluate(([c,id])=>dev.controllers[c].updateButtonValue(id,0),[c,id]);await w(900)};
await press('right','a-button');await st('A pressed');await w(9000);await face(.1,-2);await w(500);await p.screenshot({path:'shots/x3.png'});
// point at the lamp and pull the trigger
await p.evaluate(()=>{const c=dev.controllers.right,h=cabin.state.head,r=cabin.rig;const o=new (h.constructor)();c.position.set(dev.position.x+.2,1.2,dev.position.z);});await w(200);
await p.evaluate(()=>{const c=dev.controllers.right,V=cabin.V,o=cabin.V(c.position.x,c.position.y,c.position.z);cabin.rig.updateMatrixWorld();const wpos=o.clone().applyMatrix4(cabin.rig.matrixWorld);const d=V(-.86,.93,1.92).sub(wpos).normalize();const inv=cabin.rig.quaternion.clone().invert();d.applyQuaternion(inv);const q=cabin.rig.quaternion.clone().setFromUnitVectors(V(0,0,-1),d);c.quaternion.set(q.x,q.y,q.z,q.w)});await w(200);
await press('right','trigger');await st('trigger at lamp');
await press('right','b-button');await w(900);await st('resting');await p.screenshot({path:'shots/x4.png'});
await p.evaluate(()=>{dev.position.set(0,.45,0)});await w(3200);await st('really lying down');
await press('right','b-button');await w(800);await st('up');await p.evaluate(()=>dev.position.set(0,1.65,0));await w(16000);await st('later');
await p.evaluate(()=>dev.controllers.right.updateAxes('thumbstick',1,0));await w(200);await p.evaluate(()=>dev.controllers.right.updateAxes('thumbstick',0,0));await st('turned');
await b.close();
