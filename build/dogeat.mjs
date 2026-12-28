// Feed Balto and photograph the trip to the bowl; then the bed.
import fs from 'node:fs';import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:900,height:640}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));p.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.text().slice(0,600)));
await p.goto('http://localhost:8137/?test');await p.waitForFunction(()=>window.cabin&&!document.getElementById('go').hidden,null,{timeout:120000});
await p.evaluate(()=>{const c=cabin;c.R.setAnimationLoop(null);let n=performance.now();window.run=s=>{for(let i=0;i<s*40;i++){n+=25;c.frame(n)}};document.body.classList.add('in');c.begin();window.look=(e,t,f=40)=>{const k=c.cam.clone();k.position.set(...e);k.lookAt(...t);k.fov=f;k.updateProjectionMatrix();k.updateMatrixWorld();c.U.uHead.value.copy(k.position);c.R.render(c.scene,k)};run(2);c.goTo(-.9,-.6,0);c.dog.pos.set(0,0,.6);run(1);let k=0;while(c.dog.state!=='lie'&&k++<120)run(.5);run(5)});
const at=async(n,...a)=>fs.writeFileSync('shots/'+n+'.png',Buffer.from((await p.evaluate(a=>{look(...a);return document.getElementById('view').toDataURL('image/png')},a)).split(',')[1],'base64'));
const st=()=>p.evaluate(()=>[cabin.dog.state,cabin.dog.food.toFixed(2),cabin.dog.lie.toFixed(2),cabin.dog.pos.x.toFixed(2),cabin.dog.pos.z.toFixed(2)].join());
const E=[-.35,1.25,.7],L=[.95,.35,1.8];console.log('before',await st());
await p.evaluate(()=>{const t=cabin.THINGS.find(t=>t.id==='bowl');window.say0=t.say();t.act();run(1.45)});console.log(await p.evaluate(()=>say0));await at('e0',E,L,45);await p.evaluate(()=>run(1.6));await at('e1',E,L,45);console.log('poured',await st());
await p.evaluate(()=>run(1));await at('e2',[1.1,1.3,.6],[-.2,.2,-.5],50);
let k=0;while(!(await st()).startsWith('eat')&&k++<80)await p.evaluate(()=>run(.25));console.log('reached after',k*.25,await st());await p.evaluate(()=>run(2.5));await at('e3',E,L,40);await at('e4',[2.0,.7,1.2],[.93,.3,1.75],40);await p.evaluate(()=>run(5));console.log(await st());
k=0;while(!(await st()).startsWith('lie')&&k++<160)await p.evaluate(()=>run(.25));console.log('back after',k*.25,await st());await p.evaluate(()=>run(6));await at('e5',[1.1,1.3,.6],[-.2,.2,-.5],50);
await at('b0',[.35,1.5,-.6],[1.9,.6,-.1],60);await at('b1',[1.88,.98,.2],[.6,.75,-1.6],75);await at('b2',[1.1,1.0,.0],[1.9,.72,.1],45);await p.evaluate(()=>{cabin.lamp();run(4)});await at('b3',[1.88,.98,.2],[.2,.75,-1.6],80);await at('b4',[-1.2,1.3,-.9],[-2.7,1.35,-1.15],55);
// in bed: pat it
await p.evaluate(()=>{cabin.lamp();run(1);cabin.rest('bed');run(2);const t=cabin.THINGS.find(t=>t.id==='pat');t.act()});let log='';const seen={};for(let i=0;i<500;i++){const s=await p.evaluate(()=>{run(.1);return[cabin.dog.state,cabin.dog.t]});if(s[0]!==log){log=s[0];console.log((i*.1).toFixed(1),await st(),await p.evaluate(()=>cabin.dog.y.toFixed(2)))}
 const C=[.2,1.35,.9],T=[1.2,.6,-.75];if(s[0]==='aim'&&s[1]>.4&&!seen.a){seen.a=1;await at('j0',C,T,52)}if(s[0]==='leap'&&s[1]>.18&&!seen.l){seen.l=1;await at('j1',C,T,52)}if(s[0]==='leap'&&s[1]>.36&&!seen.m){seen.m=1;await at('j2',C,T,52)}if(s[0]==='bedcircle'&&s[1]>1&&!seen.c){seen.c=1;await at('j3',C,T,52)}if(s[0]==='bedlie'&&s[1]>5){break}}
await at('j4',[.7,1.35,.2],[1.75,.75,-.75],45);await at('j5',[1.88,.98,.2],[1.3,.75,-1.6],78);await p.evaluate(()=>run(24));await at('j6',[1.88,1.0,.2],[1.6,.78,-.8],60);
await p.evaluate(()=>{cabin.rise();run(2)});log='';for(let i=0;i<500;i++){const s=await p.evaluate(()=>{run(.1);return cabin.dog.state});if(s!==log){log=s;console.log('up',(i*.1).toFixed(1),await st())}if(s==='lie')break}
await b.close();
