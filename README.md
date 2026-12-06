# DoneCove AI Search (GEO), Crawler Governance & Web Data Toolkit

Open-source developer toolkit, official WordPress plugin, and production Pay-Per-Event Apify Actors built by **DoneCove** (`https://donecove.com`).

- **Live Web Auditor & Fix Pack Compiler**: https://geo.donecove.com
- **Official WordPress Plugin**: https://wordpress.org/plugins/donecove-ai-crawler-geo-manager/
- **Apify Store Profile**: https://apify.com/donecove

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
