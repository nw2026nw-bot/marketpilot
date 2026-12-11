import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = p => readFileSync(resolve(root, p), 'utf8');
const required = [
  ['calculators/wildberries-profit/index.html', 'https://marketpilot.ru/calculators/wildberries-profit/', '#/profit?market=wb'],
  ['calculators/ozon-profit/index.html', 'https://marketpilot.ru/calculators/ozon-profit/', '#/profit?market=oz'],
  ['calculators/unit-economics/index.html', 'https://marketpilot.ru/calculators/unit-economics/', '#/unit'],
  ['calculators/commissions/index.html', 'https://marketpilot.ru/calculators/commissions/', '#/commission'],
  ['calculators/logistics/index.html', 'https://marketpilot.ru/calculators/logistics/', '#/logistics'],
  ['calculators/margin/index.html', 'https://marketpilot.ru/calculators/margin/', '#/margin'],
  ['knowledge/index.html', 'https://marketpilot.ru/knowledge/', '#/dashboard'],
  ['knowledge/how-to-calculate-profit/index.html', 'https://marketpilot.ru/knowledge/how-to-calculate-profit/', '#/profit'],
  ['knowledge/unit-economics-guide/index.html', 'https://marketpilot.ru/knowledge/unit-economics-guide/', '#/unit'],
  ['knowledge/marketplace-commission/index.html', 'https://marketpilot.ru/knowledge/marketplace-commission/', '#/commission'],
  ['legal/privacy/index.html', 'https://marketpilot.ru/legal/privacy/', '#/'],
  ['legal/disclaimer/index.html', 'https://marketpilot.ru/legal/disclaimer/', '#/']
];

test('all requested SEO pages exist and have unique canonical, title, description and one H1', () => {
  const canonicals = new Set();
  const titles = new Set();
  for (const [file, canonical] of required) {
    assert.ok(existsSync(resolve(root, file)), `Missing ${file}`);
    const html = read(file);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/ )?.[1];
    const canon = html.match(/<link rel="canonical" href="([^"]+)"/ )?.[1];
    assert.ok(title && title.length > 10, `Missing/short title in ${file}`);
    assert.ok(description && description.length > 50, `Missing/short description in ${file}`);
    assert.equal(canon, canonical, `Wrong canonical in ${file}`);
    assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, `Expected one H1 in ${file}`);
    assert.ok(!canonicals.has(canon), `Duplicate canonical ${canon}`);
    assert.ok(!titles.has(title), `Duplicate title ${title}`);
    canonicals.add(canon); titles.add(title);
  }
});

test('calculator SEO pages link into the corresponding existing app routes', () => {
  for (const [file, , route] of required.slice(0, 6)) {
    const html = read(file);
    assert.ok(html.includes(`index.html${route}`), `${file} does not link to ${route}`);
  }
});

test('SEO pages use only relative internal assets and no third-party scripts or fonts', () => {
  for (const [file] of required) {
    const html = read(file);
    assert.ok(html.includes('styles.css?v=3.5'), `${file} missing shared stylesheet`);
    assert.ok(html.includes('favicon.ico'), `${file} missing favicon`);
    assert.doesNotMatch(html, /<script[^>]+src=/i, `${file} has an external script`);
    assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|cloudflareinsights|googletagmanager|google-analytics/i, `${file} has a third-party resource`);
    assert.doesNotMatch(html, /(?:href|src)="\/(?!\/)/, `${file} uses a root-absolute path`);
  }
});

test('relative stylesheet, favicon and app links resolve from every SEO page', () => {
  for (const [file] of required) {
    const html = read(file);
    const refs = [...html.matchAll(/(?:href|src)="([^\"]+)"/g)].map(m => m[1]);
    for (const ref of refs) {
      if (/^(https?:|mailto:|#)/i.test(ref) || ref.startsWith('index.html#/')) continue;
      const clean = ref.split('?')[0].split('#')[0];
      if (!clean || clean.endsWith('/')) continue;
      assert.ok(existsSync(resolve(root, dirname(file), clean)), `${file}: broken relative link ${ref}`);
    }
  }
});

test('sitemap contains exactly the canonical public URL set without duplicates', () => {
  const xml = read('sitemap.xml');
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
  const listed = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const expected = ['https://marketpilot.ru/', ...required.slice(0, 10).map(x => x[1]), required[10][1], required[11][1]];
  assert.equal(listed.length, expected.length);
  assert.deepEqual(new Set(listed), new Set(expected));
  assert.equal(new Set(listed).size, listed.length);
  assert.doesNotMatch(xml, /<lastmod>|<priority>|<changefreq>/);
});

test('robots allows public pages and points at the canonical sitemap', () => {
  const robots = read('robots.txt');
  assert.match(robots, /User-agent:\s*\*/);
  assert.match(robots, /Allow:\s*\//);
  assert.match(robots, /Sitemap:\s*https:\/\/marketpilot\.ru\/sitemap\.xml/);
  assert.doesNotMatch(robots, /Disallow:\s*\/(?:calculators|knowledge|legal)/);
});

test('GitHub Pages markers, custom domain and favicon are present', () => {
  assert.equal(read('CNAME').trim(), 'marketpilot.ru');
  assert.ok(existsSync(resolve(root, '.nojekyll')));
  assert.ok(existsSync(resolve(root, 'favicon.ico')));
  assert.ok(existsSync(resolve(root, 'favicon.svg')));
  assert.ok(existsSync(resolve(root, '404.html')));
});

test('old sitemap paths remain available as noindex compatibility pages', () => {
  for (const [legacy, canonical] of [
    ['calculator/index.html', 'calculators/wildberries-profit/'],
    ['unit-economics/index.html', 'calculators/unit-economics/'],
    ['commissions/index.html', 'calculators/commissions/'],
    ['logistics/index.html', 'calculators/logistics/']
  ]) {
    const html = read(legacy);
    assert.match(html, /name="robots" content="noindex,follow"/);
    assert.ok(html.includes(`https://marketpilot.ru/${canonical}`));
  }
});

test('app handles transient market query for SEO entry links without creating a new storage key', () => {
  const app = read('app.js');
  assert.match(app, /new URLSearchParams\(query\)\.get\('market'\)/);
  assert.match(app, /\['wb','oz'\]\.includes\(requestedMarket\)/);
  assert.match(app, /history\.replaceState\(null,'',expectedHash\)/);
  const storage = read('storage.js');
  for (const key of ['mp_products_v1','mp_history_v1','mp_reports_v2','mp_settings_v2','mp_calc_states_v1','mp_calc_results_v1','mp_active_report_v1']) {
    assert.ok(storage.includes(key), `Missing preserved localStorage key ${key}`);
  }
});

test('runtime and package version are consistently 3.5', () => {
  const site = read('site-info.js');
  const pkg = JSON.parse(read('package.json'));
  const index = read('index.html');
  const app = read('app.js');
  const storage = read('storage.js');
  const pages = read('pages-info.js');
  assert.match(site, /version: '3\.5'/);
  assert.equal(pkg.version, '3.5.0');
  for (const source of [index, app, storage, pages]) {
    const versions = [...source.matchAll(/\?v=([0-9.]+)/g)].map(m => m[1]);
    assert.ok(versions.length > 0);
    assert.deepEqual([...new Set(versions)], ['3.5']);
  }
});

test('SEO styles include color-mix fallbacks and mobile single-column layout', () => {
  const css = read('styles.css');
  assert.match(css, /\.seo-hero\{[^}]*background:linear-gradient\(120deg,var\(--ambient\),var\(--surface-2\) 75%\)/);
  assert.match(css, /html\[data-theme=\"light\"\] body\.seo-page\{[^}]*var\(--ambient\),transparent 44%/);
  assert.match(css, /@media\(max-width:760px\)\{[\s\S]*?\.seo-link-grid\{grid-template-columns:1fr/);
  assert.match(css, /@media\(max-width:760px\)\{[\s\S]*?\.seo-app-prompt\{flex-direction:column/);
});

test('privacy page describes planned GitHub Pages hosting and does not still name Cloudflare Pages', () => {
  assert.match(read('pages-info.js'), /GitHub Pages/);
  assert.doesNotMatch(read('pages-info.js'), /Cloudflare Pages/);
  assert.match(read('legal/privacy/index.html'), /GitHub Pages/);
  assert.doesNotMatch(read('legal/privacy/index.html'), /Cloudflare Pages/);
});

test('standalone legal SEO pages show the current policy effective date', () => {
  for (const file of ['legal/privacy/index.html', 'legal/disclaimer/index.html']) {
    const html = read(file);
    assert.ok(html.includes('Действует с 10 декабря 2026 года.'), `${file} has a stale policy date`);
    assert.ok(!html.includes('Действует с 6 декабря 2026 года.'), `${file} still contains the previous policy date`);
  }
});

