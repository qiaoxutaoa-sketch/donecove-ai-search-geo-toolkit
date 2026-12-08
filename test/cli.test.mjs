import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateAllAiBots,
  inspectLlmsTxt,
  inspectHtmlMetadata,
  generateRecommendedRobotsTxt,
  evaluateCiGate,
  runAudit,
} from '../bin/geo-audit.mjs';

test('evaluateAllAiBots enforces RFC 9309 exact vs wildcard specificity', () => {
  const robots = [
    'User-agent: *',
    'Allow: /',
    'User-agent: GPTBot',
    'Disallow: /',
    'User-agent: OAI-SearchBot',
    'Allow: /',
  ].join('\n');

  const res = evaluateAllAiBots(robots, '/');
  const gpt = res.matrix.find((b) => b.bot === 'GPTBot');
  const oai = res.matrix.find((b) => b.bot === 'OAI-SearchBot');
  assert.equal(gpt.status, 'BLOCK');
  assert.equal(oai.status, 'ALLOW');
});

test('inspectLlmsTxt rejects HTML fallback pages and accepts valid Markdown spec', () => {
  const htmlFallback = inspectLlmsTxt({
    ok: true,
    status: 200,
    contentType: 'text/html; charset=utf-8',
    text: '<!doctype html><html><body>Not found</body></html>',
  });
  assert.equal(htmlFallback.present, false);

  const valid = inspectLlmsTxt({
    ok: true,
    status: 200,
    contentType: 'text/plain',
    text: '# DoneCove\n\n> AI Search GEO Toolkit.\n\n## Docs\n- [Guide](https://geo.donecove.com/wordpress)\n',
  });
  assert.equal(valid.present, true);
  assert.equal(valid.validSpec, true);
  assert.equal(valid.linkCount, 1);
});

test('runAudit computes deterministic score with mocked responses', async () => {
  const mockFetch = async (url) => {
    if (url.endsWith('/robots.txt')) {
      return new Response('User-agent: *\nAllow: /\nSitemap: https://demo.example/sitemap.xml\n', {
        status: 200,
        headers: { 'content-type': 'text/plain' },
      });
    }
    if (url.endsWith('/llms.txt')) {
      return new Response('# Demo\n> Summary\n## Links\n- [Home](https://demo.example/)\n', {
        status: 200,
        headers: { 'content-type': 'text/plain' },
      });
    }
    if (url.endsWith('/llms-full.txt')) {
      return new Response('# Demo Full\n> Complete docs\n', {
        status: 200,
        headers: { 'content-type': 'text/plain' },
      });
    }
    return new Response(
      '<html><head><title>Demo</title><meta name="description" content="Demo site"><link rel="canonical" href="https://demo.example/"><script type="application/ld+json">{"@type":"Organization"}</script></head><body>Hi</body></html>',
      { status: 200, headers: { 'content-type': 'text/html' } }
    );
  };

  const result = await runAudit('https://demo.example', { fetchImpl: mockFetch });
  assert.equal(result.score, 100);
  assert.equal(result.grade, 'A');
  assert.equal(result.findings.length, 0);
  assert.ok(generateRecommendedRobotsTxt('https://demo.example').includes('User-agent: OAI-SearchBot'));
  assert.deepEqual(inspectHtmlMetadata('<script type="application/ld+json">{"@type":"WebSite"}</script>').schemaTypes, ['WebSite']);
});

test('evaluateCiGate enforces --fail-under score threshold and --strict-search-bots', () => {
  const lowScore = { score: 65, robots: { matrix: [{ bot: 'OAI-SearchBot', role: 'search', status: 'BLOCK' }] } };
  const failRes = evaluateCiGate(lowScore, { failUnder: 80, strictSearchBots: true });
  assert.equal(failRes.passed, false);
  assert.equal(failRes.failures.length, 2);

  const okSite = { score: 95, robots: { matrix: [{ bot: 'OAI-SearchBot', role: 'search', status: 'ALLOW' }] } };
  const passRes = evaluateCiGate(okSite, { failUnder: 80, strictSearchBots: true });
  assert.equal(passRes.passed, true);
  assert.equal(passRes.failures.length, 0);
});
