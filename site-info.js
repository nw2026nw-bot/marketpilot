export const SITE_INFO = Object.freeze({
  name: 'MarketPilot',
  version: '3.5',
  updatedAt: '10 декабря 2026 года',
  policyEffective: '10 декабря 2026 года',
  author: 'Artur Martirosyan',
  email: 'Norvindow@yandex.ru',
  telegramUrl: 'https://t.me/marketpilot_tg',
  telegramLabel: 't.me/marketpilot_tg',
  hours: '10:00–23:00 по московскому времени',
  responseTime: 'в течение недели'
});

export function buildMailtoUrl(topic, env = {}) {
  const selectedTopic = topic === 'idea' ? 'idea' : 'error';
  const version = String(env?.version ?? SITE_INFO.version).trim() || SITE_INFO.version;
  const suppliedUserAgent = String(env?.userAgent ?? '').trim();
  const userAgent = suppliedUserAgent.slice(0, 200) || 'не определён';
  const subject = selectedTopic === 'idea'
    ? `${SITE_INFO.name}: идея`
    : `${SITE_INFO.name}: ошибка`;
  const bodyLines = selectedTopic === 'idea'
    ? [
        'Здравствуйте!',
        '',
        'Опишите вашу идею:',
        '',
        '',
        'Какую задачу она решает:',
        '',
        '',
        '— Служебная информация (можно удалить) —',
        `Версия ${SITE_INFO.name}: ${version}`,
        `Браузер: ${userAgent}`
      ]
    : [
        'Здравствуйте!',
        '',
        'Опишите проблему:',
        '',
        '',
        'Площадка (Wildberries или Ozon):',
        'Калькулятор или раздел:',
        'Что вы ввели:',
        'Что ожидали:',
        'Что получили:',
        '',
        '',
        '— Служебная информация (можно удалить) —',
        `Версия ${SITE_INFO.name}: ${version}`,
        `Браузер: ${userAgent}`
      ];
  const body = bodyLines.join('\r\n');
  return `mailto:${SITE_INFO.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
