---
name: game-vfx
description: 在游戏项目中按需查找、生成、组合和接入特效。用于用户提到 $game-vfx、PixelFX、融合渲染、游戏技能动效、法术粒子、战斗打击、环境特效或希望把像素动态改为魔幻写实等画风时。含 244 个中文条目、原版模拟源码、Canvas 2D 和 WebGL 2 材质及时间轴。
---

# 游戏特效

每次调用先检查技能根目录。若有 .git 且配置了本地 vfx.trustedOrigin，自动执行 node "SKILL_DIR/scripts/sync.mjs" update。更新后重读有变化的指引。离线时说明使用缓存。冲突时保留双方内容，禁止强推。无 Git 配置时使用离线模式。

当需要新增融合适配且本仓库 git config --local --get vfx.publish 为 true，自动按 [项目适配](references/adapt.md) 执行 begin 和 publish，包括测试、回写两份索引、提交和推送，无需等待用户另行要求。用户禁止同步时跳过。项目调色、业务代码、用户素材、私有参数和凭据永不回写。最终报告实际推送状态、提交号或失败时的工作树位置。

1. 先看当前项目的技术栈、特效入口、角色朝向、坐标单位、触发事件和美术参考。按用户描述拆解蓄力、释放、命中、余波，选择最少的层。用户只想选型时只返回候选、ID 和支持情况。
2. 以下命令中将 SKILL_DIR 替换为此 SKILL.md 的实际父目录。使用 Node.js 20+，从目标项目执行，无需联网、原仓库或预览服务。

```sh
node "SKILL_DIR/scripts/vfx.mjs" search 雷电 融合
node "SKILL_DIR/scripts/vfx.mjs" info lightning/lightning-strike
node "SKILL_DIR/scripts/vfx.mjs" create spell.json ./generated/thunder
```

检索支持中文片段、英文标签、ID，空格表示同时满足。查不到就拆词或查 [中文索引](references/catalog.md)。精确状态在 [机器索引](references/catalog.json)。所有条目可用 pixel，只有 ready 为真的条目可直接用 fusion。缺少所需融合适配时按 [项目适配](references/adapt.md) 完成选中部分，避免未经用户选择就改为像素风。

3. 参考 [落雷示例](references/example.json) 在目标项目写配方，根据 [参数和接入](references/runtime.md) 调整配色、形态、光照、时序、缩放与图层。使用原版模拟驱动几何。若画风差距大，修改项目内材质与几何，单纯染色不足以改变画风。只导出选中项与依赖，保留 LICENSE 和 NOTICE.md。不要在目标项目写死全局路径或依赖本地服务器。
4. 按用户意图接入项目实际事件和渲染循环。输出为浏览器 ES 模块，非 Web 项目按目标引擎移植或烘焙透明帧，并说明交付格式。预览、验证关键帧、重复触发、透明边缘和资源释放。运行项目已有检查。说明用到的 ID、生成位置、已验证范围和剩余限制。

用户要求看案例时，从技能根目录执行 node scripts/demo.mjs，打开 http://127.0.0.1:8194/examples/index.html 。参考 [案例和用法](README.md) 及 examples/ 下三个 JSON 配方。
