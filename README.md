<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png">
    <img src="assets/logo.png" width="220" alt="Ducktor：戴博士帽的像素小黄鸭，趴在一个敲着 /duck 的终端上">
  </picture>
</p>

<h1 align="center">Ducktor</h1>

<p align="center">
  <a href="https://github.com/HKUSTDial/Supervisor-Skills"><b>Supervisor-Skills</b></a>
  <a href="https://github.com/HKUSTDial/Supervisor-Skills/stargazers"><img src="https://img.shields.io/github/stars/HKUSTDial/Supervisor-Skills?style=flat-square&logo=github" alt="Supervisor-Skills 的 GitHub stars"></a>
  的进一步实践
</p>

<p align="center">
  <b>面向 AI 科研时代的「方法论与认知闭环」插件</b><br>
  当 Agent 将科研流程加速为 <code>Data In, Paper Out</code> 的黑盒，研究者如何避免沦为被动的旁观者？<br>
  Ducktor 适配主流 Agent Harness 平台，在推进研究的同时，为你补齐缺失的导师指引与科研训练闭环。<br>
  <b>Trust me, I'm a Ducktor.</b>
</p>

<p align="center">
  <sub>当前处于早期测试阶段（Early Preview），欢迎提交 Issue 或 PR，我们将持续快速迭代。</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/works%20with-Codex%20%C2%B7%20Claude%20Code%20%C2%B7%20Antigravity%20%C2%B7%20ZCode%20%C2%B7%20Gemini%20CLI%20%C2%B7%20Qwen%20Code%20%C2%B7%20CodeBuddy%20%C2%B7%20Cursor-007ec6?style=flat-square" alt="Works with Codex, Claude Code, Antigravity, ZCode, Gemini CLI, Qwen Code, CodeBuddy and Cursor">
  <a href="#许可证-license"><img src="https://img.shields.io/badge/license-MIT%20%C2%B7%20CC%20BY--NC--SA%204.0-lightgrey?style=flat-square" alt="License: MIT and CC BY-NC-SA 4.0"></a>
</p>

<p align="center">
  <img src="assets/demo.zh-CN.webp" width="880" alt="示意动图，不是录屏。标题：Agent 负责完成科研；Ducktor 想和你一起学习科研。两个终端收到同一句话：「实验都做完了，结果在 results/ 里。帮我写成一篇 NeurIPS 论文。」左边没装 Ducktor：AI 写完 paper/main.tex，说为了不夸大，消融只跑了一次，0.1 到 0.3 的差没下结论。右边先敲 /duck on：平时也讲为什么、记谁定的，结果进论文前先查三件事。再说同一句话，AI 说整篇论文按 /duck-write 来写，先说最要紧的一处：每个数都只跑了一次，差距没和种子间的波动比过；先照这些数写，不写「显著」，你点头了再补种子。写完讲一条为什么：base 只在英德领先，英法 38.1 比表里每个基线都低；写结论前，先在表里找能推翻它的那一行。三行决策写明哪件是你定的、哪件是 AI 定的。接着敲 /duck-learn：摘要里英法那句是 AI 写的，只比 41.29 高 0.51，又只跑了一次，要么补种子，要么写成「相当」；稿子里推出来的数按 results/ 重算过，都对得上。最后敲 /duck-why 问写引言这一步：第二段讲完 RNN、卷积的不足，先写翻译本身难在哪（远处的词也要连上），再由自注意力回答（paper/main.tex 第 49 行）；原则「先写问题的难处，每条难处对上一个模块」记进笔记本。">
</p>

<p align="center">
  <sub>简体中文 · <a href="i18n/README.en.md">English</a></sub>
</p>

---

## 为什么做 Ducktor

在 **Vibe Research** 浪潮下，编码与科研 Agent 极大地压缩了从实验到成文的周期。但这也是我们在开源 [Supervisor-Skills](https://github.com/HKUSTDial/Supervisor-Skills)（![GitHub stars](https://img.shields.io/github/stars/HKUSTDial/Supervisor-Skills?style=flat-square&logo=github)）并获得学界与业界广泛认可后，愈发担忧的一个问题：**当 AI 接管了执行细节，研究者（尤其是高年级本科生与低年级研究生）还能否从科研过程中习得真正的学术判断力？**

在社区反馈中我们发现，许多研究者依赖 `Supervisor-Skills` 获取结构化的科研认知，但静态的技能库仍缺少**伴随式的实时指导**。与此同时，当前多数自动化科研工具本质上是一个开环系统：**Data In, Paper Out**。Agent 替你完成了所有隐性决策（如何界定核心贡献、结论下到什么分寸、消融实验如何归因），而人却被排除在思考回路之外。

**Ducktor 旨在打破这种「执行加速、认知空心化」的困境，构建属于研究者的知识闭环：**

1. **注入顶尖学术品味**：输入不再只是实验数据，还将顶尖学者的方法论、审稿标准与你们课题组的经验共同作为上下文约束。
2. **过程拆解与实时对齐**：在 Agent 推进研究的关键节点，Ducktor 主动暴露背后的学术取舍（Trade-offs），将隐性判断转化为可习得的显性原则。
3. **能力与成果双重沉淀**：在打磨出高质量论文的同时，生成可溯源的决策日志与个人科研笔记，让研究者的学术直觉与 Agent 同步进化。

<details>
<summary><b>💡 为什么取名为 Ducktor？</b></summary>
<br>
灵感源于软件工程中的<a href="https://zh.wikipedia.org/wiki/%E5%B0%8F%E9%BB%84%E9%B8%AD%E8%B0%83%E8%AF%95%E6%B3%95">小黄鸭调试法（Rubber Duck Debugging）</a>：工程师通过向桌上的小黄鸭逐行解释代码逻辑，在自我审视与复述中发现盲区、厘清思路。<b>Ducktor（Duck + Doctor/Mentor）</b> 扮演的正是终端里这只戴博士帽的“学术小黄鸭”：通过高频、轻量的方法论互动，帮你夺回对研究过程的掌控力与思考深度。
</details>

> [!TIP]
> **用 DeepSeek Harness？** 请用 [DeepSeek-Ducktor](https://github.com/HKUSTDial/DeepSeek-Ducktor)：命令和规则与 Ducktor 一致，更适配 DeepSeek Harness 的功能。

---

## 核心体验：之前 vs. 之后

<p align="center">
  <img src="assets/before-after.zh-CN.png" width="880" alt="示意图，不是录屏。标题：Agent 负责完成科研；Ducktor 想和你一起学习科研。同一句话：「实验都做完了，结果在 results/ 里。帮我写成一篇 NeurIPS 论文。」左边没装 Ducktor：AI 读完结果，写了 335 行 paper/main.tex，说都做完了。右边分三步：/duck-outline 讲贡献写的是「只用注意力，不用循环和卷积」，删掉这一条，论文的主张就变；/duck-write 讲基线的训练成本取自各家论文，算法可能和我们不同，所以正文写「estimated」「about 2.9×」，原则「用词的强弱，跟着证据的强弱走」记进笔记本；/duck-review 讲英德上 big 比 base 高 1.1，可参数、步数和 dropout 一起变了，这 1.1 算不到哪一处上，下次先做一组只改一处的对照。">
</p>

当你把实验结果交给常规 AI 撰写论文时，AI 会一次性输出初稿。**核心贡献如何提炼、结论措辞的强弱边界、对比基线的合理性**，全部由模型在黑盒中自行决断。你可能拿到了一篇通顺的草稿，却错失了最重要的方法论训练，也为后续审稿埋下了隐患。

引入 Ducktor 后，同样的任务被重构为透明的教研闭环：
- 使用 `/duck-outline` 梳理主线逻辑，`/duck-write` 撰写正文，`/duck-review` 以审稿人视角严苛自查。
- 每完成一个关键阶段，Ducktor 都会讲清**这一步最要紧的取舍（Why）**：从常见的另一种做法、为什么这样选、什么条件下不成立里挑用得上的讲（这一步只是按部就班时，一句话带过）；有值得带走的**科研原则（Principle）**和**下次可以主动前置的做法（Next Time）**时，一并讲出，并记进笔记本。

---

## 核心机制与工作流

Ducktor 并不替换你现有的底层模型，而是作为一套轻量级规则、Hook 与技能层，引导你的 AI 扮演严谨的学术导师。

### 1. 双模式运行与「证据护栏」

安装后，Ducktor 默认处于**按需模式**，仅在你显式调用 `/duck-*` 命令时介入。在项目根目录下执行 `/duck on` 后，将开启当前项目的**伴随指导模式**（或使用 `/duck quiet` 开启静默模式：照样先问、照样记录，只是不在对话里讲解）：

* **即时方法论点拨**：当 AI 完成具有实质意义的研究动作（如确定技术路线、调整实验设计、完成核心段落撰写），Ducktor 会在回复末尾用一到三行点出背后的科研考量。
* **关键决策前置征询**：面对会改变研究走向的重大取舍，AI 在动手前会先向你确认（单次最多提出 3 个核心问题，避免过度打扰）。你说过「这类事我想自己定」或「下次让我先试」的，这一类先问你打算怎么做，听完再动手。
* **结果入文前的「证据护栏」**：当你在伴随模式下要求 AI 将实验数据写入表格或推导结论时，Ducktor 会前置核查三项审稿级红线（发现隐患会先讲一次哪里不够、建议怎么补；你已经明说要写，它照你的写，并记为「你定」）：
  1. **统计显著性**：实验是否仅运行了单次？性能差距是否大于结果本身的波动（随机种子、测试集抽样）？不是计算机方向的，换成你那一行的标准（如样本量与检验力、效应量与置信区间）。
  2. **归因解耦**：当出现大幅性能提升时，收益来源（如参数量扩张、训练步数增加 vs. 方法本身改进）是否已拆解清楚？
  3. **主张与证据对齐**：行文结论的措辞强度，是否超出了现有实验证据的支撑范围？

> 📌 *注：显式执行 `/duck-*` 命令时，工作流将遵循对应命令的专属步骤，命令报告的「卡片提醒」一节列出和这次产物相关的几张共识卡；最要紧的那张讲的道理，可能化进命令结束时的讲解。关于开启 Ducktor 前后的真实对话对比，请参阅评测集 [evals/before-after/](evals/before-after/)。*

### 2. 事后追问（`/duck-why`）与阶段复盘（`/duck-learn`）

* **即时追问 (`/duck` & `/duck-why`)**：即使 AI 已经执行完毕，你也可以随时输入 `/duck <你的问题>`（例如 `/duck 这一步有哪些值得注意的科研规范？`），系统会自动路由至最匹配的命令进行解答。调用 `/duck-why` 时，Ducktor 会针对刚才的操作（或你指定的文件、Git Commit、段落），聚焦剖析**最值得学习的一处判断**：常见做法与有经验的人为什么这样选、什么条件下不成立、数据去哪核对。这一步是你拍板的、你又没说过理由时，它会先问一句你当时怎么想的，再接着你的话讲。名家和经验卡的观点化为经验融进讲解，出处写进报告；你问起出处，它直接给出作者、文章和链接。
* **阶段复盘 (`/duck-learn`)**：在一个研究阶段告一段落时调用。它先读这一段的决策记录、报告、笔记、Git 提交和写出的稿子，先看稿子和方案本身站不站得住（比较是否只差一个因素、数字能否从数据算回来、写进去的事实有没有出处），再对比“初始预期”与“实际产出”，指出有经验的导师会重点审视的薄弱环节，梳理出交给 AI 的判断，给出一到两条下一步；记录里涉及上一次复盘的下一步时，照实说做了没有。最后请你回看一件具体的决定，说说当时怎么想、现在会怎么定（可以不答）。你说「这类事以后我想自己定」或「下次让我先试」，它先给你看要记进 `.duck/config.md` 的那一行，你同意再记，帮助你逐步收回学术主导权。

### 3. 个人知识沉淀与决策溯源（`.duck/`）

Ducktor 将过程中的认知资产以纯文本 Markdown 存储在项目本地的 `.duck/` 目录下：

* **科研原则笔记本 (`.duck/notebook.md`)**：按行记录提炼出的科研原则。开启后开始同类工作前、以及执行 `/duck-*` 命令时，Ducktor 会翻出相关的历史原则照着做。如果你表示“这类原则我已经掌握”，后续将转为只记录、不重复说教。
* **决策溯源日志 (`.duck/decisions.md`)**：按行记录研究过程中的关键取舍，并明确标注决策者（「你定」或「AI 定」）。
* **复盘与精讲报告 (`.duck/reports/`)**：存档每条命令的完整结果、讲解依据与卡片提醒，以及 `/duck-learn`、`/duck-why` 的深度分析。

所有记录均为标准 Markdown 文件，可直接随论文代码库提交至 Git（组会上面对导师追问“当时为什么这样设计实验”，可随时溯源）；若无需入库，将 `.duck/` 加入 `.git/info/exclude` 即可。

项目里有 `.duck/skills/core.md`（`/duck-skill edit rules` 写的规则副本）、开关是 on 或 quiet 时，Ducktor 用它替换插件自带的 [`rules/core.md`](rules/core.md)；副本里缺「每次都照做」或「怎么讲」一节时，补上插件原版的这一节。`.duck/` 可以随仓库提交。打开别人给的项目前，先检查其中的 `.duck/`。

### 4. 可溯源的导师知识库（拒绝凭空说教）

为避免大模型产生空洞的“正确的废话”，Ducktor 讲道理时的依据只取自以下四个来源。对话里化为经验来讲，出处写进报告或笔记本那一行，你问起时直接给出；找不到依据时，它会说明这是 AI 自己的判断：

* **[经验卡 (Experience Cards)](cards/INDEX.md)**：内置 23 张高频科研经验卡，涵盖适用场景、操作准则与文献溯源（例如 `W11`：行文措辞强度必须与实验证据强度严格对齐）。
* **[名家方法论索引 (Mentors)](cards/MENTORS.md)**：结构化提炼 Richard Hamming、John Schulman、Andrej Karpathy、Jennifer Widom 等学者的经典科研方法论文章要点，并附原文链接。
* **[科研手册 (Handbook)](handbook/)**：源自 [Supervisor-Skills](https://github.com/HKUSTDial/Supervisor-Skills) 的系统化科研指南。
* **课题组自定义经验卡**：支持通过 `/duck-skill` 注入你们实验室内部的审稿偏好与写作规范（发生冲突时，优先以课题组自定义规则为准）。

---

## 仓库架构

开启 Ducktor 的项目会在每次会话初始化时加载常驻规则 [`rules/core.md`](rules/core.md)（针对仅支持规则文件的工具提供 [`AGENTS.md`](AGENTS.md)）。核心组件分布如下：

* [`skills/`](skills/)：14 条交互命令的定义与编排逻辑。
* [`library/`](library/)：完整集成的 10 项 [Supervisor-Skills](https://github.com/HKUSTDial/Supervisor-Skills) 核心科研技能（涵盖文献综述、Idea 评估、投稿前审稿等）。
* [`cards/`](cards/) & [`handbook/`](handbook/)：内置经验卡、名家文章索引与科研手册。
* `bin/`、`hooks/`、`scripts/`：多平台插件适配脚本与生命周期 Hook。

---

## 安装与快速开始

让你的 agent 帮忙，把下面这段话发给它：

```text
帮我安装 Ducktor 插件：https://github.com/HKUSTDial/Ducktor
照仓库里 INSTALL.md 的步骤装好，装完告诉我怎么开始用。
```

也可以照下面的步骤自己装。

**环境要求**：Node.js 18 及以上版本。
*(注：若此前安装过旧版 `Doctor Duck`，请先参照 [INSTALL.md](INSTALL.md) 中的卸载指南清理旧版本。)*

### Claude Code

在终端中执行：

```bash
claude plugin marketplace add HKUSTDial/Ducktor
claude plugin install duck@ducktor
```

### Codex

在终端中执行：

```bash
codex plugin marketplace add HKUSTDial/Ducktor
codex plugin add duck@ducktor
```
安装后，请在 Codex 中打开 `/hooks`，信任 Ducktor 注册的两条 Hook，随后开启新会话即可。

### 其他 AI 编程工具（Cursor / Gemini CLI / Qwen Code 等）

将本仓库克隆至本地，把 [`AGENTS.md`](AGENTS.md) 复制到你的目标项目根目录，并在对话中告知 AI 本仓库的本地路径。此模式下常驻规则自动生效；由于无原生斜杠命令支持，可通过自然语言触发（如*“请按照 Ducktor 的 `/duck-review` 流程审阅当前草稿”*）。各平台适配详情请参阅 **[docs/agent-portability.md](docs/agent-portability.md)**。

### 启动验证

1. 在项目**最外层根目录**（新建空目录亦可）启动新的终端会话。
2. 在 Claude Code 中输入 `/duck`（Codex 中输入 `$duck:duck`），Ducktor 将展示极简上手指引与命令菜单。
3. 若希望在日常对话中开启伴随指导，执行一次 `/duck on` 即可。开关状态独立保存在当前项目的 `.duck/config.md` 中，不会污染其他项目（注意：请勿在 `paper/` 等子目录下启动会话，否则无法读取根目录配置）。

> 更多关于版本更新、卸载流程与故障排查，请参阅 **[INSTALL.md](INSTALL.md)**。

---

## 命令参考

| 命令 | 核心作用与适用场景 |
| :--- | :--- |
| `/duck [on \| quiet \| off]` | **总控与智能路由**。不带参数时展示菜单；`on` 开启项目伴随模式；`quiet` 开启静默记录模式；`off` 恢复按需触发模式。后接自然语言（如 `/duck 帮我写引言`）时，自动匹配并执行对应子命令。 |
| `/duck-survey` | **文献调研**：探索研究方向，生成结构化文献综述。 |
| `/duck-idea` | **课题评估**：审视研究 Idea 的新颖性、可行性与潜在审稿风险。 |
| `/duck-vibe` | **人机边界划分**：评估当前模块哪些工作可托管给 AI，哪些核心科学判断必须由研究者亲自把关。 |
| `/duck-outline` | **逻辑架构**：梳理整篇论文的论证脉络（内置技术论文与 Benchmark 论文双模板）。 |
| `/duck-intro` | **引言撰写**：构建“背景→挑战→方法映射→贡献”严密咬合的 Introduction。 |
| `/duck-write` | **正文撰写**：基于真实实验证据撰写方法与实验章节，严控引用真实性。 |
| `/duck-figure` | **图表设计**：规划科研图表结构并核查可视化信息密度与规范。 |
| `/duck-polish` | **学术润色**：提升学术表达的精准度、可读性与行文节奏。 |
| `/duck-review` | **模拟审稿**：在投稿前以顶会 Reviewer 的严苛视角对稿件进行全面体检。 |
| `/duck-why` | **方法论溯源**：深度剖析上一步操作（或指定文件、Commit、段落）背后的学术取舍与名家依据。 |
| `/duck-learn` | **阶段性复盘**：对比预期与结果，诊断薄弱环节，盘点交给 AI 的隐性决策。 |
| `/duck-notes` | **知识库管理**：查看、检索或编辑本地沉淀的 `.duck/notebook.md` 科研原则。 |
| `/duck-skill` | **定制与扩展**：启停特定命令、针对当前项目微调规则，或注入课题组专属经验卡。 |

*注：9 条核心科研工作流命令依赖 `library/` 下的技能库，需完整安装插件方可使用。在 Codex 环境中，请将 `/duck-review` 替换为 `$duck:duck-review`（其余命令同理）。*

---

## 常见问题 (FAQ)

<details>
<summary><b>1. 需要手动编写配置文件吗？</b></summary>
<br>
不需要。执行 <code>/duck on</code> 时会自动在项目下创建 <code>.duck/config.md</code>。后续你可以通过 <code>/duck-skill</code> 启停特定命令或添加自定义经验卡，也可在对话中直接要求“缩短回复篇幅”或“这类知识点无需再讲”，偏好会自动写入配置。说“这类事以后我想自己定”时，它先给你看要记的那一行，你同意再记；敲 <code>/duck-why</code>、<code>/duck-learn</code> 时说“直接讲，别先问我”，以后这两条命令直接讲。
</details>

<details>
<summary><b>2. 未开启 <code>/duck on</code> 的项目会消耗额外上下文吗？</b></summary>
<br>
几乎不会。在未开启伴随模式的项目中，Session Hook 仅向模型上下文注入极简的路径说明（告知插件位置且当前处于关闭状态），AI 完全按原生方式工作；只有当你显式调用 <code>/duck-*</code> 命令时，才会按需加载对应规则。开启 <code>/duck on</code> 后，才会注入完整的常驻导师规则。
</details>

<details>
<summary><b>3. 它会频繁打断我的工作流、或者擅自修改论文吗？</b></summary>
<br>
<b>不会频繁打断</b>：仅当面临会改变研究走向或违背证据护栏的重大取舍时，AI 才会前置提问（且单次不超过 3 个问题）；修改拼写、润色单句等常规操作不先问你，直接改（插件在 AI 改稿前拦的那一次，AI 自己处理，不问你，见本条最后一段）。<br>
<b>不会擅自改稿</b>：只有在你下达修改指令时 AI 才会改动论文和代码，但它有时会顺手改你这一轮没提的地方（多数会在回复里说），每轮改完请看一眼改动；开启 Ducktor 后，它会自己往 <code>.duck/</code> 里追加决策、笔记和报告。你坚持自己的写法、它不同意时，它会讲清后果并给一个补救办法，由你选，不会替你改。你要删「只跑了一次」这类说明时，它照你的删，记为「你定」，并讲一次删了会怎样。如果你赶时间希望跳过征询，只需说一句<i>“这次不用问我，你直接定”</i>，AI 便会直接执行，并将该决策标记为「AI 定」记入日志；开启 Ducktor 后，要把证据不够的结果写进论文时，它仍会先说一次哪里不够。<br>
<b>改稿前会被插件拦一次</b>：开启 Ducktor 后（on 或 quiet），每一轮 AI 第一次改文本稿（.md、.tex、.txt 这类）时，插件先拒绝这次修改，给 AI 一段固定提醒：查一查这次修改有没有替你定下还没定的研究决定，稿子里互相矛盾的地方有没有替你选边。AI 读完提醒再重新改。检查只保证 AI 改稿前读到这段提醒，不保证照做：测试里，AI 有时仍把只适用于其中一种选择的写法写进稿子（见 CHANGELOG 0.2.4 的已知问题）。被拦下的是整份重写时，要多花差不多重写一遍的时间。在 Claude Code 里，被拦下的修改下面会出现一行 <code>Error: PreToolUse:Edit hook error</code>（整份重写时是 Write），后面跟着这段提醒；AI 一条消息里一起发出几处修改时，这几处一起拦下，每一处下面都有一行（交互界面里可能只拦下其中一部分）。这一行是插件的检查，AI 读完会接着改。Codex 里这一步还没开；Cursor、Gemini CLI 这类只加载规则文件的工具里没有这一步。
</details>

<details>
<summary><b>4. Ducktor 讲述的方法论或引用的数据会出错（幻觉）吗？</b></summary>
<br>
<b>有可能，请始终保持研究者的最终核验权。</b>模型在转述你稿件中的实验数值或他人文献结论时仍可能出现偏差：对于外部文献，请务必点击链接核对标题与摘要；对于文内数据，请对照源文件复核（<code>/duck-why</code> 会明确给出需核对的文件路径与行号）。此外，复盘时关于“AI 当时为何这样做”的分析，是基于文件变更与对话历史的事后逆向推演，并不代表底层模型真实的内部推理状态。
</details>

<details>
<summary><b>5. 插件的权限边界与数据隐私如何保障？</b></summary>
<br>
插件自带的本地 Hook 脚本<b>不联网，也不改你的论文和代码</b>：它读插件自己的文件，和项目 <code>.duck/</code> 里的设定与记录。开启 Ducktor 后，为了做第 3 条说的那次拦截，它还做两件事：每一轮拦下修改时，在插件的数据目录里记 1 到 9 个很小的文件（开新会话时删掉 7 天前的）；同一轮再改文本稿时，读这次会话记录的最后 8 MB（Claude Code 存在你电脑上的文件），看这处修改是不是和被拦下的那处一起发出的。在 Claude Code 中，Hook 仅对两类安全操作配置了免弹窗放行：（1）读取插件自身目录文件；（2）<code>.duck/</code> 目录初始化后，向笔记本、决策日志追加条目及生成复盘报告。默认权限模式下，若涉及修改已有笔记、变更配置（<code>config.md</code>）或改动技能卡片（<code>skills/</code>、<code>cards/</code>），依然会正常触发终端授权确认。AI 若用 Write 整份覆盖笔记本或决策日志、不保留原有条目，Hook 会直接拒绝；AI 用 shell 命令写这两个文件、命令里写明了 <code>.duck/</code> 下的路径时，Hook 也会拒绝，让它改用编辑工具追加；先 cd 进 <code>.duck/</code> 再写、用 python 写这类，还拦不住。此外，执行 <code>/duck-survey</code>、<code>/duck-idea</code>、<code>/duck-review</code> 等命令时，AI 会按需调用搜索工具联网检索公开文献。AI 读到的项目内容照常发给你所用的模型服务商，和不装插件时一样。
</details>

<details>
<summary><b>6. Ducktor 会对研究者进行能力评分吗？</b></summary>
<br>
不会。Ducktor 不出考题，也不对使用者打分。<code>/duck-idea</code> 评估的是课题方案的成熟度，<code>/duck-review</code> 审视的是论文手稿的质量：<b>我们评估的是研究客体，而非研究者本人。</b>
</details>

---

## 来源与致谢

* **命名灵感**：源自《程序员修炼之道》（*The Pragmatic Programmer*）提出的小黄鸭调试法（[Rubber Duck Debugging](https://en.wikipedia.org/wiki/Rubber_duck_debugging)）。
* **核心方法论与技能库**：科研手册（`handbook/`）与 10 项底层科研技能（`library/`）源自香港科技大学（广州）数据智能与分析实验室开源的 [Supervisor-Skills](https://github.com/HKUSTDial/Supervisor-Skills)（Copyright © 2026 Yuyu Luo and contributors）。本仓库提交历史自上游 `c243997`（2026-07-01）分支演进，完整保留了上游历史提交与作者署名；`library/` 与 `handbook/` 内容同步自上游 `30759eb`（2026-12-16）。
* **示例数据说明**：README 演示图表中引用的对比实验数据，取自经典论文 *Attention Is All You Need*（[arXiv:1706.03762](https://arxiv.org/abs/1706.03762)）的 Table 2 与 Table 3。
* **工程致谢**：README 的文档叙事受 [ponytail](https://github.com/DietrichGebert/ponytail)（MIT）启发；多平台 Agent Harness 的兼容架构参考了 `ponytail` 与 [superpowers](https://github.com/obra/superpowers)。
* **Supervisor 系列**：我们正式将 Supervisor 作为一个实验室系列：[Supervisor-Skills](https://github.com/HKUSTDial/Supervisor-Skills) 是系列的第一个，Ducktor 与 [DeepSeek-Ducktor](https://github.com/HKUSTDial/DeepSeek-Ducktor) 是第二和第三个。接下来我们还会继续开源，并与社区合作。

---

## 许可证 (License)

本项目采用分目录多重许可策略：
* **方法论文档与视觉资产**：本项目原创的规则与卡片（`skills/`、`rules/`、`cards/`）、科研手册（`handbook/`）及配图资产（`assets/`）采用 **CC BY-NC-SA 4.0** 协议（非商业性使用-相同方式共享）。
* **工程代码**：脚手架、Hook 与测试脚本（`bin/`、`hooks/`、`scripts/`、`tests/`）采用 **MIT** 协议。
* **上游技能库**：`library/` 目录下的 10 项科研技能原样拷贝自 Supervisor-Skills，沿用上游的 **CC BY-NC-SA 4.0** 协议。

完整许可条款请参阅 [LICENSE](LICENSE) 与 [LICENSES/README.md](LICENSES/README.md)。

---

## 加入交流群

群已超过 200 人，无法通过二维码直接入群。请扫码添加管理员微信 `xyp619`，备注 **"Ducktor + 姓名"**，由管理员邀请入群。您也可以关注 **数据智能与分析实验室 DIAL 官方公众号** 与 **蟹哥聊科研**，获取科研资讯、论文写作经验、AI 前沿动态与科研工具分享。

加入后您可以：
- 🔔 第一时间获取项目更新
- 💬 与同路人交流论文写作、AI 辅助科研心得
- 🎙️ 参与不定期的线上答疑与经验分享活动

<table align="center">
  <tr>
    <td align="center" width="360">
      <strong>微信交流群</strong>
    </td>
    <td align="center" width="360">
      <strong>官方公众号</strong>
    </td>
    <td align="center" width="360">
      <strong>科研分享号</strong>
    </td>
  </tr>
  <tr>
    <td align="center" valign="middle" height="360">
      <img src="assets/wechat-admin.JPG" height="300" />
    </td>
    <td align="center" valign="middle" height="360">
      <img src="assets/wechat-official-account.jpg" height="280" />
    </td>
    <td align="center" valign="middle" height="360">
      <img src="assets/wechat-xiebro-research.jpg" height="280" />
    </td>
  </tr>
  <tr>
    <td align="center">
      <sub>添加管理员 xyp619，邀请入群交流</sub>
    </td>
    <td align="center">
      <sub>数据智能与分析实验室 DIAL 官方公众号</sub>
    </td>
    <td align="center">
      <sub>蟹哥聊科研：AI 前沿、论文与科研工具分享</sub>
    </td>
  </tr>
</table>
