# The Idea Shelf — BUILD_STATUS.md

Last updated: 2026-12-27 (Asia/Manila)

## Completed Features
- Brand identity (`The Idea Shelf`, minimalist vector logo, Fraunces + Manrope + IBM Plex Mono typography, warm ivory/cream `#FAF4E8` / `#FCF1DD`, navy `#17243B`, muted teal `#147D78`, soft golden ochre `#E9A84A`, subtle notebook paper texture, Light/Dark mode)
- Official 14 hand-drawn notebook illustrations permanently stored under `/public/assets/aistudio/`, centralized in `/src/data/productImages.ts`, rendered at native 4:3 with `object-contain` and lazy loading across Hero, Search, Featured Products, Digital Store, StudyShelf, BusinessShelf, Product Detail, Related Products, My Shelf Wishlist, and Admin Catalog
- Sticky 3-zone header with categorized All Tools mega menu, universal search (English + Tagalog + product matching), responsive mobile drawer
- Complete **111-tool registry** across Categories A–H with honest status labels (`working`, `requires_gemini`, `requires_provider`, `review_rate`)
- **Working browser-side & deterministic tools**:
  - PDF Suite (`pdf-lib`): Merge PDF, Split PDF, Compress PDF, JPG to PDF, Scan to PDF, Rotate PDF, Organize PDF, Add Watermark, Add Page Numbers, Visual Sign PDF
  - Image Suite (Canvas + `pdf-lib`): ID Picture Maker (1x1, 2x2, 35x45mm, custom, 300 DPI 4R/A4/Letter PDF & PNG), Passport Photo Formatter, Background Remover (chroma-key), Signature Extractor (transparent PNG), Image Compressor, Image Resizer, Image Format Converter, Photo Enhancer, Photo Collage Maker, Poster Tiling Tool (multi-page PDF with cut guides), Product Photo Editor, Face Blur Tool, Image Watermark Tool
  - Finance, Household & Academic Calculators: Electricity & Water Submeter Calculators (with multi-tenant table & PDF statement download), Research Statistics Calculator (CSV import, mean/median/mode/SD/CI/Pearson r/regression/Welch t-test), Sample Size (Slovin), Philippine GWA, Salary / Tax / SSS / PhilHealth / Pag-IBIG reference calculators, 13th Month, Overtime, Loan Amortization, Car/Housing Loans, Savings, Compound Interest, Currency (manual rate), Credit Card Payoff, Profit Margin, Break-even, Aircon/Appliance Electricity, Fuel, Bill Splitter, Rental Yield, Construction Materials, Paint, Tile, Age, Date, Unit Converter
  - Design, Writing & Business Generators: Word Counter, Text to Speech, Text Case Converter, Password Generator (local Web Crypto), Random Name Picker, QR Code Generator (`qrcode`), Barcode Generator (`jsbarcode`), Color Palette Generator, Font Pairing Tool, APA Citation Generator, Reference Checker (LIVE Crossref REST API), Inventory Spreadsheet Generator (`.xlsx` via `exceljs`), Invoice / Quotation / Payslip PDF generators, Certificate PDF maker, Business Card & Invitation PNG makers
- **AI & OCR server-side tool pipeline** (`/api/ai/tool`, `/api/ai/ocr`) using `@google/genai` Interactions API (`store: false`), with strict PHP spend limits (initial PHP 100/day, PHP 1,500/month) and editable verification grid before `.xlsx` export
- **Shelf Assistant** floating chatbot (`/api/chat/assistant`) with FAQ-first retrieval and English/Filipino/Taglish support
- **Three Free Uses** server-side guest session tracking (HTTP-only HMAC-signed cookie) and Paywall modal with Starter–Business PHP credit packages (Plus recommended)
- **ShiftCraft Interactive Web App** (`#shiftcraft`, launchable from BusinessShelf and the ShiftCraft product page): local-first rotating duty roster planner with Week / 2-Week / Month views, drag-paint shift brush, employee directory, shift templates & overnight paid-hour math, custom rotating pattern generator, leave tracker with conflict blocking, deterministic conflict checker, daily notes, and landscape printing.
  - **Free Web Trial vs Paid Full License (`PHP 1,290` one-time via QR Ph)**: Trial allows up to **4 active employees**, **1-week view only**, and watermarked printouts; **2-Week / Month views, Excel/CSV/JSON backup & restore, and standalone offline HTML downloads** require an active `productEntitlements/{uid}_shiftcraft` license approved manually in Admin.
  - **Buyer-Only Watermarked Offline HTML Export** (`POST /api/shiftcraft/download`): Verifies caller Firebase ID token & Firestore entitlement server-side, returns `401`/`403` for non-buyers, and stamps buyer email, order reference, license ID, HMAC-SHA256 signature, tiled watermark, and casual copy/inspection deterrence.
- **Rentfolio Interactive Web App** (`#rentfolio`, launchable from BusinessShelf and the Rentfolio product page): local-first rental property management ledger with Properties & Units, Tenants & Leases (expiry alerts), Electric/Water Submeter Readings auto-applied to monthly rent, Maintenance Notes, Record Payment modal, and printable billing statements.
  - **Free Web Trial vs Paid Full License (`PHP 1,490` one-time via QR Ph)**: Trial allows up to **3 rental units**, **1-month ledger view**, and watermarked billing statements; **3-month/12-month views, Excel/CSV/JSON backup & restore, and buyer-only watermarked offline HTML downloads** (`POST /api/rentfolio/download`) require an active `productEntitlements/{uid}_rentfolio` license approved manually in Admin.
- **Philippine Salary & Payroll Pro Interactive Web App** (`#payroll-pro`, launchable from BusinessShelf and its product page): local-first multi-employee payroll register with editable SSS/PhilHealth/Pag-IBIG/BIR TRAIN reference rates, overtime/absence deductions, 13th month accrual, and batch payslips.
  - **Free Web Trial vs Paid Full License (`PHP 599` one-time via QR Ph)**: Trial allows up to **3 active employees** and watermarked payslips; unlimited staff, clean unwatermarked payslips, Excel/CSV/JSON exports, and buyer-only watermarked offline HTML downloads (`POST /api/payroll-pro/download`) require an active `productEntitlements/{uid}_ph-salary-payroll-pro` license (`PAY-YYYY-XXXXXXXX`).
- **Research Statistics Calculator Pro Interactive Web App** (`#stats-pro`, launchable from StudyShelf and its product page): pure-TypeScript statistical engine with CSV/TSV import, Descriptive Statistics, Pearson r & Simple Linear Regression, Welch's t-test, One-Way ANOVA, Chi-Square Test of Independence, tie-corrected Mann-Whitney U, Jarque-Bera normality checks, Brown-Forsythe (Levene) variance homogeneity check, and printable APA-style summaries.
  - **Free Web Trial vs Paid Full License (`PHP 499` one-time via QR Ph)**: Trial analyzes up to **15 rows** (Descriptive, Pearson r/Regression, Welch's t-test); unlimited rows, One-Way ANOVA, Chi-Square, Mann-Whitney U, assumption checks, Excel/CSV/JSON exports, and buyer-only watermarked offline HTML APA reports (`POST /api/stats-pro/download`) require an active `productEntitlements/{uid}_research-stats-pro` license (`RST-YYYY-XXXXXXXX`).
- **RadPhrase Studio Integration**: Linked directly to the hosted RadPhrase Studio workspace (`https://radphrase-studio.ai.studio/`) across BusinessShelf, Digital Store, and the RadPhrase Studio product detail view.
- **Real Customer Review System** (`productReviews` Firestore collection on ShiftCraft, Rentfolio, Payroll Pro & Research Stats Pro product pages): Placeholder testimonials removed completely. Verified signed-in users can submit/edit/delete 1 review per product, with `verifiedBuyer` cryptographically enforced by Firestore rules against active `productEntitlements`.
- **Digital Store catalog** with 13 product entries (4 live freemium interactive web apps + QR Ph full license unlocks, plus RadPhrase Studio linked live; remaining drafts locked until real files or approved Payhip URLs are added)
- **Firebase Auth (Google) + Firestore** persistence (`firebase-blueprint.json`, hardened `firestore.rules`, `productEntitlements` license records, `productReviews`, My Shelf favorites/wishlist/support tickets, newsletter opt-ins, real usage events)
- **QR Ph Manual Verification Payment Flow** (`/api/payments/qrph/reference`, `siteConfig/qrph`, `paymentOrders` queue with atomic admin transaction approval for credit packages, ShiftCraft, Rentfolio, Payroll Pro, and Research Stats Pro licenses — never auto-confirms payments)
- **Private AI Command Center (`/admin`)** restricted to verified `TerenceBurgo@gmail.com` with QR Ph image upload & verification queue, live integration status, AI spending controls, 111-tool status matrix, 13-product draft queue, Autopilot list, AI brief generator, and PH rate table verification screen
- **SEO**: `robots.txt`, `sitemap.xml`, OpenGraph/Twitter tags, Organization & WebApplication JSON-LD, policy pages (Privacy, Terms, Refund, Digital License, AI Disclosure)

- **Newly enabled free browser / public-API tools**:
  - `pdf-to-jpg` (`pdfjs-dist` + `jszip`, JPG/PNG + ZIP download, 100% local)
  - `extract-text-from-pdf` (`pdfjs-dist`, Copy + `.txt` download, 100% local)
  - `pdf-to-word` (`pdfjs-dist` + `docx`, real `.docx` text extraction, 100% local; complex layouts need server LibreOffice)
  - `word-to-pdf` (`mammoth` + `pdf-lib`, clean paginated PDF, 100% local; complex charts/margins need server LibreOffice)
  - `excel-to-pdf` (`exceljs` + `pdf-lib`, landscape tabular PDF up to 12 cols, 100% local)
  - `currency-converter` (`/api/tools/currency-rates` using free ExchangeRate-API Open Access with Frankfurter/ECB fallback + manual override)
  - `plagiarism-screening` includes free local Text-vs-Text Similarity Check (exact 4-word phrase + Jaccard overlap); full-web check remains disabled until `PLAGIARISM_API_KEY` is configured

## Tools Requiring External Credentials or Workers
- **AI Tools (Gemini API)**: Require `GEMINI_API_KEY` in Secrets (21 tools across writing, academic, resume/career, OCR, social captions/hashtags)
- **External Provider Tools (intentionally disabled, zero fake outputs)**:
  - `plagiarism-screening` full-web check (`PLAGIARISM_API_KEY`) — free local 2-document comparison is active
  - `ai-writing-detection` (`AI_DETECTION_API_KEY`)
- **Note on LibreOffice**: The hosted web server does not include LibreOffice headless. A desktop copy installed on a personal computer cannot be called by the cloud website; browser converters above handle basic conversions for free, while pixel-identical Office fidelity requires a dedicated server worker running headless LibreOffice.
- **Rate Review Flagged**: Philippine Salary, SSS, PhilHealth, Payroll calculators run on verified reference schedules and display disclaimers to confirm latest agency circulars before formal remittances.

## Missing API Credentials / Integrations
- `GEMINI_API_KEY` (required for live AI writing, OCR, Shelf Assistant AI, and Command Center briefs)
- `RESEND_API_KEY` (required for live transactional emails and scheduled reports)
- `PAYHIP_STORE_URL` (optional external storefront links)
- `PLAGIARISM_API_KEY` (licensed options: Copyleaks, Copyscape, or Turnitin / iThenticate API)
- `AI_DETECTION_API_KEY` (licensed options: GPTZero API, Copyleaks AI Detector, or Originality.ai API)
- `CURRENCY_API_KEY` (options: ExchangeRate-API, Open Exchange Rates, or Fixer)
- Office/PDF conversion workers (options: self-hosted LibreOffice headless worker, Adobe PDF Services API, CloudConvert, or ConvertAPI)
- PDF rasterization / text extraction workers (options: `pdfjs-dist` worker or server Poppler/MuPDF)
- `GOOGLE_ANALYTICS_ID`, `ADSENSE_CLIENT_ID` (optional; disabled until configured)

## Database & Security Status
- Provisioned: Firebase Firestore (`ai-studio-30da3e4b-4a62-42ed-aeab-598e3eaf0242`) + Google Auth
- Note: Cloud SQL Developer Edition was unavailable in the project region; transitioned cleanly to Firestore + Express backend.
- Rules written to `/firestore.rules` and schema documented in `/firebase-blueprint.json`.

## Next Implementation Tasks
1. Upload your QR Ph image, account name, and instructions in Admin → QR Ph Payments and enable checkout
2. Configure live secrets in Settings → Secrets (`GEMINI_API_KEY`, Resend, optional verification providers)
3. Upload real downloadable product files (or Payhip URLs) before switching any draft store product to `published`
4. Connect Cloud Scheduler cron to trigger daily/weekly/monthly report generation and maintenance jobs in production
5. Confirm latest SSS/PhilHealth/BIR circulars via official source links in Admin → PH Rate Tables
