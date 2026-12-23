import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const env={...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'}
const run=(cwd,exe,...args)=>execFileSync(exe,args,{cwd,env,windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim()
const git=(cwd,...args)=>run(cwd,'git',...args)
const g=(...args)=>git(root,...args)
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const head=()=>g('rev-parse','HEAD')
const clean=()=>check(!g('status','--porcelain'),'工作区有改动，停止同步')
const remote=()=>g('rev-parse','refs/remotes/origin/main')
const file=(dir,name)=>path.join(dir,name)
const catalog='references/catalog.json',table='references/catalog.md'
const read=(dir,name)=>fs.readFileSync(file(dir,name),'utf8')
function test(dir){
 for(const name of ['check','fusion-test'])console.log(run(dir,process.execPath,'scripts/'+name+'.mjs'))
}
function work(ref){
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'game-vfx-'))
 g('worktree','add','--detach',d,ref)
 return d
}
function update(){
 clean()
 g('fetch','--no-tags','origin','refs/heads/main:refs/remotes/origin/main')
 const target=remote()
 if(head()===target)return
 g('merge-base','--is-ancestor',head(),target)
 const d=work(target)
 try{test(d);clean();g('merge','--ff-only',target)}
 finally{g('worktree','remove',d)}
 console.log('Updated',target)
}
function publish(dir,ids){
 const d=fs.realpathSync(dir)
 check(ids.length&&new Set(ids).size===ids.length,'请指定不同的特效 ID')
 check(path.basename(d).startsWith('game-vfx-')&&fs.existsSync(file(d,'.git')),'需要 begin 创建的独立目录')
 check(fs.realpathSync(git(d,'rev-parse','--path-format=absolute','--git-common-dir'))===fs.realpathSync(g('rev-parse','--absolute-git-dir')),'工作树不属于本技能')
 check(git(d,'rev-parse','--abbrev-ref','HEAD')==='HEAD','需要独立工作树')
 const base=head()
 check(git(d,'rev-parse','HEAD')===base,'版本已变化，请在新副本重新整合')
 const rows=JSON.parse(read(root,catalog))
 const allow=new Set(['detail','engine','fusion','presets','shader'].map(n=>'assets/runtime/engine/'+n+'.js'))
 const paths=()=>git(d,'diff','--name-only','HEAD').split('\n').filter(Boolean)
 let md=read(root,table)
 for(const id of ids){
  const r=rows.find(r=>r.id===id)
  check(r&&!r.ready,'不是待适配条目 '+id)
  for(const name of [id,id.split('/')[0]+'/_lib'])allow.add('assets/runtime/src/fx/'+name+'.js')
  r.ready=true;r.status='已支持'
  md=md.split('\n').map(s=>s.includes(' | '+id+' | ')?s.slice(0,s.lastIndexOf('|')+1)+' 已支持':s).join('\n')
 }
 const changes=paths()
 check(changes.length&&changes.every(n=>allow.has(n)||n===table||n===catalog),'仅允许预设、引擎、所选特效及同类 _lib.js')
 check(!git(d,'ls-files','--others'),'发现未跟踪文件')
 check(!git(d,'diff','--summary','HEAD'),'禁止删除、重命名和变更文件模式')
 for(const name of changes){
  const content=read(d,name)
  check(!/(?:[a-z]:[\\/]|\/Users\/|\/home\/|gh[pousr]_|github_pat_|BEGIN .*PRIVATE KEY|https?:\/\/localhost)/i.test(content),'疑似私有内容 '+name)
 }
 fs.writeFileSync(file(d,catalog),JSON.stringify(rows,null,1))
 fs.writeFileSync(file(d,table),md)
 git(d,'add','--',...changes,catalog,table)
 const tree=git(d,'write-tree')
 test(d)
 check(!git(d,'diff','--name-only')&&git(d,'write-tree')===tree,'测试期间文件变化')
 git(d,'commit','-m','feat: fusion '+ids.join(', '))
 const commit=git(d,'rev-parse','HEAD')
 check(git(d,'rev-parse','HEAD^{tree}')===tree,'提交内容已变化')
 clean()
 check(head()===base,'本地已更新，保留工作树')
 g('fetch','--no-tags','origin','refs/heads/main:refs/remotes/origin/main')
 check(remote()===base,'远端已更新，保留工作树，请重新整合')
 g('push','origin',commit+':refs/heads/main')
 g('merge','--ff-only',commit)
 g('worktree','remove',d)
 console.log('Published',commit)
}
try{
 const [action,dir,...ids]=process.argv.slice(2)
 if(action==='test')test(root)
 else{
  check(fs.existsSync(file(root,'.git'))&&g('branch','--show-current')==='main','需要 main 分支的完整安装')
  const url=g('remote','get-url','origin')
  check(g('config','--local','--get','vfx.trustedOrigin')===url&&g('remote','get-url','--push','origin')===url,'远端地址未授权或已更改')
  if(action==='update')update()
  else if(action==='begin'){update();console.log(work(head()))}
  else if(action==='publish'&&dir){check(g('config','--local','--get','vfx.publish')==='true','未开启发布');clean();publish(dir,ids)}
  else throw Error('update | begin | publish <worktree> <id...> | test')
 }
}catch(e){console.error(e.message);process.exitCode=1}

