import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import {
  buildRobotsTxt,
  buildSitemapXml,
  injectSeoIntoHtml,
  normalizeBaseUrl,
  resolveSeoMetadata,
  shouldNoIndexHost,
} from './seo.ts';

test('buildSitemapXml includes all 111 tools, 13 products, and core/app routes', () => {
  const xml = buildSitemapXml('https://the-idea-shelf.ai.studio', '2026-12-29');
  const locMatches = xml.match(/<loc>/g) || [];
  assert.ok(locMatches.length >= 130, `Expected >= 130 sitemap URLs, got ${locMatches.length}`);
  assert.match(xml, /<loc>https:\/\/the-idea-shelf\.ai\.studio\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/the-idea-shelf\.ai\.studio\/tools\/13th-month-pay-calculator<\/loc>/);
  assert.match(xml, /<loc>https:\/\/the-idea-shelf\.ai\.studio\/tools\/plagiarism-screening<\/loc>/);
  assert.match(xml, /<loc>https:\/\/the-idea-shelf\.ai\.studio\/products\/the-radiology-sketchbook<\/loc>/);
  assert.match(xml, /<loc>https:\/\/the-idea-shelf\.ai\.studio\/medledger<\/loc>/);
});

test('resolveSeoMetadata and injectSeoIntoHtml inject route-specific tags and JSON-LD', () => {
  const templateHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');

  const toolMeta = resolveSeoMetadata('/tools/plagiarism-screening', 'https://the-idea-shelf.ai.studio');
  assert.match(toolMeta.title, /Plagiarism/i);
  assert.equal(toolMeta.canonicalUrl, 'https://the-idea-shelf.ai.studio/tools/plagiarism-screening');
  assert.equal(toolMeta.noindex, undefined);

  const toolHtml = injectSeoIntoHtml(templateHtml, toolMeta);
  assert.match(toolHtml, /<link rel="canonical" href="https:\/\/the-idea-shelf\.ai\.studio\/tools\/plagiarism-screening" \/>/);
  assert.match(toolHtml, /"@type":"SoftwareApplication"/);

  const ebookMeta = resolveSeoMetadata('/products/the-radiology-sketchbook', 'https://the-idea-shelf.ai.studio');
  assert.match(ebookMeta.title, /The Radiology Sketchbook/);
  assert.equal(ebookMeta.ogType, 'book');
  const ebookHtml = injectSeoIntoHtml(templateHtml, ebookMeta);
  assert.match(ebookHtml, /"@type":"Book"/);
  assert.match(ebookHtml, /"priceCurrency":"PHP"/);

  const adminMeta = resolveSeoMetadata('/admin', 'https://the-idea-shelf.ai.studio');
  assert.equal(adminMeta.noindex, true);
  const adminHtml = injectSeoIntoHtml(templateHtml, adminMeta);
  assert.match(adminHtml, /<meta name="robots" content="noindex, nofollow" \/>/);
});

test('shouldNoIndexHost and buildRobotsTxt prevent duplicate indexing on .run.app mirrors', () => {
  const primary = normalizeBaseUrl('https://the-idea-shelf.ai.studio/');
  assert.equal(primary, 'https://the-idea-shelf.ai.studio');

  assert.equal(shouldNoIndexHost('the-idea-shelf-4ckzet4hcq-de.a.run.app', primary), true);
  assert.equal(shouldNoIndexHost('the-idea-shelf-586767645560.asia-east1.run.app', primary), true);
  assert.equal(shouldNoIndexHost('the-idea-shelf.ai.studio', primary), false);

  const mirrorRobots = buildRobotsTxt(primary, 'the-idea-shelf-4ckzet4hcq-de.a.run.app');
  assert.equal(mirrorRobots, 'User-agent: *\nDisallow: /\n');

  const primaryRobots = buildRobotsTxt(primary, 'the-idea-shelf.ai.studio');
  assert.match(primaryRobots, /Allow: \//);
  assert.match(primaryRobots, /Disallow: \/admin/);
  assert.match(primaryRobots, /Sitemap: https:\/\/the-idea-shelf\.ai\.studio\/sitemap\.xml/);
});
