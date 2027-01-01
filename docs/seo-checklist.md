# Manual SEO & Indexing Checklist — theideashelfph.com

Use this checklist after deploying the `seo-tool-content` branch (Tasks 1 & 2) to production Cloud Run (`the-idea-shelf` in `asia-east1`).

---

## 1. Pre-Deploy Smoke Checks (Automated & Local)

- [x] `sitemap.xml` is generated dynamically from `ALL_TOOLS` (111 tools), `TOOL_CATEGORIES` (8 category pages at `/tools/category/:category`), and `INITIAL_PRODUCTS` (13 products) with `lastmod` dates (`145` total URLs).
- [x] `robots.txt` allows crawling (`/`, `/assets/`, `/shelf/`, `/previews/`), disallows `/api/`, and references `https://theideashelfph.com/sitemap.xml`.
- [x] Zero `noindex` tags on any tool or category page on `https://theideashelfph.com` (`.run.app` mirror hosts remain `noindex, nofollow` to prevent duplicate indexing).
- [x] Every tool, category, product, and core page outputs a clean, self-referencing `<link rel="canonical">` stripped of query parameters (`?utm_*`, `?fbclid=*`, etc.).
- [x] Permanent `301` redirects normalize trailing slashes (`/tools/salary-calculator-philippines/` → `/tools/salary-calculator-philippines`) and legacy tool/product ID aliases (`/tools/philippine-salary-calculator` → `/tools/salary-calculator-philippines`).

---

## 2. Google Search Console (Manual Action Required)

1. **Confirm Domain Property Verification**
   - Open [Google Search Console](https://search.google.com/search-console) and select the verified domain property `sc-domain:theideashelfph.com`.
   - Confirm the Cloudflare DNS TXT verification record (`google-site-verification=...`) is still intact and property status shows **Verified**.
   - *(Optional backup)* If you also maintain a URL-prefix property (`https://theideashelfph.com/`), set `GOOGLE_SITE_VERIFICATION` in Cloud Run environment variables so the `<meta name="google-site-verification" content="..." />` tag is rendered on the homepage.

2. **Re-submit `sitemap.xml`**
   - Go to **Indexing → Sitemaps**.
   - Submit `https://theideashelfph.com/sitemap.xml` (or click **Resubmit** if already listed).
   - Verify the **Status** reads **Success** and **Discovered pages** updates to **145** (reflecting the 8 newly added `/tools/category/*` pages alongside all 111 tools and 13 products).

3. **Spot-Check URL Inspection & Request Indexing for Priority Pages**
   - Inspect and click **Test Live URL** on at least 3 high-priority pages after deploying:
     - `https://theideashelfph.com/tools/salary-calculator-philippines`
     - `https://theideashelfph.com/tools/id-picture-maker`
     - `https://theideashelfph.com/tools/category/finance`
   - In **View Tested Page → HTML**, confirm the query-driven `<h1>`, 300–500 word intro, numbered steps, worked example, reference table, 5 FAQs, and `SoftwareApplication` / `BreadcrumbList` / `FAQPage` JSON-LD appear in the rendered HTML.
   - Click **Request Indexing** for the 8 new category pages (`/tools/category/finance`, `/tools/category/image`, `/tools/category/pdf`, `/tools/category/academic`, `/tools/category/business`, `/tools/category/writing`, `/tools/category/household`, `/tools/category/design`) and top flagship tools (respecting Google's daily quota).

4. **Review the "Crawled – currently not indexed" Report (7–14 Days Post-Deploy)**
   - Go to **Indexing → Pages → Why pages aren't indexed**.
   - Open **Crawled – currently not indexed** and **Discovered – currently not indexed**.
   - Previously thin tool pages that were excluded before Task 1 should begin moving into **Indexed** as Google recrawls the new server-rendered content.
   - Click **Validate Fix** on any prior soft-404 or duplicate-canonical buckets once live URL tests confirm clean HTTP 200 and self-referencing canonicals.
   - Flag any tool URL that remains stuck in **Crawled – currently not indexed** after 21 days for deeper hand-authored content expansion and additional internal links.

5. **Validate Structured Data in Rich Results Test**
   - Run [Google Rich Results Test](https://search.google.com/test/rich-results) on:
     - `https://theideashelfph.com/tools/salary-calculator-philippines`
     - `https://theideashelfph.com/tools/id-picture-maker`
     - `https://theideashelfph.com/tools/philippine-gwa-calculator`
   - Confirm zero critical errors on `SoftwareApplication`, `BreadcrumbList`, and `FAQPage`.

---

## 3. Bing Webmaster Tools & IndexNow (Manual Action Required)

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters) for `https://theideashelfph.com`.
2. Go to **Sitemaps** and verify `https://theideashelfph.com/sitemap.xml` shows **Success** with all **145** URLs.
3. Run **URL Inspection** on `/tools/salary-calculator-philippines` and `/tools/category/finance` to confirm Bing sees the full SSR content.
4. Check **Site Scan** results (scheduled/triggered earlier) and confirm zero broken links, zero duplicate titles, and zero accidental `noindex` directives.
5. *(Optional)* Trigger an IndexNow ping from `/admin` (SEO & Resources tab) for the 8 new `/tools/category/*` URLs after deploying.
