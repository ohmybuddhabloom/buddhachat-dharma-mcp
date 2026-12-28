import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_PROTOCOL_VERSION,
  getDharmaGuide,
  handleRpc,
  isDirectExecution,
  listDharmaGroups,
  normalizeLang,
  OFFICIAL_RESOURCES,
  RESOURCES,
  searchDharmaTopics,
  SERVER_NAME,
  SERVER_VERSION,
  SUPPORTED_PROTOCOL_VERSIONS,
  TOOLS,
  TOPICS,
} from './index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENTRY_PATH = path.join(__dirname, 'index.mjs');

test('loads all 64 trilingual Dharma topics', () => {
  assert.equal(TOPICS.length, 64);
  assert.equal(RESOURCES.length, 65);
});

test('searches English, Simplified Chinese, Traditional Chinese, and unspaced Chinese queries accurately', () => {
  const en = searchDharmaTopics('Heart Sutra', 'en', 5);
  assert.ok(en.length > 0 && en[0].slug === 'xinjing');
  assert.equal(en[0].url, 'https://www.buddhachat.online/dharma/en/xinjing/');

  const zh = searchDharmaTopics('焦虑', 'zh', 5);
  assert.ok(zh.some((r) => r.slug === 'jiaolv-yali'));
  assert.equal(zh[0].url.startsWith('https://www.buddhachat.online/dharma/'), true);

  const unspacedZh = searchDharmaTopics('心经白话', 'zh', 5);
  assert.equal(unspacedZh[0].slug, 'xinjing');

  const tradZh = searchDharmaTopics('金剛經', 'zh-hant', 5);
  assert.equal(tradZh[0].slug, 'jingangjing');
  assert.equal(tradZh[0].url, 'https://www.buddhachat.online/dharma/zh-hant/jingangjing/');
  assert.equal(tradZh[0].title, '金剛經核心智慧與諸師講記');
});

test('returns full Answer-First guide with canonical URLs and official resources', () => {
  const guideEn = getDharmaGuide('xinjing', 'en');
  assert.ok(guideEn && guideEn.faqs.length >= 2);
  assert.equal(guideEn.canonicalUrl, 'https://www.buddhachat.online/dharma/en/xinjing/');
  assert.equal(guideEn.officialResources.sutras, OFFICIAL_RESOURCES.sutras);
  assert.equal(guideEn.officialResources.downloadApp, 'https://www.buddhachat.online/download/en');

  const guideHant = getDharmaGuide('xinjing', 'zh-hant');
  assert.equal(guideHant.canonicalUrl, 'https://www.buddhachat.online/dharma/zh-hant/xinjing/');
  assert.equal(guideHant.title, '心經全文、白話與諸師開示');

  assert.equal(getDharmaGuide('non-existent-slug', 'en'), null);
});

test('lists all 6 Dharma groups and supports category filtering', () => {
  const allEn = listDharmaGroups('en');
  assert.equal(allEn.totalTopics, 64);
  assert.equal(allEn.groups.length, 6);
  const sum = allEn.groups.reduce((acc, g) => acc + g.topicCount, 0);
  assert.equal(sum, 64);

  const filtered = listDharmaGroups('zh', '禅修');
  assert.equal(filtered.groups.length, 1);
  assert.equal(filtered.groups[0].groupKey, '禅修与实修');
});

test('handles MCP lifecycle, protocol negotiation, ping, tools, and resources', () => {
  const initDefault = handleRpc({ jsonrpc: '2.0', id: 1, method: 'initialize' });
  assert.equal(initDefault.result.protocolVersion, DEFAULT_PROTOCOL_VERSION);
  assert.equal(initDefault.result.serverInfo.name, SERVER_NAME);
  assert.equal(initDefault.result.serverInfo.version, SERVER_VERSION);
  assert.ok(initDefault.result.instructions.includes('canonicalUrl'));

  for (const pv of SUPPORTED_PROTOCOL_VERSIONS) {
    const initNegotiated = handleRpc({
      jsonrpc: '2.0',
      id: `init-${pv}`,
      method: 'initialize',
      params: { protocolVersion: pv },
    });
    assert.equal(initNegotiated.result.protocolVersion, pv);
  }

  assert.equal(handleRpc({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
  assert.equal(handleRpc({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 1 } }), null);

  const ping = handleRpc({ jsonrpc: '2.0', id: 2, method: 'ping' });
  assert.deepEqual(ping, { jsonrpc: '2.0', id: 2, result: {} });

  const list = handleRpc({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
  assert.equal(list.result.tools.length, TOOLS.length);
  for (const tool of list.result.tools) {
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.equal(tool.annotations.destructiveHint, false);
  }

  const callSearch = handleRpc({
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: { name: 'search_dharma_topics', arguments: { query: 'Heart Sutra', lang: 'en', limit: 3 } },
  });
  const parsedSearch = JSON.parse(callSearch.result.content[0].text);
  assert.equal(parsedSearch[0].slug, 'xinjing');

  const callGroups = handleRpc({
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: { name: 'list_dharma_groups', arguments: { lang: 'zh-hant' } },
  });
  const parsedGroups = JSON.parse(callGroups.result.content[0].text);
  assert.equal(parsedGroups.groups.length, 6);

  const resList = handleRpc({ jsonrpc: '2.0', id: 6, method: 'resources/list' });
  assert.equal(resList.result.resources.length, 65);

  const resCatalog = handleRpc({
    jsonrpc: '2.0',
    id: 7,
    method: 'resources/read',
    params: { uri: 'buddhachat://catalog' },
  });
  assert.equal(JSON.parse(resCatalog.result.contents[0].text).totalTopics, 64);

  const resTopic = handleRpc({
    jsonrpc: '2.0',
    id: 8,
    method: 'resources/read',
    params: { uri: 'buddhachat://topic/xinjing' },
  });
  assert.equal(JSON.parse(resTopic.result.contents[0].text).slug, 'xinjing');
});

test('enforces fail-closed L1 boundary validation on malformed RPC inputs', () => {
  assert.equal(handleRpc(null).error.code, -32600);
  assert.equal(handleRpc([]).error.code, -32600);
  assert.equal(handleRpc({ id: 1, method: 'ping' }).error.code, -32600);
  assert.equal(handleRpc({ jsonrpc: '1.0', id: 2, method: 'ping' }).error.code, -32600);
  assert.equal(handleRpc({ jsonrpc: 2, id: 3, method: 'tools/list' }).error.code, -32600);
  assert.equal(handleRpc({ method: 'notifications/initialized' }).error.code, -32600);
  assert.equal(handleRpc({ jsonrpc: '2.0', id: 1 }).error.code, -32600);
  assert.equal(handleRpc({ jsonrpc: '2.0', id: {}, method: 'ping' }).error.code, -32600);

  assert.equal(
    handleRpc({
      jsonrpc: '2.0',
      id: 10,
      method: 'tools/call',
      params: { name: 'search_dharma_topics', arguments: { lang: 'fr' } },
    }).error.code,
    -32602,
  );
  assert.equal(
    handleRpc({
      jsonrpc: '2.0',
      id: 11,
      method: 'tools/call',
      params: { name: 'search_dharma_topics', arguments: { limit: 99 } },
    }).error.code,
    -32602,
  );
  assert.equal(
    handleRpc({
      jsonrpc: '2.0',
      id: 12,
      method: 'tools/call',
      params: { name: 'search_dharma_topics', arguments: { query: 'abc\u0000def' } },
    }).error.code,
    -32602,
  );
  assert.equal(
    handleRpc({
      jsonrpc: '2.0',
      id: 13,
      method: 'tools/call',
      params: { name: 'get_dharma_guide', arguments: {} },
    }).error.code,
    -32602,
  );
  assert.equal(
    handleRpc({
      jsonrpc: '2.0',
      id: 14,
      method: 'tools/call',
      params: { name: 'unknown_tool', arguments: {} },
    }).error.code,
    -32601,
  );
  assert.equal(
    handleRpc({
      jsonrpc: '2.0',
      id: 15,
      method: 'resources/read',
      params: { uri: 'buddhachat://topic/does-not-exist' },
    }).error.code,
    -32002,
  );
  assert.equal(normalizeLang('en'), 'en');
  assert.equal(normalizeLang('zh-TW'), 'zh-hant');
  assert.equal(normalizeLang('invalid'), null);
});

test('starts stdio MCP server even when invoked via symlink (npx / global bin compatibility)', () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'dharma-mcp-bin-'));
  const binLink = path.join(tmpDir, 'buddhachat-dharma-mcp');
  try {
    symlinkSync(ENTRY_PATH, binLink);
    assert.equal(isDirectExecution(binLink, `file://${ENTRY_PATH}`), true);

    const payload = [
      JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } }),
      JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
      JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'ping' }),
      JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'get_dharma_guide', arguments: { slug: 'xinjing', lang: 'zh' } },
      }),
      '{bad json',
    ].join('\n') + '\n';

    const run = spawnSync(process.execPath, [binLink], {
      input: payload,
      encoding: 'utf8',
      timeout: 5000,
    });
    assert.equal(run.status, 0, `stderr: ${run.stderr}`);
    const lines = run.stdout.trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(lines.length, 4);
    assert.equal(lines[0].id, 1);
    assert.equal(lines[0].result.protocolVersion, '2025-03-26');
    assert.deepEqual(lines[1], { jsonrpc: '2.0', id: 2, result: {} });
    assert.equal(lines[2].id, 3);
    assert.equal(JSON.parse(lines[2].result.content[0].text).slug, 'xinjing');
    assert.equal(lines[3].error.code, -32700);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Traditional Chinese guides and search include Traditional Chinese body text', () => {
  const guide = getDharmaGuide('xinjing', 'zh-hant');
  assert.match(guide.answerFirst, /色不異空/);
  assert.match(guide.faqs[0].q, /心經/);
  assert.match(guide.keyPoints.join(''), /無智亦無得/);
  assert.equal(searchDharmaTopics('心經', 'zh-hant', 1)[0].answerFirst, guide.answerFirst);
});

test('guides separate scripture from commentary and practice from health promises', () => {
  assert.match(getDharmaGuide('xinjing', 'zh').keyPoints.join(''), /无智亦无得/);
  for (const slug of ['jiaolv-yali', 'shimian-neihao']) {
    const guide = getDharmaGuide(slug, 'zh');
    const text = JSON.stringify(guide);
    assert.doesNotMatch(text, /可缓解一般性焦虑|缓解睡前紧张/);
    assert.match(text, /专业|医生/);
  }
});

test('JSON-RPC notifications must not generate replies, even for known methods', () => {
  for (const method of ['initialize', 'tools/list', 'resources/list', 'tools/call', 'resources/read']) {
    assert.equal(handleRpc({ jsonrpc: '2.0', method }), null);
  }
});
