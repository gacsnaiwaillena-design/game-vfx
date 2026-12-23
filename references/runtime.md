# 时间轴与接入

配方是 JSON 对象。width、height 默认 1024×648，layers 是按从后到前排列的非空数组。每层必填 id，支持重复使用。

| 参数 | 用法 |
| --- | --- |
| mode | fusion 默认，要求 WebGL 2。pixel 只需要 Canvas 2D |
| tint | 融合层可选 #RRGGBB，不填沿用原材质 |
| quality | 融合采样倍率 1 或 2，默认 2，对应 512×324 或 1024×648 |
| start、duration | 秒，默认从零开始播放一个经变速的周期。缩短截断，加长重复 |
| speed | 正倍速，默认 1。命中时刻为 start + 原始命中秒数 / speed |
| x、y | 图层画布中心，单位为输出像素，原点在左上角。默认画面居中，具体触点取决于各效果的构图 |
| endX、endY | 结束时中心，默认静止，按时间线性移动 |
| angle、flip、scale | 顺时针角度、水平镜像布尔值、相对等比适应画布的正缩放倍率 |
| opacity、blend | 0 到 1。默认 source-over，也可 screen 或 lighter |
| seed | 整数，默认 42 加层序号。需复现时指定固定种子并保持相同步长 |

create 需要新目录。recipe.json 是归档快照，entry.js 内嵌执行配方。修改源配方后生成到新目录，核对差异再替换，保留项目自定义代码。浏览器通过项目 HTTP 服务访问输出目录下 index.html 可预览，部署只需 entry.js、它引用的模块和许可文件。

```js
import {createTimeline} from './generated/thunder/entry.js'
const fx = createTimeline(document.createElement('canvas'))
// 在游戏绘制阶段，每次传入从触发开始累计的秒数
function drawSpell(ctx, elapsed, x, y) {
  if (elapsed >= fx.duration) return
  const frame = fx.render(elapsed)
  ctx.drawImage(frame, x-frame.width/2, y-frame.height/2)
}
// 实例永久移除时调用 fx.dispose()
```

每个并发实例使用独立输出画布，可在同一模块内共享 WebGL 上下文。回退时间会重建对应模拟。仅在浏览器客户端加载融合模块，服务端渲染项目使用客户端动态 import。多技能项目应复用同一份引擎并统一模块路径，控制 GPU 上下文数量。移动端先用 quality 1 实测。
