# 优化记录

日期：2026-12-31 · 基线：origin/main e9698c2（v0.19.2）

## 改了什么
- 本地 main 落后远端很多提交，先 `git pull --ff-only` 同步（0.5.0 → 0.19.2）。
- 同步后没有发现 bug、报错或文档里写了没做完的功能，所以**未改动任何游戏代码**，存档完全兼容。

## 验证结果
- `node scripts/test.mjs`：21 组全部通过（含 campaign 十章主线、office 一键升级、各种模拟）。
- `node scripts/test.mjs browser`：12 组真实 Chrome 测试全部通过，覆盖 320 / 375 / 390 / 768 / 1366 视口、触屏、存档读写、722 家满铺。
- 额外探测：390×844 与 1366×900 打开 index.html，控制台无 error/warning，无失败请求，无无标签按钮、无缺 alt 的图片。
- `node scripts/build.mjs` 能生成离线单文件（dist 已被 .gitignore 忽略）。
- 浏览器测试需要 playwright：用临时目录装 playwright-core，并设 `NODE_PATH` 与 `XLB_CHROME`，未改项目依赖。

## 仍未做
- 数值平衡：现有 campaign 模拟已能走完十章，未做新的多种子平衡调整。
- 体验打磨（新手引导、音效等）：未发现明显缺口，未做改动。
- 未发布到 GitHub Pages，未做线上检查。
