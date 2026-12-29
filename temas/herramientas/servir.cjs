/* Servidor local del Atlas: sirve las demos y, en /temas/, la versión de trabajo de la galería.
   Uso: node temas/herramientas/servir.cjs [puerto] */
const http=require('http'),fs=require('fs'),path=require('path')
const espacio=path.resolve(__dirname,'../..'),enRepo=path.basename(espacio)==='cravis-web-demos'
const demos=enRepo?espacio:path.join(espacio,'cravis-web-demos'),temas=path.resolve(__dirname,'..')
const tipos={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2',mp4:'video/mp4',vtt:'text/vtt'}
function servir(puerto=8130){return new Promise(ok=>{
const s=http.createServer((q,r)=>{
let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html'
const base=p.startsWith('/temas/')?temas:demos,f=path.join(base,p.startsWith('/temas/')?p.slice(6):p)
if(!f.startsWith(base)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end('404')}
const n=fs.statSync(f).size,h={'content-type':tipos[path.extname(f).slice(1)]||'application/octet-stream','accept-ranges':'bytes','cache-control':'no-cache'}
const m=/bytes=(\d*)-(\d*)/.exec(q.headers.range||'')
if(m){const a=+m[1]||0,b=m[2]?+m[2]:n-1;r.writeHead(206,{...h,'content-range':`bytes ${a}-${b}/${n}`,'content-length':b-a+1});return fs.createReadStream(f,{start:a,end:b}).pipe(r)}
r.writeHead(200,{...h,'content-length':n});fs.createReadStream(f).pipe(r)
}).listen(puerto,'127.0.0.1',()=>ok(s))})}
module.exports=servir
if(require.main===module)servir(+process.argv[2]||8130).then(s=>console.log('http://localhost:'+s.address().port+'/temas/'))
