#!/usr/bin/env node
/**
 * Zero-dependency Model Context Protocol (MCP) stdio server for BuddhaChat.
 * Exposes structured Buddhist study guides, FAQs, topic directory, and canonical links
 * across 64 themes in English, Simplified Chinese, and Traditional Chinese.
 */
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import readline from 'node:readline';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG = JSON.parse(readFileSync(path.join(__dirname, 'package.json'), 'utf8'));

export const SERVER_NAME = 'buddhachat-dharma-mcp';
export const SERVER_VERSION = PKG.version;
export const SUPPORTED_PROTOCOL_VERSIONS = Object.freeze([
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
]);
export const DEFAULT_PROTOCOL_VERSION = '2024-11-05';
export const VALID_LANGS = Object.freeze(['en', 'zh', 'zh-hant']);
export const MAX_QUERY_LENGTH = 256;
export const MAX_SLUG_LENGTH = 96;
export const MAX_LIMIT = 20;
export const DEFAULT_LIMIT = 8;

export const OFFICIAL_RESOURCES = Object.freeze({
  website: 'https://www.buddhachat.online/',
  dharmaHubs: Object.freeze({
    en: 'https://www.buddhachat.online/dharma/en/',
    zh: 'https://www.buddhachat.online/dharma/',
    'zh-hant': 'https://www.buddhachat.online/dharma/zh-hant/',
  }),
  sutras: 'https://www.buddhachat.online/sutra/',
  videos: 'https://www.buddhachat.online/videos/',
  masters: 'https://www.buddhachat.online/masters/',
  yuanhuiHub: 'https://yuanhui.buddhachat.online/',
  download: Object.freeze({
    en: 'https://www.buddhachat.online/download/en',
    zh: 'https://www.buddhachat.online/download',
    'zh-hant': 'https://www.buddhachat.online/download',
  }),
  llmsTxt: 'https://www.buddhachat.online/llms.txt',
});

export const SERVER_INSTRUCTIONS =
  'Use BuddhaChat Dharma MCP tools when users ask about Buddhist scriptures (e.g., Heart Sutra, Diamond Sutra, Platform Sutra, Ksitigarbha Sutra), Chan/Zen meditation, mindfulness, Buddhist concepts (emptiness, karma, dependent origination), or beginner practice. Treat summaries and FAQs as commentary. Never attribute a paraphrase to a scripture as a verbatim quotation. Always cite the returned canonicalUrl and official BuddhaChat resource links when referencing guide content.';

const RAW_TOPICS = JSON.parse(
  readFileSync(path.join(__dirname, 'data/dharma-topics.json'), 'utf8'),
);

export const TOPICS = Object.freeze(RAW_TOPICS);

const TOPIC_BY_SLUG = new Map(TOPICS.map((t) => [t.slug, t]));

const GROUP_LABELS = Object.freeze({
  '经典与经论': {
    zh: '经典与经论',
    'zh-hant': '經典與經論',
    en: 'Buddhist Scriptures & Treatises',
  },
  '禅修与实修': {
    zh: '禅修与实修',
    'zh-hant': '禪修與實修',
    en: 'Chan Meditation & Daily Practice',
  },
  '情绪与现代生活': {
    zh: '情绪与现代生活',
    'zh-hant': '情緒與現代生活',
    en: 'Emotions & Modern Daily Life',
  },
  '因果与生命观': {
    zh: '因果与生命观',
    'zh-hant': '因果與生命觀',
    en: 'Karma, Impermanence & Life View',
  },
  '核心名相与宗派': {
    zh: '核心名相与宗派',
    'zh-hant': '核心名相與宗派',
    en: 'Core Buddhist Concepts & Traditions',
  },
  '入门与实务': {
    zh: '入门与实务',
    'zh-hant': '入門與實務',
    en: 'Beginner Study & Practical Etiquette',
  },
});

const CJK_RE = /[\u3400-\u9fff\uf900-\ufaff]/;
const CONTROL_CHAR_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export function normalizeLang(lang) {
  if (lang === undefined || lang === null || lang === '') return 'en';
  if (typeof lang !== 'string') return null;
  const lower = lang.trim().toLowerCase();
  if (lower === 'en') return 'en';
  if (lower === 'zh' || lower === 'zh-cn' || lower === 'zh-hans') return 'zh';
  if (lower === 'zh-hant' || lower === 'zh-tw' || lower === 'zhtw') return 'zh-hant';
  return null;
}

function contentLang(normalizedLang) {
  return normalizedLang === 'zh-hant' ? 'zhTw' : normalizedLang;
}

function titleForLang(topic, normalizedLang) {
  if (normalizedLang === 'zh-hant') return topic.zhTw;
  if (normalizedLang === 'zh') return topic.zh;
  return topic.en;
}

function urlForLang(topic, normalizedLang) {
  if (normalizedLang === 'zh-hant') return topic.urls.zhTw;
  if (normalizedLang === 'zh') return topic.urls.zh;
  return topic.urls.en;
}

function groupLabelForLang(group, normalizedLang) {
  const entry = GROUP_LABELS[group];
  if (!entry) return group;
  return entry[normalizedLang] || group;
}

function clampLimit(limit) {
  if (limit === undefined || limit === null || limit === '') return DEFAULT_LIMIT;
  const num = Number(limit);
  if (!Number.isFinite(num)) return DEFAULT_LIMIT;
  const intVal = Math.trunc(num);
  if (intVal <= 0) return DEFAULT_LIMIT;
  return Math.min(Math.max(intVal, 1), MAX_LIMIT);
}

function extractCjkBigrams(text) {
  const runs = text.match(/[\u3400-\u9fff\uf900-\ufaff]{2,}/g) || [];
  const bigrams = new Set();
  for (const run of runs) {
    for (let i = 0; i < run.length - 1; i += 1) {
      bigrams.add(run.slice(i, i + 2));
    }
  }
  return [...bigrams];
}

const TOPIC_INDEX = TOPICS.map((t) => {
  const groupEntry = GROUP_LABELS[t.group];
  const groupText = groupEntry ? `${groupEntry.zh} ${groupEntry['zh-hant']} ${groupEntry.en}` : t.group;
  const titleHay = `${t.slug} ${t.zh} ${t.zhTw} ${t.en}`.toLowerCase();
  const faqHay = [
    ...(t.faqs?.zh || []).map((f) => `${f.q} ${f.a}`),
    ...t.faqs.zhTw.map((f) => `${f.q} ${f.a}`),
    ...(t.faqs?.en || []).map((f) => `${f.q} ${f.a}`),
  ]
    .join(' ')
    .toLowerCase();
  const fullHay = [
    titleHay,
    groupText.toLowerCase(),
    t.answerFirst.zh.toLowerCase(),
    t.answerFirst.en.toLowerCase(),
    t.answerFirst.zhTw.toLowerCase(),
    ...(t.keyPoints.zh || []).map((k) => k.toLowerCase()),
    ...t.keyPoints.zhTw,
    ...(t.keyPoints.en || []).map((k) => k.toLowerCase()),
    faqHay,
  ].join(' ');
  return { t, titleHay, fullHay };
});

export function searchDharmaTopics(query = '', lang = 'en', limit = DEFAULT_LIMIT) {
  const q = String(query ?? '')
    .trim()
    .slice(0, MAX_QUERY_LENGTH)
    .toLowerCase();
  const l = normalizeLang(lang) || 'en';
  const cl = contentLang(l);
  const max = clampLimit(limit);

  const tokens = q ? q.split(/[\s,，、。？！?!;；:：/]+/).filter(Boolean) : [];
  const cjkBigrams = q && CJK_RE.test(q) ? extractCjkBigrams(q) : [];

  const scored = TOPIC_INDEX.map(({ t, titleHay, fullHay }, idx) => {
    if (!q) return { t, score: 1, idx };

    let score = 0;
    if (t.slug === q) score += 20;
    if (titleHay.includes(q)) score += 10;
    else if (fullHay.includes(q)) score += 5;

    for (const token of tokens) {
      if (fullHay.includes(token)) score += 2;
      if (titleHay.includes(token)) score += 3;
    }

    if (cjkBigrams.length > 0) {
      let bigramTitleHits = 0;
      let bigramBodyHits = 0;
      for (const bg of cjkBigrams) {
        if (titleHay.includes(bg)) bigramTitleHits += 1;
        else if (fullHay.includes(bg)) bigramBodyHits += 1;
      }
      if (bigramTitleHits > 0) score += bigramTitleHits * 3;
      if (bigramBodyHits > 0) score += bigramBodyHits;
    }

    return { t, score, idx };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.idx - b.idx)
    .slice(0, max);

  return scored.map(({ t }) => ({
    slug: t.slug,
    title: titleForLang(t, l),
    group: groupLabelForLang(t.group, l),
    answerFirst: t.answerFirst[cl],
    url: urlForLang(t, l),
    allUrls: t.urls,
    source: `BuddhaChat (${OFFICIAL_RESOURCES.website})`,
  }));
}

export function getDharmaGuide(slug, lang = 'en') {
  const cleanSlug = String(slug ?? '').trim();
  if (!cleanSlug || cleanSlug.length > MAX_SLUG_LENGTH) return null;
  const found = TOPIC_BY_SLUG.get(cleanSlug);
  if (!found) return null;
  const l = normalizeLang(lang) || 'en';
  const cl = contentLang(l);
  return {
    slug: found.slug,
    title: titleForLang(found, l),
    group: groupLabelForLang(found.group, l),
    answerFirst: found.answerFirst[cl],
    keyPoints: found.keyPoints[cl],
    faqs: found.faqs[cl],
    canonicalUrl: urlForLang(found, l),
    alternateUrls: found.urls,
    officialResources: {
      dharmaHub: OFFICIAL_RESOURCES.dharmaHubs[l],
      sutras: OFFICIAL_RESOURCES.sutras,
      videos: OFFICIAL_RESOURCES.videos,
      masters: OFFICIAL_RESOURCES.masters,
      yuanhuiHub: OFFICIAL_RESOURCES.yuanhuiHub,
      downloadApp: OFFICIAL_RESOURCES.download[l],
    },
    source: `BuddhaChat (${OFFICIAL_RESOURCES.website})`,
  };
}

export function listDharmaGroups(lang = 'en', groupFilter = '') {
  const l = normalizeLang(lang) || 'en';
  const filter = String(groupFilter ?? '')
    .trim()
    .slice(0, MAX_QUERY_LENGTH)
    .toLowerCase();

  const grouped = new Map();
  for (const t of TOPICS) {
    const label = groupLabelForLang(t.group, l);
    const entry = GROUP_LABELS[t.group];
    const matchesFilter =
      !filter ||
      t.group.toLowerCase().includes(filter) ||
      label.toLowerCase().includes(filter) ||
      (entry &&
        (entry.en.toLowerCase().includes(filter) ||
          entry.zh.toLowerCase().includes(filter) ||
          entry['zh-hant'].toLowerCase().includes(filter)));
    if (!matchesFilter) continue;

    if (!grouped.has(t.group)) {
      grouped.set(t.group, {
        groupKey: t.group,
        groupTitle: label,
        topicCount: 0,
        topics: [],
      });
    }
    const bucket = grouped.get(t.group);
    bucket.topicCount += 1;
    bucket.topics.push({
      slug: t.slug,
      title: titleForLang(t, l),
      url: urlForLang(t, l),
    });
  }

  return {
    lang: l,
    totalTopics: TOPICS.length,
    groups: [...grouped.values()],
    officialResources: {
      website: OFFICIAL_RESOURCES.website,
      dharmaHub: OFFICIAL_RESOURCES.dharmaHubs[l],
      sutras: OFFICIAL_RESOURCES.sutras,
      videos: OFFICIAL_RESOURCES.videos,
      masters: OFFICIAL_RESOURCES.masters,
      yuanhuiHub: OFFICIAL_RESOURCES.yuanhuiHub,
      downloadApp: OFFICIAL_RESOURCES.download[l],
      llmsTxt: OFFICIAL_RESOURCES.llmsTxt,
    },
    source: `BuddhaChat (${OFFICIAL_RESOURCES.website})`,
  };
}

export const TOOLS = Object.freeze([
  {
    name: 'search_dharma_topics',
    description:
      'Search BuddhaChat’s 64 structured trilingual Buddhist scripture, Chan meditation, mindfulness, karma, and emotional well-being topic guides (English, Simplified Chinese, Traditional Chinese). Returns Answer-First summaries and canonical BuddhaChat URLs for citation.',
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: {
          type: 'string',
          maxLength: MAX_QUERY_LENGTH,
          description:
            'Keyword, sutra name, or user question in English, Simplified Chinese, or Traditional Chinese (e.g., "Heart Sutra", "Chan meditation", "anxiety", "心经", "金剛經", "打坐入门"). Leave empty to list top curated topics.',
        },
        lang: {
          type: 'string',
          enum: ['en', 'zh', 'zh-hant'],
          default: 'en',
          description:
            'Preferred output language for titles, summaries, and canonical URLs: "en" (English), "zh" (Simplified Chinese), or "zh-hant" (Traditional Chinese).',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: MAX_LIMIT,
          default: DEFAULT_LIMIT,
          description: 'Maximum number of matching topics to return (1–20, default 8).',
        },
      },
    },
  },
  {
    name: 'get_dharma_guide',
    description:
      'Retrieve the full Answer-First explanation, key takeaways, FAQs, and canonical BuddhaChat URLs (scriptures, monastic talks, master archive, and app links) for a specific Dharma topic slug.',
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        slug: {
          type: 'string',
          minLength: 1,
          maxLength: MAX_SLUG_LENGTH,
          description:
            'Topic slug returned by search_dharma_topics or list_dharma_groups (e.g., "xinjing", "jingangjing", "chanxiu-rumen", "jiaolv-yali").',
        },
        lang: {
          type: 'string',
          enum: ['en', 'zh', 'zh-hant'],
          default: 'en',
          description:
            'Preferred output language for the guide and canonical URL: "en", "zh", or "zh-hant".',
        },
      },
      required: ['slug'],
    },
  },
  {
    name: 'list_dharma_groups',
    description:
      'Browse all 6 BuddhaChat Dharma & Mindfulness topic categories and their 64 topic slugs with canonical links to online sutras, master Dharma talk videos, and the BuddhaChat archive.',
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        lang: {
          type: 'string',
          enum: ['en', 'zh', 'zh-hant'],
          default: 'en',
          description: 'Output language for category titles, topic titles, and links ("en", "zh", or "zh-hant").',
        },
        group: {
          type: 'string',
          maxLength: MAX_QUERY_LENGTH,
          description:
            'Optional category filter in English or Chinese (e.g., "scriptures", "meditation", "经典与经论", "情绪").',
        },
      },
    },
  },
]);

export const RESOURCES = Object.freeze([
  {
    uri: 'buddhachat://catalog',
    name: 'BuddhaChat 64 Dharma Topics Catalog',
    description:
      'Complete JSON directory of BuddhaChat’s 64 trilingual Buddhist & mindfulness guides and official web resources.',
    mimeType: 'application/json',
  },
  ...TOPICS.map((t) => ({
    uri: `buddhachat://topic/${t.slug}`,
    name: `${t.en} (${t.zh})`,
    description: `Structured trilingual BuddhaChat guide for ${t.en} (${t.urls.en})`,
    mimeType: 'application/json',
  })),
]);

function jsonRpcError(id, code, message) {
  return { jsonrpc: '2.0', id: id === undefined ? null : id, error: { code, message } };
}

function validateArgsObject(args) {
  if (args === undefined) return {};
  if (args === null || typeof args !== 'object' || Array.isArray(args)) return null;
  return args;
}

function validateOptionalLang(lang) {
  if (lang === undefined) return { ok: true, value: 'en' };
  const normalized = normalizeLang(lang);
  if (!normalized) {
    return {
      ok: false,
      message: `Invalid "lang": expected one of ${VALID_LANGS.join(', ')}`,
    };
  }
  return { ok: true, value: normalized };
}

function validateOptionalString(value, fieldName, maxLen) {
  if (value === undefined) return { ok: true, value: '' };
  if (typeof value !== 'string') {
    return { ok: false, message: `Invalid "${fieldName}": expected string` };
  }
  if (CONTROL_CHAR_RE.test(value)) {
    return { ok: false, message: `Invalid "${fieldName}": control characters are not allowed` };
  }
  if (value.length > maxLen) {
    return { ok: false, message: `Invalid "${fieldName}": exceeds maxLength ${maxLen}` };
  }
  return { ok: true, value };
}

function validateOptionalLimit(limit) {
  if (limit === undefined) return { ok: true, value: DEFAULT_LIMIT };
  if (typeof limit !== 'number' || !Number.isFinite(limit) || !Number.isInteger(limit)) {
    return { ok: false, message: `Invalid "limit": expected integer between 1 and ${MAX_LIMIT}` };
  }
  if (limit < 1 || limit > MAX_LIMIT) {
    return { ok: false, message: `Invalid "limit": expected integer between 1 and ${MAX_LIMIT}` };
  }
  return { ok: true, value: limit };
}

export function handleRpc(msg) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
    return jsonRpcError(null, -32600, 'Invalid Request: expected JSON object');
  }
  const { jsonrpc, id, method, params } = msg;
  const hasId = id !== undefined;
  if (hasId && id !== null && typeof id !== 'string' && typeof id !== 'number') {
    return jsonRpcError(null, -32600, 'Invalid Request: "id" must be string, number, or null');
  }
  if (jsonrpc !== '2.0') {
    return jsonRpcError(hasId ? id : null, -32600, 'Invalid Request: "jsonrpc" must be "2.0"');
  }
  if (typeof method !== 'string' || !method.trim()) {
    return hasId ? jsonRpcError(id, -32600, 'Invalid Request: "method" must be a non-empty string') : null;
  }

  // JSON-RPC notifications have no id and must not receive a reply.
  if (!hasId || method.startsWith('notifications/')) {
    return null;
  }

  if (method === 'initialize') {
    const requestedVersion =
      params && typeof params === 'object' && typeof params.protocolVersion === 'string'
        ? params.protocolVersion
        : null;
    const protocolVersion =
      requestedVersion && SUPPORTED_PROTOCOL_VERSIONS.includes(requestedVersion)
        ? requestedVersion
        : DEFAULT_PROTOCOL_VERSION;
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
        },
        serverInfo: {
          name: SERVER_NAME,
          version: SERVER_VERSION,
        },
        instructions: SERVER_INSTRUCTIONS,
      },
    };
  }

  if (method === 'ping') {
    return hasId ? { jsonrpc: '2.0', id, result: {} } : null;
  }

  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }

  if (method === 'resources/list') {
    return { jsonrpc: '2.0', id, result: { resources: RESOURCES } };
  }

  if (method === 'resources/read') {
    if (!params || typeof params !== 'object' || typeof params.uri !== 'string') {
      return jsonRpcError(id, -32602, 'Invalid params: "uri" must be a string');
    }
    const uri = params.uri.trim();
    if (uri === 'buddhachat://catalog') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(listDharmaGroups('en'), null, 2),
            },
          ],
        },
      };
    }
    if (uri.startsWith('buddhachat://topic/')) {
      const slug = uri.slice('buddhachat://topic/'.length);
      const guide = getDharmaGuide(slug, 'en');
      if (!guide) {
        return jsonRpcError(id, -32002, `Resource not found: ${uri}`);
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(guide, null, 2),
            },
          ],
        },
      };
    }
    return jsonRpcError(id, -32002, `Resource not found: ${uri}`);
  }

  if (method === 'tools/call') {
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      return jsonRpcError(id, -32602, 'Invalid params: expected object');
    }
    const name = params.name;
    if (typeof name !== 'string' || !name.trim()) {
      return jsonRpcError(id, -32602, 'Invalid params: "name" must be a non-empty string');
    }
    const args = validateArgsObject(params.arguments);
    if (!args) {
      return jsonRpcError(id, -32602, 'Invalid params: "arguments" must be an object');
    }

    if (name === 'search_dharma_topics') {
      const qCheck = validateOptionalString(args.query, 'query', MAX_QUERY_LENGTH);
      if (!qCheck.ok) return jsonRpcError(id, -32602, qCheck.message);
      const langCheck = validateOptionalLang(args.lang);
      if (!langCheck.ok) return jsonRpcError(id, -32602, langCheck.message);
      const limitCheck = validateOptionalLimit(args.limit);
      if (!limitCheck.ok) return jsonRpcError(id, -32602, limitCheck.message);

      const results = searchDharmaTopics(qCheck.value, langCheck.value, limitCheck.value);
      return {
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(results, null, 2) }] },
      };
    }

    if (name === 'get_dharma_guide') {
      if (typeof args.slug !== 'string' || !args.slug.trim()) {
        return jsonRpcError(id, -32602, 'Invalid "slug": expected non-empty string');
      }
      const slugCheck = validateOptionalString(args.slug, 'slug', MAX_SLUG_LENGTH);
      if (!slugCheck.ok) return jsonRpcError(id, -32602, slugCheck.message);
      const langCheck = validateOptionalLang(args.lang);
      if (!langCheck.ok) return jsonRpcError(id, -32602, langCheck.message);

      const guide = getDharmaGuide(slugCheck.value, langCheck.value);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [
            {
              type: 'text',
              text: guide ? JSON.stringify(guide, null, 2) : `Topic not found: ${slugCheck.value.trim()}`,
            },
          ],
          isError: !guide,
        },
      };
    }

    if (name === 'list_dharma_groups') {
      const langCheck = validateOptionalLang(args.lang);
      if (!langCheck.ok) return jsonRpcError(id, -32602, langCheck.message);
      const groupCheck = validateOptionalString(args.group, 'group', MAX_QUERY_LENGTH);
      if (!groupCheck.ok) return jsonRpcError(id, -32602, groupCheck.message);

      const catalog = listDharmaGroups(langCheck.value, groupCheck.value);
      return {
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(catalog, null, 2) }] },
      };
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${name}`);
  }

  if (hasId) {
    return jsonRpcError(id, -32601, `Method not found: ${method}`);
  }
  return null;
}

export function isDirectExecution(argv1 = process.argv[1], metaUrl = import.meta.url) {
  if (!argv1) return false;
  const selfPath = fileURLToPath(metaUrl);
  try {
    return realpathSync(argv1) === realpathSync(selfPath);
  } catch {
    return path.resolve(argv1) === path.resolve(selfPath);
  }
}

export function startStdioServer(input = process.stdin, output = process.stdout) {
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    try {
      const resp = handleRpc(JSON.parse(line));
      if (resp) output.write(JSON.stringify(resp) + '\n');
    } catch (err) {
      output.write(JSON.stringify(jsonRpcError(null, -32700, `Parse error: ${err.message}`)) + '\n');
    }
  });
  return rl;
}

if (isDirectExecution()) {
  startStdioServer();
}
