import {chromium} from 'playwright-core';import http from 'node:http';
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1100,height:760}});p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,900))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));
await p.goto('http://localhost:8137/?test');await p.waitForFunction(()=>window.cabin&&(!document.getElementById('go').hidden||document.getElementById('note').textContent),null,{timeout:120000});console.log('note:',await p.textContent('#note'));
export {p,b};
const V={start:[7.6,7.4,.80,.02],near:[1.2,6.2,.2,.05],enter:[0,1.8,.05,-.08],fire:[-.1,.4,0,-.25],bed:[1.88,.2,.62,-.06,.98],bedw:[1.88,.2,1.15,.02,.98],right:[-.9,.9,-1.05,-.12],back:[-.3,-.9,2.85,-.1],backl:[.7,-.8,2.25,-.12],left:[.6,.6,1.2,-.05],window:[-.9,-.3,1.3,.03]};
const which=process.argv[2]?.split(',')||Object.keys(V),lamps=(process.argv[3]||'1').split(',');
for(const w of which)for(const l of lamps){const v=V[w];await p.evaluate(async([v,l])=>{const c=cabin;document.body.classList.add('in');if(c.state.lampOn!=(l==='1'))c.lamp();c.goTo(v[0],v[1]);c.yaw=v[2];c.pitch=v[3];c.cam.position.y=v[4]||1.62;await new Promise(r=>setTimeout(r,3500))},[v,l]);await p.screenshot({path:`shots/${w}${l}.png`});}
console.log(JSON.stringify(await p.evaluate(()=>cabin.state)));await b.close();
