# 安装

要求：装了 Claude Code、Codex 或 Antigravity，外加 [Node.js](https://nodejs.org/) 18 以上（hook 都用，不装任何依赖）。

## Claude Code

```
/plugin marketplace add HKUSTDial/Ducktor
/plugin install duck@ducktor
```

命令行里也可以：

```
claude plugin marketplace add HKUSTDial/Ducktor
claude plugin install duck@ducktor
```

装一次，所有项目都能用。到项目文件夹（新建的空文件夹也行）开一个新会话，敲 `/duck` 看菜单。

- **更新**：`claude plugin marketplace update ducktor`，再 `claude plugin update duck@ducktor`，然后开新会话。
- **卸载**：`claude plugin uninstall duck@ducktor`，再 `claude plugin marketplace remove ducktor`（不删 marketplace，仓库的副本还留在配置目录里）。项目里的 `.duck/` 文件夹不会被删，是你自己的东西。
- **本地试改过的版本**：`claude --plugin-dir <本仓库路径>`，就地加载，不复制。

## Codex

```
codex plugin marketplace add HKUSTDial/Ducktor
codex plugin add duck@ducktor
```

然后开 Codex，在 `/hooks` 里信任 Ducktor 的两条 hook（第一条在开会话时加载规则；第二条是给 Claude Code 放行读插件文件、写笔记用的，Codex 用不上），敲 `$duck:duck` 看菜单。

- **更新**：`codex plugin marketplace upgrade ducktor`，再 `codex plugin add duck@ducktor`；hook 有改动时要在 `/hooks` 里重新信任。0.2.0 改了两条 hook 的命令，更新到 0.2.0 以后两条都要重新信任。0.2.5 把开场那条 hook 注入的长度上限调高到 5,000 token，更新到 0.2.5 以后要重新信任这一条。
- **卸载**：`codex plugin remove duck@ducktor`，`codex plugin marketplace remove ducktor`。
- **本地试改过的版本**：`codex plugin marketplace add <本仓库路径>`，再 `codex plugin add duck@ducktor`。Codex 会把整个目录拷进缓存，改了要重新 add。

## Antigravity

```
agy plugin install <本仓库路径>
```

也可以装仓库地址（或本地克隆后传入路径）。装好后开新会话，敲 `/duck` 看菜单。

- **查看状态**：`agy plugin list`（启用/停用用 `agy plugin enable duck`、`agy plugin disable duck`）。
- **更新**：拉取最新代码后重跑 `agy plugin install <本仓库路径>`。Windows 上如果有其他 Antigravity 会话占着插件目录（报 `plugin is in use by another process`），先关掉那些会话再重装。
- **卸载**：`agy plugin uninstall duck`。项目里的 `.duck/` 文件夹不会被删。

## 其他 agent

Cursor、Gemini CLI、Qwen Code 有适配文件，但还没在本机实测过；只读 `AGENTS.md` 的 agent 能用常驻规则。具体看 [`docs/agent-portability.md`](docs/agent-portability.md)。

## 装好了，怎么确认

1. 开新会话，敲 `/duck`（Codex 里 `$duck:duck`）。它先说一句最省事的用法，再列出 13 条命令（加上 `/duck` 本身一共 14 条），说 Ducktor 在这个项目里还没开启。只敲了命令、还没写过话时，它看你自己的笔记和 `.duck/` 的语言：是英文才用英文，看不出来就用中文；论文和 README 不算，因为很多同学用英文写论文。你写一句英文，它就改用英文。
2. 在一个项目里敲 `/duck on`，项目里会出现 `.duck/config.md`，开关那一行是 on。回复和 config.md 用哪种语言，照上一条的办法定；用英文时，开关那一行写成 `Switch: on`，插件在 AI 改稿前给它的提醒（README 常见问题第 3 条）也用英文。从这一轮起它平时也跟着。敲 `/duck off`，或者删掉那一行，就回到默认：平时不出声，敲命令时照常讲。

## 以前装的是 Doctor Duck

Ducktor 以前叫 Doctor Duck，marketplace 名字是 `doctor-duck`。改名以后要先删掉旧的，再照上面重新装：

```
claude plugin uninstall duck@doctor-duck
claude plugin marketplace remove doctor-duck
```

Codex 里是 `codex plugin remove duck@doctor-duck` 和 `codex plugin marketplace remove doctor-duck`。项目里的 `.duck/` 不用动：开关、笔记本和决策记录照常能读。

## 常见问题

- **`marketplace add` 卡住、超时或者拉取失败**：git 要能连上 GitHub。需要代理的网络里，先给 git 设好代理（`git config --global http.proxy http://地址:端口`，或者设 `HTTPS_PROXY` 环境变量）再装。Claude Code 报 `Git clone timed out` 时，设环境变量 `CLAUDE_CODE_PLUGIN_GIT_TIMEOUT_MS=300000`（等 5 分钟）再试。Codex 的 `marketplace add`、`marketplace upgrade` 也要 git 连得上 GitHub，失败了设好代理再跑一次。
- **每次开会话（Claude Code 里还有每次读写文件）都看到一条 hook 报错**：多半是没装 Node（`node: command not found`）。命令照样能用，只是开启了的项目也没有常驻规则；Claude Code 里读插件文件时还会多弹几次询问。装上 Node 就好。
- **Claude Code 里命令跑起来一直问能不能读某个 `library/` 文件**：说明放行的 hook 没跑。看看是不是关掉了全部 hook（设置里的 `disableAllHooks`），或者没装 Node。
- **Codex 里 AI 写不了 `.duck/` 下的文件，或者每条 shell 命令都失败**：先看报错。每条 shell 命令都报 `bwrap: Unexpected capabilities` 时，看下面第一条。报 `patch rejected: writing is blocked by read-only sandbox`，是 Codex 开在只读模式，用 `/permissions` 换成能写项目的模式。报 `writing outside of the project`，或者报错里的路径不在你的项目里，请提 issue。报 `Failed to write file <路径>`，是 Codex 改文件的工具（apply_patch）被系统拒绝了，这句报错不带原因，Ducktor 也不拦这一步。这时在同一个会话里让 AI 跑一次 `touch .duck/reports/probe.txt`（跑完删掉；弹出授权框时选拒绝，不让它到沙箱外重跑），按 shell 报的错处理：
  - `bwrap: Unexpected capabilities`（每条 shell 命令都这样报）：Codex 进程带着 ambient capabilities，有些版本的 bubblewrap（比如 0.6.1）因此不肯启动。用 `setpriv --inh-caps=-all --ambient-caps=-all codex` 启动 Codex。
  - `Permission denied`：你现在的用户没有写权限。用 `ls -la .duck .duck/reports` 看属主和权限。属主是你时，用 chmod 改；属主不是你时，要用 sudo chown，或者请建这些文件的人改。
  - `Read-only file system`：文件实际在 Codex 允许写的范围以外，比如 `.duck` 是指到项目外面的软链接。用 `codex --add-dir <实际位置>` 启动 Codex，或者把 `.duck` 换成项目里的真文件夹。
  - touch 成功，或者报的是别的错：可能只有 `.duck/decisions.md` 这一个文件只读（touch 测不出来，看 `ls -la` 的结果），也可能是别的原因。请提 issue，附上那行报错和 touch 的输出。
- **`/duck-review` 叫不出来，或者叫到了别的东西**：用插件命令的全名 `/duck:duck-review`。
- **第一次跑 `/duck-survey` 弹了好几次授权**：Claude Code 第一次用 WebSearch、WebFetch 上网查文献时会问你。点允许；选了不再询问，以后就不问了。
- **Claude Code 里改开关时问能不能改 `.duck/config.md`**：正常。`.duck/` 建好以后，往笔记本、决策记录里追加和写报告由插件放行，不弹窗；默认权限模式下，改已有的行、改开关和规则文件要你点头。AI 用 Write 整份写笔记本或决策记录、又没留下原来的条目时，插件直接拒绝，让 AI 先读、再在末尾追加；AI 用 shell 命令（echo 加 >> 这类）写这两个文件、命令里写明了 `.duck/` 下的路径时，插件也拒绝，让它改用编辑工具，这样不弹框；先 cd 进 `.duck/` 再写、用 python 写这类还拦不住。
- **Windows**：还没在 Windows 上实测过。hook 跑不起来时，命令照样能用，只是开启了的项目也没有常驻规则，Claude Code 里读插件文件会多弹几次询问。
