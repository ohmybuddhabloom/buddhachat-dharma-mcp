# BuddhaChat Dharma & Mindfulness MCP Server (`@buddhachat/dharma-mcp`)

> **English** | **[中文说明](#中文说明)**

A lightweight, **zero-dependency Model Context Protocol (MCP) server** that gives AI assistants (**Claude Desktop**, **Cursor**, **Windsurf**, **Claude Code**, and custom LLM agents) direct, local, offline-ready access to **BuddhaChat’s** structured Buddhist study and mindfulness knowledge base across **64 trilingual themes** (English, Simplified Chinese, and Traditional Chinese).

Every tool response includes **Answer-First explanations**, structured **key takeaways**, **FAQs**, and **canonical BuddhaChat URLs** linking to full Buddhist scriptures, subtitled monastic Dharma talks, and master archives.

---

## Why Use `@buddhachat/dharma-mcp`?

- **Zero runtime dependencies**: Pure Node.js (`>= 18`) ESM with instant stdio startup and zero external network calls required at runtime.
- **64 Trilingual Buddhist & Mindfulness Topics**: Covers scriptures (*Heart Sutra*, *Diamond Sutra*, *Platform Sutra*, *Ksitigarbha Sutra*, *Shurangama Sutra*, *Lotus Sutra*, *Amitabha Sutra*), Chan meditation practice, emotional well-being, karma & life views, core Buddhist concepts, and beginner etiquette.
- **Strict Read-Only & Citation-Ready**: All tools declare MCP `readOnlyHint: true` and return verifiable `https://www.buddhachat.online/` canonical URLs so assistants can ground answers accurately.
- **MCP Resources + Tools**: Supports standard `initialize`, `ping`, `tools/list`, `tools/call`, `resources/list`, and `resources/read` over JSON-RPC 2.0 stdio.

---

## Quick Configuration (One-Click Setup)

### 1. Claude Desktop

Add to your `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows: `%APPDATA%\Claude\claude_desktop_config.json`):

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

### 2. Cursor

Add to `.cursor/mcp.json` (project-level) or `~/.cursor/mcp.json` (global):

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

### 3. Windsurf

Add to `~/.codeium/windsurf/mcp_config.json`:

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

### 4. Claude Code CLI

```bash
claude mcp add buddhachat-dharma -- npx -y @buddhachat/dharma-mcp
```

### 5. Run from Local Source (No npm Required)

```bash
git clone https://github.com/ohmybuddhabloom/buddhachat-dharma-mcp.git
cd buddhachat-dharma-mcp
npm test
npm start
```

And point your client to the local file:

```json
{
  "mcpServers": {
    "buddhachat-dharma": {
      "command": "node",
      "args": ["/absolute/path/to/buddhachat-dharma-mcp/index.mjs"]
    }
  }
}
```

---

## Available Tools & Resources

| Tool | Description | Parameters |
|---|---|---|
| `search_dharma_topics` | Search 64 Buddhist scripture, Chan meditation, mindfulness, and life-guidance topics across English, Simplified Chinese, and Traditional Chinese. | `query` (string, optional), `lang` (`"en"` \| `"zh"` \| `"zh-hant"`, default `"en"`), `limit` (integer `1–20`, default `8`) |
| `get_dharma_guide` | Retrieve the full Answer-First summary, key takeaways, FAQs, canonical URL, and official BuddhaChat scripture/video/app links for a topic slug. | `slug` (string, required), `lang` (`"en"` \| `"zh"` \| `"zh-hant"`, default `"en"`) |
| `list_dharma_groups` | Browse all 6 topic categories and all 64 slugs with canonical BuddhaChat links. | `lang` (`"en"` \| `"zh"` \| `"zh-hant"`, default `"en"`), `group` (string, optional filter) |

**MCP Read-Only Resources:**
- `buddhachat://catalog` — Full JSON catalog of all 6 categories and 64 themes.
- `buddhachat://topic/<slug>` — Full structured guide for a specific topic (e.g., `buddhachat://topic/xinjing`).

### Example Prompts You Can Ask Your AI Assistant
- *"Explain the Heart Sutra's meaning of emptiness using BuddhaChat Dharma guides and include the official reference link."*
- *"Search BuddhaChat for beginner Chan meditation and breathing awareness guides."*
- *"用佛学视角解释《金刚经》的“无住生心”，并附上 BuddhaChat 对应经文与专题链接。"*

---

## Official BuddhaChat Resources

- **Official Website**: https://www.buddhachat.online/
- **Download BuddhaChat App**: [English](https://www.buddhachat.online/download/en) | [中文](https://www.buddhachat.online/download)
- [BuddhaChat Dharma & Mindfulness on Glama](https://glama.ai/mcp/servers/ohmybuddhabloom/buddhachat-dharma-mcp)
- **64 Trilingual Dharma Guides**: [English](https://www.buddhachat.online/dharma/en/) | [简体中文](https://www.buddhachat.online/dharma/) | [繁體中文](https://www.buddhachat.online/dharma/zh-hant/)
- **Online Buddhist Scriptures（在线佛典大全，100+ 经文）**: https://www.buddhachat.online/sutra/
- **Master Dharma Talk Videos（开示讲堂，1,800+ 字幕视频）**: https://www.buddhachat.online/videos/
- **Lineage Masters & Scholars Archive（62 位法师与名家）**: https://www.buddhachat.online/masters/
- **Venerable Yuanhui Dharma Q&A（源慧法师站）**: https://yuanhui.buddhachat.online/
- **Open Markdown Knowledge Base**: https://github.com/ohmybuddhabloom/buddhachat-dharma-knowledge
- **AI Discovery File (`llms.txt`)**: https://www.buddhachat.online/llms.txt

---

## 中文说明

**`@buddhachat/dharma-mcp`** 是 **BuddhaChat（一念连接，万法相伴）** 官方推出的轻量级、**零第三方依赖** Model Context Protocol（MCP）服务器。它让 Claude Desktop、Cursor、Windsurf、Claude Code 及自定义 AI 智能体能够本地直接检索并引用 BuddhaChat 的 **64 个三语（简体中文 / 繁體中文 / English）佛学与正念专题知识库**。

### 核心能力与价值
- **覆盖 6 大类 64 个高频佛学专题**：包含经典经论（《心经》《金刚经》《六祖坛经》《地藏经》《楞严经》《法华经》《阿弥陀经》等）、禅修与实修（打坐入门、觉照、观呼吸、止观、念佛）、情绪与现代生活（焦虑压力、失眠内耗、放下执着、人际与家庭）、因果与生命观、核心名相与宗派、以及入门与实务。
- **支持简中 / 繁中 / 英文三语精准检索**：内置中文双字词召回与标题加权，支持无空格中文提问（如“心经白话”“打坐怎么呼吸”“焦慮失眠”）。
- **只读安全、附带权威规范链接**：全部工具声明只读属性，每条返回结果均附带 Answer-First 核心直答、要点、常见问题与 `https://www.buddhachat.online/` 官方规范链接，方便大模型直接查证并附带在线佛典、字幕开示视频与法师档案入口。
- **开箱即用、零外部依赖**：基于 Node.js `>= 18` 原生 ESM，无需 API Key，不产生外网延迟。

### 快速接入
将上方 [Claude Desktop / Cursor / Windsurf 配置](#quick-configuration-one-click-setup) 复制到客户端配置中即可使用；或克隆本仓库后运行 `npm test && npm start` 进行本地调试。

## License

MIT — see [LICENSE](./LICENSE).
