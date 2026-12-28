// Serves the page at http://localhost:8137. If radio/ holds the music, it is served too, so the radio works here even before it is published.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const root=path.resolve(import.meta.dirname,'site'),tunes=path.resolve(import.meta.dirname,'radio'),mime={'.html':'text/html','.js':'text/javascript','.png':'image/png','.bin':'application/octet-stream','.txt':'text/plain','.json':'application/json','.mp3':'audio/mpeg'};
http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]),r=u.startsWith('/radio/'),base=r?tunes:root;let p=path.join(base,r?u.slice(7):u);if(p.endsWith(path.sep))p+='index.html';
  if(!p.startsWith(base)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){s.writeHead(404);return s.end()}
  const n=fs.statSync(p).size,h={'content-type':mime[path.extname(p)]||'application/octet-stream','cache-control':'no-store','accept-ranges':'bytes'},m=/^bytes=(\d*)-(\d*)$/.exec(q.headers.range||'');
  if(m&&(m[1]||m[2])){const a=m[1]?+m[1]:Math.max(0,n-m[2]),b=m[1]&&m[2]?Math.min(+m[2],n-1):n-1;if(a>b){s.writeHead(416,{'content-range':'bytes */'+n});return s.end()}s.writeHead(206,{...h,'content-range':`bytes ${a}-${b}/${n}`,'content-length':b-a+1});return fs.createReadStream(p,{start:a,end:b}).on('error',()=>s.destroy()).pipe(s)}
  s.writeHead(200,{...h,'content-length':n});fs.createReadStream(p).on('error',()=>s.destroy()).pipe(s)}).listen(8137,'127.0.0.1',()=>console.log('http://localhost:8137'));
