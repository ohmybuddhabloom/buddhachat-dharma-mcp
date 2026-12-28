import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_LIMIT,
  getDharmaGuide,
  handleRpc,
  listDharmaGroups,
  MAX_LIMIT,
  searchDharmaTopics,
  TOPICS,
  VALID_LANGS,
} from '../index.mjs';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CHAR_POOL = [
  ...'abcdefghijklmnopqrstuvwxyz0123456789 -_/?!.,;:',
  ...'心经金刚经禅修打坐焦虑失眠因果佛学无我空性慈悲念佛',
  ...'金剛經禪修焦慮執著覺照入門白話釋源慧',
];

function randomString(rng, minLen, maxLen) {
  const len = minLen + Math.floor(rng() * (maxLen - minLen + 1));
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += CHAR_POOL[Math.floor(rng() * CHAR_POOL.length)];
  }
  return out;
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

test('P1: searchDharmaTopics never throws, obeys limit bounds, deduplicates slugs, and returns canonical URLs (400 random trials)', () => {
  const rng = mulberry32(20261228);
  const limitPool = [-10, -1, 0, 1, 2, 5, 8, 15, 20, 21, 999, NaN, Infinity, undefined, '7', 'bad'];
  const langPool = [...VALID_LANGS, 'zh-CN', 'zh-TW', '', undefined, 'invalid'];

  for (let i = 0; i < 400; i += 1) {
    const query = rng() < 0.15 ? '' : randomString(rng, 1, 48);
    const lang = pick(rng, langPool);
    const limit = pick(rng, limitPool);
    const res = searchDharmaTopics(query, lang, limit);

    assert.ok(Array.isArray(res));
    const expectedMax =
      typeof limit === 'number' && Number.isFinite(limit) && Math.trunc(limit) > 0
        ? Math.min(Math.max(Math.trunc(limit), 1), MAX_LIMIT)
        : typeof limit === 'string' && Number.isFinite(Number(limit)) && Math.trunc(Number(limit)) > 0
          ? Math.min(Math.max(Math.trunc(Number(limit)), 1), MAX_LIMIT)
          : DEFAULT_LIMIT;
    assert.ok(res.length <= expectedMax, `trial ${i}: length ${res.length} > ${expectedMax}`);

    const seen = new Set();
    for (const item of res) {
      assert.equal(seen.has(item.slug), false, `duplicate slug ${item.slug}`);
      seen.add(item.slug);
      assert.equal(typeof item.title, 'string');
      assert.ok(item.title.length > 0);
      assert.equal(typeof item.answerFirst, 'string');
      assert.ok(item.answerFirst.length > 0);
      assert.ok(item.url.startsWith('https://www.buddhachat.online/dharma/'));
      assert.ok(item.allUrls.en.startsWith('https://www.buddhachat.online/dharma/en/'));
      assert.ok(item.allUrls.zh.startsWith('https://www.buddhachat.online/dharma/'));
      assert.ok(item.allUrls.zhTw.startsWith('https://www.buddhachat.online/dharma/zh-hant/'));
    }
  }
});

test('P2: searchDharmaTopics and listDharmaGroups are deterministic and idempotent (200 random trials)', () => {
  const rng = mulberry32(90012026);
  for (let i = 0; i < 200; i += 1) {
    const query = randomString(rng, 0, 24);
    const lang = pick(rng, VALID_LANGS);
    const limit = 1 + Math.floor(rng() * MAX_LIMIT);
    const r1 = searchDharmaTopics(query, lang, limit);
    const r2 = searchDharmaTopics(query, lang, limit);
    assert.deepEqual(r1, r2);

    const g1 = listDharmaGroups(lang, query.slice(0, 6));
    const g2 = listDharmaGroups(lang, query.slice(0, 6));
    assert.deepEqual(g1, g2);
  }
});

test('P3: getDharmaGuide succeeds for every valid slug×lang and fails cleanly for unknown random slugs (300 trials)', () => {
  const rng = mulberry32(31415926);
  for (let i = 0; i < 150; i += 1) {
    const topic = pick(rng, TOPICS);
    const lang = pick(rng, VALID_LANGS);
    const guide = getDharmaGuide(topic.slug, lang);
    assert.ok(guide !== null);
    assert.equal(guide.slug, topic.slug);
    assert.ok(guide.keyPoints.length > 0);
    assert.ok(guide.faqs.length > 0);
    const expectedUrl = lang === 'en' ? topic.urls.en : lang === 'zh' ? topic.urls.zh : topic.urls.zhTw;
    assert.equal(guide.canonicalUrl, expectedUrl);
  }

  for (let i = 0; i < 150; i += 1) {
    const fakeSlug = `unknown-${randomString(rng, 4, 16).replace(/\s+/g, '-')}`;
    assert.equal(getDharmaGuide(fakeSlug, pick(rng, VALID_LANGS)), null);
    const rpcResp = handleRpc({
      jsonrpc: '2.0',
      id: i,
      method: 'tools/call',
      params: { name: 'get_dharma_guide', arguments: { slug: fakeSlug, lang: 'en' } },
    });
    assert.equal(rpcResp.result.isError, true);
  }
});

test('P4: handleRpc never throws on fuzzed JSON-RPC inputs and preserves JSON-RPC 2.0 response envelope (400 random trials)', () => {
  const rng = mulberry32(42424242);
  const methods = [
    'initialize',
    'ping',
    'tools/list',
    'tools/call',
    'resources/list',
    'resources/read',
    'notifications/initialized',
    'notifications/progress',
    'unknown/method',
    '',
    123,
    null,
  ];
  const toolNames = ['search_dharma_topics', 'get_dharma_guide', 'list_dharma_groups', 'nonexistent', 42, null];

  const versions = ['2.0', '2.0', '2.0', '2.0', '1.0', '', undefined, 2];

  for (let i = 0; i < 400; i += 1) {
    const method = pick(rng, methods);
    const id = pick(rng, [i, `req-${i}`, null, undefined]);
    const toolName = pick(rng, toolNames);
    const version = pick(rng, versions);
    const msg =
      rng() < 0.1
        ? pick(rng, [null, 'str', 42, []])
        : {
            ...(version !== undefined ? { jsonrpc: version } : {}),
            ...(id !== undefined ? { id } : {}),
            method,
            params:
              method === 'tools/call'
                ? {
                    name: toolName,
                    arguments: pick(rng, [
                      undefined,
                      null,
                      [],
                      { query: randomString(rng, 0, 20), lang: pick(rng, [...VALID_LANGS, 'xx']), limit: pick(rng, [1, 8, 25, 'a']) },
                      { slug: pick(rng, ['xinjing', 'missing', '', 123]), lang: pick(rng, [...VALID_LANGS, 'zz']) },
                    ]),
                  }
                : method === 'resources/read'
                  ? { uri: pick(rng, ['buddhachat://catalog', 'buddhachat://topic/xinjing', 'buddhachat://topic/none', 123]) }
                  : { protocolVersion: pick(rng, ['2024-11-05', '2025-03-26', '2099-01-01', 99]) },
          };

    const resp = handleRpc(msg);
    if (msg && typeof msg === 'object' && !Array.isArray(msg) && msg.jsonrpc !== '2.0') {
      assert.equal(resp?.error?.code, -32600);
    } else if (typeof method === 'string' && method.startsWith('notifications/') && msg && typeof msg === 'object' && !Array.isArray(msg)) {
      assert.equal(resp, null);
    } else if (resp !== null) {
      assert.equal(resp.jsonrpc, '2.0');
      assert.ok('result' in resp || 'error' in resp);
      assert.equal('result' in resp && 'error' in resp, false);
    }
  }
});

test('P5: TOPICS dataset remains immutable across randomized query and guide calls', () => {
  const snapshot = JSON.stringify(TOPICS);
  const rng = mulberry32(7777777);
  for (let i = 0; i < 100; i += 1) {
    searchDharmaTopics(randomString(rng, 0, 15), pick(rng, VALID_LANGS), 1 + Math.floor(rng() * 20));
    getDharmaGuide(pick(rng, TOPICS).slug, pick(rng, VALID_LANGS));
    listDharmaGroups(pick(rng, VALID_LANGS), randomString(rng, 0, 5));
  }
  assert.equal(JSON.stringify(TOPICS), snapshot);
});
