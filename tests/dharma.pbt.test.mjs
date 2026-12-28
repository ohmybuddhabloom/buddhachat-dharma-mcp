import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { getDharmaGuide, handleRpc, searchDharmaTopics, TOPICS } from '../index.mjs';

const { assertProperty } = await import(pathToFileURL(process.env.CENTRAL_GATE_PBT_REPORTER).href);
const file = 'tests/dharma.pbt.test.mjs';
const options = { numRuns: 160 };
const languages = ['zh', 'zh-hant', 'en'];
const locale = { zh: 'zh', 'zh-hant': 'zhTw', en: 'en' };
const prefix = { zh: '', 'zh-hant': 'zh-hant/', en: 'en/' };
const slugs = TOPICS.map(t => t.slug);
const base = 'https://www.buddhachat.online/dharma/';

test('规则 R01：搜索与目录返回同一官方专题链接', t => {
  assertProperty({ file, title: t.name, rule: 'R01' }, fc =>
    fc.property(fc.constantFrom(...slugs), fc.constantFrom(...languages), fc.integer({ min: 1, max: 20 }),
      (slug, lang, limit) => {
        const matches = searchDharmaTopics(slug, lang, limit);
        assert.ok(matches.length > 0 && matches.length <= limit);
        const catalog = handleRpc({ jsonrpc: '2.0', id: 1, method: 'tools/call',
          params: { name: 'list_dharma_groups', arguments: { lang } } });
        const items = JSON.parse(catalog.result.content[0].text).groups.flatMap(group => group.topics);
        assert.equal(items.length, 64);
        assert.equal(matches[0].slug, slug);
        for (const item of matches) {
          const expected = base + prefix[lang] + item.slug + '/';
          assert.equal(item.url, expected);
          assert.equal(items.find(row => row.slug === item.slug).url, expected);
          assert.equal(getDharmaGuide(item.slug, lang).canonicalUrl, expected);
        }
      }), options);
});

test('规则 R02：三语标题摘要要点和问答匹配请求语言', t => {
  assertProperty({ file, title: t.name, rule: 'R02' }, fc =>
    fc.property(fc.constantFrom(...TOPICS), fc.constantFrom(...languages), (topic, lang) => {
      const guide = getDharmaGuide(topic.slug, lang);
      const key = locale[lang];
      assert.equal(guide.title, topic[key]);
      assert.equal(guide.answerFirst, topic.answerFirst[key]);
      assert.deepEqual(guide.keyPoints, topic.keyPoints[key]);
      assert.deepEqual(guide.faqs, topic.faqs[key]);
      assert.ok(guide.keyPoints.length && guide.faqs.length);
      for (const text of [guide.title, guide.answerFirst, ...guide.keyPoints, ...guide.faqs.flatMap(f => [f.q, f.a])]) {
        assert.match(text, lang === 'en' ? /[a-zA-Z]/ : /\p{Script=Han}/u);
        if (lang === 'zh-hant') assert.doesNotMatch(text, /[经应观学见觉众禅识为无]/);
      }
      assert.equal(searchDharmaTopics(topic.slug, lang, 1)[0].answerFirst, guide.answerFirst);
    }), options);
});

test('规则 R03：只开放只读工具且调用不能修改主题数据', t => {
  const before = JSON.stringify(TOPICS);
  const names = ['get_dharma_guide', 'list_dharma_groups', 'search_dharma_topics'];
  assertProperty({ file, title: t.name, rule: 'R03' }, fc =>
    fc.property(fc.constantFrom(...slugs), fc.constantFrom(...languages), fc.string(), (slug, lang, suffix) => {
      const { tools } = handleRpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' }).result;
      assert.deepEqual(tools.map(tool => tool.name).sort(), names);
      for (const tool of tools) {
        assert.deepEqual(tool.annotations, { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false });
        const args = { get_dharma_guide: { slug, lang }, list_dharma_groups: { lang }, search_dharma_topics: { query: slug, lang } };
        const request = { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: tool.name, arguments: args[tool.name] } };
        const first = handleRpc(request);
        assert.ok(first.result && !first.result.isError);
        assert.deepEqual(handleRpc(request), first);
      }
      const write = handleRpc({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'write_' + suffix, arguments: { slug } } });
      assert.equal(write.error.code, -32601);
      assert.equal(JSON.stringify(TOPICS), before);
    }), options);
});

// CBETA T0251, T0235, T2008, T0366. English descriptions are paraphrases.
const excerpts = [
  ['xinjing', '色不异空，空不异色', '色不異空，空不異色'],
  ['xinjing', '无苦集灭道，无智亦无得', '無苦集滅道，無智亦無得'],
  ['jingangjing', '应无所住而生其心', '應無所住而生其心'],
  ['liuzutanjing', '何期自性，本自清净', '何期自性，本自清淨'],
  ['amituojing', '执持名号', '執持名號'],
];
test('规则 R04：经文节选与底本一致且未知专题不生成答案', t => {
  assertProperty({ file, title: t.name, rule: 'R04' }, fc =>
    fc.property(fc.constantFrom(...excerpts), fc.constantFrom('zh', 'zh-hant'), fc.nat(),
      ([slug, hans, hant], lang, n) => {
        const reply = handleRpc({ jsonrpc: '2.0', id: n, method: 'tools/call',
          params: { name: 'get_dharma_guide', arguments: { slug, lang } } });
        const guide = JSON.parse(reply.result.content[0].text);
        const text = [guide.answerFirst, ...guide.keyPoints].join('\n');
        assert.ok(text.includes('“' + (lang === 'zh' ? hans : hant) + '”'));
        assert.doesNotMatch(text, /无苦无慧|無苦無慧|观照五蕴皆空|觀照五蘊皆空/);
        const unknown = 'unlisted-' + n;
        assert.equal(getDharmaGuide(unknown, lang), null);
        const miss = handleRpc({ jsonrpc: '2.0', id: n, method: 'tools/call',
          params: { name: 'get_dharma_guide', arguments: { slug: unknown, lang } } });
        assert.equal(miss.result.isError, true);
        assert.equal(miss.result.content[0].text, 'Topic not found: ' + unknown);
      }), options);
});
