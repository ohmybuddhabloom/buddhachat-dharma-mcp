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

## Install from GitHub

Use Git and Node.js 18 or newer. This package is not yet available from the npm registry. The following commands select the source revision for this guide. The default branch may still contain the older two-tool version. No dependency installation is required.

```bash
git clone https://github.com/ohmybuddhabloom/buddhachat-dharma-mcp.git
cd buddhachat-dharma-mcp
git checkout --detach 707c0bcd27f38d9032a4552957a5852bd13f0d67
node -p "require('node:path').resolve('index.mjs')"
```

Copy the printed absolute path into the configuration below. Keep the checkout in place. To check the server, run this in a POSIX shell. A single JSON response should list the three read-only tools.

```bash
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node index.mjs
```

### Claude Desktop, Cursor and Windsurf

Merge this entry into your client’s MCP configuration file. Replace the example path with the path printed above. Use forward slashes or escaped backslashes for Windows paths. If your client cannot find Node.js, replace `node` with the full path to its executable.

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

### Claude Code

From the checkout directory in a POSIX shell:

```bash
claude mcp add buddhachat-dharma -- node "$PWD/index.mjs"
```

## Reading sources

The mantra guide follows [T0251](https://cbetaonline.dila.edu.tw/zh/T0251_001) and [T1060](https://cbetaonline.dila.edu.tw/zh/T1060_001). The classification of consciousnesses follows [T1585, fascicle 2](https://cbetaonline.dila.edu.tw/zh/T1585_002), 7b26–29. The Donghua Chan guide uses [Master Wanxing’s website](https://wanxing.buddhachat.online/). English explanations are paraphrases.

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
目前尚未在 npm 发布。请按[从 GitHub 安装](#install-from-github)下载源码并切换到指定版本。默认分支可能仍是只提供两个工具的旧版。请复制命令打印出的入口文件绝对路径，填入客户端配置。保留该目录即可运行。

## License

MIT — see [LICENSE](./LICENSE).
