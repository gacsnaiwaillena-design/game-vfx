import http from 'node:http'
import fs from 'node:fs'
import {normalize} from './vfx.mjs'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url))
const server=http.createServer((req,res)=>{
 try{
 const p=new URL(req.url,'http://localhost').pathname.slice(1)||'examples/index.html'
 if(!/^(examples\/(index\.html|(thunder|slash|heal)\.(json|resolved))|assets\/runtime\/[a-z0-9_/-]+\.js)$/.test(p))throw Error()
 const data=p.endsWith('.resolved')?JSON.stringify(normalize(JSON.parse(read(p.replace('.resolved','.json'))))):read(p)
 res.setHeader('Content-Type',(p.endsWith('.js')?'text/javascript':p.endsWith('.html')?'text/html':'application/json')+'; charset=utf-8')
 res.end(data)
 }catch{res.writeHead(404).end()}
})
server.listen(8194,'127.0.0.1',()=>console.log('http://127.0.0.1:8194/examples/index.html'))
