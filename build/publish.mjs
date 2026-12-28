// Lays out site/ for GitHub Pages in out/: every release gets its own folder, so a browser can never mix or reuse old files.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const h=createHash('sha256'),files=fs.readdirSync('site',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>path.relative('site',path.join(f.parentPath,f.name)).replaceAll('\\','/')).sort();
for(const f of files)h.update(f).update(fs.readFileSync('site/'+f));const v=h.digest('hex').slice(0,12);
fs.rmSync('out',{recursive:true,force:true});for(const f of files)if(f!=='index.html'){const to=`out/r-${v}/${f}`;fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync('site/'+f,to)}
const html=fs.readFileSync('site/index.html','utf8').replace("RELEASE='dev'",`RELEASE='${v}'`).replace('src="main.js"',`src="r-${v}/main.js"`);
if(!html.includes(`RELEASE='${v}'`)||!html.includes(`r-${v}/main.js`))throw Error('index.html changed shape');
fs.mkdirSync('out/radio/originals',{recursive:true});for(const f of['stations.json','RIGHTS.md',...fs.readdirSync('radio/originals').map(f=>'originals/'+f)])fs.copyFileSync('radio/'+f,'out/radio/'+f); // the music keeps one address, so releases don't each carry a copy
fs.mkdirSync('out/voice/originals',{recursive:true});for(const f of['chapters.json','RIGHTS.md',...fs.readdirSync('voice/originals').map(f=>'originals/'+f)])fs.copyFileSync('voice/'+f,'out/voice/'+f);
fs.mkdirSync('out/sounds',{recursive:true});fs.copyFileSync('sounds/RIGHTS.md','out/sounds/RIGHTS.md');
fs.writeFileSync('out/index.html',html);fs.writeFileSync('out/version.txt',v);fs.writeFileSync('out/.nojekyll','');console.log(v);
