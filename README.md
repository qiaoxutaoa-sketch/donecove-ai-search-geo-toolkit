# DoneCove AI Search (GEO), Crawler Governance & Web Data Toolkit

Zero-dependency open-source CLI auditor, local MCP Server (`stdio`), Agent Skill (`SKILL.md`), official WordPress plugin, and 8 production Pay-Per-Event Apify Actors built by **DoneCove** (`https://geo.donecove.com`).

- **Live Web Auditor & Fix Pack Compiler**: https://geo.donecove.com
- **Remote Streamable-HTTP MCP Endpoint**: `https://donecove--ai-search-llms-txt-geo-auditor.apify.actor/mcp`
- **Listed on mcpservers.org**: https://mcpservers.org/servers/qiaoxutaoa-sketch/donecove-ai-search-geo-toolkit
- **All 8 Apify Actors Directory**: https://geo.donecove.com/actors
- **Official WordPress Plugin**: https://wordpress.org/plugins/donecove-ai-crawler-geo-manager/
- **Apify Store Profile**: https://apify.com/donecove

---

## Quick Start: Run the Zero-Dependency GEO CLI (Node.js 18+)

Audit any public domain's 10-bot AI crawler `robots.txt` matrix (RFC 9309), `/llms.txt` spec compliance, `/llms-full.txt`, canonical tags, and JSON-LD structured data locally with zero `npm install` dependencies:

```bash
git clone https://github.com/qiaoxutaoa-sketch/donecove-ai-search-geo-toolkit.git
cd donecove-ai-search-geo-toolkit

# Run a live AI Search & Crawler audit
node bin/geo-audit.mjs https://geo.donecove.com

# Enforce CI/CD quality gate (non-zero exit if score < 80 or AI search bots blocked)
node bin/geo-audit.mjs https://example.com --fail-under 80 --strict-search-bots

# Output machine-readable JSON for CI/CD checks
node bin/geo-audit.mjs https://example.com --json

# Print a recommended 3-tier AI crawler robots.txt policy
node bin/geo-audit.mjs --generate-robots https://example.com

# Run built-in CLI + MCP unit tests
npm test
```

### Run as a Local MCP Server (Zero Dependencies, No API Key)

Connect Claude Desktop, Cursor, Codex, or any MCP client directly to `bin/geo-mcp.mjs` (`stdio` JSON-RPC 2.0). Exposes 3 local tools: `audit_geo_readiness`, `evaluate_robots_txt`, and `generate_ai_robots_txt`.

```json
{
  "mcpServers": {
    "donecove-geo": {
      "command": "node",
      "args": ["/path/to/donecove-ai-search-geo-toolkit/bin/geo-mcp.mjs"]
    }
  }
}
```

### Connect to the Hosted Remote MCP Servers (Official MCP Registry, Streamable-HTTP)

All 3 DoneCove remote MCP servers are published in the official MCP Registry (`https://registry.modelcontextprotocol.io/v0.1/servers?search=donecove`) and accept standard Streamable-HTTP JSON-RPC 2.0 calls with `$0.00` start fee (Apify's free `$5/month` credit covers ~1,000-2,500 calls):

```json
{
  "mcpServers": {
    "donecove-geo-audit": {
      "type": "http",
      "url": "https://donecove--ai-search-llms-txt-geo-auditor.apify.actor/mcp",
      "headers": { "Authorization": "Bearer ${APIFY_TOKEN}" }
    },
    "donecove-llms-txt-compiler": {
      "type": "http",
      "url": "https://donecove--website-to-markdown-llms-txt-compiler.apify.actor/mcp",
      "headers": { "Authorization": "Bearer ${APIFY_TOKEN}" }
    },
    "donecove-b2b-saas-enricher": {
      "type": "http",
      "url": "https://donecove--b2b-saas-pricing-contact-enricher.apify.actor/mcp",
      "headers": { "Authorization": "Bearer ${APIFY_TOKEN}" }
    }
  }
}
```

### Install as an Agent Skill (`SKILL.md`)

```bash
npx skills add qiaoxutaoa-sketch/donecove-ai-search-geo-toolkit
```

### Hosted HTTP API (No Install, Apify Server Actors)

Need the same checks from n8n, Make, Zapier, a backend, or a remote agent without running Node locally? Three hosted endpoints answer synchronously over plain HTTP. They run on Apify Server Actors (Standby mode): `$0.00` start fee, pay-per-result, and Apify's free `$5/month` credit covers roughly 1,000+ calls. Use your own Apify API token as a Bearer header.

```bash
# 1. AI search (GEO) audit: score, 10-bot robots.txt matrix, llms.txt, JSON-LD ($0.005 per domain)
curl -H "Authorization: Bearer $APIFY_TOKEN" \
  "https://donecove--ai-search-llms-txt-geo-auditor.apify.actor/?url=https://stripe.com&includeGeneratedFiles=false"

# 2. Compile any site into a spec-compliant llms.txt ($0.002 per page)
curl -H "Authorization: Bearer $APIFY_TOKEN" \
  "https://donecove--website-to-markdown-llms-txt-compiler.apify.actor/llms.txt?url=https://your-site.com&maxPages=10"

# 3. B2B SaaS pricing model, contacts, and tech stack for a domain ($0.004 per company)
curl -H "Authorization: Bearer $APIFY_TOKEN" \
  "https://donecove--b2b-saas-pricing-contact-enricher.apify.actor/?domain=linear.app"
```

Each endpoint also accepts `POST` with a JSON body for batches of up to 10 targets. Get a free token at https://console.apify.com/settings/integrations.

### Add as a GitHub Actions CI/CD Guardrail

Prevent accidental `robots.txt` or `/llms.txt` regressions on every release:

```yaml
name: AI Search GEO Guardrail
on: [push, workflow_dispatch]
jobs:
  geo-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: git clone --depth 1 https://github.com/qiaoxutaoa-sketch/donecove-ai-search-geo-toolkit.git /tmp/geo-cli
      - run: node /tmp/geo-cli/bin/geo-audit.mjs https://your-production-domain.com --fail-under 80 --strict-search-bots
```

---

## 1. Official WordPress Plugin (`donecove-ai-crawler-geo-manager`)

Manage **3-tier AI crawler rules in `robots.txt`**, preview a live **10-bot policy matrix**, serve a dynamic **`/llms.txt` Markdown index** (using core `wp_sitemaps_get_server()`), and output validated `Organization` + `WebSite` JSON-LD structured data without frontend JavaScript bloat.

- **WordPress.org Directory**: https://wordpress.org/plugins/donecove-ai-crawler-geo-manager/
- **Install in WP Admin**: `Plugins -> Add New Plugin -> Search "DoneCove AI Crawler"`
- **Framework Implementation Guides**:
  - [WordPress GEO Guide](https://geo.donecove.com/wordpress)
  - [Next.js App Router `/llms.txt` & `robots.ts` Guide](https://geo.donecove.com/nextjs)
  - [Shopify `robots.txt.liquid` & Storefront Citability](https://geo.donecove.com/shopify)
  - [Astro AI Search Optimization Guide](https://geo.donecove.com/astro)
  - [Webflow llms.txt & Crawler Control Guide](https://geo.donecove.com/webflow)

### Official 3-Tier AI Crawler `robots.txt` Reference

| Crawler Tier | User-Agents | Recommended Policy | Purpose |
| :--- | :--- | :--- | :--- |
| Search Indexing | `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Bingbot` | `Allow: /` | Appear with clickable citations in ChatGPT Search, Claude, and Perplexity |
| User-Triggered Fetch | `ChatGPT-User`, `Claude-User`, `Perplexity-User` | `Allow: /` | Allow AI assistants to read pages pasted or requested by real users |
| Foundation Model Training | `GPTBot`, `ClaudeBot`, `Google-Extended`, `CCBot` | Independent Toggle (`Allow` or `Disallow: /`) | Opt out of model training scrapes without blocking AI search indexing |

---

## 2. Production Apify Store Web Data & AI Actors (`apify.com/donecove`)

Zero-browser, 256 MB RAM Node.js Actors with `$0.00` start fees and transparent Pay-Per-Event pricing (up to 35% tier discounts):

| Actor | Use Case | Base Pricing (PPE) | Store URL |
| :--- | :--- | :--- | :--- |
| **Y Combinator Companies & Startups Scraper** | Filter 6,400+ YC companies by batch (W26/S25/W25), industry, hiring status & team size | `$0.50 / 1,000 companies` | https://apify.com/donecove/yc-companies-startups-scraper |
| **Shopify Products & Discount Price Scraper** | Extract SKU catalog, min/max variant prices, compare-at discounts & stock flags | `$0.50 / 1,000 products` | https://apify.com/donecove/shopify-products-price-catalog-scraper |
| **Apple App Store Reviews Scraper** | Extract iOS App Store reviews, star ratings, versions & sentiment across 150+ storefronts | `$0.50 / 1,000 reviews` | https://apify.com/donecove/apple-app-store-reviews-scraper |
| **Shopify Store Leads & Catalog Enricher** | Extract store theme, currency, `/products.json` prices, installed apps, verified emails & socials | `$0.004 / store` | https://apify.com/donecove/shopify-store-leads-catalog-enricher |
| **B2B SaaS Pricing & Contact Enricher** | Detect SaaS pricing tier, free trial/freemium, verified emails, socials & tech stack | `$0.004 / company` | https://apify.com/donecove/b2b-saas-pricing-contact-enricher |
| **Website to Markdown & llms.txt Compiler** | Sitemap-aware clean Markdown compiler producing `llms.txt` & `llms-full.txt` for RAG/MCP | `$0.002 / page` | https://apify.com/donecove/website-to-markdown-llms-txt-compiler |
| **WCAG 2.2 & EAA Accessibility Auditor** | Automated EU Accessibility Act & ADA WCAG 2.2 check + HTTP security header audit | `$0.003 / url` | https://apify.com/donecove/eaa-wcag-accessibility-compliance-auditor |
| **AI Search, GEO & llms.txt Auditor** | 6-dimension readiness score + 10-bot `robots.txt` check + generated `llms.txt` & JSON-LD | `$0.005 / domain` | https://apify.com/donecove/ai-search-llms-txt-geo-auditor |

---

## 3. Free Live Site Audit & Automated Fix Pack

Scan any public URL in 15 seconds across 6 weighted dimensions (`100` points total) with zero sign-up required:

- Live Scanner: https://geo.donecove.com
- Sample Executive Report: https://geo.donecove.com/r/sample
- Public AI Search Readiness Benchmark: https://geo.donecove.com/benchmark

Support: support@donecove.com | License: Apache-2.0
