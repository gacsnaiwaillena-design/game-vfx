import {createFusion} from './engine.js'
import {shade} from './shader.js'
import {painterFor,createFrame,composite} from '../src/core/index.js'
import {renderer} from './paint.js'
import {pilots} from './presets.js'
const legacy=['fire/campfire','lightning/lightning-strike','explosions/big-explosion','melee/sword-slash','arcane/rune-circle','holy/heal']
const names=['火焰','闪电','爆炸','剑气','魔法阵','治疗']
const ids=[...pilots.map(r=>r.id),...legacy]
const mods=await Promise.all(ids.map(id=>import('../src/fx/'+id+'.js')))
const $=s=>document.querySelector(s)
let run=true
function playing(value){run=value;$('#play').textContent=run?'Ⅱ 暂停':'▶ 播放'}
$('#play').onclick=()=>playing(!run)
const rows=mods.map((m,index)=>{
 const profile=pilots[index],i=profile?.kind??(index-pilots.length)
 const label=profile?.label??names[i]
 const {size:[w,h],origin:[x,y],duration:d,name}=m.meta
 const el=document.createElement('footer')
 el.innerHTML='<section><em>'+String(index+1).padStart(2,'0')+'</em><strong style="font:600 16px system-ui">'+label+'</strong><small>'+name.toUpperCase()+' · '+d+'s</small><button>↺ 重播</button></section><article><canvas></canvas><canvas></canvas><canvas></canvas><canvas></canvas><canvas aria-label="融合渲染"></canvas></article><input type="range" min="0" max="'+d+'" step=".001" aria-label="'+label+'进度">'
 $('main').append(el)
 const bar=el.querySelector('input'),cs=[...el.querySelectorAll('canvas')]
 const f=createFrame(w,h),img=new ImageData(w,h),off=document.createElement('canvas')
 off.width=w;off.height=h;const render=renderer(w,h,i,x,y,painterFor(f),profile)
 const hybrid=createFusion(cs[4],m,{profile,legacyIndex:i,frame:f})
 let t=profile?.start??[0,.76,.1,.08,0,.35][i],dirty=true
 function draw(){
  const solo=$('main').classList.contains('solo')
  render.begin()
  hybrid.sample(t,solo?2:1)
  if(!solo){
   composite(f,img.data)
   off.getContext('2d').putImageData(img,0,0)
  const pixel=cs[0],W=Math.round(h*pixel.clientWidth/pixel.clientHeight)
  if(pixel.width!==W||pixel.height!==h){pixel.width=W;pixel.height=h}
  const a=pixel.getContext('2d'),k=Math.min(W/w,1)
  a.clearRect(0,0,W,h);a.imageSmoothingEnabled=false
  a.drawImage(off,(W-w*k)/2,(h-h*k)/2,w*k,h*k)
  render(img,f,cs.slice(1,3),t)
  shade(cs[3],img,f,profile?({6:3,7:1,8:-1})[i]:i,t,x,y,render.lift(),profile)
  }
  hybrid.present()
  bar.value=t;dirty=false
 }
 function replay(){t=0;dirty=true;playing(true)}
 el.querySelector('button').onclick=replay
 bar.oninput=()=>{playing(false);t=+bar.value;draw()}
 new ResizeObserver(()=>dirty=true).observe(cs[4])
 return {replay,filter(group){
  el.hidden=group!=='all'&&group!==(profile?.category??'legacy')
  dirty=true
 },tick(dt){
  if(el.hidden)return
  const r=el.getBoundingClientRect()
  if(r.bottom<0||r.top>innerHeight)return
  if(run){t=(t+dt)%d;dirty=true}
  if(dirty)draw()
 }}
})
let active='all'
function filter(group){
 active=group
 document.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===group))
 rows.forEach(row=>row.filter(group))
}
document.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>filter(b.dataset.group))
$('#focus').onclick=()=>{
 const solo=$('main').classList.toggle('solo')
 $('#focus').setAttribute('aria-pressed',solo)
 $('#focus').textContent=solo?'恢复五列':'放大融合列'
 filter(active)
}
$('#reset').onclick=()=>rows.forEach(r=>r.replay())
let last=performance.now()
function loop(now){if(now-last>=30){const dt=Math.min(.1,(now-last)/1000)*+$('#speed').value;last=now;rows.forEach(r=>r.tick(dt))}requestAnimationFrame(loop)}
requestAnimationFrame(loop)

