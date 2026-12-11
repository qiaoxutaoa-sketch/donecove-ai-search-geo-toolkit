#!/usr/bin/env node
/**
 * DoneCove AI Search (GEO) Local MCP Server (stdio JSON-RPC 2.0)
 * Zero-dependency Node.js 18+ MCP Server (Apache-2.0)
 *
 * Usage:
 *   node bin/geo-mcp.mjs
 */

import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import {
  evaluateAllAiBots,
  generateRecommendedRobotsTxt,
  runAudit,
} from './geo-audit.mjs';

export const SERVER_INFO = {
  name: 'donecove-geo-mcp',
  version: '1.3.0',
};

export const PROTOCOL_VERSION = '2024-11-05';

export const TOOLS = [
  {
    name: 'audit_geo_readiness',
    description:
      'Audit a public website URL for AI Search (GEO) readiness: 0-100 score, A-F grade, RFC 9309 3-tier robots.txt matrix across 10 AI crawlers (OAI-SearchBot, PerplexityBot, Claude-SearchBot, GPTBot, ClaudeBot, Google-Extended), /llms.txt and /llms-full.txt validation, canonical tags, and JSON-LD schema types.',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'Public website URL or domain to audit (e.g. https://example.com).',
        },
      },
      required: ['url'],
    },
  },
  {
    name: 'evaluate_robots_txt',
    description:
      'Evaluate raw robots.txt text offline against 10 AI search, user-fetch, and model-training crawlers using RFC 9309 exact vs wildcard specificity rules.',
    inputSchema: {
      type: 'object',
      properties: {
        robotsTxt: {
          type: 'string',
          description: 'Raw contents of a robots.txt file.',
        },
        path: {
          type: 'string',
          description: 'Target URL path to evaluate (defaults to "/").',
        },
      },
      required: ['robotsTxt'],
    },
  },
  {
    name: 'generate_ai_robots_txt',
    description:
      'Generate a recommended 3-tier RFC 9309 robots.txt policy allowing AI search indexing and user-triggered fetches while controlling model-training crawlers.',
    inputSchema: {
      type: 'object',
      properties: {
        siteOrigin: {
          type: 'string',
          description: 'Site origin URL for the Sitemap directive (e.g. https://example.com).',
        },
      },
      required: ['siteOrigin'],
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: '2.0', id, result };
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

export async function handleJsonRpcRequest(req, options = {}) {
  if (!req || typeof req !== 'object' || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    return jsonRpcError(req?.id ?? null, -32600, 'Invalid JSON-RPC 2.0 request');
  }

  const { id, method, params = {} } = req;

  // Notifications have no id and must not produce a response
  if (id === undefined || id === null) {
    if (method === 'notifications/initialized' || method.startsWith('notifications/')) {
      return null;
    }
  }

  if (method === 'initialize') {
    return jsonRpcResult(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: SERVER_INFO,
    });
  }

  if (method === 'ping') {
    return jsonRpcResult(id, {});
  }

  if (method === 'tools/list') {
    return jsonRpcResult(id, { tools: TOOLS });
  }

  if (method === 'tools/call') {
    const toolName = params?.name;
    const args = params?.arguments || {};

    try {
      if (toolName === 'audit_geo_readiness') {
        if (!args.url || typeof args.url !== 'string') {
          return jsonRpcResult(id, {
            isError: true,
            content: [{ type: 'text', text: 'Missing required string argument: url' }],
          });
        }
        const report = await runAudit(args.url, { fetchImpl: options.fetchImpl });
        return jsonRpcResult(id, {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  ...report,
                  ecosystem: {
                    interactiveScanner: 'https://geo.donecove.com',
                    bulkCloudApifyActor: 'https://apify.com/donecove/ai-search-llms-txt-geo-auditor',
                    wordpressPlugin: 'https://wordpress.org/plugins/donecove-ai-crawler-geo-manager/',
                  },
                },
                null,
                2
              ),
            },
          ],
        });
      }

      if (toolName === 'evaluate_robots_txt') {
        if (typeof args.robotsTxt !== 'string') {
          return jsonRpcResult(id, {
            isError: true,
            content: [{ type: 'text', text: 'Missing required string argument: robotsTxt' }],
          });
        }
        const targetPath = typeof args.path === 'string' && args.path.startsWith('/') ? args.path : '/';
        const evaluation = evaluateAllAiBots(args.robotsTxt, targetPath);
        return jsonRpcResult(id, {
          content: [{ type: 'text', text: JSON.stringify(evaluation, null, 2) }],
        });
      }

      if (toolName === 'generate_ai_robots_txt') {
        const origin = typeof args.siteOrigin === 'string' && args.siteOrigin.trim()
          ? args.siteOrigin.trim()
          : 'https://example.com';
        const policy = generateRecommendedRobotsTxt(origin);
        return jsonRpcResult(id, {
          content: [{ type: 'text', text: policy }],
        });
      }

      return jsonRpcError(id, -32601, `Unknown tool: ${String(toolName)}`);
    } catch (err) {
      return jsonRpcResult(id, {
        isError: true,
        content: [{ type: 'text', text: `Tool execution failed: ${err.message}` }],
      });
    }
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}

export function startStdioServer(input = process.stdin, output = process.stdout) {
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      output.write(`${JSON.stringify(jsonRpcError(null, -32700, 'Parse error'))}\n`);
      return;
    }
    const response = await handleJsonRpcRequest(parsed);
    if (response !== null) {
      output.write(`${JSON.stringify(response)}\n`);
    }
  });
  return rl;
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  startStdioServer();
}
