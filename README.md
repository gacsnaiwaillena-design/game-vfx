# Game VFX · 游戏特效工具箱

244 个原版特效，21 类。17 个支持融合渲染，其余按项目需要适配。点击配方名查看参数。

| [雷霆审判](examples/thunder.json) | [冰刃双斩](examples/slash.json) | [圣光复苏](examples/heal.json) |
| --- | --- | --- |
| ![雷击](examples/thunder.png) | ![双斩](examples/slash.png) | ![治疗](examples/heal.png) |
| 符文法阵蓄力，0.96 秒落雷与暴击同步 | 青色交叉斩击叠加橙色命中火花 | 绿色法阵托起金色治疗光柱 |

## 四个演示入口

运行下方启动命令后，首页有三个导航按钮。所有动画都在浏览器本地计算。

| 页面 | 使用方法 |
| --- | --- |
| [原版画廊](http://127.0.0.1:8194/assets/runtime/gallery/) | 21 类、244 个原版动态效果。搜索英文名或标签，点开卡片查看参数、精灵图和调用代码。中文名可查 [索引](references/catalog.md)。 |
| [五列对比](http://127.0.0.1:8194/assets/runtime/compare/) | 近战、雷电、受击等 17 个效果。比较像素原版、高清、魔幻写实、WebGL 和融合渲染。暂停后拖动单行时间轴，检查同一时刻的细节。 |
| [源码审计](http://127.0.0.1:8194/assets/runtime/audit/) | 历史快照包含最初 6 个适配、244 项分析及开发量估算。后续新增 11 个，最新状态以中文索引为准。 |
| [组合案例](http://127.0.0.1:8194/examples/index.html) | 雷霆审判、冰刃双斩、圣光复苏。点“查看配方”复制参数，修改后按下方教程导出。 |

原版画廊使用系统后备字体，未附带单独授权的 Patch Pixel 字体。端口被占用时可运行 node scripts/demo.mjs 8195，使用终端输出的地址。

## 先看动画

[直接下载完整 ZIP](https://github.com/gacsnaiwaillena-design/game-vfx/archive/refs/heads/main.zip)，无需登录或申请权限。将解压后的 game-vfx-main 改名为 game-vfx，进入含 SKILL.md 的目录，在终端运行以下命令。需要 Node.js 20+ 和支持 WebGL 2 的浏览器，无需安装 npm 依赖或 Codex。

    node scripts/demo.mjs

打开 [本地案例页](http://127.0.0.1:8194/examples/index.html)，点击技能名切换，拖动滑块查看细节。Ctrl+C 停止服务。直接双击 HTML 无法加载模块。若页面空白，请检查浏览器硬件加速与 WebGL 2。

## 用 Codex 制作

将解压后的 game-vfx 文件夹放到 ~/.codex/skills/ 下，确认层级为 ~/.codex/skills/game-vfx/SKILL.md。Windows 可在资源管理器输入 %USERPROFILE%\.codex\skills。新建 Codex 对话，试试以下提示词。

> $game-vfx 运行内置案例页，给我看看雷霆审判、冰刃双斩和圣光复苏。

> $game-vfx 参考 examples/slash.json，把双斩改成紫色，保留橙色命中火花，在当前项目的近战命中事件播放。只在本地生成。

## 直接导出到 Web 项目

    node scripts/vfx.mjs search 雷电 融合
    node scripts/vfx.mjs create examples/thunder.json ./my-spell

输出目录需尚不存在。复制 my-spell 到项目中，通过 HTTP 服务打开其中的 index.html，或在浏览器 ES 模块中调用以下代码。

    import { createTimeline } from './my-spell/entry.js'
    const effect = createTimeline(document.createElement('canvas'))
    document.body.append(effect.render(0))
    const start = performance.now()
    function frame(now) {
      const t = (now - start) / 1000
      effect.render(t)
      if (t < effect.duration) requestAnimationFrame(frame)
      else effect.dispose()
    }
    requestAnimationFrame(frame)

复制配方再修改。tint 控制色调，start 控制开始秒数，scale 控制大小。改完导出到新目录。Unity、Godot 需要另行移植或烘焙。

Codex 游戏特效技能。见 [中文目录](references/catalog.md) 和 [生成配方](references/runtime.md)。直接使用只需 Node.js 20+ 和浏览器。Git 同步另需 Git。原始代码许可见 [LICENSE](assets/runtime/LICENSE) 和 [NOTICE](assets/runtime/NOTICE.md)。

## 通过 Git 安装与同步

在用户的 Codex skills 目录执行以下命令。已有同名目录时先保留原有内容。

```sh
git clone https://github.com/gacsnaiwaillena-design/game-vfx.git
cd game-vfx
node scripts/sync.mjs test
```

确认信任该仓库和维护者后才启用同步。更新会执行仓库里的测试脚本。只读使用者不配置写入开关。

```sh
git config --local vfx.trustedOrigin https://github.com/gacsnaiwaillena-design/game-vfx.git

```

## 维护者发布

仅有写入权限的维护者需要运行 git config --local vfx.publish true。回写内容将公开，请先审查差异，排除项目私有代码、素材和凭据。普通使用者无需开启。

## 同步

由 Codex 使用技能时触发，不常驻后台。每个任务先执行 node scripts/sync.mjs update，远端新版本先在独立工作树测试，再快进。离线可复用已有条目。普通导出和项目调色不会触发提交。

新增融合适配时执行 node scripts/sync.mjs begin，记下输出的临时工作树路径。只在该目录修改通用实现。完成视觉检查并审阅 diff 后执行 node scripts/sync.mjs publish "<工作树>" <特效ID>，多个 ID 以空格分开。脚本维护两份索引，执行原版抽帧、打包、融合几何与回放检查，再提交、推送和快进。测试用模拟绘图上下文，不验证实际 GPU 输出。只允许现有引擎模块、指定特效源文件和对应分类的 _lib.js。需要新增文件或其他依赖时另行审查。

本地有改动、目标分支发生分歧、地址变更或测试失败时停止，不强推。失败后通过 git worktree list 查看保留的工作树。若已生成本地提交而推送失败，检查 git log 和远端状态后在新工作树重放适配，重新测试。用 git log 查看版本历史，回退用经过审核的 git revert。ZIP 缺少 Git 历史，仅支持离线模式。



