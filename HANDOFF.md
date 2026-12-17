# CYyare GitHub 主页维护手册

> 给接手的新会话看的交接文档。先读完本文件再动手。

## 基本信息

- 线上主页：https://github.com/CYyare （内容来自仓库 `CYyare/CYyare` 的 `README.md`）
- 仓库地址：https://github.com/CYyare/CYyare.git
- 本地目录：`C:\Users\34532\Documents\GitHub\CYyare`
- 当前分支：`main`；另有 `output` 分支，由 GitHub Actions 自动生成（贪吃蛇 SVG），不要手改
- 提交与推送：

```bash
cd "C:\Users\34532\Documents\GitHub\CYyare"
git add -A
git -c core.safecrlf=false commit -m "你的提交说明"
git -c http.schannelCheckRevoke=false push origin main
```

本机 git 凭据已保存，直接 push 即可；不需要账号密码。推送后 Snake 工作流会自动重跑一次。

## 目录结构

| 路径 | 作用 | 怎么维护 |
| --- | --- | --- |
| `README.md` | 主页内容（徽章、关于我、数据、项目、技术栈、贪吃蛇、联系方式） | 手动改 |
| `assets/hero.svg` | 顶部动态横幅：极光、网格、终端窗口、闪烁光标、扫描线、环绕 `ASH` 标志 | 手写 SVG，手动改 |
| `assets/stats.svg` | GitHub 概览数据卡（仓库/Star/Fork/粉丝） | 脚本生成，**不要手改** |
| `assets/langs.svg` | 语言占比条 | 脚本生成，**不要手改** |
| `scripts/build-stats.mjs` | 重新生成上面两张数据卡 | 改逻辑改这里 |
| `.github/workflows/profile-cards.yml` | 每天 03:17 UTC 重跑数据卡并自动提交 | 一般不用动 |
| `.github/workflows/snake.yml` | 每天 00:30 UTC / push 时重生成贪吃蛇到 `output` 分支 | 一般不用动 |

## 设计语言（改样式时保持统一）

- 背景深色：`#05070f` / `#0b1222` / `#070b16`
- 霓虹主色：青 `#8be9fd`、紫 `#bd93f9`、粉 `#ff79c6`、绿 `#50fa7b`、橙 `#ffb86c`
- 卡片：底色 `#0a1120`，边框 `#26314a`，圆角 18
- 文字：主 `#e6edf7`，次 `#c9d1d9`，暗 `#7d8aa3`
- 字体：等宽优先 `'JetBrains Mono','Cascadia Mono',Consolas,'Microsoft YaHei',monospace`；中文无衬线 `'PingFang SC','Noto Sans SC','Microsoft YaHei','Segoe UI',sans-serif`

## 常见修改

### 改横幅

编辑 `assets/hero.svg` 后，用 Edge 无头截图看效果：

```bash
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1280,420 \
  --user-data-dir="<任意临时目录>" \
  --screenshot="<输出png的绝对路径>" \
  "file:///C:/Users/34532/Documents/GitHub/CYyare/assets/hero.svg"
```

用读图工具查看输出的 PNG，确认文字不溢出、元素不重叠后再提交。SVG 用了 SMIL 动画（`animate`/`animateTransform`），静态截图只反映首帧。

### 改数据卡

本地重新生成（本机 Node 访问 GitHub API 时证书需要放宽）：

```bash
cd /c/Users/34532/Documents/GitHub/CYyare
GH_INSECURE=1 node scripts/build-stats.mjs
```

用环境变量 `GH_USER` 可换统计对象，`GITHUB_TOKEN` 可选。每次生成会把当天日期写进 `stats.svg`；Actions 里用 `secrets.GITHUB_TOKEN` 正常联网，不需要 `GH_INSECURE`。

### 加/换项目卡片

`README.md` 的「项目」一节是两列表格，每格结构：
`<h3>emoji <a href="仓库链接">仓库名</a></h3>` + `<p>简介</p>` + 一排 shields 徽章（语言、stars、last-commit）。
语言徽章是静态的：`https://img.shields.io/badge/<语言>-<色号>?style=flat-square&logo=<图标名>&logoColor=...`。
仓库列表来源：`https://api.github.com/users/CYyare/repos?per_page=100`。

### 改贪吃蛇

改 `.github/workflows/snake.yml`。它用 `Platane/snk/svg-only@v3` 生成 `dist/snake-dark.svg`、`dist/snake-light.svg`，再由 `crazy-max/ghaction-github-pages@v4` 推到 `output` 分支；README 通过
`https://raw.githubusercontent.com/CYyare/CYyare/output/snake-dark.svg`（和 `snake-light.svg`）引用。推送后可在 `https://github.com/CYyare/CYyare/actions` 看运行结果，也可用 GitHub API 触发 `workflow_dispatch`。

## 已验证事实与坑

- 第三方服务在本机网络下的连通性：`streak-stats.demolab.com`、`readme-typing-svg.demolab.com`、`komarev.com`、`img.shields.io`、`raw.githubusercontent.com/devicons/devicon` 返回 200；`github-readme-stats.vercel.app`、`github-profile-trophy.vercel.app`、`github-readme-activity-graph.vercel.app` 在本机超时（000），因此**没有**使用它们，数据卡改为仓库内静态生成。
- `https://git.io/typing-svg` 已停用，打字动画的外链改指向 `https://github.com/DenverCoder1/readme-typing-svg`。
- 本机访问 `github.com` 单页偶尔 20 秒以上，`curl` 返回 `000` 先换 API（`api.github.com`）复核，不一定是链接失效。
- 首次创建仓库、触发 workflow、取消重复 run 都用过 GitHub API（`api.github.com`，token 在 `~/.git-credentials` 中，勿打印）。
- 两个 workflow 已完成过 `push` 触发并成功；`output` 分支已存在且两个 snake SVG 均可访问。
- 主页验证：`curl -skL -m 25 https://github.com/CYyare` 的 HTML 中应包含 `hero.svg`、`stats.svg` 以及项目名。

## 新会话怎么开场

把工作目录切到 `C:\Users\34532\Documents\GitHub\CYyare`（或直接给绝对路径），然后说：

> 先读 `C:\Users\34532\Documents\GitHub\CYyare\HANDOFF.md`，然后按我的要求改 GitHub 主页：<你的需求>

新会话不需要看之前的聊天记录，本文件里已经有全部关键信息。
