import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  handleJsonRpcRequest,
  PROTOCOL_VERSION,
  SERVER_INFO,
  TOOLS,
} from '../bin/geo-mcp.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mcpBinPath = path.resolve(__dirname, '..', 'bin', 'geo-mcp.mjs');

test('MCP initialize, ping, notification, and tools/list conform to JSON-RPC 2.0', async () => {
  const initRes = await handleJsonRpcRequest({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  assert.equal(initRes.result.protocolVersion, PROTOCOL_VERSION);
  assert.deepEqual(initRes.result.serverInfo, SERVER_INFO);

  const notifRes = await handleJsonRpcRequest({ jsonrpc: '2.0', method: 'notifications/initialized' });
  assert.equal(notifRes, null);

  const pingRes = await handleJsonRpcRequest({ jsonrpc: '2.0', id: 2, method: 'ping' });
  assert.deepEqual(pingRes.result, {});

  const listRes = await handleJsonRpcRequest({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
  assert.equal(listRes.result.tools.length, TOOLS.length);
  assert.deepEqual(
    listRes.result.tools.map((t) => t.name),
    ['audit_geo_readiness', 'evaluate_robots_txt', 'generate_ai_robots_txt']
  );
});

test('MCP tools/call executes audit_geo_readiness, evaluate_robots_txt, and generate_ai_robots_txt', async () => {
  const mockFetch = async (url) => {
    if (url.endsWith('/robots.txt')) {
      return new Response('User-agent: *\nAllow: /\nUser-agent: GPTBot\nDisallow: /\n', {
        status: 200,
        headers: { 'content-type': 'text/plain' },
      });
    }
    if (url.endsWith('/llms.txt')) {
      return new Response('# Example\n> Clean summary\n## Docs\n- [Guide](https://example.com/docs)\n', {
        status: 200,
        headers: { 'content-type': 'text/plain' },
      });
    }
    if (url.endsWith('/llms-full.txt')) {
      return new Response('# Example Full\n> Full docs\n', {
        status: 200,
        headers: { 'content-type': 'text/plain' },
      });
    }
    return new Response(
      '<html><head><title>Example</title><meta name="description" content="Desc"><link rel="canonical" href="https://example.com/"><script type="application/ld+json">{"@type":"Organization"}</script></head><body>Hello</body></html>',
      { status: 200, headers: { 'content-type': 'text/html' } }
    );
  };

  const auditRes = await handleJsonRpcRequest(
    {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'audit_geo_readiness', arguments: { url: 'https://example.com' } },
    },
    { fetchImpl: mockFetch }
  );
  const parsedAudit = JSON.parse(auditRes.result.content[0].text);
  assert.equal(parsedAudit.score, 100);
  assert.equal(parsedAudit.grade, 'A');
  assert.equal(parsedAudit.ecosystem.bulkCloudApifyActor, 'https://apify.com/donecove/ai-search-llms-txt-geo-auditor');

  const robotsRes = await handleJsonRpcRequest({
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: {
      name: 'evaluate_robots_txt',
      arguments: { robotsTxt: 'User-agent: *\nAllow: /\nUser-agent: OAI-SearchBot\nDisallow: /\n' },
    },
  });
  const parsedRobots = JSON.parse(robotsRes.result.content[0].text);
  assert.equal(parsedRobots.matrix.find((b) => b.bot === 'OAI-SearchBot').status, 'BLOCK');

  const genRes = await handleJsonRpcRequest({
    jsonrpc: '2.0',
    id: 6,
    method: 'tools/call',
    params: { name: 'generate_ai_robots_txt', arguments: { siteOrigin: 'https://acme.example' } },
  });
  assert.ok(genRes.result.content[0].text.includes('Sitemap: https://acme.example/sitemap.xml'));
});

test('MCP stdio subprocess answers live JSON-RPC messages over stdin/stdout', async () => {
  const child = spawn(process.execPath, [mcpBinPath], { stdio: ['pipe', 'pipe', 'pipe'] });
  const responses = [];

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('MCP subprocess timed out'));
    }, 5000);

    let buf = '';
    child.stdout.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      const lines = buf.split(/\r?\n/);
      buf = lines.pop() || '';
      for (const line of lines) {
        if (!line.trim()) continue;
        responses.push(JSON.parse(line));
        if (responses.length >= 2) {
          clearTimeout(timer);
          child.stdin.end();
          resolve();
        }
      }
    });

    child.on('error', reject);
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 10, method: 'initialize', params: {} })}\n`);
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 11, method: 'tools/list' })}\n`);
  });

  assert.equal(responses[0].id, 10);
  assert.equal(responses[0].result.serverInfo.version, '1.3.0');
  assert.equal(responses[1].id, 11);
  assert.equal(responses[1].result.tools.length, 3);
});
