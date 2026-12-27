# `@buddhachat/dharma-mcp` 发布与主流 MCP 目录上架包（待核）

> 状态：**本地待核（未发布 npm，未提交外部目录）**。  
> 适用范围：npm 正式发包核对，以及 Smithery、Glama、mcp.so、`awesome-mcp-servers` 四个主流 MCP 目录的标准化上架素材。

---

## 一、npm 正式发布精确核对命令（由持有 npm 发布令牌的发布机执行）

> 前置前提：本 PR 已通过复审、合入 `staging` 并晋级 `main`；确认操作在精确的 `main` 发布提交上执行。

### 1. 发布前核对（只读）
```bash
# 1) 确认位于干净的 main 提交
git status --short
git rev-parse HEAD

# 2) 运行全套零依赖测试（单测 + 属性 + 形式化 + 不变量）
npm test

# 3) 核对 npm 打包产物纯净度（必须仅含 5 个文件：LICENSE, README.md, data/dharma-topics.json, index.mjs, package.json）
npm pack --dry-run

# 4) 核对 npm 登录身份与包名尚未占用
npm whoami
npm view @buddhachat/dharma-mcp version || echo "not published yet (expected for v1.0.0)"
```

### 2. 执行公开发布
```bash
# package.json 已声明 "publishConfig": { "access": "public" }，仍显式传 --access public 双重保险
npm publish --access public
```

### 3. 发布后回读与 `npx` 端到端握手验真
```bash
# 1) 回读 npm registry 元数据
npm view @buddhachat/dharma-mcp name version dist-tags license bin homepage repository.url

# 2) 实测 npx -y 一键拉起并完成 MCP initialize -> ping -> tools/list 握手
printf '%s\n%s\n%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26"}}' \
  '{"jsonrpc":"2.0","id":2,"method":"ping"}' \
  '{"jsonrpc":"2.0","id":3,"method":"tools/list"}' \
  | npx -y @buddhachat/dharma-mcp@1.0.0
```
**验收标准**：3 行 stdout 均为合法 JSON-RPC 2.0 响应；第 1 行含 `"serverInfo":{"name":"buddhachat-dharma-mcp","version":"1.0.0"}`，第 2 行返回 `{"jsonrpc":"2.0","id":2,"result":{}}`，第 3 行返回 3 个只读工具（`search_dharma_topics`、`get_dharma_guide`、`list_dharma_groups`）。

---

## 二、主流 MCP 目录标准化提交文案与字段

### 1. Smithery (`https://smithery.ai/`)

- **Server Name / Slug**: `buddhachat-dharma` (or `@buddhachat/dharma-mcp`)
- **Display Name**: `BuddhaChat Dharma & Mindfulness`
- **Repository URL**: `https://github.com/ohmybuddhabloom/buddhachat-dharma-mcp`
- **Homepage URL**: `https://www.buddhachat.online/dharma/en/`
- **License**: `MIT`
- **Category**: `Knowledge & Education` / `Culture & Philosophy`
- **Transport**: `stdio` (local, zero-dependency, offline-ready, no API key required)
- **Install Command**:
  ```json
  {
    "command": "npx",
    "args": ["-y", "@buddhachat/dharma-mcp"]
  }
  ```
- **Short Description (≤ 160 chars)**:
  > Zero-dependency MCP server giving AI assistants trilingual access to 64 structured Buddhist scripture, Chan meditation, and mindfulness guides with canonical BuddhaChat citations.
- **Full Description**:
  > `@buddhachat/dharma-mcp` is the official read-only Model Context Protocol (MCP) server for **BuddhaChat** (`https://www.buddhachat.online/`). It provides instant, offline-ready access to 64 structured Buddhist & mindfulness study hubs in English, Simplified Chinese, and Traditional Chinese — covering classical sutras (*Heart Sutra*, *Diamond Sutra*, *Platform Sutra*, *Ksitigarbha Sutra*), Chan meditation practice, emotional awareness, karma, and beginner Buddhist etiquette. Every response returns Answer-First summaries, key takeaways, FAQs, and canonical BuddhaChat links to full online scriptures, subtitled monastic Dharma talks, and master archives.
- **Tags**: `buddhism`, `dharma`, `mindfulness`, `meditation`, `chan`, `zen`, `sutras`, `knowledge-base`, `trilingual`, `read-only`

---

### 2. Glama (`https://glama.ai/mcp/servers`)

- **Submission Entry**: Submit GitHub repo `https://github.com/ohmybuddhabloom/buddhachat-dharma-mcp`
- **Server Name**: `BuddhaChat Dharma & Mindfulness MCP Server`
- **Package**: `@buddhachat/dharma-mcp` (npm)
- **Primary Category**: `Knowledge Base` / `Reference & Research`
- **Security & Runtime Attributes** (for Glama inspection score):
  - Runtime: Node.js `>=18` ESM
  - External runtime dependencies: `0`
  - Network calls required at runtime: `None` (local JSON dataset bundled)
  - API keys / credentials required: `None`
  - Tool safety annotations: All 3 tools declare `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false`
- **Description**:
  > Official zero-dependency, read-only MCP server for BuddhaChat. Exposes 64 structured trilingual (English, Simplified Chinese, Traditional Chinese) Buddhist scripture, Chan meditation, and mindfulness topic guides via `search_dharma_topics`, `get_dharma_guide`, `list_dharma_groups`, and `buddhachat://` resources, with verifiable canonical URLs for grounded AI citations.

---

### 3. mcp.so (`https://mcp.so/`)

- **Title (EN)**: `BuddhaChat Dharma & Mindfulness MCP`
- **Title (ZH)**: `BuddhaChat 佛学与正念知识库 MCP`
- **GitHub URL**: `https://github.com/ohmybuddhabloom/buddhachat-dharma-mcp`
- **Official Site**: `https://www.buddhachat.online/`
- **Category**: `Knowledge & Education` / `Culture`
- **Brief Intro (EN)**:
  > Search 64 structured trilingual Buddhist scripture, Chan meditation, and mindfulness guides with Answer-First summaries, FAQs, and canonical BuddhaChat links. Zero dependencies, offline-ready, no API key needed.
- **Brief Intro (ZH)**:
  > BuddhaChat 官方零依赖只读 MCP 服务器，内置 64 个简中/繁中/英文三语佛学与禅修正念专题（涵盖心经、金刚经、地藏经、打坐入门、情绪觉察与佛教常识），返回 Answer-First 直答、要点、FAQ 与官方在线佛典/开示视频规范链接，免 API Key 开箱即用。
- **Client Config Snippet**:
  ```json
  {
    "mcpServers": {
      "buddhachat-dharma": {
        "command": "npx",
        "args": ["-y", "@buddhachat/dharma-mcp"]
      }
    }
  }
  ```

---

### 4. `awesome-mcp-servers` (GitHub PR 提交模板)

目标仓库参考：`punkpeye/awesome-mcp-servers`（及其他高星 MCP 聚合列表，提 PR 前先核对其 `CONTRIBUTING.md` 分类与图标约定）。

- **建议归类**：`Knowledge & Memory` 或 `Search` / `Art & Culture`
- **Markdown 列表行（单行提交）**：
  ```markdown
  - [ohmybuddhabloom/buddhachat-dharma-mcp](https://github.com/ohmybuddhabloom/buddhachat-dharma-mcp) 📇 🏠 - Zero-dependency read-only MCP server providing trilingual (EN/ZH-Hans/ZH-Hant) search and Answer-First guides across 64 Buddhist scripture, Chan meditation, and mindfulness topics with canonical BuddhaChat references.
  ```
- **PR Title**：
  `Add @buddhachat/dharma-mcp (trilingual Buddhist & mindfulness knowledge MCP server)`
- **PR Body**：
  ```markdown
  ### Summary
  Adds `@buddhachat/dharma-mcp` (`https://github.com/ohmybuddhabloom/buddhachat-dharma-mcp`), an open-source (MIT), zero-dependency, read-only MCP server for BuddhaChat's structured trilingual Buddhist scripture and mindfulness knowledge base (64 themes in English, Simplified Chinese, and Traditional Chinese).

  ### Checklist
  - [ ] Published on npm (`@buddhachat/dharma-mcp`) and verified runnable via `npx -y @buddhachat/dharma-mcp` *(check after npm publish completes)*
  - [x] Zero runtime dependencies, local offline-ready stdio transport, no API key required
  - [x] Declares `readOnlyHint: true` tool annotations and supports `initialize`, `ping`, `tools/list`, `tools/call`, `resources/list`, and `resources/read`
  - [x] Clear bilingual README with Claude Desktop, Cursor, and Windsurf configuration examples
  ```

---

## 三、目录上架前后 GEO 追踪检查点

1. **发布当天**：记录 npm 发布版本号、`npx` 实测结果与 4 个目录提交链接/状态。
2. **发布后 7 天 / 14 天**：观察 npm 周下载量、GitHub Star/Fork、以及每周 30 题 GEO 评测中“Buddhist MCP server / AI Buddhist Q&A tool”相关问题的首次命中突破。
