import assert from 'node:assert/strict';
import test from 'node:test';
import { getDharmaGuide, handleRpc, searchDharmaTopics, TOPICS } from './index.mjs';

test('loads all 64 trilingual Dharma topics', () => {
  assert.equal(TOPICS.length, 64);
});

test('searches English and Chinese topics accurately', () => {
  const en = searchDharmaTopics('Heart Sutra', 'en', 5);
  assert.ok(en.some((r) => r.slug === 'xinjing'));
  const zh = searchDharmaTopics('焦虑', 'zh', 5);
  assert.ok(zh.some((r) => r.slug === 'jiaolv-yali'));
});

test('returns full Answer-First guide and handles MCP JSON-RPC calls', () => {
  const guide = getDharmaGuide('xinjing', 'en');
  assert.ok(guide && guide.faqs.length >= 2);
  const init = handleRpc({ jsonrpc: '2.0', id: 1, method: 'initialize' });
  assert.equal(init.result.serverInfo.name, 'buddhachat-dharma-mcp');
  const list = handleRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal(list.result.tools.length, 2);
});
