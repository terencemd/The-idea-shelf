import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import {
  buildAdsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  injectMonetizationScripts,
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
  assert.match(toolHtml, /"@type":"FAQPage"/);

  const ebookMeta = resolveSeoMetadata('/products/the-radiology-sketchbook', 'https://the-idea-shelf.ai.studio');
  assert.match(ebookMeta.title, /The Radiology Sketchbook/);
  assert.equal(ebookMeta.ogType, 'book');
  const ebookHtml = injectSeoIntoHtml(templateHtml, ebookMeta);
  assert.match(ebookHtml, /"@type":"Book"/);
  assert.match(ebookHtml, /"@type":"FAQPage"/);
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

test('buildAdsTxt formats publisher ID and rejects invalid inputs', () => {
  assert.equal(
    buildAdsTxt('ca-pub-1234567890123456'),
    'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n',
  );
  assert.equal(
    buildAdsTxt('pub-1234567890123456'),
    'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n',
  );
  assert.equal(buildAdsTxt(''), null);
  assert.equal(buildAdsTxt('not-a-valid-id'), null);
});

test('injectMonetizationScripts injects GA4 and AdSense conditionally and keeps admin/myshelf ad-free', () => {
  const baseHtml = '<html><head><title>Test</title></head><body></body></html>';

  // Unconfigured: untouched
  assert.equal(injectMonetizationScripts(baseHtml, {}), baseHtml);

  // Configured public route
  const publicHtml = injectMonetizationScripts(baseHtml, {
    gaId: 'G-ABC1234567',
    adsenseClientId: 'ca-pub-1234567890123456',
    adsenseSlotFreeTool: '9876543210',
    isAdFreeRoute: false,
  });
  assert.match(publicHtml, /googletagmanager\.com\/gtag\/js\?id=G-ABC1234567/);
  assert.match(publicHtml, /send_page_view:false/);
  assert.match(publicHtml, /google-adsense-account" content="ca-pub-1234567890123456"/);
  assert.match(publicHtml, /adsbygoogle\.js\?client=ca-pub-1234567890123456/);
  assert.match(publicHtml, /"freeTool":"9876543210"/);

  // Ad-free route (/admin, /myshelf, paid apps): GA4 stays, AdSense omitted
  const adFreeHtml = injectMonetizationScripts(baseHtml, {
    gaId: 'G-ABC1234567',
    adsenseClientId: 'ca-pub-1234567890123456',
    isAdFreeRoute: true,
  });
  assert.match(adFreeHtml, /googletagmanager\.com\/gtag\/js\?id=G-ABC1234567/);
  assert.doesNotMatch(adFreeHtml, /adsbygoogle\.js/);
  assert.match(adFreeHtml, /"adsenseClientId":null/);
});

