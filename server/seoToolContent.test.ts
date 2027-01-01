import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { ALL_TOOLS, TOOL_CATEGORIES } from '../src/data/tools.ts';
import { getToolRichContent, CATEGORY_SEO_CONTENT } from '../src/data/toolContent/index.ts';
import {
  buildRobotsTxt,
  buildSitemapXml,
  getCanonicalRedirectPath,
  injectSeoIntoHtml,
  resolveSeoMetadata,
} from './seo.ts';

const TEMPLATE_HTML = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');

test('every one of the 111 tools has rich content with steps, example, 5 FAQs, and 3-5 sibling links', () => {
  assert.equal(ALL_TOOLS.length, 111);
  for (const tool of ALL_TOOLS) {
    const content = getToolRichContent(tool.slug);
    assert.ok(content, `Missing rich content for ${tool.slug}`);
    assert.ok(content.h1.length >= 10, `H1 too short for ${tool.slug}`);
    assert.ok(content.seoTitle.includes('| The Idea Shelf'), `Title missing brand for ${tool.slug}`);
    assert.ok(
      content.metaDescription.length >= 120 && content.metaDescription.length <= 165,
      `Meta description out of bounds for ${tool.slug}`,
    );
    assert.ok(content.intro.length >= 3, `Intro too short for ${tool.slug}`);
    assert.ok(content.steps.length >= 3, `Steps too short for ${tool.slug}`);
    assert.ok(content.example.title && content.example.resultSummary, `Missing example for ${tool.slug}`);
    assert.equal(content.faq.length, 5, `Expected 5 FAQs for ${tool.slug}`);
    assert.ok(content.related.length >= 3 && content.related.length <= 5, `Expected 3-5 related links for ${tool.slug}`);
  }
});

test('resolveSeoMetadata + injectSeoIntoHtml renders full SSR tool content, breadcrumbs, table, FAQs, and JSON-LD without noindex', () => {
  const meta = resolveSeoMetadata(
    '/tools/salary-calculator-philippines?utm_source=test&ref=123',
    'https://theideashelfph.com',
  );
  assert.equal(meta.canonicalUrl, 'https://theideashelfph.com/tools/salary-calculator-philippines');
  assert.equal(meta.noindex, undefined);

  const html = injectSeoIntoHtml(TEMPLATE_HTML, meta);
  assert.match(html, /<link rel="canonical" href="https:\/\/theideashelfph\.com\/tools\/salary-calculator-philippines" \/>/);
  assert.doesNotMatch(html, /noindex/i);
  assert.match(html, /<h1>Compute Net Take-Home Pay in the Philippines \(2026\)<\/h1>/);
  assert.match(html, /Worked Example:/);
  assert.match(html, /<table>/);
  assert.match(html, /https:\/\/www\.bir\.gov\.ph\//);
  assert.match(html, /"@type":"SoftwareApplication"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /"@type":"FAQPage"/);
});

test('all 8 category pages render SSR HTML and appear in sitemap.xml with lastmod', () => {
  assert.equal(TOOL_CATEGORIES.length, 8);
  assert.equal(Object.keys(CATEGORY_SEO_CONTENT).length, 8);
  const xml = buildSitemapXml('https://theideashelfph.com', '2026-12-31');

  for (const cat of TOOL_CATEGORIES) {
    const url = `https://theideashelfph.com/tools/category/${cat.id}`;
    assert.ok(xml.includes(`<loc>${url}</loc>`), `Sitemap missing category ${url}`);
    const meta = resolveSeoMetadata(`/tools/category/${cat.id}`, 'https://theideashelfph.com');
    assert.equal(meta.canonicalUrl, url);
    assert.equal(meta.noindex, undefined);
    const html = injectSeoIntoHtml(TEMPLATE_HTML, meta);
    assert.doesNotMatch(html, /noindex/i);
    assert.match(html, /<h1/);
  }

  for (const tool of ALL_TOOLS) {
    const url = `https://theideashelfph.com/tools/${tool.slug}`;
    assert.ok(xml.includes(`<loc>${url}</loc>`), `Sitemap missing tool ${url}`);
  }
});

test('getCanonicalRedirectPath normalizes trailing slashes and legacy tool ID aliases', () => {
  assert.equal(getCanonicalRedirectPath('/tools/philippine-salary-calculator'), '/tools/salary-calculator-philippines');
  assert.equal(getCanonicalRedirectPath('/tools/salary-calculator-philippines/'), '/tools/salary-calculator-philippines');
  assert.equal(getCanonicalRedirectPath('/tools/category/finance/'), '/tools/category/finance');
  assert.equal(getCanonicalRedirectPath('/tools/salary-calculator-philippines'), null);
  assert.equal(getCanonicalRedirectPath('/'), null);
});

test('robots.txt allows crawling and references sitemap.xml on canonical host', () => {
  const robots = buildRobotsTxt('https://theideashelfph.com');
  assert.match(robots, /Allow: \//);
  assert.match(robots, /Sitemap: https:\/\/theideashelfph\.com\/sitemap\.xml/);
});
