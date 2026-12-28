// Pictures of undressing, from your own eyes and from across the room, plus the stove.
import fs from 'node:fs';import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:900,height:640}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));
await p.goto('http://localhost:8137/?test');await p.waitForFunction(()=>window.cabin&&!document.getElementById('go').hidden,null,{timeout:120000});
await p.evaluate(()=>{const c=cabin;c.R.setAnimationLoop(null);let n=performance.now();window.run=s=>{for(let i=0;i<s*40;i++){n+=25;c.frame(n)}};document.body.classList.add('in');c.begin();
 window.look=(e,t,f=40)=>{const k=c.cam.clone();k.position.set(...e);k.lookAt(...t);k.fov=f;k.updateProjectionMatrix();k.updateMatrixWorld();c.U.uHead.value.copy(k.position);c.R.render(c.scene,k)};run(2);c.goTo(-.4,.6,0);run(1)});
const save=async(n)=>fs.writeFileSync('shots/'+n+'.png',Buffer.from((await p.evaluate(()=>document.getElementById('view').toDataURL('image/png'))).split(',')[1],'base64'));
const at=async(n,...a)=>{fs.writeFileSync('shots/'+n+'.png',Buffer.from((await p.evaluate(a=>{look(...a);return document.getElementById('view').toDataURL('image/png')},a)).split(',')[1],'base64'))};
const own=async n=>{fs.writeFileSync('shots/'+n+'.png',Buffer.from((await p.evaluate(()=>{const c=cabin;c.R.render(c.scene,c.cam);return document.getElementById('view').toDataURL('image/png')})).split(',')[1],'base64'))};
if(!process.argv[2]||process.argv[2]==='stove'){await at('s_stove',[.7,1.5,1.2],[2.3,1.05,1.7],52);await at('s_stove2',[1.45,1.6,1.3],[2.5,1.45,1.65],50);await at('s_peg',[-.6,1.5,.2],[-.8,1.2,2.2],50)}
if(process.argv[2]!=='stove'){await p.evaluate(()=>{cabin.dress();run(.4)});let i=0;for(const t of[1.2,2.1,3.5,4.0,4.6,5.0,5.6,7.0,8.9,9.5,10.0,10.6,11.2,12.6,13.2,14.3]){await p.evaluate(t=>{let k=0;while(cabin.robe.t<t&&k++<900)run(.025)},t);await own('o'+i);await at('w'+i,[.75,1.55,.55],[-.7,1.0,1.75],46);i++}
 await p.evaluate(()=>{run(2);cabin.goTo(-.5,.3,0);run(1)});await at('s_done',[-.6,1.5,.2],[-.8,1.1,2.2],56);console.log(JSON.stringify(await p.evaluate(()=>cabin.state.dressed)));
 await p.evaluate(()=>{cabin.dress();run(12)});console.log('dressed again',await p.evaluate(()=>[cabin.state.dressed,cabin.robe.t,cabin.robe.busy]))}
await b.close();
