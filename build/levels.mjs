// Measures how loud each sound is, since the build machine has no ears: node build/levels.mjs
import {chromium} from 'playwright-core';
const b=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8137/?test');await p.waitForFunction(()=>window.cabin&&!document.getElementById('go').hidden,null,{timeout:120000});await p.click('#flat');await p.waitForFunction(()=>cabin.snd.ready,null,{timeout:60000});
await p.evaluate(()=>{cabin.goTo(-.1,.3);window.rms=(node,secs)=>new Promise(ok=>{const C=cabin.snd.c,a=C.createAnalyser();a.fftSize=8192;node.connect(a);const d=new Float32Array(8192);let s=0,n=0,pk=0,m=0;const t0=C.currentTime;const f=()=>{a.getFloatTimeDomainData(d);let q=0;for(const v of d){q+=v*v;pk=Math.max(pk,Math.abs(v))}q/=8192;s+=q;n++;m=Math.max(m,q);if(C.currentTime-t0<secs)setTimeout(f,150);else{node.disconnect(a);ok({rms:+Math.sqrt(s/n).toFixed(4),loudest:+Math.sqrt(m).toFixed(4),peak:+pk.toFixed(3)})}};f()})});
await p.waitForTimeout(4000);const S=async(n,f,s)=>console.log(n,JSON.stringify(await p.evaluate(f,s)));
await S('fire',()=>rms(cabin.snd.fg,8));await S('chimney over 40 s',()=>rms(cabin.snd.cg,40));await S('storm',()=>rms(cabin.snd.wg,8));await S('everything',()=>rms(cabin.snd.out,8));
await p.evaluate(()=>{const s=cabin.snd;s.vol.fire=s.vol.storm=s.vol.dog=0;cabin.life.setNap(0)});await p.waitForTimeout(3000);await S('quiet floor',()=>rms(cabin.snd.out,3));
await S('creak',()=>{cabin.snd.creak();return rms(cabin.snd.out,2)});await S('slide',()=>{cabin.snd.slide();return rms(cabin.snd.out,3.2)});await S('step',()=>{cabin.snd.step(0,.3,true);return rms(cabin.snd.out,.5)});
await S('birds',()=>{const i=setInterval(()=>cabin.snd.birds(1,.1),100);return rms(cabin.snd.out,14).then(r=>{clearInterval(i);return r})});
await b.close();
