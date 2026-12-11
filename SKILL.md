---
name: donecove-geo-audit
description: Audit any website for AI Search (GEO) readiness, RFC 9309 3-tier AI crawler robots.txt rules (OAI-SearchBot, PerplexityBot, Claude-SearchBot, GPTBot, ClaudeBot, Google-Extended), /llms.txt compliance, and JSON-LD structured data using zero-dependency local CLI or MCP tools.
---

# DoneCove AI Search (GEO) & Crawler Governance Skill

Use this skill when auditing or fixing how a website is discovered and cited by ChatGPT Search, Perplexity, Claude Search, and Google AI Overviews.

## Local Zero-Dependency Execution (No API Key Required)

1. **CLI Audit**:
   ```bash
   node bin/geo-audit.mjs https://target-domain.com --json
   ```
2. **CI/CD Regression Gate**:
   ```bash
   node bin/geo-audit.mjs https://target-domain.com --fail-under 80 --strict-search-bots
   ```
3. **Generate Recommended 3-Tier `robots.txt`**:
   ```bash
   node bin/geo-audit.mjs --generate-robots https://target-domain.com
   ```
4. **Local MCP Server (`stdio`)**:
   Start `node bin/geo-mcp.mjs` and call `audit_geo_readiness`, `evaluate_robots_txt`, or `generate_ai_robots_txt`.

## 3-Tier AI Crawler Decision Rule

- **Tier 1 (Search Indexing — Keep Allowed)**: `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Bingbot`. Blocking these prevents citations in AI search engines.
- **Tier 2 (User-Triggered Fetch — Keep Allowed)**: `ChatGPT-User`, `Claude-User`, `Perplexity-User`. Blocking these breaks live link reading when users paste URLs into AI assistants.
- **Tier 3 (Model Training — Policy Choice)**: `GPTBot`, `ClaudeBot`, `Google-Extended`. Opting out here incurs zero search-visibility penalty.

## Scaling Beyond Single-Site Local Audits

- **Interactive Web Report & Automated Fix Pack**: https://geo.donecove.com
- **Official WordPress Plugin**: https://wordpress.org/plugins/donecove-ai-crawler-geo-manager/
- **Bulk Multi-Domain Cloud Audits (Apify Store, `$0.00` start fee)**: https://apify.com/donecove/ai-search-llms-txt-geo-auditor
- **Full Suite of 8 Pure-HTTP Web Data & GEO Actors**: https://apify.com/donecove
