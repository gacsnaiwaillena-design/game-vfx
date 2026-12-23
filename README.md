# game-vfx

Codex 游戏特效技能。见 [中文目录](references/catalog.md) 和 [生成配方](references/runtime.md)。需 Node 20+、Git 和有仓库权限的 GitHub 登录。原始代码许可见 [LICENSE](assets/runtime/LICENSE) 和 [NOTICE](assets/runtime/NOTICE.md)。

## 安装

在用户的 Codex skills 目录执行以下命令。已有同名目录时先保留原有内容。

```sh
git clone https://github.com/gacsnaiwaillena-design/game-vfx.git
cd game-vfx
node scripts/sync.mjs test
```

确认信任该仓库和维护者后才启用同步。更新会执行仓库里的测试脚本。只读使用者不配置写入开关。

```sh
git config --local vfx.trustedOrigin https://github.com/gacsnaiwaillena-design/game-vfx.git
git config --local vfx.publish true
```

## 同步

由 Codex 使用技能时触发，不常驻后台。每个任务先执行 node scripts/sync.mjs update，远端新版本先在独立工作树测试，再快进。离线可复用已有条目。普通导出和项目调色不会触发提交。

新增融合适配时执行 node scripts/sync.mjs begin，记下输出的临时工作树路径。只在该目录修改通用实现。完成视觉检查并审阅 diff 后执行 node scripts/sync.mjs publish "<工作树>" <特效ID>，多个 ID 以空格分开。脚本维护两份索引，执行原版抽帧、打包、融合几何与回放检查，再提交、推送和快进。测试用模拟绘图上下文，不验证实际 GPU 输出。只允许现有引擎模块、指定特效源文件和对应分类的 _lib.js。需要新增文件或其他依赖时另行审查。

本地有改动、目标分支发生分歧、地址变更或测试失败时停止，不强推。失败后通过 git worktree list 查看保留的工作树。若已生成本地提交而推送失败，检查 git log 和远端状态后在新工作树重放适配，重新测试。用 git log 查看版本历史，回退用经过审核的 git revert。ZIP 缺少 Git 历史，仅支持离线模式。
