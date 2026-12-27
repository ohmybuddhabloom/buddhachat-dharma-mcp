import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_PROTOCOL_VERSION,
  getDharmaGuide,
  handleRpc,
  MAX_LIMIT,
  MAX_QUERY_LENGTH,
  MAX_SLUG_LENGTH,
  normalizeLang,
  SUPPORTED_PROTOCOL_VERSIONS,
  TOPICS,
  VALID_LANGS,
} from '../index.mjs';

/**
 * Bounded Exhaustive Formal Model Checking for MCP JSON-RPC 2.0 Request Dispatcher
 *
 * Formal Scope:
 * 1. Request Envelope & Method Space:
 *    - 4 non-object envelopes (null, array, primitive string, number)
 *    - 3 invalid id shapes × 2 methods (6 states)
 *    - 4 invalid jsonrpc versions (undefined, '1.0', '', 2) × 3 methods (12 states)
 *    - 8 method classes × 3 id presence modes (number id, string id, omitted id) (24 states)
 * 2. Initialize Protocol Negotiation:
 *    - Exhaustive over all SUPPORTED_PROTOCOL_VERSIONS + unsupported/non-string versions (7 states)
 * 3. tools/call Parameter Matrix (Cartesian Product):
 *    - search_dharma_topics: query class (5) × lang class (6) × limit class (8) = 240 states
 *    - get_dharma_guide: slug class (6) × lang class (6) = 36 states
 *    - list_dharma_groups: group class (4) × lang class (6) = 24 states
 * 4. Complete Domain Bijection:
 *    - Exhaustive over all 64 topics × 3 canonical langs = 192 guide states
 *    - Exhaustive over all 65 valid MCP resources (1 catalog + 64 topics) + 2 invalid URIs = 67 resource read states
 */

function expectedToolCallStatus(toolName, args) {
  const validLang = (v) => v === undefined || normalizeLang(v) !== null;
  const validOptStr = (v, maxLen) =>
    v === undefined ||
    (typeof v === 'string' && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v) && v.length <= maxLen);

  if (toolName === 'search_dharma_topics') {
    const okQ = validOptStr(args.query, MAX_QUERY_LENGTH);
    const okL = validLang(args.lang);
    const okLim =
      args.limit === undefined ||
      (typeof args.limit === 'number' &&
        Number.isFinite(args.limit) &&
        Number.isInteger(args.limit) &&
        args.limit >= 1 &&
        args.limit <= MAX_LIMIT);
    return okQ && okL && okLim ? 'OK' : 'INVALID_PARAMS';
  }
  if (toolName === 'get_dharma_guide') {
    const okSlug =
      typeof args.slug === 'string' &&
      args.slug.trim().length > 0 &&
      validOptStr(args.slug, MAX_SLUG_LENGTH);
    const okL = validLang(args.lang);
    if (!okSlug || !okL) return 'INVALID_PARAMS';
    return TOPICS.some((t) => t.slug === args.slug.trim()) ? 'OK_FOUND' : 'OK_NOT_FOUND';
  }
  if (toolName === 'list_dharma_groups') {
    const okL = validLang(args.lang);
    const okG = validOptStr(args.group, MAX_QUERY_LENGTH);
    return okL && okG ? 'OK' : 'INVALID_PARAMS';
  }
  return 'UNKNOWN_TOOL';
}

test('F1: bounded exhaustive model check of JSON-RPC envelope & method transition table', () => {
  let checkedStates = 0;

  for (const bad of [null, [], 'raw', 42]) {
    const r = handleRpc(bad);
    assert.equal(r.error.code, -32600);
    checkedStates += 1;
  }

  for (const badId of [{}, [], true]) {
    for (const method of ['ping', 'tools/list']) {
      const r = handleRpc({ jsonrpc: '2.0', id: badId, method });
      assert.equal(r.error.code, -32600);
      checkedStates += 1;
    }
  }

  for (const badVersion of [undefined, '1.0', '', 2]) {
    for (const method of ['initialize', 'ping', 'notifications/initialized']) {
      const msg = badVersion === undefined ? { id: 1, method } : { jsonrpc: badVersion, id: 1, method };
      const r = handleRpc(msg);
      assert.equal(r.error.code, -32600);
      assert.equal(r.id, 1);
      checkedStates += 1;
    }
  }

  const methodSpecs = [
    { method: 'initialize', expectWithId: 'RESULT', expectNoId: 'RESULT' },
    { method: 'ping', expectWithId: 'RESULT', expectNoId: 'NULL' },
    { method: 'tools/list', expectWithId: 'RESULT', expectNoId: 'RESULT' },
    { method: 'resources/list', expectWithId: 'RESULT', expectNoId: 'RESULT' },
    { method: 'notifications/initialized', expectWithId: 'NULL', expectNoId: 'NULL' },
    { method: 'notifications/cancelled', expectWithId: 'NULL', expectNoId: 'NULL' },
    { method: 'unknown/op', expectWithId: 'METHOD_NOT_FOUND', expectNoId: 'NULL' },
    { method: '', expectWithId: 'INVALID_REQUEST', expectNoId: 'NULL' },
  ];

  for (const spec of methodSpecs) {
    for (const idMode of [1, 'id-str', undefined]) {
      const msg = idMode === undefined ? { jsonrpc: '2.0', method: spec.method } : { jsonrpc: '2.0', id: idMode, method: spec.method };
      const resp = handleRpc(msg);
      const expected = idMode === undefined ? spec.expectNoId : spec.expectWithId;
      if (expected === 'NULL') assert.equal(resp, null);
      else if (expected === 'RESULT') assert.ok(resp && 'result' in resp);
      else if (expected === 'METHOD_NOT_FOUND') assert.equal(resp.error.code, -32601);
      else if (expected === 'INVALID_REQUEST') assert.equal(resp.error.code, -32600);
      checkedStates += 1;
    }
  }

  for (const pv of [...SUPPORTED_PROTOCOL_VERSIONS, '2020-01-01', '', 123, undefined]) {
    const resp = handleRpc({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: pv === undefined ? undefined : { protocolVersion: pv },
    });
    const expected = SUPPORTED_PROTOCOL_VERSIONS.includes(pv) ? pv : DEFAULT_PROTOCOL_VERSION;
    assert.equal(resp.result.protocolVersion, expected);
    checkedStates += 1;
  }

  assert.equal(checkedStates, 53);
});

test('F2: bounded exhaustive Cartesian verification of tools/call parameter state space (300 states)', () => {
  let checkedStates = 0;

  const queries = [undefined, '', 'Heart Sutra', 'x'.repeat(MAX_QUERY_LENGTH + 1), 'bad\u0007ctrl'];
  const langs = [undefined, 'en', 'zh', 'zh-hant', 'zh-TW', 'fr'];
  const limits = [undefined, 1, 8, 20, 0, 21, 1.5, '8'];

  for (const query of queries) {
    for (const lang of langs) {
      for (const limit of limits) {
        const args = {};
        if (query !== undefined) args.query = query;
        if (lang !== undefined) args.lang = lang;
        if (limit !== undefined) args.limit = limit;

        const expected = expectedToolCallStatus('search_dharma_topics', args);
        const actual = handleRpc({
          jsonrpc: '2.0',
          id: checkedStates,
          method: 'tools/call',
          params: { name: 'search_dharma_topics', arguments: args },
        });

        if (expected === 'OK') {
          assert.ok('result' in actual, `expected OK for ${JSON.stringify(args)}`);
          const parsed = JSON.parse(actual.result.content[0].text);
          assert.ok(Array.isArray(parsed));
        } else {
          assert.equal(actual.error?.code, -32602, `expected -32602 for ${JSON.stringify(args)}`);
        }
        checkedStates += 1;
      }
    }
  }

  const slugs = [undefined, '', 'xinjing', 'not-a-topic', 'a'.repeat(MAX_SLUG_LENGTH + 1), 'x\u0000y'];
  for (const slug of slugs) {
    for (const lang of langs) {
      const args = {};
      if (slug !== undefined) args.slug = slug;
      if (lang !== undefined) args.lang = lang;
      const expected = expectedToolCallStatus('get_dharma_guide', args);
      const actual = handleRpc({
        jsonrpc: '2.0',
        id: checkedStates,
        method: 'tools/call',
        params: { name: 'get_dharma_guide', arguments: args },
      });

      if (expected === 'INVALID_PARAMS') assert.equal(actual.error?.code, -32602);
      else if (expected === 'OK_FOUND') assert.equal(actual.result.isError, false);
      else if (expected === 'OK_NOT_FOUND') assert.equal(actual.result.isError, true);
      checkedStates += 1;
    }
  }

  const groups = [undefined, '', 'scriptures', 'a'.repeat(MAX_QUERY_LENGTH + 1)];
  for (const group of groups) {
    for (const lang of langs) {
      const args = {};
      if (group !== undefined) args.group = group;
      if (lang !== undefined) args.lang = lang;
      const expected = expectedToolCallStatus('list_dharma_groups', args);
      const actual = handleRpc({
        jsonrpc: '2.0',
        id: checkedStates,
        method: 'tools/call',
        params: { name: 'list_dharma_groups', arguments: args },
      });

      if (expected === 'INVALID_PARAMS') assert.equal(actual.error?.code, -32602);
      else assert.ok('result' in actual);
      checkedStates += 1;
    }
  }

  assert.equal(checkedStates, 300);
});

test('F3: exhaustive domain bijection over all 64 topics × 3 languages and 65 valid MCP resources + 2 invalid URIs (259 states)', () => {
  let checkedStates = 0;

  for (const topic of TOPICS) {
    for (const lang of VALID_LANGS) {
      const guide = getDharmaGuide(topic.slug, lang);
      assert.ok(guide !== null);
      assert.equal(guide.slug, topic.slug);
      assert.equal(
        guide.canonicalUrl,
        lang === 'en' ? topic.urls.en : lang === 'zh' ? topic.urls.zh : topic.urls.zhTw,
      );
      checkedStates += 1;
    }
  }

  const catalogRes = handleRpc({
    jsonrpc: '2.0',
    id: 'cat',
    method: 'resources/read',
    params: { uri: 'buddhachat://catalog' },
  });
  assert.equal(JSON.parse(catalogRes.result.contents[0].text).totalTopics, 64);
  checkedStates += 1;

  for (const topic of TOPICS) {
    const res = handleRpc({
      jsonrpc: '2.0',
      id: topic.slug,
      method: 'resources/read',
      params: { uri: `buddhachat://topic/${topic.slug}` },
    });
    assert.equal(JSON.parse(res.result.contents[0].text).slug, topic.slug);
    checkedStates += 1;
  }

  for (const badUri of ['buddhachat://topic/missing', 'http://evil.example/']) {
    const res = handleRpc({
      jsonrpc: '2.0',
      id: badUri,
      method: 'resources/read',
      params: { uri: badUri },
    });
    assert.equal(res.error.code, -32002);
    checkedStates += 1;
  }

  assert.equal(checkedStates, 259);
});
