# GFM / HFM 研习室（gfm-hfm-atlas）

**在线访问**：<https://yffff64.github.io/gfm-hfm-atlas/>

一个**无需构建、离线可用、可直接部署到 GitHub Pages** 的静态学习网站，把《图基础模型与超图基础模型入门教程》（154 页）拆成 18 章、72 张知识卡、10 个互动实验、33 条公式、35 道自测题、20 篇论文路线和 30 条术语。

交互设计参考 [math-atlas-bnu](https://github.com/suyuyao2005-create/math-atlas-bnu) 的学习地图思路，但内容、数据、界面和实现全部独立编写；没有照搬参考站源码，也不依赖 React、Vinext、Cloudflare Workers 或任何后端服务。

![首页预览](docs/preview.png)

## 包含什么

| 模块 | 数量 | 说明 |
| --- | --- | --- |
| 系统课程 | 18 章 · 72 张知识卡 | 数学篇 9 章 + 计算机篇 9 章；每张卡包含“问题—直觉—要点—公式—例子—易错—练习” |
| 互动实验 | 10 个 | Softmax 温度、超图 vs 团展开、1-WL 颜色细化、领域熵、消息传递聚合、过平滑、超图两阶段传播、LoRA 计算器、OOD 两轴评测、显存估算 |
| 公式速查 | 33 条 | 按主题分组，可搜索，支持一键复制 LaTeX |
| 自测中心 | 35 题 | 单选，即时反馈与解析；可随机 10 题、分篇练习或整套 35 题 |
| 论文路线 | 20 篇 + 5 阶段 | 按“地图 / 方法 / 理论 / 评测”分类，带已读勾选与阶段项目路线 |
| 术语表 | 30 条 | 按基础模型、预训练、适配、理论、评测、模型、超图分类，可搜索 |
| 学习进度 | 本地保存 | 72 节完成状态、最近学习位置、已读论文、自测最佳正确率、深浅色主题 |
| 全站搜索 | `/` 快捷键 | 搜索章节、知识卡、公式、术语、论文和互动实验 |

**适合谁**：刚开始接触图神经网络、图基础模型（GFM）或超图基础模型（HFM），希望先补数学与计算机地基，再读论文、做复现实验的人。

**和 PDF 教程的关系**：网站是教程的“可交互索引 + 精简讲义 + 练习系统”；更完整的推导与上下文仍以 154 页 PDF 教程为准。

## 本地打开

推荐用任意静态服务器打开，而不是直接双击 `index.html`（`file://` 下个别浏览器会限制 `localStorage` 或字体加载）：

```bash
cd gfm-hfm-atlas

# 方式一：Python
python -m http.server 8765

# 方式二：Node
npx serve .
```

然后访问 <http://127.0.0.1:8765/>。页面使用 hash 路由（如 `#/lesson/ch01-l1`），刷新不会 404；所有资源路径均为相对路径，放在 GitHub Pages 的子路径下也能正常工作。

## 部署到 GitHub Pages

1. 在 GitHub 新建一个空仓库，例如 `gfm-hfm-atlas`。
2. 在本目录执行：

   ```bash
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/gfm-hfm-atlas.git
   git push -u origin main
   ```

3. 打开仓库的 **Settings → Pages**：
   - **推荐**：`Build and deployment → Source` 选择 **GitHub Actions**。仓库已经包含 `.github/workflows/pages.yml`，推送到 `main` 或 `master` 后会自动部署。
   - 也可以选择 **Deploy from a branch**，分支选 `main`，目录选 `/(root)`；根目录已有 `.nojekyll`，可以避免 Jekyll 忽略下划线文件。
4. 等待 Actions 变绿，访问 `https://<你的用户名>.github.io/gfm-hfm-atlas/`。

仓库根目录就是可发布的站点根目录，没有构建步骤，也不需要安装依赖。

## 目录结构

```text
gfm-hfm-atlas/
├── index.html                  # 页面骨架：侧栏、顶栏、搜索弹窗、toast
├── assets/
│   ├── styles.css              # 手写样式：浅色/深色主题、响应式布局、实验组件
│   ├── app.js                  # 哈希路由、渲染、进度、搜索、自测、论文清单
│   ├── data-math.js            # 第 1–9 章（36 张知识卡）数据
│   ├── data-cs.js              # 第 10–18 章（36 张知识卡）数据
│   ├── data-extra.js           # 路线、实验元数据、公式、自测、论文、术语
│   ├── labs.js                 # 10 个互动实验，原生 DOM + SVG，无框架
│   └── favicon.svg
├── vendor/katex/               # KaTeX 0.16.11 本地文件（含字体），不依赖 CDN
├── docs/preview.png            # 首页预览图
├── .github/workflows/pages.yml # GitHub Pages 自动部署
├── .nojekyll
├── LICENSE                     # MIT
└── README.md
```

## 页面与功能

- **学习总览 `#/`**：知识地图示意、五阶段路线、18 章目录卡片、工具入口；记录上次学习位置，按钮变为“继续学习 · 第 N 章”。
- **章节页 `#/chapter/ch01`**：章节目标、4 张知识卡、本章互动实验、上一章/下一章；支持一键标记或取消本章完成。
- **知识卡 `#/lesson/ch01-l1`**：直觉 → 要点 → 核心公式（KaTeX）→ 例子 → 易错提醒 → 练习（提示/答案分步揭示）→ 标记完成 → 上一节/下一节。
- **互动实验 `#/labs`、`#/lab/softmax`**：拖动滑块、切换模式、单步推进，所有计算在浏览器本地完成。
- **公式速查 `#/formulas`**：按主题筛选、关键词搜索、复制 LaTeX。
- **自测中心 `#/quiz`**：数学篇 10 题、计算机篇 10 题、随机 10 题或全部 35 题；答完显示正误、正确答案和解析；结束后记录最佳正确率。
- **论文路线 `#/papers`**：五阶段项目路线 + 20 篇论文清单，按“地图/方法/理论/评测”筛选，可勾选已读。
- **术语表 `#/glossary`**：分类筛选与搜索。
- **全站搜索**：点击顶栏/侧栏搜索或按 `/`，支持多关键词（空格分隔），点击结果跳转。
- **深浅色主题**：顶栏月亮/太阳按钮切换，首次打开跟随系统偏好。
- **移动端**：≤ 920px 时侧栏变为抽屉，由左上角菜单按钮打开。

学习状态保存在浏览器 `localStorage` 的 `gfm-hfm-atlas-v1` 键中，包含：

```json
{
  "completed": { "ch01-l1": true },
  "papers": { "1": true },
  "last": "ch01-l1",
  "theme": "light",
  "quizBest": 80
}
```

清除该键即可重置全部本地进度。

## 如何修改内容

### 1. 修改或增加知识卡

课程数据在 `assets/data-math.js`（`window.COURSE_MATH.chapters`，第 1–9 章）和 `assets/data-cs.js`（`window.COURSE_CS.chapters`，第 10–18 章）。

每章结构：

```js
{
  n: 1, id: "ch01", part: "math", minutes: 95,
  title: "章节标题",
  short: "一句话简介",
  tags: ["线性代数", "微积分"],
  intro: R`章节导语，支持 $行内公式$。`,
  goals: ["目标 1", "目标 2", "目标 3"],
  lessons: [ /* 4 个知识卡 */ ]
}
```

每张知识卡结构（对应教程的一节）：

```js
{
  id: "ch01-l1", title: "知识卡标题",
  question: "这一节要回答的问题？",
  intuition: R`先建立直觉的段落，支持 $公式$。`,
  points: [R`要点 1`, R`要点 2`, R`要点 3`],
  formula: R`\|x\|_2=\sqrt{\sum_{i=1}^d x_i^2}`,   // 可为空字符串
  formulaNote: R`公式说明。`,
  example: { title: "例子的标题", body: R`例子正文。` },
  pitfall: R`易错提醒。`,
  exercise: {
    q: R`练习题。`,
    hint: R`提示。`,
    answer: R`答案与解析。`
  }
}
```

> **改动时注意**：含 LaTeX 反斜杠的字符串请用 `String.raw`（文件开头定义了 `var R = String.raw;`）。用 R 标签模板写文本时，若要表示代码标识符（例如 Tensor、loss.backward()），请用字符串拼接的方式嵌入反引号，例如 `` R`文本 `+"`code`"+R` 续写` ``；不要在 R 模板里直接写未转义的反引号，否则会提前结束模板字符串并导致运行时错误。改完运行 `node --check assets/data-math.js`（或对应的 `.js` 文件）检查语法。

### 2. 修改实验、公式、自测、论文和术语

都在 `assets/data-extra.js` 的 `window.EXTRAS` 中：

- `roadmap`：`{ n, title, weeks, stages, goal, deliverable }`
- `labs`：`{ id, title, chapterId, chapterLabel, subtitle, tags, description, howto, insight }`
- `formulas`：`{ group, name, tex, note, chapter }`
- `quiz`：`{ chapter, q, options: [4 个选项], answer: 0-3, explain }`
- `papers`：`{ n, title, id, theme, stage, why }`；`id` 以 `arXiv:` 开头会自动生成 arXiv 链接
- `glossary`：`{ term, cat, def }`

### 3. 修改互动实验

`assets/labs.js` 暴露 `window.Labs.mount(id, root)`。每个实验是一个独立函数，接收容器 `root`，内部用原生 DOM/SVG 渲染并绑定事件。新增实验时在 `mountMap` 中注册 `id`，同时在 `data-extra.js` 的 `labs` 中补一条元数据即可。

### 4. 修改样式

`assets/styles.css` 顶部用 CSS 变量定义配色、阴影与字体。深色主题通过 `html[data-theme="dark"]` 覆盖变量；如果调整主色，只需改 `--accent` / `--sidebar` 等变量。

## 与 math-atlas-bnu 的对照

| 维度 | math-atlas-bnu | 本仓库 |
| --- | --- | --- |
| 学科范围 | 30 门原有课程 + 34 门专题导读 | 只聚焦图基础模型（GFM）与超图基础模型（HFM）从零到论文的路径 |
| 技术栈 | React / Vinext / Cloudflare Workers / D1 | 原生 HTML + CSS + JavaScript，无构建、无运行时依赖 |
| 内容组织 | 章节目录、逐节讲解、公式索引、图解实验、自测、反馈/助教 | 18 章 72 张知识卡、10 个原生 SVG 互动实验、公式/自测/论文/术语，学习进度本地保存 |
| 后端 | 服务端反馈、助教等在线能力 | 纯静态，无后端；进度、自测最佳成绩存 `localStorage` |
| 公式渲染 | 站点内置方案 | 随仓库分发 KaTeX 0.16.11 与字体文件，离线也能渲染 |
| 部署 | Cloudflare 等 | 任意静态服务器或 GitHub Pages（自带 Actions 工作流） |

## 开发检查

项目没有 `package.json`、没有打包器，改完代码后直接检查语法并启动本地服务器即可：

```bash
node --check assets/app.js
node --check assets/labs.js
node --check assets/data-math.js
node --check assets/data-cs.js
node --check assets/data-extra.js
python -m http.server 8765
```

主要页面和交互已在桌面端（1440px）与移动端（390px）的无头 Edge 中检查过：首页、章节、知识卡、KaTeX 公式、搜索、自测完整 10 题流程、公式筛选、论文勾选与筛选、术语搜索、10 个实验挂载与滑块交互、主题切换和移动端抽屉菜单。

## 已知限制

- 纯静态站点，没有账号系统；换浏览器或清除站点数据会丢失学习进度。
- 没有服务端搜索、留言反馈或 AI 助教。
- 页面字体优先使用 Google Fonts 的 Noto Sans SC / Noto Serif SC；无法访问时会自动回退到系统的苹方、微软雅黑或宋体，不影响功能。KaTeX 资源完全本地化，不依赖网络。
- 论文清单中的 arXiv 编号、阶段划分与“为什么读”来自配套 PDF 教程；直接打开链接前建议自行核对最新版本与标题。
- 网站内容是对 154 页 PDF 教程的提炼，不替代完整教程、原始论文与官方代码仓库。

## 致谢与许可

- 内容来源：本项目配套的《图基础模型与超图基础模型入门教程》。
- 交互与信息架构灵感：[math-atlas-bnu](https://github.com/suyuyao2005-create/math-atlas-bnu)。
- 公式渲染：[KaTeX](https://katex.org/)（MIT License，文件已放在 `vendor/katex/`）。
- 本项目代码与文字采用 [MIT License](LICENSE)。