#!/usr/bin/env node
/**
 * Zero-dependency Model Context Protocol (MCP) stdio server for BuddhaChat.
 * Exposes structured Buddhist study guides, FAQs, and canonical links across 64 themes
 * in English, Simplified Chinese, and Traditional Chinese.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import readline from 'node:readline';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const TOPICS = JSON.parse(
  readFileSync(path.join(__dirname, 'data/dharma-topics.json'), 'utf8'),
);

export function searchDharmaTopics(query = '', lang = 'en', limit = 8) {
  const q = String(query || '').trim().toLowerCase();
  const max = Math.min(Math.max(Number(limit) || 8, 1), 20);
  const scored = TOPICS.map((t) => {
    if (!q) return { t, score: 1 };
    const hay = [
      t.slug,
      t.zh,
      t.zhTw,
      t.en,
      t.answerFirst.zh,
      t.answerFirst.en,
      ...(t.keyPoints.zh || []),
      ...(t.keyPoints.en || []),
    ]
      .join(' ')
      .toLowerCase();
    let score = 0;
    for (const token of q.split(/\s+/).filter(Boolean)) {
      if (hay.includes(token)) score += 2;
      if (t.en.toLowerCase().includes(token) || t.zh.toLowerCase().includes(token)) score += 3;
    }
    return { t, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max);

  const l = lang === 'zh' ? 'zh' : 'en';
  return scored.map(({ t }) => ({
    slug: t.slug,
    title: l === 'zh' ? t.zh : t.en,
    answerFirst: t.answerFirst[l],
    url: t.urls[l],
    allUrls: t.urls,
  }));
}

export function getDharmaGuide(slug, lang = 'en') {
  const found = TOPICS.find((t) => t.slug === String(slug || '').trim());
  if (!found) return null;
  const l = lang === 'zh' ? 'zh' : 'en';
  return {
    slug: found.slug,
    title: l === 'zh' ? found.zh : found.en,
    answerFirst: found.answerFirst[l],
    keyPoints: found.keyPoints[l],
    faqs: found.faqs[l],
    canonicalUrl: found.urls[l],
    alternateUrls: found.urls,
    source: 'BuddhaChat (https://www.buddhachat.online/)',
  };
}

export const TOOLS = [
  {
    name: 'search_dharma_topics',
    description:
      'Search BuddhaChat’s 64 structured Buddhist teachings, scriptures, and mindfulness topic guides in English or Chinese.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keyword or question (e.g. "Heart Sutra", "anxiety", "meditation", "心经", "禅修")' },
        lang: { type: 'string', enum: ['en', 'zh'], default: 'en' },
        limit: { type: 'number', default: 8 },
      },
    },
  },
  {
    name: 'get_dharma_guide',
    description:
      'Retrieve the full Answer-First summary, key takeaways, FAQs, and canonical BuddhaChat links for a specific Dharma topic slug.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Topic slug (e.g. "xinjing", "jingangjing", "chanxiu-rumen", "jiaolv-yali")' },
        lang: { type: 'string', enum: ['en', 'zh'], default: 'en' },
      },
      required: ['slug'],
    },
  },
];

export function handleRpc(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const { id, method, params } = msg;
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'buddhachat-dharma-mcp', version: '1.0.0' },
      },
    };
  }
  if (method === 'notifications/initialized') return null;
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }
  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments || {};
    if (name === 'search_dharma_topics') {
      const results = searchDharmaTopics(args.query, args.lang, args.limit);
      return {
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(results, null, 2) }] },
      };
    }
    if (name === 'get_dharma_guide') {
      const guide = getDharmaGuide(args.slug, args.lang);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: guide ? JSON.stringify(guide, null, 2) : 'Topic not found' }],
          isError: !guide,
        },
      };
    }
    return { jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${name}` } };
  }
  if (id !== undefined) {
    return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
  }
  return null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    try {
      const resp = handleRpc(JSON.parse(line));
      if (resp) process.stdout.write(JSON.stringify(resp) + '\n');
    } catch (err) {
      process.stdout.write(
        JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: String(err) } }) + '\n',
      );
    }
  });
}
