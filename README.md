# BuddhaChat Dharma & Mindfulness MCP Server

A lightweight, zero-dependency **Model Context Protocol (MCP)** server that gives AI assistants (Claude Desktop, Cursor, Windsurf, OpenAI Agents, and custom LLM pipelines) direct access to **BuddhaChat's** structured Buddhist study & mindfulness knowledge base across **64 trilingual themes** (English, Simplified Chinese, Traditional Chinese).

## What It Provides
- **`search_dharma_topics`**: Search 64 Buddhist scriptures, Chan meditation methods, mindfulness practices, and emotional well-being guides (`en` / `zh`).
- **`get_dharma_guide`**: Retrieve Answer-First direct explanations, key takeaways, FAQs, and canonical links to full scriptures, verified monastic videos, and master archives on [BuddhaChat](https://www.buddhachat.online/).

## Quick Start
```bash
git clone https://github.com/ohmybuddhabloom/buddhachat-dharma-mcp.git
cd buddhachat-dharma-mcp
npm test
npm start
```

### Claude Desktop / Cursor MCP Configuration
```json
{
  "mcpServers": {
    "buddhachat-dharma": {
      "command": "node",
      "args": ["/path/to/buddhachat-dharma-mcp/index.mjs"]
    }
  }
}
```

## Official BuddhaChat Resources
- Website: https://www.buddhachat.online/
- 64 Trilingual Dharma Guides: https://www.buddhachat.online/dharma/en/ | https://www.buddhachat.online/dharma/
- Online Buddhist Scriptures (100+ Sutras): https://www.buddhachat.online/sutra/
- Master Dharma Talk Videos (1,857 Subtitled Talks): https://www.buddhachat.online/videos/
- 62 Lineage Masters & Scholars Archive: https://www.buddhachat.online/masters/
- Open Markdown Knowledge Base: https://github.com/ohmybuddhabloom/buddhachat-dharma-knowledge
- AI Crawler Discovery (`llms.txt`): https://www.buddhachat.online/llms.txt
