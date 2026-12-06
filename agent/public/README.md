# 瑶叶营销研究院 · Agent 接入说明

让 AI Agent（Grok Build、Claude Code、Codex、Cursor、Factory、Copilot、Antigravity、Hermes、Devin、WorkBuddy、千问办公……）用瑶叶库出营销方案。

库内容是加密的，**需要访问密码（本机）或个人密钥（远程）**。本说明公开，不含库内容。

装好之后，Agent 会多出两样东西：

- **9 个 `yaoye_` 工具**：搜 1349 条创意手法、读 34 招创意框架、读 39 个品牌研究和方法 Skill、给方案自检打分。
- **总控 Skill `yaoye-proposal`**：从 brief 到方向卡再到全案的完整流程，以及两套模板。A 品牌提案型要求创意 ≥ 50%，B 纯营销型要求创意 ≥ 70%。

## 最省事：复制一段话发给 Agent（推荐）

1. 打开 <https://eqfty125fiwk.meoo.zone>，输入访问密码。
2. 点首页「给 Agent 用」，再点「生成给 Agent 的提示词」，复制「直接发给 Agent」那一段。
3. 整段发给你的 Agent（Claude Code、Codex、Cursor、Grok、千问办公……）。它会自己接上远程 MCP，读出方案流程，回复「已连接瑶叶营销研究院」。

之后直接说需求就行。不用下载 Skill，不用装 Node。弹窗里也有各 Agent 的手动配置，密钥已经填好，可以直接复制。

## 选一种接法

| 接法 | 适合 | 要什么 |
| --- | --- | --- |
| **本机 MCP** | 装在自己电脑上的 Agent：Grok Build、Claude Code、Codex、Cursor、Factory、Copilot、Antigravity、Hermes、WorkBuddy | Node 18+，访问密码 |
| **远程 MCP** | 云端 Agent（Devin、网页版助手），或不想装 Node 的人 | 远程地址 + 密钥（网站「给 Agent 用」里自助生成，或向瑶叶要） |
| **只用命令行 + Skill** | 不支持 MCP 的 Agent | Node 18+，访问密码 |

## 本机：三步

**1. 下载客户端**（单文件，零依赖）

macOS / Linux：

```bash
mkdir -p ~/.yaoye && curl -fsSL https://yaoyepro.github.io/yaoye-institute/agent/public/yaoye.mjs -o ~/.yaoye/yaoye.mjs
```

Windows PowerShell：

```powershell
New-Item -ItemType Directory -Force "$HOME\.yaoye" | Out-Null; Invoke-WebRequest https://yaoyepro.github.io/yaoye-institute/agent/public/yaoye.mjs -OutFile "$HOME\.yaoye\yaoye.mjs"
```

**2. 登录**（输入访问密码；本机只保存派生钥匙，不保存密码）

```bash
node ~/.yaoye/yaoye.mjs login
```

**3. 装 Skill，接 MCP**（按你用的 Agent 选一行或几行）

下表 `<Y>` 指 yaoye.mjs 的绝对路径，例如 `/Users/me/.yaoye/yaoye.mjs` 或 `C:/Users/me/.yaoye/yaoye.mjs`。

| Agent | 装 Skill | 接 MCP |
| --- | --- | --- |
| **Grok Build** | `node <Y> install-skill ~/.agents/skills` | `grok mcp add yaoye node -- <Y> mcp` |
| Claude Code | `node <Y> install-skill ~/.claude/skills` | `claude mcp add yaoye -s user -- node <Y> mcp` |
| Codex | `node <Y> install-skill ~/.codex/skills` | `codex mcp add yaoye -- node <Y> mcp` |
| Cursor | `node <Y> install-skill ~/.cursor/skills` | 在 `~/.cursor/mcp.json` 加入下方 JSON |
| Factory（droid） | `node <Y> install-skill ~/.factory/skills` | `droid mcp add yaoye node <Y> mcp` |
| GitHub Copilot（VS Code） | `node <Y> install-skill ~/.copilot/skills` | 在 `.vscode/mcp.json` 加 `"servers": {"yaoye": {"type": "stdio", "command": "node", "args": ["<Y>", "mcp"]}}` |
| Google Antigravity | `node <Y> install-skill ~/.gemini/antigravity/skills` | Agent 面板 → MCP Servers → Manage → View raw config，加入下方 JSON |
| Hermes Agent | `node <Y> install-skill ~/.hermes/skills` | `~/.hermes/config.yaml`：`mcp_servers: {yaoye: {command: node, args: ["<Y>", "mcp"]}}` |
| WorkBuddy、千问办公、DeepSeek 等 | 支持 Skill 的，装到它的 skills 目录 | 支持「自定义 MCP（stdio）」的，填命令 `node`、参数 `<Y> mcp`；否则用远程 MCP |

通用 JSON（Cursor、Antigravity、Claude Desktop 等 `mcpServers` 格式）：

```json
{ "mcpServers": { "yaoye": { "command": "node", "args": ["<Y>", "mcp"] } } }
```

各软件的配置位置会随版本变化，以其当前文档为准。核心只有两件事：MCP 命令是 `node <Y> mcp`，Skill 目录里要有 `yaoye-proposal/SKILL.md`。

**验证**：在 Agent 里说「列出 yaoye 的工具」，应看到 9 个 `yaoye_` 工具。或在终端运行 `node <Y> status`。

## 远程 MCP

| 项 | 值 |
| --- | --- |
| 地址 | `https://eqfty125fiwk.meoo.zone/mcp` |
| 传输 | Streamable HTTP |
| 鉴权 | 请求头 `Authorization: Bearer <个人密钥>`（向瑶叶索取，每人一把，可单独吊销） |

例：

```bash
grok mcp add yaoye https://eqfty125fiwk.meoo.zone/mcp -H "Authorization: Bearer <个人密钥>"
claude mcp add --transport http yaoye https://eqfty125fiwk.meoo.zone/mcp --header "Authorization: Bearer <个人密钥>"
```

Devin：Settings → MCP Marketplace → Add custom MCP，类型选 HTTP，填地址和请求头。

远程模式下 `yaoye_score` 只接受方案全文（`text`），不读文件路径。总控 Skill 可让 Agent 先调 `yaoye_get_doc name=workflow` 读到。

## 用起来

对 Agent 说一句 brief 就行，例如：

> 用瑶叶的方法，给三顿半做一个春节「欢聚」主题的纯营销方案。

Agent 会按总控 Skill 先问你 4 件事：

- 品牌和产品；
- 人群和目标；
- 要不要联网找新案例；
- 交付方式（默认先出方向卡，选定后写全案；格式 Markdown / Word / PPT）。

之后它会查库，交出 ≥ 5 个创意方向让你挑。

## 命令行一览

```
node <Y> search "春节 团圆" [--limit 15] [--move W1] [--topic cny]
node <Y> method cny:2
node <Y> moves [W1]
node <Y> topics [春节]
node <Y> skill yaoye-cny-creative
node <Y> brands [food]
node <Y> brand 王老吉
node <Y> doc [workflow|template-brand|template-creative|direction-card|insight|research|rubric|writing|delivery|library]
node <Y> score 方案.md --type A|B
```

## 常见问题

- **解密失败**：密码错了或站点换了密码，重新 `login`。
- **下载慢**：首次会下载约 1MB 的加密数据并缓存到 `~/.yaoye/cache`（只存密文），之后只在库更新时重新下载。
- **换电脑**：重新下载并 `login`；钥匙存在 `~/.yaoye/config.json`，不要外传。
