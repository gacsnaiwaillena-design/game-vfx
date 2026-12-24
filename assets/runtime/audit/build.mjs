import {readFileSync,writeFileSync} from 'node:fs'
import {effects,categories} from '../src/fx/index.js'
process.chdir(new URL('.',import.meta.url).pathname.replace(/^\/(.:)/,'$1').replace(/%[a-f0-9]{2}(?:%[a-f0-9]{2})*/ig,decodeURIComponent))
const read=f=>readFileSync(f,'utf8')
const route={},entry={}
for(const line of read('routes.txt').trim().split(/\r?\n/)){const [id,v,b]=line.split(' ');route[id]=v;entry[id]=b}
const group={
 moves:['招式',16,32,'chain：转发位移、镜像、层级与子实例生命周期，核对命中时点'],
 fire:['火焰',16,28,'火舌、火刃、烟团和余烬；在轮廓取整前传形状，单独处理燃烧载体'],
 explosions:['爆炸',20,36,'接入粒子层、烟柱、冲击波和弹道；核对延迟与背层'],
 water:['水系',24,44,'读取水珠、波纹半径与水片边界，重建透明度和高光'],
 ice:['冰系',24,44,'传递切面顶点、冰刃与裂纹，控制碎裂前后法线'],
 lightning:['雷电',12,24,'补全电弧、支路和衰减参数；载体与贴身电流分层'],
 scifi:['科幻',20,40,'扫描线、弧和残像分通道，主体遮挡用独立遮罩'],
 melee:['近战',20,36,'在 smear、slash 和 trace 入口取扫角、半径与锥度，区分前后半弧'],
 impacts:['受击',12,24,'提取尖刺、破环和碎屑参数，避免短闪被平滑掉'],
 projectiles:['弹道',16,32,'共享尾迹、枪焰、烟与弹壳；保留弹体朝向和弹道位置'],
 spawn:['生灭',20,40,'读取主体轮廓与边界距离，按原时序发射碎片'],
 arcane:['奥术',16,32,'符文、圆环、光点与轨迹；独立处理空间扭曲'],
 holy:['神圣',16,28,'复用椭圆、羽片和升环，角色变色单独合成'],
 shadow:['暗影',24,44,'实现遮光与加光两通道，保留暗核、吸附轨迹和粒子顺序'],
 status:['状态',24,48,'建立头顶、眼部与身体遮罩坐标，重做贴身染色和图标'],
 nature:['自然',24,44,'共享岩片、叶片、液滴与气团，采集生长曲线'],
 weather:['天气',20,40,'重建全屏粒子坐标和循环噪声场，核对跨边界衔接'],
 ui:['界面',20,36,'替换字形和面板绘制，保留字距、逐字运动和计数节拍'],
 pickups:['拾取',20,40,'用连续轮廓和切面替代离散图层，重建闪光与投影'],
 transitions:['转场',20,36,'实现全屏遮罩、开合距离及边缘高光，验证全遮时刻'],
 critters:['生物',16,32,'保留运动与姿态时序，按部件绘制连续轮廓，复用投影及轨迹']
}
const types={P:'已有原型',B:'批量候选',F:'同类适配',D:'单独适配',M:'组合招式'}
const hours={P:[2,5],B:[1,3],F:[4,9],D:[12,24],M:[2,5]}
const rows=JSON.parse(read('evidence.json'))
if(rows.length!==244||new Set(rows.map(r=>r.id)).size!==244)throw Error('count')
for(const r of rows){
 const v=route[r.id];r.cat=r.id.split('/')[0];r.type=v[0];r.title=v.slice(1)
 r.cost=r.type==='D'&&(r.lines>=250||r.cat==='critters')?[20,40]:hours[r.type]
 r.lib=Object.keys(r.shared).filter(x=>x.includes('_lib:')&&!/:([a-z]|constructor|draw|update)$/.test(x)).map(x=>x.split(':')[1])
 r.lib=[...new Set(r.lib)]
 r.local=Object.keys(r.fn).filter(x=>x.length>2&&!['create','draw','drawBack','update','constructor'].includes(x))
 r.api=Object.keys(r.methods).filter(x=>!['constructor','place','reset','cellX','cellY','toX','toY','fromX','fromY','call'].includes(x))
 r.hit=Object.keys(r.hooks)
 if(r.type==='B'&&!r.lib.includes(entry[r.id]))throw Error(r.id)
 r.catName=group[r.cat][0]
}
const sum=rs=>[0,1].map(i=>rs.reduce((a,r)=>a+r.cost[i],0))
const by=(k,v)=>rows.filter(r=>r[k]===v)
const all=Object.keys(types)
const summary=rs=>[rs.length,...all.map(t=>rs.filter(r=>r.type===t).length),...sum(rs)]
const data=Object.entries(group).map(([c,[name,lo,hi,note]])=>({c,name,lo,hi,note,stats:summary(by('cat',c))}))
const fixed=[0,1].map(i=>data.reduce((a,r)=>a+(i?r.hi:r.lo),0))
const general=[64,120]
const total=[0,1].map(i=>sum(rows)[i]+fixed[i]+general[i])
const count=fn=>rows.filter(fn).length
console.log(summary(rows),fixed,total,rows.reduce((n,r)=>n+r.runs.reduce((a,b)=>a+b.frames,0),0))
for(const d of data)console.log(d.c,d.stats.join('/'))
console.log('body',count(r=>r.body),'actor',count(r=>r.actor),'hooks',count(r=>r.hit.length),'no api',rows.filter(r=>!r.api.length).map(r=>r.id),'missing',rows.filter(r=>!r.runs[0].visible).map(r=>r.id))
const span=a=>a.join('–')
const scope=rows.filter(r=>['melee','lightning','impacts'].includes(r.cat)&&r.type==='B')
const groupFixed=['melee','lightning','impacts'].map(k=>group[k])
const pilot=[0,1].map(i=>sum(scope)[i]+groupFixed.reduce((s,g)=>s+g[1+i],0)+[16,28][i])
const actions={
 P:'复核现有采集，补齐主体与装饰差异，测试循环、缩放及曝光',
 B:'统一加采集点后走参数预设，复核外围细节和时序',
 F:'共享基础材质，逐项补采主体参数、位置与分层',
 D:'保留运动状态，单独重建形状或遮罩，逐段核对动作',
 M:'待下列子项接入后，核对相对坐标、镜像与命中时刻'
}
const allStats=summary(rows)
const frameCount=rows.flatMap(r=>r.runs).reduce((s,r)=>s+r.frames,0)
const batch=by('type','B')
const conn=rows.filter(r=>r.hit.length&&r.type!=='M'&&r.type!=='P')
const features=rows.filter(r=>!['moves'].includes(r.cat))
const libHits=(c,k)=>features.filter(r=>r.shared['fx/'+c+'/_lib:'+k]).length
const counts=['melee:smear','melee:slash','lightning:stroke','fire:flameTongue','explosions:drawPs','projectiles:flash','ui:drawWord','spawn:bodyOf','weather:rows'].map(x=>[x,libHits(...x.split(':'))])
const facts=[
 ['总范围',rows.length],['有任一 detail 回调',count(r=>r.hit.length)],['运行中进入 each 或 shade',count(r=>r.methods.each||r.methods.shade)],['标记 onBody',count(r=>r.body)],['含 act',count(r=>r.act)],['非招式调用 sim.spawn',features.filter(r=>r.shared['core/sim:spawn']).length]]
const highlights={
 'melee/sword-slash':'独立 crescent，不能代替共享 smear。','weather/fog':'逐行写 R.c、R.a、R.l，须接入雾场，单拦 Painter 图元会漏。','fire/meteor':'只捕捉到 fire，缺岩体和火刃。','lightning/tesla-coil':'只采集放电，装置本体仍需新造型。','explosions/nuke':'烟团可复用，仍缺烟柱、地面波及初闪。','moves/fireball-throw':'已有火焰回调不能代替蓄力和命中爆炸。','holy/heal':'第五列省略演示角色，贴体恢复需另验。','lightning/plasma-ball':'局部着色球罩与底座，不能直接走通用落雷。','fire/torch':'燃烧已采集，铁架、浸油包裹及墙面照明仍需复核。'}
for(const r of rows){
 r.focus=entry[r.id]||r.lib.find(x=>/^(burn|flameTongue|flameBlade|drawPs|stroke|smear|slash|drawWord|shapeOf|bodyOf|rows|Gas|drawGem|drawLeaf|glyph|ring|shape|Grid|flash|Panes|blade|drawRock|strokeArc|unlight|clipTo)$/.test(x))||''
 r.reason=highlights[r.id]|| (r.type==='B'?'采样命中共享 '+r.focus+'。':r.type==='M'?'依赖 '+r.deps.length+' 个子特效。':r.type==='D'?'主体含独立造型或多阶段合成。':r.type==='P'?'已接入第五列。':r.focus?'已命中 '+r.focus+'，仍需专属参数。':'主体需在该文件中补采。')
 r.reason+=actions[r.type]+'。'
 if(r.body)r.reason+='核对角色遮罩。'
}
const md=`# PixelFX 融合渲染适配审计

基线为本机 5294518 加第五列的本地采集改动。目标是让每个特效在浏览器中有一套第五列级别的非像素预览，保留原版运动时间轴。已检查 21 类、244 个注册项。**当前有 6 个预览，不代表另 238 项只需打开开关。**

## 决策摘要

| 路线 | 数量 | 单项人时 | 逐项合计人时 | 边界 |
|---|---:|---:|---:|---|
${all.map(k=>'|'+[types[k],by('type',k).length,k==='D'?'12–24 或 20–40':span(hours[k]),span(sum(by('type',k))),actions[k]].join('|')+'|').join('\n')}

- 21 项具备明确共享入口，适合按入口做批处理。138 项可共享材质，但仍需改各自的采集和构图。67 项预算按专门重建主体计算。分类是工程判断，并非自动转换成功率。
- 30 项触发既有回调，含 6 个原型、19 个其他独立项、5 个组合招式。未命中不等于无法移植，命中也不代表已完整覆盖。只有 ${batch.filter(r=>r.hit.length).length} 个批量候选已触发回调。
- 12 个组合招式引用 ${new Set(by('type','M').flatMap(r=>r.deps)).size} 个不同子项。原版 chain 修改实例坐标和镜像并共享 painter。第五列的局部坐标需再乘子实例的变换，并区分前后层。只计联调，不重复计算子项。
- 194 项进入 each 或 shade，含库内嵌套调用。37 项标记 onBody，73 项有 act，两个数字有重叠。把所有 px 改成高清圆点会漏掉进入绘制前就已离散化的形状和角色细节。

## 21 个批量候选

| 共享入口 | 候选 | 合并条件 |
|---|---|---|
${[...new Set(batch.map(r=>r.cat+':'+r.focus))].map(k=>{const rs=batch.filter(r=>r.cat+':'+r.focus===k);return '|'+k+'|'+rs.map(r=>r.id.split('/')[1]).join('、')+'|'+group[rs[0].cat][3]+'|'}).join('\n')}

先试 **近战、雷电、受击的 11 项**。用 ${span(pilot)} 人时（${span(pilot.map(v=>Math.ceil(v/8)))} 人天）做验证，已含三个类别的共享模块、11 项调参和 16–28 小时的最小公共接口。这是全量范围的子集。先取 double-slash、ball-lightning、crit-hit 做纵向样本，再用同入口的其他项目检验复用。逐项检查发射、命中和消散时间，正反方向、前后景、两组种子及放大后的轮廓。若必须重新编写主体形状，转入同类或单独适配，再用记录的工时更新排期。

## 工作量模型

| 工作包 | 人时 |
|---|---:|
| 跨类共用接口 24–40、帧缓冲与材质调度 16–32、回归工具及浏览器联调 24–48 | ${span(general)} |
| 21 类共享模块（每类只计一次） | ${span(fixed)} |
| 逐项接入、调色及单项验证 | ${span(sum(rows))} |
| **总计** | **${span(total)}** |

按 8 小时每天，约 **${span(total.map(v=>Math.ceil(v/8)))} 人天**。上下界是分解估算，不是实测或统计置信区间。假设一名熟悉 Canvas 和 WebGL 2 的开发者，一种材质风格，已有六个原型继续使用。批量项按参数映射与快照复核计；同类项预留局部数据接口和材质调校；专属项按重新设计与实现一套轮廓计，生物或至少 250 行的专属项提高到 20–40 小时，行数只是复杂度代理。上下界分别假设一次通过和增加一轮调优。项目管理、全新角色美术、写实建模、音频、多引擎导出、移动端专项优化与正式发行验收未计入。只做选定类别时，不要平摊全部类库费用。

## 分类清单

| 类别 | 总数 | 原型 | 批量 | 同类 | 单独 | 招式 | 逐项人时 | 类库人时 | 优先改造点 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
${data.map(g=>'|'+[g.name,...g.stats.slice(0,6),span(g.stats.slice(6)),span([g.lo,g.hi]),g.note].join('|')+'|').join('\n')}

## 证据与局限

1. 对比 src/fx/index.js 与目录文件，逐项读取源码、元数据、跨特效依赖和静态标志。使用 Node V8 函数覆盖率记录实际调用。默认种子及 7919 各跑一次，每次 33 个等间距时刻加 9 个早期或命中时刻，去重并排除超出时长的点。共 ${frameCount} 个采样帧，488 次运行均有非空颜色或光照输出。采样的 detail 是记录器，不是新渲染器。
2. 共享调用实测（剔除 moves，统计触及的特效数，不能相加）：${counts.map(([k,n])=>k+' × '+n).join('，')}。smear 包含由 slash 间接触发的调用。weather/fog 通过 rows 写行缓冲，不能按 Painter 调用量判断复杂度。
3. 只运行 createFx 的特效本体，未跑完整 createAct 角色演出、GPU 压测、逐帧美术验收或全部参数组合。对用户项目的角色绑定需另看目标骨骼。未做全库自动转换。工时与分类可在 routes.txt 和 build.mjs 中调整。
4. 在 pixelfx 下运行 node audit/scan.mjs，随后运行 node audit/build.mjs。evidence.json 含各项文件哈希、采样帧、调用次数和回调。index.html 可离线筛选，展开查看源码证据。共享脚本在 src/fx/类别/_lib.js，招式见 src/core/chain.js。原型接口见 compare/detail.js 与 compare/shader.js。

## 逐项清单
${data.map(g=>'\n### '+g.name+' · '+g.c+'\n\n| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |\n|---|---|---|---:|---|\n'+by('cat',g.c).map(r=>'|['+r.id+'](../src/fx/'+r.id+'.js)|'+r.title+'|'+types[r.type]+'|'+span(r.cost)+'|'+(r.deps.join('、')||r.focus||r.local.slice(0,3).join('、')||r.api.slice(0,4).join('、')||'参见原始记录')+'|').join('\n')).join('\n')}`
writeFileSync('report.md',md)
console.log('pilot',pilot,'lib',counts)
writeFileSync('index.html',read('template.html').replace('/*DATA*/',()=>JSON.stringify({rows,types,group,total,fixed,general}).replaceAll('<','\\u003c')))
