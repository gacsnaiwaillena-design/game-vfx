# 项目适配

启用发布时从全局安装执行 node "SKILL_DIR/scripts/sync.mjs" begin，使用返回的独立 Git 工作树作为副本。未启用时仅在项目临时目录复制 scripts、references、assets。下文路径相对 assets/runtime。

1. 阅读 src/fx/<id>.js 的 meta、create、update、drawBack、drawFront 及引用的 _lib.js。记录种子、原点、关键事件、粒子寿命和构图。保持模拟步进、随机调用顺序和原版绘制不变。
2. 待批量适配时先对照 engine/fusion.js 的 connect 与 src/fx/melee/_lib.js 的可选 p.fusion 钩子。待同类适配时在共享函数取整前传递连续坐标、轨迹、宽度和能量。待单独适配时为专有形状、遮罩或扭曲编写独立通道。待组合适配时追踪子特效、角色姿态、前后景、命中停顿，保留父级时间轴，避免重复更新。
3. engine/detail.js 将几何写入离屏层，红为能量、绿为烟尘、蓝为高亮细丝。engine/shader.js 的 material 生成最终颜色，输出应保持透明和预乘透明度。新增预设参考 engine/presets.js，近战、雷电和受击对应 kind 6、7、8。其他类别需明确配置 kind 并实现相应材质分支。engine/legacy.js 的六个编号与既有材质绑定，不要重排。不要用低分辨率像素帧放大代替连续几何。
4. 先直接调用 engine/engine.js 的 createFusion(canvas, mod, {id, seed}) 做验证。用同种子并排运行原版与挂钩版本，比对 sample(t) 的 color、light 数组与关键事件，调用 present() 检查材质。检查空帧、峰值、尾帧、循环、反向拖动和 dispose()。确认通过后在副本 references/catalog.json 更新对应 ready 和 status，用副本脚本重新打包并验证成品。启用发布时检查 git diff HEAD 和 git status，确保只有通用实现，核实不含项目私有内容且原版运动未改动。随后从全局安装自动执行 node "SKILL_DIR/scripts/sync.mjs" publish "<工作树路径>" <id...>。仅在成功后报告已同步。需要扩展白名单或发生冲突时保留工作树并说明，见 [同步说明](../README.md)。
5. 对 Unity、Godot 等项目，按需求移植逻辑与着色器，或用固定步长采样 render(i/fps) 并通过 Canvas 导出透明 PNG 序列。检查目标项目的坐标、混合、纹理尺寸、帧率和导入设置。现有 CLI 只直接输出 Web 包。

