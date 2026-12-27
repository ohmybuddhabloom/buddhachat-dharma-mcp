import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { getDharmaGuide, searchDharmaTopics, TOOLS, TOPICS } from '../index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function sanitizeChannelCode(code) {
  const cleaned = String(code ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || null;
}

test('I1: all 64 topics have unique slugs, complete trilingual fields, and strict canonical URL patterns', () => {
  assert.equal(TOPICS.length, 64);
  const slugs = new Set();
  for (const t of TOPICS) {
    assert.match(t.slug, /^[a-z0-9-]+$/);
    assert.equal(slugs.has(t.slug), false, `duplicate slug: ${t.slug}`);
    slugs.add(t.slug);

    assert.ok(t.group && typeof t.group === 'string');
    assert.ok(t.zh && t.zhTw && t.en);
    assert.equal(t.urls.zh, `https://www.buddhachat.online/dharma/${t.slug}/`);
    assert.equal(t.urls.zhTw, `https://www.buddhachat.online/dharma/zh-hant/${t.slug}/`);
    assert.equal(t.urls.en, `https://www.buddhachat.online/dharma/en/${t.slug}/`);

    assert.ok(t.answerFirst.zh.length >= 20);
    assert.ok(t.answerFirst.en.length >= 40);
    assert.ok(Array.isArray(t.keyPoints.zh) && t.keyPoints.zh.length >= 2);
    assert.ok(Array.isArray(t.keyPoints.en) && t.keyPoints.en.length >= 1);
    for (const kp of [...t.keyPoints.zh, ...t.keyPoints.en]) {
      assert.equal(typeof kp, 'string');
      assert.ok(kp.trim().length > 0);
    }
    assert.ok(Array.isArray(t.faqs.zh) && t.faqs.zh.length >= 2);
    assert.ok(Array.isArray(t.faqs.en) && t.faqs.en.length >= 1);
    for (const faq of [...t.faqs.zh, ...t.faqs.en]) {
      assert.equal(typeof faq.q, 'string');
      assert.equal(typeof faq.a, 'string');
      assert.ok(faq.q.trim().length > 0 && faq.a.trim().length > 0);
    }
  }
});

test('I2: public repository security & zero-dependency invariant (no secrets, no internal IPs, no staging URLs)', () => {
  const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies, undefined, 'must stay zero runtime dependencies');
  assert.equal(pkg.devDependencies, undefined, 'must stay zero dev dependencies');
  assert.equal(pkg.publishConfig?.access, 'public');
  assert.equal(pkg.exports?.['.'], './index.mjs');
  assert.equal(pkg.main, './index.mjs');
  assert.equal(pkg.bin?.['buddhachat-dharma-mcp'], './index.mjs');

  const filesToScan = [
    path.join(ROOT, 'index.mjs'),
    path.join(ROOT, 'package.json'),
    path.join(ROOT, 'README.md'),
    path.join(ROOT, 'data/dharma-topics.json'),
  ];
  const docsDir = path.join(ROOT, 'docs');
  if (existsSync(docsDir)) {
    for (const f of readdirSync(docsDir)) {
      if (f.endsWith('.md')) filesToScan.push(path.join(docsDir, f));
    }
  }

  const forbiddenPatterns = [
    /staging\.buddhachat\.online/i,
    /127\.0\.0\.1/,
    /10\.\d{1,3}\.\d{1,3}\.\d{1,3}/,
    /192\.168\.\d{1,3}\.\d{1,3}/,
    /100\.\d{1,3}\.\d{1,3}\.\d{1,3}/,
    /ghp_[A-Za-z0-9]{20,}/,
    /npm_[A-Za-z0-9]{20,}/,
    /sk-[A-Za-z0-9]{20,}/,
    /\/Users\/[a-zA-Z0-9_-]+/,
  ];

  for (const file of filesToScan) {
    const content = readFileSync(file, 'utf8');
    for (const pattern of forbiddenPatterns) {
      assert.equal(
        pattern.test(content),
        false,
        `Forbidden pattern ${pattern} matched in ${path.relative(ROOT, file)}`,
      );
    }
  }
});

test('I3: backward-compatibility invariant for v1.0.0 MCP tool names and response fields', () => {
  const toolNames = TOOLS.map((t) => t.name);
  assert.ok(toolNames.includes('search_dharma_topics'));
  assert.ok(toolNames.includes('get_dharma_guide'));

  const searchItem = searchDharmaTopics('Heart Sutra', 'en', 1)[0];
  for (const key of ['slug', 'title', 'answerFirst', 'url', 'allUrls']) {
    assert.ok(key in searchItem, `missing backward-compatible search field: ${key}`);
  }

  const guide = getDharmaGuide('xinjing', 'en');
  for (const key of ['slug', 'title', 'answerFirst', 'keyPoints', 'faqs', 'canonicalUrl', 'alternateUrls', 'source']) {
    assert.ok(key in guide, `missing backward-compatible guide field: ${key}`);
  }
});

test('I4: npm pack tarball purity and executable bin permission invariant', () => {
  const entryStat = statSync(path.join(ROOT, 'index.mjs'));
  assert.ok((entryStat.mode & 0o111) !== 0, 'index.mjs must have executable permission bit set');
  const firstLine = readFileSync(path.join(ROOT, 'index.mjs'), 'utf8').split('\n')[0];
  assert.equal(firstLine, '#!/usr/bin/env node');

  const raw = execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: ROOT, encoding: 'utf8' });
  const packInfo = JSON.parse(raw);
  assert.equal(packInfo.length, 1);
  const packedPaths = packInfo[0].files.map((f) => f.path).sort();
  assert.deepEqual(packedPaths, [
    'LICENSE',
    'README.md',
    'data/dharma-topics.json',
    'index.mjs',
    'package.json',
  ]);
});

test('I5: offsite draft ?ch= channel codes comply strictly with official-site analytics sanitizer', () => {
  const draftPath = path.join(ROOT, 'docs/week1-offsite-distribution-drafts.md');
  assert.ok(existsSync(draftPath), 'week1-offsite-distribution-drafts.md must exist');
  const content = readFileSync(draftPath, 'utf8');
  const matches = [...content.matchAll(/https:\/\/(?:www\.|yuanhui\.)?buddhachat\.online[^\s)"'>`]*\?ch=([a-zA-Z0-9_-]+)/g)];
  assert.ok(matches.length >= 6, `expected at least 6 tracked links with ?ch=, found ${matches.length}`);

  for (const m of matches) {
    const code = m[1];
    assert.equal(
      sanitizeChannelCode(code),
      code,
      `channel code "${code}" is not canonical under official analytics.js sanitizeChannelCode`,
    );
  }
});
