import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');
const pagesInfoText = readFileSync(new URL('./pages-info.js', import.meta.url), 'utf8');

const ids = [
  'appContent', 'mainNav', 'globalMarket', 'sidebar', 'menuToggle',
  'mobileBottomNav', 'mobileMore', 'menuToggle', 'sidebarClose', 'newReport', 'sidebarImport',
  'sidebarExport', 'importBtn', 'exportBtn', 'importFile', 'modalRoot',
  'toast', 'breadcrumb'
];

test('all startup controls referenced by the application exist in the page', () => {
  for (const id of ids) {
    assert.match(html, new RegExp(`\\bid=["']${id}["']`), `Missing #${id} in index.html`);
  }
});

test('import/export controls are optional and cannot abort modal/menu event registration', () => {
  assert.match(app, /\$\('#sidebarImport'\)\?\.addEventListener/);
  assert.match(app, /\$\('#sidebarExport'\)\?\.addEventListener/);
  assert.match(app, /\$\('#modalRoot'\)\?\.addEventListener\('click'/);
  assert.match(app, /document\.addEventListener\('click'/);
});

test('all sidebar open and close paths share one state helper', () => {
  assert.match(app, /function setSidebarOpen\(open\)/);
  assert.match(app, /matchMedia\?\.\('\(max-width: 760px\)'\)/);
  assert.match(app, /sidebar\.toggleAttribute\('inert',mobileMenu&&!expanded\)/);
  assert.match(app, /\$\('#sidebarClose'\)\?\.addEventListener/);
  assert.match(app, /setSidebarOpen\(!sidebar\.classList\.contains\('open'\)\)/);
});

test('modal close and cancel actions use the delegated data-close contract', () => {
  assert.match(app, /e\.target\.closest\('\[data-close\]'\)/);
  assert.match(app, /function closeModal\(\)/);
  assert.match(app, /data-close>Отмена/);
});


test('trust pages are registered in titles and rendered without the current-report banner', () => {
  for (const key of ['about', 'contacts', 'privacy', 'disclaimer']) {
    assert.match(app, new RegExp(`${key}:'`), `Missing route title for ${key}`);
    assert.match(app, new RegExp(`page==='${key}'`), `Missing page renderer for ${key}`);
  }
  assert.match(app, /\['about','contacts','privacy','disclaimer'\]\.includes\(page\)/);
});

test('all trust pages are present inside main navigation and footer navigation', () => {
  const nav = html.match(/<nav id="mainNav">([\s\S]*?)<\/nav>/)?.[1] || '';
  for (const key of ['about', 'contacts', 'privacy', 'disclaimer']) {
    assert.match(nav, new RegExp(`data-page="${key}"`), `Missing ${key} in sidebar navigation`);
    assert.match(html, new RegExp(`href="#/${key}" data-page="${key}"`), `Missing accessible footer link for ${key}`);
  }
  assert.match(nav, /<div class="nav-label spaced">О проекте<\/div>/);
  assert.match(html, /data-modal="feedback"/);
});

test('page links and copy-email controls are handled by existing delegation', () => {
  assert.match(app, /const pageLink=e\.target\.closest\('a\[data-page\]'\)/);
  assert.match(app, /e\.target\.closest\('\[data-copy-email\]'\)/);
  assert.match(app, /\$\('#modalRoot'\)\?\.addEventListener\('click',[\s\S]*?data-copy-email/);
  assert.match(app, /navigator\.clipboard\?\.writeText/);
  assert.match(app, /document\.execCommand\('copy'\)/);
  assert.match(app, /Не удалось скопировать\. Выделите адрес вручную/);
});

test('legacy demonstration feedback form and its handlers are removed from runtime code', () => {
  for (const id of ['fbCategory', 'fbText', 'fbEmail', 'fbFile', 'sendFeedback']) {
    assert.doesNotMatch(app, new RegExp(id), `Legacy feedback reference remains: ${id}`);
    assert.doesNotMatch(html, new RegExp(`id=["']${id}["']`), `Legacy feedback element remains: ${id}`);
  }
  assert.match(app, /function feedbackModal\(\)\{openModal\(feedbackModalHtml/);
  assert.match(app, /if\(e\.key==='Escape'&&modal\)\{closeModal\(\);return\}/);
});

test('export explanation and project footer metadata use the version 3.5 constants', () => {
  assert.match(app, /Экспорт JSON включает отчёты, товары, историю запусков, настройки, черновики и текущий отчёт/);
  assert.match(app, /SITE_INFO\.author/);
  assert.match(app, /SITE_INFO\.version/);
  assert.match(html, /id="footerCopyright"/);
  assert.match(html, /id="sideFootVersion"/);
});

test('all versioned module and asset URLs are consistently pinned to 3.5', () => {
  const versioned = [
    ...[...html.matchAll(/(?:src|href)="[^"]+\?v=([0-9.]+)"/g)].map(match => match[1]),
    ...[...app.matchAll(/from ['"][^'"]+\?v=([0-9.]+)['"]/g)].map(match => match[1]),
    ...[...readFileSync(new URL('./storage.js', import.meta.url), 'utf8').matchAll(/from ['"][^'"]+\?v=([0-9.]+)['"]/g)].map(match => match[1])
  ];
  assert.ok(versioned.length >= 5);
  assert.deepEqual([...new Set(versioned)], ['3.5']);
});


test('trust-page links and contact actions keep readable contrast and mobile touch targets', () => {
  assert.match(styles, /\.legal a\{color:var\(--text\);text-decoration:underline;text-decoration-color:var\(--accent\)/);
  assert.match(styles, /\.contact-actions a\.primary\{color:#fff;background:var\(--accent-strong\)\}/);
  assert.match(styles, /\.contact-actions a\.secondary\{color:var\(--text\)\}/);
  assert.match(styles, /\.contact-actions button\[data-copy-email\]\{min-height:44px\}/);
  assert.match(styles, /\.contact-actions a\.primary,\.contact-actions a\.secondary\{width:100%;min-height:44px\}/);
});


test('trust page cards and action rows have explicit separation spacing', () => {
  assert.match(styles, /\.info-grid \+ \.panel,\s*\.info-grid \+ \.callout\{margin-top:18px\}/);
  assert.match(styles, /\.legal > \.about-links\{margin-top:12px;gap:8px\}/);
  assert.match(styles, /\.legal > a\.small-btn\{display:inline-flex;[^}]*min-height:44px/);
  assert.match(styles, /\.info-grid\{grid-template-columns:minmax\(0,1fr\);row-gap:16px\}/);
  assert.match(pagesInfoText, /class="contact-actions inline-actions about-links"/);
});

test('toast replaces the previous timer so the newest notification stays visible for 2600 ms', () => {
  assert.match(app, /let toastTimer=null;function toast\(s\)\{[^}]*clearTimeout\(toastTimer\)[\s\S]*?setTimeout\([\s\S]*?2600/);
  assert.match(app, /toastTimer=setTimeout\(/);
});

test('nested modal opening preserves the original outside focus target', () => {
  assert.match(app, /function openModal\(html\)\{if\(!\$\('#modalRoot'\)\?\.firstElementChild\)modalReturnFocus=document\.activeElement;/);
  assert.match(app, /function closeModal\(\)\{\$\('#modalRoot'\)\.innerHTML='';const returnFocus=modalReturnFocus;returnFocus\?\.focus\?\.\(\);modalReturnFocus=null\}/);
});

test('download attaches its anchor before clicking and removes it while revoking the object URL', () => {
  assert.match(app, /document\.body\.appendChild\(a\);try\{a\.click\(\)\}finally\{a\.remove\(\);setTimeout\(\(\)=>URL\.revokeObjectURL\(u\),500\)\}/);
});

