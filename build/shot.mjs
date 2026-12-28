import {chromium} from 'playwright-core';import http from 'node:http';
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1100,height:760}});p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,900))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
await p.goto('http://localhost:8137/?test');await p.waitForFunction(()=>window.cabin&&(!document.getElementById('go').hidden||document.getElementById('note').textContent),null,{timeout:120000});console.log('note:',await p.textContent('#note'));
export {p,b};
const V={start:[-5.2,9.6,-.62,.02],moon:[-5.2,9.6,-.95,.08],trees:[-5.2,9.6,.7,.05],near:[-1.6,6.2,.28,.05],enter:[0,1.9,0,-.06],fire:[.1,.6,0,-.25],bed:[-1.92,1.72,-.42,-.06,.98],right:[-1.2,.6,-1.15,.0],back:[.6,-.9,2.9,-.1],window:[.9,-.3,-1.3,.03],bedw:[-1.92,1.72,-.95,.06,.98]};
const which=process.argv[2]?.split(',')||Object.keys(V),lamps=(process.argv[3]||'1').split(',');
for(const w of which)for(const l of lamps){const v=V[w];await p.evaluate(async([v,l])=>{const c=cabin;document.body.classList.add('in');if(c.state.lampOn!=(l==='1'))c.lamp();c.goTo(v[0],v[1]);c.yaw=v[2];c.pitch=v[3];c.cam.position.y=v[4]||1.62;await new Promise(r=>setTimeout(r,3500))},[v,l]);await p.screenshot({path:`shots/${w}${l}.png`});}
console.log(JSON.stringify(await p.evaluate(()=>cabin.state)));await b.close();
