# PixelFX 融合渲染适配审计

基线为本机 5294518 加第五列的本地采集改动。目标是让每个特效在浏览器中有一套第五列级别的非像素预览，保留原版运动时间轴。已检查 21 类、244 个注册项。**当前有 6 个预览，不代表另 238 项只需打开开关。**

## 决策摘要

| 路线 | 数量 | 单项人时 | 逐项合计人时 | 边界 |
|---|---:|---:|---:|---|
|已有原型|6|2–5|12–30|复核现有采集，补齐主体与装饰差异，测试循环、缩放及曝光|
|批量候选|21|1–3|21–63|统一加采集点后走参数预设，复核外围细节和时序|
|同类适配|138|4–9|552–1242|共享基础材质，逐项补采主体参数、位置与分层|
|单独适配|67|12–24 或 20–40|1028–2056|保留运动状态，单独重建形状或遮罩，逐段核对动作|
|组合招式|12|2–5|24–60|待下列子项接入后，核对相对坐标、镜像与命中时刻|

- 21 项具备明确共享入口，适合按入口做批处理。138 项可共享材质，但仍需改各自的采集和构图。67 项预算按专门重建主体计算。分类是工程判断，并非自动转换成功率。
- 30 项触发既有回调，含 6 个原型、19 个其他独立项、5 个组合招式。未命中不等于无法移植，命中也不代表已完整覆盖。只有 3 个批量候选已触发回调。
- 12 个组合招式引用 21 个不同子项。原版 chain 修改实例坐标和镜像并共享 painter。第五列的局部坐标需再乘子实例的变换，并区分前后层。只计联调，不重复计算子项。
- 194 项进入 each 或 shade，含库内嵌套调用。37 项标记 onBody，73 项有 act，两个数字有重叠。把所有 px 改成高清圆点会漏掉进入绘制前就已离散化的形状和角色细节。

## 21 个批量候选

| 共享入口 | 候选 | 合并条件 |
|---|---|---|
|water:ring|rain-splash、ripples|读取水珠、波纹半径与水片边界，重建透明度和高光|
|lightning:stroke|ball-lightning、spark-arc、zap-hit|补全电弧、支路和衰减参数；载体与贴身电流分层|
|melee:smear|claw-swipe|在 smear、slash 和 trace 入口取扫角、半径与锥度，区分前后半弧|
|melee:slash|dagger-flurry、double-slash、spear-sweep|在 smear、slash 和 trace 入口取扫角、半径与锥度，区分前后半弧|
|impacts:spikes|bullet-impact、crit-hit、ricochet|提取尖刺、破环和碎屑参数，避免短闪被平滑掉|
|impacts:brokenRing|parry|提取尖刺、破环和碎屑参数，避免短闪被平滑掉|
|projectiles:flash|muzzle-pistol、muzzle-shotgun、muzzle-smg|共享尾迹、枪焰、烟与弹壳；保留弹体朝向和弹道位置|
|ui:drawWord|combo-counter、damage-number|替换字形和面板绘制，保留字距、逐字运动和计数节拍|
|transitions:rect|blinds、diamond-wipe、iris|实现全屏遮罩、开合距离及边缘高光，验证全遮时刻|

先试 **近战、雷电、受击的 11 项**。用 71–145 人时（9–19 人天）做验证，已含三个类别的共享模块、11 项调参和 16–28 小时的最小公共接口。这是全量范围的子集。先取 double-slash、ball-lightning、crit-hit 做纵向样本，再用同入口的其他项目检验复用。逐项检查发射、命中和消散时间，正反方向、前后景、两组种子及放大后的轮廓。若必须重新编写主体形状，转入同类或单独适配，再用记录的工时更新排期。

## 工作量模型

| 工作包 | 人时 |
|---|---:|
| 跨类共用接口 24–40、帧缓冲与材质调度 16–32、回归工具及浏览器联调 24–48 | 64–120 |
| 21 类共享模块（每类只计一次） | 400–760 |
| 逐项接入、调色及单项验证 | 1637–3451 |
| **总计** | **2101–4331** |

按 8 小时每天，约 **263–542 人天**。上下界是分解估算，不是实测或统计置信区间。假设一名熟悉 Canvas 和 WebGL 2 的开发者，一种材质风格，已有六个原型继续使用。批量项按参数映射与快照复核计；同类项预留局部数据接口和材质调校；专属项按重新设计与实现一套轮廓计，生物或至少 250 行的专属项提高到 20–40 小时，行数只是复杂度代理。上下界分别假设一次通过和增加一轮调优。项目管理、全新角色美术、写实建模、音频、多引擎导出、移动端专项优化与正式发行验收未计入。只做选定类别时，不要平摊全部类库费用。

## 分类清单

| 类别 | 总数 | 原型 | 批量 | 同类 | 单独 | 招式 | 逐项人时 | 类库人时 | 优先改造点 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
|招式|12|0|0|0|0|12|24–60|16–32|chain：转发位移、镜像、层级与子实例生命周期，核对命中时点|
|火焰|12|1|0|10|1|0|54–119|16–28|火舌、火刃、烟团和余烬；在轮廓取整前传形状，单独处理燃烧载体|
|爆炸|12|1|0|9|2|0|62–134|20–36|接入粒子层、烟柱、冲击波和弹道；核对延迟与背层|
|水系|12|0|2|6|4|0|82–172|24–44|读取水珠、波纹半径与水片边界，重建透明度和高光|
|冰系|10|0|0|8|2|0|64–136|24–44|传递切面顶点、冰刃与裂纹，控制碎裂前后法线|
|雷电|11|1|3|5|2|0|49–107|12–24|补全电弧、支路和衰减参数；载体与贴身电流分层|
|科幻|12|0|0|4|8|0|128–260|20–40|扫描线、弧和残像分通道，主体遮挡用独立遮罩|
|近战|12|1|4|6|1|0|42–95|20–36|在 smear、slash 和 trace 入口取扫角、半径与锥度，区分前后半弧|
|受击|11|0|4|6|1|0|40–90|12–24|提取尖刺、破环和碎屑参数，避免短闪被平滑掉|
|弹道|13|0|3|8|2|0|59–129|16–32|共享尾迹、枪焰、烟与弹壳；保留弹体朝向和弹道位置|
|生灭|10|0|0|5|5|0|112–229|20–40|读取主体轮廓与边界距离，按原时序发射碎片|
|奥术|12|1|0|8|3|0|70–149|16–32|符文、圆环、光点与轨迹；独立处理空间扭曲|
|神圣|10|1|0|8|1|0|54–117|16–28|复用椭圆、羽片和升环，角色变色单独合成|
|暗影|12|0|0|6|6|0|112–230|24–44|实现遮光与加光两通道，保留暗核、吸附轨迹和粒子顺序|
|状态|13|0|0|11|2|0|68–147|24–48|建立头顶、眼部与身体遮罩坐标，重做贴身染色和图标|
|自然|13|0|0|7|6|0|100–207|24–44|共享岩片、叶片、液滴与气团，采集生长曲线|
|天气|12|0|0|9|3|0|80–169|20–40|重建全屏粒子坐标和循环噪声场，核对跨边界衔接|
|界面|12|0|2|9|1|0|58–127|20–36|替换字形和面板绘制，保留字距、逐字运动和计数节拍|
|拾取|11|0|0|8|3|0|76–160|20–40|用连续轮廓和切面替代离散图层，重建闪光与投影|
|转场|10|0|3|5|2|0|63–134|20–36|实现全屏遮罩、开合距离及边缘高光，验证全遮时刻|
|生物|12|0|0|0|12|0|240–480|16–32|保留运动与姿态时序，按部件绘制连续轮廓，复用投影及轨迹|

## 证据与局限

1. 对比 src/fx/index.js 与目录文件，逐项读取源码、元数据、跨特效依赖和静态标志。使用 Node V8 函数覆盖率记录实际调用。默认种子及 7919 各跑一次，每次 33 个等间距时刻加 9 个早期或命中时刻，去重并排除超出时长的点。共 20360 个采样帧，488 次运行均有非空颜色或光照输出。采样的 detail 是记录器，不是新渲染器。
2. 共享调用实测（剔除 moves，统计触及的特效数，不能相加）：melee:smear × 9，melee:slash × 4，lightning:stroke × 9，fire:flameTongue × 9，explosions:drawPs × 4，projectiles:flash × 4，ui:drawWord × 8，spawn:bodyOf × 5，weather:rows × 8。smear 包含由 slash 间接触发的调用。weather/fog 通过 rows 写行缓冲，不能按 Painter 调用量判断复杂度。
3. 只运行 createFx 的特效本体，未跑完整 createAct 角色演出、GPU 压测、逐帧美术验收或全部参数组合。对用户项目的角色绑定需另看目标骨骼。未做全库自动转换。工时与分类可在 routes.txt 和 build.mjs 中调整。
4. 在 pixelfx 下运行 node audit/scan.mjs，随后运行 node audit/build.mjs。evidence.json 含各项文件哈希、采样帧、调用次数和回调。index.html 可离线筛选，展开查看源码证据。共享脚本在 src/fx/类别/_lib.js，招式见 src/core/chain.js。原型接口见 compare/detail.js 与 compare/shader.js。

## 逐项清单

### 招式 · moves

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[moves/arrow-shot](../src/fx/moves/arrow-shot.js)|射箭|组合招式|2–5|projectiles/arrow、impacts/hit-spark|
|[moves/dash-strike](../src/fx/moves/dash-strike.js)|突进斩|组合招式|2–5|melee/sword-slash、impacts/crit-hit|
|[moves/earth-stomp](../src/fx/moves/earth-stomp.js)|踏地|组合招式|2–5|nature/earth-spike|
|[moves/fireball-throw](../src/fx/moves/fireball-throw.js)|投火球|组合招式|2–5|arcane/spell-charge、fire/fireball、explosions/small-explosion|
|[moves/ground-pound](../src/fx/moves/ground-pound.js)|砸地|组合招式|2–5|impacts/ground-slam|
|[moves/holy-smite](../src/fx/moves/holy-smite.js)|圣击|组合招式|2–5|holy/smite|
|[moves/ice-lance-throw](../src/fx/moves/ice-lance-throw.js)|投冰枪|组合招式|2–5|arcane/spell-charge、ice/ice-lance、ice/snowflake-burst|
|[moves/lightning-call](../src/fx/moves/lightning-call.js)|召雷|组合招式|2–5|lightning/lightning-strike|
|[moves/meteor-call](../src/fx/moves/meteor-call.js)|召陨石|组合招式|2–5|arcane/magic-circle-cast、fire/meteor|
|[moves/pistol-shots](../src/fx/moves/pistol-shots.js)|手枪连射|组合招式|2–5|projectiles/muzzle-pistol、projectiles/bullet-tracer、impacts/hit-spark|
|[moves/rocket-launcher](../src/fx/moves/rocket-launcher.js)|火箭筒|组合招式|2–5|projectiles/muzzle-shotgun、projectiles/rocket、explosions/small-explosion|
|[moves/sword-combo](../src/fx/moves/sword-combo.js)|连斩|组合招式|2–5|melee/sword-slash、melee/double-slash、melee/heavy-cleave|

### 火焰 · fire

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[fire/brazier](../src/fx/fire/brazier.js)|火盆与炭床|同类适配|4–9|flameTongue|
|[fire/campfire](../src/fx/fire/campfire.js)|篝火与余烬|已有原型|2–5|flameTongue|
|[fire/candle](../src/fx/fire/candle.js)|烛芯和蜡身|同类适配|4–9|flameTongue|
|[fire/fire-breath](../src/fx/fire/fire-breath.js)|扇形火舌|同类适配|4–9|flameTongue|
|[fire/fire-ring](../src/fx/fire/fire-ring.js)|环形发射位置|同类适配|4–9|flameTongue|
|[fire/fire-tornado](../src/fx/fire/fire-tornado.js)|旋涡主轴|同类适配|4–9|flameTongue|
|[fire/fireball](../src/fx/fire/fireball.js)|球芯及火尾|同类适配|4–9|flameBlade|
|[fire/flame-pillar](../src/fx/fire/flame-pillar.js)|喷发柱与地裂|同类适配|4–9|flameTongue|
|[fire/flamethrower](../src/fx/fire/flamethrower.js)|喷流扩散|同类适配|4–9|flameTongue|
|[fire/meteor](../src/fx/fire/meteor.js)|陨石岩体及燃烧尾流|单独适配|12–24|flameBlade|
|[fire/spirit-flame](../src/fx/fire/spirit-flame.js)|灵火外形|同类适配|4–9|ghostTongue、wave|
|[fire/torch](../src/fx/fire/torch.js)|壁挂火炬铁架与燃烧层|同类适配|4–9|flameTongue|

### 爆炸 · explosions

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[explosions/barrel-explosion](../src/fx/explosions/barrel-explosion.js)|桶体破片与二次爆燃|单独适配|12–24|drawPs|
|[explosions/big-explosion](../src/fx/explosions/big-explosion.js)|多段爆炸与烟柱|已有原型|2–5|drawPs|
|[explosions/cartoon-pow](../src/fx/explosions/cartoon-pow.js)|漫画字形与爆炸轮廓|单独适配|12–24|p.text.font|
|[explosions/dirt-explosion](../src/fx/explosions/dirt-explosion.js)|泥土喷发与坑沿|同类适配|4–9|floor|
|[explosions/firework-burst](../src/fx/explosions/firework-burst.js)|烟花放射粒子|同类适配|4–9|shell、flareRays|
|[explosions/firework-rocket](../src/fx/explosions/firework-rocket.js)|升空尾迹与绽放|同类适配|4–9|put、add、blendPx、ch|
|[explosions/grenade](../src/fx/explosions/grenade.js)|手雷破片与烟火|同类适配|4–9|drawPs|
|[explosions/implosion](../src/fx/explosions/implosion.js)|内爆收束|同类适配|4–9|put、add、blendPx、ch|
|[explosions/nuke](../src/fx/explosions/nuke.js)|核爆冠层及冲击波|同类适配|4–9|drawPs|
|[explosions/plasma-explosion](../src/fx/explosions/plasma-explosion.js)|等离子膨胀壳|同类适配|4–9|shell、tilted、arc|
|[explosions/small-explosion](../src/fx/explosions/small-explosion.js)|小爆炸独立焦痕及碎石|同类适配|4–9|stone、scorch、rock|
|[explosions/smoke-bomb](../src/fx/explosions/smoke-bomb.js)|烟雾弹烟团|同类适配|4–9|step、floor、fuseTip|

### 水系 · water

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[water/bubbles](../src/fx/water/bubbles.js)|泡膜反光|同类适配|4–9|surfaceY、shaft、bubble|
|[water/drip](../src/fx/water/drip.js)|滴落及涟漪|同类适配|4–9|ring|
|[water/fountain](../src/fx/water/fountain.js)|喷泉抛物线|同类适配|4–9|ring|
|[water/geyser](../src/fx/water/geyser.js)|间歇泉水柱|同类适配|4–9|ring|
|[water/rain-splash](../src/fx/water/rain-splash.js)|溅滴与水圈|批量候选|1–3|ring|
|[water/ripples](../src/fx/water/ripples.js)|同心波纹|批量候选|1–3|ring|
|[water/splash](../src/fx/water/splash.js)|泼水片与水珠|同类适配|4–9|ring|
|[water/water-jet](../src/fx/water/water-jet.js)|高速水线|同类适配|4–9|drop、thick|
|[water/water-orb](../src/fx/water/water-orb.js)|折射水球与内部流场|单独适配|12–24|ring|
|[water/waterfall](../src/fx/water/waterfall.js)|瀑布水帘和岩壁|单独适配|20–40|ring|
|[water/wave-crash](../src/fx/water/wave-crash.js)|卷浪断面与泡沫|单独适配|12–24|ring|
|[water/whirlpool](../src/fx/water/whirlpool.js)|漩涡深度及旋流|单独适配|12–24|foam|

### 冰系 · ice

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[ice/blizzard-vortex](../src/fx/ice/blizzard-vortex.js)|暴雪涡流|同类适配|4–9|radius、axis、streaks|
|[ice/freeze](../src/fx/ice/freeze.js)|贴体冰壳与碎裂|单独适配|20–40|Panes|
|[ice/frost-breath](../src/fx/ice/frost-breath.js)|冰息锥体|同类适配|4–9|puff、soft、gust|
|[ice/frost-nova](../src/fx/ice/frost-nova.js)|霜线推进及独立雪花|单独适配|12–24|frost、snowflake、floor|
|[ice/ice-crystal](../src/fx/ice/ice-crystal.js)|晶体切面|同类适配|4–9|norm、crystalFaces、ring|
|[ice/ice-lance](../src/fx/ice/ice-lance.js)|冰枪刃面|同类适配|4–9|blade|
|[ice/ice-shatter](../src/fx/ice/ice-shatter.js)|碎冰片及裂纹|同类适配|4–9|Panes|
|[ice/ice-spikes](../src/fx/ice/ice-spikes.js)|冰刺生长|同类适配|4–9|Panes|
|[ice/icicle-fall](../src/fx/ice/icicle-fall.js)|坠冰碎片|同类适配|4–9|Panes|
|[ice/snowflake-burst](../src/fx/ice/snowflake-burst.js)|雪花分枝|同类适配|4–9|put、add、px、dot|

### 雷电 · lightning

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[lightning/ball-lightning](../src/fx/lightning/ball-lightning.js)|球形电弧|批量候选|1–3|stroke|
|[lightning/chain-lightning](../src/fx/lightning/chain-lightning.js)|连锁节点与地痕|同类适配|4–9|stroke|
|[lightning/charge-up](../src/fx/lightning/charge-up.js)|角色蓄电|同类适配|4–9|stroke|
|[lightning/electrified](../src/fx/lightning/electrified.js)|贴身爬电|同类适配|4–9|edgeOf、jolt|
|[lightning/lightning-strike](../src/fx/lightning/lightning-strike.js)|落雷主干与分叉|已有原型|2–5|stroke|
|[lightning/plasma-ball](../src/fx/lightning/plasma-ball.js)|玻璃球罩内部电丝及底座|单独适配|12–24|tendril、pedestal、drawTendril|
|[lightning/spark-arc](../src/fx/lightning/spark-arc.js)|双端电弧|批量候选|1–3|stroke|
|[lightning/storm-cloud](../src/fx/lightning/storm-cloud.js)|雷云轮廓与放电|同类适配|4–9|stroke|
|[lightning/tesla-coil](../src/fx/lightning/tesla-coil.js)|线圈装置和放电节点|单独适配|12–24|stroke|
|[lightning/thunderclap](../src/fx/lightning/thunderclap.js)|雷击震荡波|同类适配|4–9|stroke|
|[lightning/zap-hit](../src/fx/lightning/zap-hit.js)|短促放电|批量候选|1–3|stroke|

### 科幻 · scifi

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[scifi/emp-blast](../src/fx/scifi/emp-blast.js)|电磁脉冲环|同类适配|4–9|strokeArc|
|[scifi/energy-core](../src/fx/scifi/energy-core.js)|能量核心多层机械结构|单独适配|12–24|strokeArc|
|[scifi/force-field](../src/fx/scifi/force-field.js)|力场表面与受击波|单独适配|20–40|flash|
|[scifi/glitch](../src/fx/scifi/glitch.js)|角色故障切片|单独适配|12–24|tearAt|
|[scifi/hologram](../src/fx/scifi/hologram.js)|全息投影扫描轮廓|单独适配|12–24|tearAt、put|
|[scifi/jetpack](../src/fx/scifi/jetpack.js)|喷口与尾焰|同类适配|4–9|ghosts、pack|
|[scifi/laser-grid](../src/fx/scifi/laser-grid.js)|激光网格|同类适配|4–9|sweepX、slideY、beams|
|[scifi/scanner](../src/fx/scifi/scanner.js)|扫描条与遮罩|同类适配|4–9|body、scanY、scanT|
|[scifi/teleporter-pad](../src/fx/scifi/teleporter-pad.js)|传送台装置和圆盘|单独适配|12–24|ghosts、pad、lift|
|[scifi/tractor-beam](../src/fx/scifi/tractor-beam.js)|牵引束与悬浮物|单独适配|12–24|flash|
|[scifi/warp-in](../src/fx/scifi/warp-in.js)|传入切片|单独适配|20–40|scanY、scanT、widthAt|
|[scifi/warp-out](../src/fx/scifi/warp-out.js)|传出重排|单独适配|12–24|ground、width、foot|

### 近战 · melee

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[melee/claw-swipe](../src/fx/melee/claw-swipe.js)|多道爪痕|批量候选|1–3|smear|
|[melee/dagger-flurry](../src/fx/melee/dagger-flurry.js)|连续匕首弧|批量候选|1–3|slash|
|[melee/double-slash](../src/fx/melee/double-slash.js)|双斩弧|批量候选|1–3|slash|
|[melee/hammer-smash](../src/fx/melee/hammer-smash.js)|重锤弧及落地岩屑|同类适配|4–9|smear|
|[melee/heavy-cleave](../src/fx/melee/heavy-cleave.js)|重劈与裂地|同类适配|4–9|smear|
|[melee/scythe-reap](../src/fx/melee/scythe-reap.js)|镰刀弧面|同类适配|4–9|smear|
|[melee/spear-sweep](../src/fx/melee/spear-sweep.js)|枪扫轨迹|批量候选|1–3|slash|
|[melee/spin-slash](../src/fx/melee/spin-slash.js)|回旋斩弧|同类适配|4–9|smear|
|[melee/sword-slash](../src/fx/melee/sword-slash.js)|单剑月牙|已有原型|2–5|onArc、crescent、drawSlash|
|[melee/thrust](../src/fx/melee/thrust.js)|直刺尖端|同类适配|4–9|longStar、ground、yAt|
|[melee/uppercut](../src/fx/melee/uppercut.js)|上挑弧及星芒|同类适配|4–9|smear|
|[melee/whip-crack](../src/fx/melee/whip-crack.js)|鞭身样条及末端爆点|单独适配|12–24|ground、lam、shape|

### 受击 · impacts

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[impacts/blunt-hit](../src/fx/impacts/blunt-hit.js)|钝击碎屑|同类适配|4–9|lump、floor、wedge|
|[impacts/bullet-impact](../src/fx/impacts/bullet-impact.js)|弹孔火星|批量候选|1–3|spikes|
|[impacts/crit-hit](../src/fx/impacts/crit-hit.js)|暴击星芒|批量候选|1–3|spikes|
|[impacts/ground-slam](../src/fx/impacts/ground-slam.js)|地面裂纹扩张|同类适配|4–9|crater、floor、front|
|[impacts/heavy-landing](../src/fx/impacts/heavy-landing.js)|着地尘圈|同类适配|4–9|dent、floor、ring|
|[impacts/hit-flash](../src/fx/impacts/hit-flash.js)|角色闪白|同类适配|4–9|beat、body|
|[impacts/hit-spark](../src/fx/impacts/hit-spark.js)|命中火星|同类适配|4–9|ray、diamond、floor|
|[impacts/impact-frame](../src/fx/impacts/impact-frame.js)|全屏冲击构图|单独适配|12–24|burst、spikes|
|[impacts/parry](../src/fx/impacts/parry.js)|招架破环|批量候选|1–3|brokenRing|
|[impacts/ricochet](../src/fx/impacts/ricochet.js)|跳弹火花|批量候选|1–3|spikes|
|[impacts/shield-block](../src/fx/impacts/shield-block.js)|盾面碰撞|同类适配|4–9|onDome、floor、dome|

### 弹道 · projectiles

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[projectiles/arrow](../src/fx/projectiles/arrow.js)|箭身造型|同类适配|4–9|put、add、px、dot|
|[projectiles/bullet-tracer](../src/fx/projectiles/bullet-tracer.js)|曳光线|同类适配|4–9|heat、yAt|
|[projectiles/cannonball](../src/fx/projectiles/cannonball.js)|炮弹与膛口烟|同类适配|4–9|flash|
|[projectiles/energy-disc](../src/fx/projectiles/energy-disc.js)|能量盘拖尾|同类适配|4–9|frac|
|[projectiles/flare](../src/fx/projectiles/flare.js)|信号弹尾烟|同类适配|4–9|ground、rise、star|
|[projectiles/homing-missile](../src/fx/projectiles/homing-missile.js)|制导弹转向贴图|单独适配|12–24|heading、progress、floor|
|[projectiles/laser-bolt](../src/fx/projectiles/laser-bolt.js)|激光束|同类适配|4–9|put、add、px、dot|
|[projectiles/magic-missile](../src/fx/projectiles/magic-missile.js)|魔法弹曲线|同类适配|4–9|ground、pos|
|[projectiles/muzzle-pistol](../src/fx/projectiles/muzzle-pistol.js)|手枪焰与抛壳|批量候选|1–3|flash|
|[projectiles/muzzle-shotgun](../src/fx/projectiles/muzzle-shotgun.js)|霰弹枪焰|批量候选|1–3|flash|
|[projectiles/muzzle-smg](../src/fx/projectiles/muzzle-smg.js)|连射枪焰|批量候选|1–3|flash|
|[projectiles/plasma-shot](../src/fx/projectiles/plasma-shot.js)|等离子尾迹|同类适配|4–9|tail|
|[projectiles/rocket](../src/fx/projectiles/rocket.js)|火箭弹体轮廓|单独适配|12–24|jet、bob|

### 生灭 · spawn

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[spawn/coin-drop](../src/fx/spawn/coin-drop.js)|金币弹跳|同类适配|4–9|drawCoin|
|[spawn/disintegrate](../src/fx/spawn/disintegrate.js)|角色离散粒子|同类适配|4–9|bodyOf|
|[spawn/dissolve-burn](../src/fx/spawn/dissolve-burn.js)|燃烧溶解|同类适配|4–9|bodyOf|
|[spawn/egg-hatch](../src/fx/spawn/egg-hatch.js)|蛋壳破裂及孵化主体|单独适配|20–40|floor、has、walk|
|[spawn/poof](../src/fx/spawn/poof.js)|消失烟团|同类适配|4–9|radius、drawBall|
|[spawn/respawn-beam](../src/fx/spawn/respawn-beam.js)|复活光束|同类适配|4–9|bodyOf|
|[spawn/shatter-death](../src/fx/spawn/shatter-death.js)|角色分块破碎|单独适配|20–40|bodyOf|
|[spawn/soul-rise](../src/fx/spawn/soul-rise.js)|灵魂剪影|单独适配|12–24|bodyOf|
|[spawn/spawn-portal](../src/fx/spawn/spawn-portal.js)|传送门开合及内部景深|单独适配|20–40|radius、spinAt、lipAt|
|[spawn/summon-rise](../src/fx/spawn/summon-rise.js)|召唤体升起与遮挡|单独适配|20–40|floor、rise、heat|

### 奥术 · arcane

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[arcane/arcane-beam](../src/fx/arcane/arcane-beam.js)|奥术光束|同类适配|4–9|put、add、blendPx、ch|
|[arcane/arcane-missiles](../src/fx/arcane/arcane-missiles.js)|多弹路径与依次命中|单独适配|12–24|ground、ribbon、head|
|[arcane/arcane-orb](../src/fx/arcane/arcane-orb.js)|奥术球|同类适配|4–9|setup、ring、pos|
|[arcane/blink-in](../src/fx/arcane/blink-in.js)|闪入挤压|同类适配|4–9|ground、inside|
|[arcane/blink-out](../src/fx/arcane/blink-out.js)|闪出挤压|同类适配|4–9|ground、inside|
|[arcane/magic-circle-cast](../src/fx/arcane/magic-circle-cast.js)|施法阵分层时序|同类适配|4–9|glyph|
|[arcane/mana-burst](../src/fx/arcane/mana-burst.js)|法力爆发符号|同类适配|4–9|ground|
|[arcane/portal](../src/fx/arcane/portal.js)|入口漩涡和内外层|单独适配|12–24|wrapPi、setup、rim|
|[arcane/rune-circle](../src/fx/arcane/rune-circle.js)|旋转符文与追光|已有原型|2–5|glyph|
|[arcane/spell-charge](../src/fx/arcane/spell-charge.js)|蓄力弧与光点|同类适配|4–9|sinceLast、orb、ringAt|
|[arcane/star-fall](../src/fx/arcane/star-fall.js)|落星尾迹|同类适配|4–9|ground、star、hit|
|[arcane/time-stop](../src/fx/arcane/time-stop.js)|时停钟面与停顿|单独适配|12–24|hand、flow、clockTime|

### 神圣 · holy

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[holy/blessing](../src/fx/holy/blessing.js)|祝福附着|同类适配|4–9|shapeOf|
|[holy/divine-shield](../src/fx/holy/divine-shield.js)|神盾包络|同类适配|4–9|shapeOf|
|[holy/feather-burst](../src/fx/holy/feather-burst.js)|羽毛群|同类适配|4–9|puff|
|[holy/halo](../src/fx/holy/halo.js)|头顶光环|同类适配|4–9|apart|
|[holy/heal](../src/fx/holy/heal.js)|治疗花瓣与升环|已有原型|2–5|shapeOf|
|[holy/heal-aoe](../src/fx/holy/heal-aoe.js)|群疗十字与圈|同类适配|4–9|front、passed、wash|
|[holy/holy-pillar](../src/fx/holy/holy-pillar.js)|光柱与羽毛|同类适配|4–9|frac、ground、angle|
|[holy/resurrection](../src/fx/holy/resurrection.js)|复活体重构及羽翼|单独适配|20–40|shapeOf|
|[holy/smite](../src/fx/holy/smite.js)|圣击光柱|同类适配|4–9|chip、ground、tipY|
|[holy/sunburst](../src/fx/holy/sunburst.js)|日芒放射|同类适配|4–9|frac、ray|

### 暗影 · shadow

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[shadow/black-hole](../src/fx/shadow/black-hole.js)|黑洞吸积与遮光|单独适配|12–24|unlight|
|[shadow/curse](../src/fx/shadow/curse.js)|诅咒刻痕和角色重染|单独适配|20–40|unlight|
|[shadow/dark-explosion](../src/fx/shadow/dark-explosion.js)|暗爆多层负光|单独适配|20–40|unlight|
|[shadow/eclipse](../src/fx/shadow/eclipse.js)|日食遮光|同类适配|4–9|unlight|
|[shadow/grasping-hands](../src/fx/shadow/grasping-hands.js)|暗手轮廓与抓取|单独适配|12–24|arm、gripOf、drawArm|
|[shadow/hex-sigil](../src/fx/shadow/hex-sigil.js)|六芒咒印|同类适配|4–9|strokes、circle、glyphs|
|[shadow/life-steal](../src/fx/shadow/life-steal.js)|生命虹吸轨迹|同类适配|4–9|floor、onLand、light|
|[shadow/necro-skulls](../src/fx/shadow/necro-skulls.js)|骷髅造型|单独适配|12–24|skullAt、tail、drawSkull|
|[shadow/shadow-flames](../src/fx/shadow/shadow-flames.js)|暗火纹理|同类适配|4–9|lnoise、set|
|[shadow/shadow-tendrils](../src/fx/shadow/shadow-tendrils.js)|触须分叉与形变|单独适配|12–24|spine、tentacle、floor|
|[shadow/soul-drain](../src/fx/shadow/soul-drain.js)|灵魂流线|同类适配|4–9|wrap、along、soul|
|[shadow/void-orb](../src/fx/shadow/void-orb.js)|虚空球晕|同类适配|4–9|unlight|

### 状态 · status

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[status/bleeding](../src/fx/status/bleeding.js)|出血附着|同类适配|4–9|shape|
|[status/burning](../src/fx/status/burning.js)|贴体燃烧|同类适配|4–9|shape|
|[status/charmed](../src/fx/status/charmed.js)|魅惑图标|同类适配|4–9|thump、hearts|
|[status/confused](../src/fx/status/confused.js)|混乱图标|同类适配|4–9|spiral|
|[status/cursed](../src/fx/status/cursed.js)|诅咒图标与染色|同类适配|4–9|shape|
|[status/frozen](../src/fx/status/frozen.js)|冻结人体材质|单独适配|12–24|shape|
|[status/haste](../src/fx/status/haste.js)|加速残像|同类适配|4–9|shape|
|[status/petrified](../src/fx/status/petrified.js)|石化渐变与裂痕|单独适配|12–24|shape|
|[status/poisoned](../src/fx/status/poisoned.js)|中毒重染|同类适配|4–9|shape|
|[status/rage](../src/fx/status/rage.js)|怒气染色与图标|同类适配|4–9|shape|
|[status/sleep](../src/fx/status/sleep.js)|睡眠眼部及文字|同类适配|4–9|zAt、shut|
|[status/slowed](../src/fx/status/slowed.js)|减速覆盖|同类适配|4–9|shape|
|[status/stunned](../src/fx/status/stunned.js)|眩晕星环|同类适配|4–9|ring、draw1、dim|

### 自然 · nature

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[nature/acid-splash](../src/fx/nature/acid-splash.js)|酸液水片|同类适配|4–9|wisp、floor、pitD|
|[nature/boulder](../src/fx/nature/boulder.js)|滚石轮廓及破碎|单独适配|12–24|drawRock|
|[nature/earth-spike](../src/fx/nature/earth-spike.js)|地刺与裂口|同类适配|4–9|drawRock|
|[nature/healing-bloom](../src/fx/nature/healing-bloom.js)|花朵展开层次|单独适配|12–24|drawLeaf|
|[nature/leaf-storm](../src/fx/nature/leaf-storm.js)|叶片旋舞|同类适配|4–9|drawLeaf|
|[nature/poison-cloud](../src/fx/nature/poison-cloud.js)|毒气云|同类适配|4–9|tongues、height、sheet|
|[nature/quake](../src/fx/nature/quake.js)|震地浮石|同类适配|4–9|drawRock|
|[nature/root-snare](../src/fx/nature/root-snare.js)|缠绕根系遮挡|单独适配|12–24|drawRock|
|[nature/spore-burst](../src/fx/nature/spore-burst.js)|孢子散射|同类适配|4–9|Gas|
|[nature/thorns](../src/fx/nature/thorns.js)|荆棘生长|同类适配|4–9|drawRock|
|[nature/tornado](../src/fx/nature/tornado.js)|龙卷风体与卷入碎屑|单独适配|12–24|drawRock|
|[nature/toxic-puddle](../src/fx/nature/toxic-puddle.js)|毒池表面与腐蚀|单独适配|12–24|surf、pool、bubbles|
|[nature/vine-whip](../src/fx/nature/vine-whip.js)|藤鞭曲线及叶片|单独适配|12–24|drawRock|

### 天气 · weather

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[weather/aurora](../src/fx/weather/aurora.js)|极光幕折叠|单独适配|12–24|rows|
|[weather/blizzard](../src/fx/weather/blizzard.js)|暴雪风场|同类适配|4–9|rows|
|[weather/cherry-blossoms](../src/fx/weather/cherry-blossoms.js)|飘落花瓣|同类适配|4–9|rows|
|[weather/clouds](../src/fx/weather/clouds.js)|云层体积与遮挡|单独适配|12–24|moon、cloud|
|[weather/falling-leaves](../src/fx/weather/falling-leaves.js)|飘叶|同类适配|4–9|rows|
|[weather/fireflies](../src/fx/weather/fireflies.js)|萤火点群|同类适配|4–9|rows|
|[weather/fog](../src/fx/weather/fog.js)|雾场|同类适配|4–9|rows|
|[weather/god-rays](../src/fx/weather/god-rays.js)|光束遮挡|同类适配|4–9|rows|
|[weather/rain](../src/fx/weather/rain.js)|雨丝与冠状溅滴|同类适配|4–9|pools、poolAt、layer|
|[weather/shooting-stars](../src/fx/weather/shooting-stars.js)|流星轨迹|同类适配|4–9|rows|
|[weather/snow](../src/fx/weather/snow.js)|雪粒|同类适配|4–9|bank、gust、layer|
|[weather/storm](../src/fx/weather/storm.js)|风暴树影与多层天气|单独适配|20–40|env、flashAt、sheetAt|

### 界面 · ui

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[ui/achievement](../src/fx/ui/achievement.js)|成就面板与字形|同类适配|4–9|drawWord|
|[ui/coin-collect](../src/fx/ui/coin-collect.js)|金币计数面板|同类适配|4–9|drawWord|
|[ui/combo-counter](../src/fx/ui/combo-counter.js)|连击排字|批量候选|1–3|drawWord|
|[ui/confetti](../src/fx/ui/confetti.js)|彩纸粒子|同类适配|4–9|popper、ground、kick|
|[ui/countdown](../src/fx/ui/countdown.js)|倒数变形|同类适配|4–9|drawWord|
|[ui/crit-number](../src/fx/ui/crit-number.js)|暴击排字|同类适配|4–9|drawWord|
|[ui/damage-number](../src/fx/ui/damage-number.js)|伤害数字|批量候选|1–3|drawWord|
|[ui/exclamation](../src/fx/ui/exclamation.js)|惊叹号图标|同类适配|4–9|bang、inBar、inDot|
|[ui/health-bar-hit](../src/fx/ui/health-bar-hit.js)|血条分段反馈|同类适配|4–9|ghostAt|
|[ui/heart-lost](../src/fx/ui/heart-lost.js)|破心图标|同类适配|4–9|inMask、shadeAt、drawPart|
|[ui/level-up](../src/fx/ui/level-up.js)|升级角色和文字联动|单独适配|20–40|drawWord|
|[ui/quest-complete](../src/fx/ui/quest-complete.js)|任务完成排字|同类适配|4–9|drawWord|

### 拾取 · pickups

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[pickups/chest-open](../src/fx/pickups/chest-open.js)|宝箱结构与掉落|单独适配|20–40|lidRows、tone、paintHoard|
|[pickups/coin-spin](../src/fx/pickups/coin-spin.js)|金币转面|同类适配|4–9|put、add、px、dot|
|[pickups/collect-burst](../src/fx/pickups/collect-burst.js)|拾取闪光|同类适配|4–9|put、add、px、dot|
|[pickups/crystal-shard](../src/fx/pickups/crystal-shard.js)|水晶切面|同类适配|4–9|drawGem|
|[pickups/gem-spin](../src/fx/pickups/gem-spin.js)|宝石旋转|同类适配|4–9|drawGem|
|[pickups/heart-pickup](../src/fx/pickups/heart-pickup.js)|心形曲面|同类适配|4–9|beat、pulse、pillow.bevel|
|[pickups/key-glint](../src/fx/pickups/key-glint.js)|钥匙实体造型|单独适配|12–24|pose、toWorld、part|
|[pickups/loot-beam](../src/fx/pickups/loot-beam.js)|战利品光柱|同类适配|4–9|since、axis、sword|
|[pickups/potion](../src/fx/pickups/potion.js)|药瓶玻璃与液面|单独适配|12–24|pose、surface、flask|
|[pickups/power-star](../src/fx/pickups/power-star.js)|星形切面|同类适配|4–9|swell、star|
|[pickups/xp-orb](../src/fx/pickups/xp-orb.js)|经验球光晕|同类适配|4–9|put、add、px、dot|

### 转场 · transitions

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[transitions/blinds](../src/fx/transitions/blinds.js)|百叶条带|批量候选|1–3|rect|
|[transitions/burn-away](../src/fx/transitions/burn-away.js)|燃烧边缘双场|单独适配|20–40|clipTo|
|[transitions/crt-off](../src/fx/transitions/crt-off.js)|显像管收束|同类适配|4–9|clipTo|
|[transitions/diamond-wipe](../src/fx/transitions/diamond-wipe.js)|菱形遮罩|批量候选|1–3|rect|
|[transitions/glitch-wipe](../src/fx/transitions/glitch-wipe.js)|故障切片|同类适配|4–9|clipTo|
|[transitions/iris](../src/fx/transitions/iris.js)|圆形开合|批量候选|1–3|rect|
|[transitions/pixel-dissolve](../src/fx/transitions/pixel-dissolve.js)|像素溶解风格替换|同类适配|4–9|clipTo|
|[transitions/shatter-wipe](../src/fx/transitions/shatter-wipe.js)|碎屏多边形轨迹|单独适配|20–40|clipTo|
|[transitions/slash-wipe](../src/fx/transitions/slash-wipe.js)|斜切半平面|同类适配|4–9|clipTo|
|[transitions/star-iris](../src/fx/transitions/star-iris.js)|星形遮罩|同类适配|4–9|clipTo|

### 生物 · critters

| 源码 | 主体 | 路线 | 人时 | 实测入口或依赖 |
|---|---|---|---:|---|
|[critters/bat](../src/fx/critters/bat.js)|蝙蝠翅帧|单独适配|20–40|rad、frameAt、wingPts|
|[critters/bird](../src/fx/critters/bird.js)|飞鸟骨架|单独适配|20–40|mixPose、wing、lift|
|[critters/butterfly](../src/fx/critters/butterfly.js)|蝶翼纹样|单独适配|20–40|flapping、fold、inPoly|
|[critters/eyeball](../src/fx/critters/eyeball.js)|眼球结构|单独适配|20–40|look、lid、veins|
|[critters/fish-school](../src/fx/critters/fish-school.js)|鱼群主体|单独适配|20–40|fish、bend、prof|
|[critters/flying-skull](../src/fx/critters/flying-skull.js)|飞颅与火焰|单独适配|20–40|jaw、burst、flick|
|[critters/frog](../src/fx/critters/frog.js)|蛙跳与舌头|单独适配|20–40|pose、fly、frog|
|[critters/ghost](../src/fx/critters/ghost.js)|幽灵轮廓|单独适配|20–40|halfW、sheet、off|
|[critters/jellyfish](../src/fx/critters/jellyfish.js)|水母触须|单独适配|20–40|squeeze、lift、bell|
|[critters/slime](../src/fx/critters/slime.js)|史莱姆变形|单独适配|20–40|pose、halfW、inside|
|[critters/snake](../src/fx/critters/snake.js)|蛇身分节|单独适配|20–40|lift、radius、bob|
|[critters/wisp](../src/fx/critters/wisp.js)|灵火面部及尾焰|单独适配|20–40|put、add、blendPx、ch|