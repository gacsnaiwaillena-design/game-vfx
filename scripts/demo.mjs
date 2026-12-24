import http from 'node:http'
import fs from 'node:fs'
import {normalize} from './vfx.mjs'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url))
const server=http.createServer((req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost'); if(url.pathname==='/'){res.writeHead(302,{Location:'/examples/index.html'}).end();return}
 const p=url.pathname.slice(1).replace(/\/$/,'/index.html')
 if(!/^(examples\/(index\.html|(thunder|slash|heal)\.(json|resolved))|assets\/runtime\/([a-z0-9_/-]+\.js|(gallery|compare|audit)\/index\.html|gallery\/style\.css|audit\/(evidence\.json|report\.md)))$/.test(p))throw Error()
 const data=p.endsWith('.resolved')?JSON.stringify(normalize(JSON.parse(read(p.replace('.resolved','.json'))))):read(p)
 res.setHeader('Content-Type',(p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.md')?'text/plain':p.endsWith('.html')?'text/html':'application/json')+'; charset=utf-8')
 res.end(data)
 }catch{res.writeHead(404).end()}
})
const port=Number(process.argv[2]||8194)
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/examples/index.html'))

