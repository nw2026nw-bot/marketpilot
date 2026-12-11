import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
import {SITE_INFO, buildMailtoUrl} from './site-info.js';
import {aboutPage, contactsPage, privacyPage, disclaimerPage, feedbackModal} from './pages-info.js';

const projectDir = dirname(fileURLToPath(import.meta.url));
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[character]);
const pages = {
  about: aboutPage(esc),
  contacts: contactsPage(esc, {version: SITE_INFO.version, userAgent: 'Test Browser/1.0'}),
  privacy: privacyPage(esc),
  disclaimer: disclaimerPage(esc),
  feedback: feedbackModal(esc, {version: SITE_INFO.version, userAgent: 'Test Browser/1.0'})
};

function parseMailto(value) {
  const parsed = new URL(value);
  return {
    address: parsed.pathname,
    params: new URLSearchParams(parsed.search)
  };
}

test('SITE_INFO contains every required non-empty project value', () => {
  assert.deepEqual(Object.keys(SITE_INFO), [
    'name', 'version', 'updatedAt', 'policyEffective', 'author', 'email',
    'telegramUrl', 'telegramLabel', 'hours', 'responseTime'
  ]);
  for (const [key, value] of Object.entries(SITE_INFO)) {
    assert.equal(typeof value, 'string', `${key} must be a string`);
    assert.ok(value.trim(), `${key} must not be empty`);
  }
  assert.equal(SITE_INFO.version, '3.5');
  assert.equal(SITE_INFO.email, 'Norvindow@yandex.ru');
  assert.equal(SITE_INFO.author, 'Artur Martirosyan');
});

test('contact email is valid and uses the Yandex domain', () => {
  assert.match(SITE_INFO.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  assert.equal(SITE_INFO.email.split('@')[1], 'yandex.ru');
});

test('Telegram project link is HTTPS and matches its public label', () => {
  const telegram = new URL(SITE_INFO.telegramUrl);
  assert.equal(telegram.protocol, 'https:');
  assert.equal(telegram.hostname, 't.me');
  assert.equal(telegram.pathname, '/marketpilot_tg');
  assert.equal(SITE_INFO.telegramLabel, 't.me/marketpilot_tg');
});

test('error mailto contains the expected subject, structured template, version and browser', () => {
  const href = buildMailtoUrl('error', {version: '3.5', userAgent: 'Browser QA/2.1'});
  const {address, params} = parseMailto(href);
  const body = params.get('body');
  assert.equal(href.startsWith('mailto:'), true);
  assert.equal(address, SITE_INFO.email);
  assert.equal(params.get('subject'), 'MarketPilot: ошибка');
  assert.match(body, /Здравствуйте!\r\n\r\nОпишите проблему:/);
  for (const label of [
    'Площадка (Wildberries или Ozon):',
    'Калькулятор или раздел:',
    'Что вы ввели:',
    'Что ожидали:',
    'Что получили:'
  ]) assert.ok(body.includes(label), `Missing email field: ${label}`);
  assert.ok(body.includes(`Версия MarketPilot: ${SITE_INFO.version}`));
  assert.ok(body.includes('Браузер: Browser QA/2.1'));
  assert.match(href, /%0D%0A/);
});

test('idea mailto uses the idea subject and the correct body sections', () => {
  const {address, params} = parseMailto(buildMailtoUrl('idea', {version: '3.5', userAgent: 'Phone Browser'}));
  const body = params.get('body');
  assert.equal(address, SITE_INFO.email);
  assert.equal(params.get('subject'), 'MarketPilot: идея');
  assert.ok(body.includes('Опишите вашу идею:'));
  assert.ok(body.includes('Какую задачу она решает:'));
  assert.ok(body.includes('Версия MarketPilot: 3.5'));
  assert.ok(body.includes('Браузер: Phone Browser'));
  assert.ok(!body.includes('Площадка (Wildberries или Ozon):'));
});

test('mailto limits the user agent to 200 characters and falls back for an empty value', () => {
  const longAgent = 'A'.repeat(250);
  const longBody = parseMailto(buildMailtoUrl('error', {userAgent: longAgent})).params.get('body');
  assert.equal(longBody.split('Браузер: ')[1].length, 200);
  const emptyBody = parseMailto(buildMailtoUrl('error', {userAgent: '   '})).params.get('body');
  assert.ok(emptyBody.includes('Браузер: не определён'));
});

test('unknown mail topic safely falls back to the error template', () => {
  const expected = buildMailtoUrl('error', {version: '3.5', userAgent: 'Browser'});
  const actual = buildMailtoUrl('other', {version: '3.5', userAgent: 'Browser'});
  assert.equal(actual, expected);
});

test('pages expose the required contact, creator, version and policy information', () => {
  const allPages = Object.values(pages).join('\n');
  for (const value of [
    SITE_INFO.email,
    SITE_INFO.telegramLabel,
    SITE_INFO.author,
    SITE_INFO.updatedAt,
    SITE_INFO.policyEffective
  ]) assert.ok(allPages.includes(value), `Missing required value: ${value}`);
  assert.ok(pages.about.includes('data-page="disclaimer"'));
  assert.ok(pages.contacts.includes('data-copy-email'));
  assert.ok(pages.contacts.includes('target="_blank" rel="noopener noreferrer"'));
});

test('privacy explains local storage, hosting, email retention and data subject requests', () => {
  assert.ok(pages.privacy.includes('localStorage'));
  assert.ok(pages.privacy.includes('GitHub Pages'));
  assert.ok(pages.privacy.includes('Яндекс Почта'));
  assert.ok(pages.privacy.includes('Письма хранятся до ответа на обращение; дольше — с вашего согласия или по вашей просьбе.'));
  assert.ok(pages.privacy.includes('запросить сведения об обработке ваших данных'));
  assert.ok(pages.privacy.includes('уточнения или прекращения обработки'));
  assert.ok(pages.privacy.includes('10 рабочих дней'));
  assert.ok(pages.privacy.includes('5 рабочих дней'));
});

test('disclaimer keeps the original first three paragraphs and adds the requested clarifications', () => {
  const expectedOpening = [
    'Расчёты носят информационный характер и зависят от корректности введённых пользователем данных. MarketPilot не гарантирует определённый финансовый результат.',
    'Тарифы Wildberries и Ozon, включая комиссии, логистику, хранение и дополнительные сборы, могут меняться и зависят от категории, склада, габаритов, региона и условий размещения. Проверяйте официальные значения в кабинетах продавца и документации площадок.',
    'MarketPilot не является официальным сервисом Wildberries или Ozon. Результаты не являются бухгалтерской, налоговой, юридической или инвестиционной рекомендацией.'
  ];
  let previousIndex = -1;
  for (const paragraph of expectedOpening) {
    const index = pages.disclaimer.indexOf(`<p>${paragraph}</p>`);
    assert.ok(index > previousIndex, 'Original disclaimer paragraph missing or reordered');
    previousIndex = index;
  }
  assert.ok(pages.disclaimer.includes('на странице <a href="#/contacts" data-page="contacts">«Контакты»</a>'));
  assert.ok(pages.disclaimer.includes('предоставляется «как есть»'));
  assert.ok(pages.disclaimer.includes('в той мере, в какой это допускается применимым законодательством'));
});

test('all generated page texts avoid external font and obsolete demo wording', () => {
  const allPages = Object.values(pages).join('\n').toLowerCase();
  assert.doesNotMatch(allPages, /google fonts/);
  assert.doesNotMatch(allPages, /демонстра/);
});

test('all project files and generated pages contain no former email provider reference', () => {
  const forbiddenProviderName = ['g', 'mail'].join('');
  const projectFiles = readdirSync(projectDir, {withFileTypes: true})
    .filter(entry => entry.isFile())
    .map(entry => join(projectDir, entry.name));
  for (const file of projectFiles) {
    const contents = readFileSync(file, 'utf8').toLowerCase();
    assert.ok(!contents.includes(forbiddenProviderName), `Obsolete provider reference found in ${file}`);
  }
  for (const [name, html] of Object.entries(pages)) {
    assert.ok(!html.toLowerCase().includes(forbiddenProviderName), `Obsolete provider reference found in ${name} page`);
  }
});

test('project update and policy effective dates are 10 December 2026', () => {
  assert.equal(SITE_INFO.updatedAt, '10 декабря 2026 года');
  assert.equal(SITE_INFO.policyEffective, '10 декабря 2026 года');
});

