// Tries the radio: pictures of the set and its dial, and levels at each station and between them. node build/radiotest.mjs
import fs from 'node:fs';import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--mute-audio']});
const p=await b.newPage({viewport:{width:900,height:640}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));p.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.text().slice(0,300)));
await p.goto('http://localhost:8137/?test');await p.waitForFunction(()=>window.cabin&&!document.getElementById('go').hidden,null,{timeout:120000});await p.click('#flat');await p.waitForFunction(()=>cabin.snd.ready&&cabin.radio,null,{timeout:60000});const w=ms=>p.waitForTimeout(ms);
const pic=async n=>fs.writeFileSync('shots/'+n+'.png',await p.screenshot());
const look=(x,z,y,pt)=>p.evaluate(([x,z,y,pt])=>{cabin.goTo(x,z);cabin.yaw=y;cabin.pitch=pt},[x,z,y,pt]);
await look(-1.75,-1.05,.98,-.62);await w(2500);await pic('w0');await look(.3,.2,.9,-.12);await w(2500);await pic('w1');
await p.evaluate(()=>{window.rms=(node,secs)=>new Promise(ok=>{const C=cabin.snd.c,a=C.createAnalyser();a.fftSize=8192;node.connect(a);const d=new Float32Array(8192);let s=0,n=0,pk=0;const t0=C.currentTime;const f=()=>{a.getFloatTimeDomainData(d);let q=0;for(const v of d){q+=v*v;pk=Math.max(pk,Math.abs(v))}s+=q/8192;n++;if(C.currentTime-t0<secs)setTimeout(f,150);else{node.disconnect(a);ok('rms '+Math.sqrt(s/n).toFixed(4)+' peak '+pk.toFixed(3))}};f()})});
console.log('fire',await p.evaluate(()=>rms(cabin.snd.fg,5)));
await p.evaluate(()=>cabin.THINGS.find(t=>t.id==='radio').act());await w(3500);await pic('w2');console.log('between stations',await p.evaluate(()=>rms(cabin.radio.out,3)));
for(const f of [640,980,1390]){await p.evaluate(f=>cabin.radio.tune(f),f);await w(400);await p.waitForFunction(()=>cabin.radio.to==null,null,{timeout:30000});await w(2500);console.log(f,await p.evaluate(()=>{const r=cabin.radio,s=r.near();return[r.tuned,s.name,s.tracks[s.i]?.file,s.el?.paused,s.el?.currentTime.toFixed(1),r.err||'no errors'].join(' | ')}),await p.evaluate(()=>rms(cabin.radio.out,7)))}
await pic('w3');console.log('music alone, no static:',await p.evaluate(()=>rms(cabin.radio.mus,5)));
await p.evaluate(()=>cabin.radio.show(false));await look(-1.75,-1.05,.98,-.62);await w(1500);await pic('w4');
await p.evaluate(()=>{cabin.rest('bed');cabin.life.setSleep(10)});await w(2500);await pic('w5');{const N=await p.evaluate(()=>cabin.radio.st.flatMap((s,a)=>s.tracks.map((t,b)=>[a,b,t.file])));await p.evaluate(()=>{cabin.radio.place=s=>({i:s.want??0,t:60})});for(const [a,b,f] of N){await p.evaluate(([a,b])=>{const r=cabin.radio,s=r.st[a];s.want=b;r.at=s.at;r.to=null},[a,b]);await w(1800);console.log(f.slice(10),await p.evaluate(()=>rms(cabin.radio.out,5)))}}
for(const k of[.2,.4,.6,.8]){await p.evaluate(k=>{cabin.life.sleep.t=20+600*k},k);await w(1500);console.log('asleep',k,await p.evaluate(()=>[cabin.radio.on,cabin.radio.fade.toFixed(2)].join()),await p.evaluate(()=>rms(cabin.radio.out,2)))}
await b.close();
