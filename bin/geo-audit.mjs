#!/usr/bin/env node
/**
 * DoneCove AI Search (GEO) & 10-Bot Crawler CLI Auditor
 * Zero-dependency Node.js 18+ CLI (Apache-2.0)
 *
 * Usage:
 *   node bin/geo-audit.mjs https://example.com
 *   node bin/geo-audit.mjs https://example.com --json
 *   node bin/geo-audit.mjs --generate-robots
 */

import { fileURLToPath } from 'node:url';

export const AI_BOTS = [
  { id: 'OAI-SearchBot', owner: 'OpenAI (ChatGPT Search)', role: 'search' },
  { id: 'Claude-SearchBot', owner: 'Anthropic (Claude Search)', role: 'search' },
  { id: 'PerplexityBot', owner: 'Perplexity AI (Search)', role: 'search' },
  { id: 'Googlebot', owner: 'Google Search & AI Overviews', role: 'search' },
  { id: 'Bingbot', owner: 'Bing & Microsoft Copilot', role: 'search' },
  { id: 'ChatGPT-User', owner: 'OpenAI (User-Triggered Fetch)', role: 'user_fetch' },
  { id: 'Claude-User', owner: 'Anthropic (User-Triggered Fetch)', role: 'user_fetch' },
  { id: 'GPTBot', owner: 'OpenAI (Model Training)', role: 'training' },
  { id: 'ClaudeBot', owner: 'Anthropic (Model Training)', role: 'training' },
  { id: 'Google-Extended', owner: 'Google (Gemini Training)', role: 'training' },
];

export function parseRobotsTxt(rawText) {
  const groups = [];
  const sitemaps = [];
  if (!rawText || typeof rawText !== 'string') return { groups, sitemaps };

  let currentAgents = [];
  let currentRules = [];
  let sawRuleInGroup = false;

  const flushGroup = () => {
    if (currentAgents.length > 0) {
      groups.push({ agents: currentAgents, rules: currentRules });
    }
    currentAgents = [];
    currentRules = [];
    sawRuleInGroup = false;
  };

  for (const rawLine of rawText.split(/\r?\n/)) {
    const hashIdx = rawLine.indexOf('#');
    const clean = (hashIdx >= 0 ? rawLine.slice(0, hashIdx) : rawLine).trim();
    if (!clean) continue;
    const colonIdx = clean.indexOf(':');
    if (colonIdx <= 0) continue;

    const field = clean.slice(0, colonIdx).trim().toLowerCase();
    const value = clean.slice(colonIdx + 1).trim();

    if (field === 'user-agent') {
      if (sawRuleInGroup) flushGroup();
      if (value) currentAgents.push(value.toLowerCase());
    } else if (field === 'allow' || field === 'disallow') {
      if (currentAgents.length === 0) continue;
      sawRuleInGroup = true;
      currentRules.push({ type: field, pattern: value });
    } else if (field === 'sitemap') {
      if (value && /^https?:\/\//i.test(value)) sitemaps.push(value);
    }
  }
  flushGroup();
  return { groups, sitemaps };
}

function matchRobotsPattern(pattern, targetPath) {
  if (pattern === '') return -1;
  let anchoredEnd = false;
  let pat = pattern;
  if (pat.endsWith('$')) {
    anchoredEnd = true;
    pat = pat.slice(0, -1);
  }
  const escaped = pat
    .split('*')
    .map((seg) => seg.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  try {
    const regex = new RegExp(`^${escaped}${anchoredEnd ? '$' : ''}`);
    return regex.test(targetPath) ? pattern.length : -1;
  } catch {
    return -1;
  }
}

export function evaluateAllAiBots(rawRobotsTxt, targetPath = '/') {
  const hasRobots = Boolean(rawRobotsTxt && rawRobotsTxt.trim().length > 0);
  const parsed = parseRobotsTxt(rawRobotsTxt);
  const matrix = AI_BOTS.map((bot) => {
    if (!hasRobots) {
      return { bot: bot.id, owner: bot.owner, role: bot.role, status: 'UNSPECIFIED', matchedAgent: null, matchedRule: null };
    }
    const botName = bot.id.toLowerCase();
    const exactRules = [];
    const wildcardRules = [];
    for (const group of parsed.groups) {
      if (group.agents.includes(botName)) exactRules.push(...group.rules);
      else if (group.agents.includes('*')) wildcardRules.push(...group.rules);
    }
    const candidateRules = exactRules.length > 0 ? exactRules : wildcardRules;
    const matchedAgent = exactRules.length > 0 ? bot.id : wildcardRules.length > 0 ? '*' : null;
    if (!matchedAgent) {
      return { bot: bot.id, owner: bot.owner, role: bot.role, status: 'UNSPECIFIED', matchedAgent: null, matchedRule: null };
    }
    let bestLength = -1;
    let bestType = 'allow';
    let bestPattern = null;
    for (const rule of candidateRules) {
      const len = matchRobotsPattern(rule.pattern, targetPath);
      if (len < 0) continue;
      if (len > bestLength || (len === bestLength && rule.type === 'allow' && bestType === 'disallow')) {
        bestLength = len;
        bestType = rule.type;
        bestPattern = `${rule.type === 'allow' ? 'Allow' : 'Disallow'}: ${rule.pattern}`;
      }
    }
    return {
      bot: bot.id,
      owner: bot.owner,
      role: bot.role,
      status: bestLength >= 0 && bestType === 'disallow' ? 'BLOCK' : 'ALLOW',
      matchedAgent,
      matchedRule: bestPattern || 'Allow (default)',
    };
  });
  return { hasRobots, sitemaps: parsed.sitemaps, matrix };
}

export function inspectLlmsTxt(res) {
  if (!res || !res.ok || res.status !== 200) {
    return { present: false, validSpec: false, hasH1: false, hasSummary: false, sectionCount: 0, linkCount: 0 };
  }
  const text = res.text || '';
  const looksLikeHtml = /^\s*<(?:!doctype|html|head|body)/i.test(text) || (res.contentType || '').includes('text/html');
  if (looksLikeHtml || !text.trim()) {
    return { present: false, validSpec: false, hasH1: false, hasSummary: false, sectionCount: 0, linkCount: 0 };
  }
  const lines = text.split(/\r?\n/);
  const hasH1 = lines.some((l) => /^#\s+\S+/.test(l));
  const hasSummary = lines.some((l) => /^>\s+\S+/.test(l));
  const sectionCount = lines.filter((l) => /^##\s+\S+/.test(l)).length;
  const linkCount = (text.match(/\[[^\]]+\]\(https?:\/\/[^)]+\)/g) || []).length;
  return { present: true, validSpec: hasH1 && (hasSummary || linkCount > 0), hasH1, hasSummary, sectionCount, linkCount };
}

export function inspectHtmlMetadata(htmlText = '') {
  const titleMatch = htmlText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : '';
  const descMatch = htmlText.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)
    || htmlText.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const description = descMatch ? descMatch[1].trim() : '';
  const canonicalMatch = htmlText.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
  const canonical = canonicalMatch ? canonicalMatch[1].trim() : '';
  const metaRobotsMatch = htmlText.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)["']/i);
  const metaRobots = metaRobotsMatch ? metaRobotsMatch[1].trim() : '';

  const schemaTypes = [];
  const jsonLdRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = jsonLdRegex.exec(htmlText)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      const items = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.['@graph']) ? parsed['@graph'] : [parsed];
      for (const item of items) {
        if (item && item['@type']) {
          const types = Array.isArray(item['@type']) ? item['@type'] : [item['@type']];
          schemaTypes.push(...types.map(String));
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return { title, description, canonical, metaRobots, schemaTypes: [...new Set(schemaTypes)] };
}

export function generateRecommendedRobotsTxt(siteOrigin = 'https://example.com') {
  const cleanOrigin = siteOrigin.replace(/\/+$/, '');
  return [
    '# DoneCove 3-Tier AI Crawler Governance Policy',
    '# Generated by donecove-ai-search-geo-toolkit (https://geo.donecove.com)',
    '',
    '# Tier 1: AI Search Indexing (Allow for citations)',
    'User-agent: OAI-SearchBot',
    'User-agent: Claude-SearchBot',
    'User-agent: PerplexityBot',
    'User-agent: Googlebot',
    'User-agent: Bingbot',
    'Allow: /',
    '',
    '# Tier 2: User-Triggered AI Fetch (Allow live assistant reading)',
    'User-agent: ChatGPT-User',
    'User-agent: Claude-User',
    'User-agent: Perplexity-User',
    'Allow: /',
    '',
    '# Tier 3: Foundation Model Training (Adjust to Allow or Disallow per policy)',
    'User-agent: GPTBot',
    'User-agent: ClaudeBot',
    'User-agent: Google-Extended',
    'Disallow: /',
    '',
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
  ].join('\n');
}

async function fetchSafe(url, fetchImpl = globalThis.fetch, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': 'DoneCove-GEO-CLI/1.1 (+https://geo.donecove.com)' },
    });
    const text = await res.text();
    return {
      ok: res.ok,
      status: res.status,
      contentType: (res.headers.get('content-type') || '').toLowerCase(),
      xRobotsTag: (res.headers.get('x-robots-tag') || '').trim(),
      text: text.slice(0, 512 * 1024),
    };
  } catch (err) {
    return { ok: false, status: 0, contentType: '', xRobotsTag: '', text: '', error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

export async function runAudit(rawUrl, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  const parsed = new URL(normalized);
  const origin = parsed.origin;

  const [homeRes, robotsRes, llmsRes, llmsFullRes] = await Promise.all([
    fetchSafe(parsed.toString(), fetchImpl),
    fetchSafe(`${origin}/robots.txt`, fetchImpl),
    fetchSafe(`${origin}/llms.txt`, fetchImpl),
    fetchSafe(`${origin}/llms-full.txt`, fetchImpl),
  ]);

  const robots = evaluateAllAiBots(robotsRes.ok ? robotsRes.text : '', parsed.pathname || '/');
  const llms = inspectLlmsTxt(llmsRes);
  const llmsFull = inspectLlmsTxt(llmsFullRes);
  const meta = inspectHtmlMetadata(homeRes.ok ? homeRes.text : '');

  const searchBots = robots.matrix.filter((b) => b.role === 'search');
  const blockedSearchBots = searchBots.filter((b) => b.status === 'BLOCK');
  const blockedUserBots = robots.matrix.filter((b) => b.role === 'user_fetch' && b.status === 'BLOCK');

  let score = 0;
  const findings = [];

  if (homeRes.ok) score += 15;
  else findings.push(`Homepage returned HTTP ${homeRes.status || 'ERR'}`);

  if (robots.hasRobots) score += 10;
  else findings.push('Missing /robots.txt policy file');

  if (blockedSearchBots.length === 0) score += 25;
  else findings.push(`AI search bots blocked in robots.txt: ${blockedSearchBots.map((b) => b.bot).join(', ')}`);

  if (blockedUserBots.length === 0) score += 10;
  else findings.push(`User-triggered AI fetch bots blocked: ${blockedUserBots.map((b) => b.bot).join(', ')}`);

  if (llms.validSpec) score += 15;
  else if (llms.present) {
    score += 8;
    findings.push('/llms.txt exists but lacks valid H1 + summary/links spec');
  } else {
    findings.push('Missing /llms.txt Markdown index for AI discovery');
  }

  if (llmsFull.present) score += 5;
  if (meta.title && meta.description) score += 10;
  else findings.push('Missing HTML <title> or <meta name="description">');

  if (meta.schemaTypes.length > 0) score += 10;
  else findings.push('No JSON-LD structured data detected on homepage');

  const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'F';

  return {
    targetUrl: parsed.toString(),
    origin,
    score,
    grade,
    httpStatus: homeRes.status,
    xRobotsTag: homeRes.xRobotsTag || null,
    robots,
    llms,
    llmsFullPresent: llmsFull.present,
    metadata: meta,
    findings,
  };
}

function formatTextReport(result) {
  const lines = [
    '========================================================================',
    `DoneCove AI Search (GEO) Audit Report: ${result.targetUrl}`,
    `Readiness Score: ${result.score}/100 (Grade ${result.grade}) | HTTP ${result.httpStatus}`,
    '========================================================================',
    '',
    '[10-Bot AI Crawler Matrix (RFC 9309)]',
  ];
  for (const row of result.robots.matrix) {
    lines.push(`  - ${row.bot.padEnd(18)} [${row.role.padEnd(10)}] ${row.status.padEnd(11)} (${row.matchedRule || 'none'})`);
  }
  lines.push('');
  lines.push('[Discovery & Schema Checks]');
  lines.push(`  - /robots.txt      : ${result.robots.hasRobots ? 'FOUND' : 'MISSING'} (sitemaps: ${result.robots.sitemaps.length})`);
  lines.push(`  - /llms.txt        : ${result.llms.validSpec ? 'VALID' : result.llms.present ? 'INCOMPLETE' : 'MISSING'} (sections: ${result.llms.sectionCount}, links: ${result.llms.linkCount})`);
  lines.push(`  - /llms-full.txt   : ${result.llmsFullPresent ? 'FOUND' : 'MISSING'}`);
  lines.push(`  - JSON-LD Schema   : ${result.metadata.schemaTypes.length ? result.metadata.schemaTypes.join(', ') : 'NONE'}`);
  lines.push(`  - Canonical URL    : ${result.metadata.canonical || 'NONE'}`);
  lines.push('');
  lines.push('[Priority Findings]');
  if (result.findings.length === 0) {
    lines.push('  - No critical AI crawler or discovery blockers detected.');
  } else {
    for (const item of result.findings) {
      lines.push(`  - ${item}`);
    }
  }
  lines.push('');
  lines.push('------------------------------------------------------------------------');
  lines.push('Full Cloud Report & Automated Fix Pack : https://geo.donecove.com');
  lines.push('Official WordPress GEO Plugin          : https://wordpress.org/plugins/donecove-ai-crawler-geo-manager/');
  lines.push('Batch Multi-Domain Apify Actors (8)    : https://geo.donecove.com/actors');
  lines.push('------------------------------------------------------------------------');
  return lines.join('\n');
}

export function evaluateCiGate(result, options = {}) {
  const failures = [];
  const failUnder = options.failUnder;
  if (typeof failUnder === 'number' && !Number.isNaN(failUnder) && result.score < failUnder) {
    failures.push(`Score ${result.score}/100 is below --fail-under ${failUnder}`);
  }
  if (options.strictSearchBots) {
    const blocked = (result.robots?.matrix || []).filter((b) => b.role === 'search' && b.status === 'BLOCK');
    if (blocked.length > 0) {
      failures.push(`AI search crawlers blocked: ${blocked.map((b) => b.bot).join(', ')}`);
    }
  }
  return { passed: failures.length === 0, failures };
}

function parseCliArgs(args) {
  let target = null;
  let asJson = false;
  let generateRobots = false;
  let strictSearchBots = false;
  let failUnder = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--json') asJson = true;
    else if (arg === '--generate-robots') generateRobots = true;
    else if (arg === '--strict-search-bots') strictSearchBots = true;
    else if (arg === '--fail-under' && i + 1 < args.length) {
      failUnder = Number(args[++i]);
    } else if (arg.startsWith('--fail-under=')) {
      failUnder = Number(arg.slice('--fail-under='.length));
    } else if (!arg.startsWith('--') && !target) {
      target = arg;
    }
  }
  return { target, asJson, generateRobots, strictSearchBots, failUnder };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log([
      'DoneCove AI Search (GEO) CLI Auditor v1.3.0',
      '',
      'Usage:',
      '  node bin/geo-audit.mjs <url> [--json] [--fail-under <0-100>] [--strict-search-bots]',
      '  node bin/geo-audit.mjs --generate-robots [https://your-site.com]',
      '',
      'Examples:',
      '  node bin/geo-audit.mjs https://geo.donecove.com',
      '  node bin/geo-audit.mjs https://example.com --fail-under 80 --strict-search-bots',
      '  node bin/geo-audit.mjs https://example.com --json',
    ].join('\n'));
    return;
  }

  const opts = parseCliArgs(args);
  if (opts.generateRobots) {
    console.log(generateRecommendedRobotsTxt(opts.target || 'https://example.com'));
    return;
  }

  if (!opts.target) {
    console.error('Error: Please provide a target URL.');
    process.exit(1);
  }

  const result = await runAudit(opts.target);
  console.log(opts.asJson ? JSON.stringify(result, null, 2) : formatTextReport(result));

  const gate = evaluateCiGate(result, {
    failUnder: opts.failUnder,
    strictSearchBots: opts.strictSearchBots,
  });
  if (!gate.passed) {
    console.error(`CI_GATE_FAILED: ${gate.failures.join('; ')}`);
    process.exit(1);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error('Audit failed:', err.message);
    process.exit(1);
  });
}
