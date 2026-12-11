import {SITE_INFO, buildMailtoUrl} from './site-info.js?v=3.5';

function escapeValue(esc, value) {
  if (typeof esc !== 'function') {
    throw new TypeError('Для страниц MarketPilot требуется функция esc.');
  }
  return esc(value);
}

function pageHeading(esc, title, subtitle, extra = '') {
  const e = value => escapeValue(esc, value);
  return `<div class="page-heading"><div><h1>${e(title)}</h1><p>${e(subtitle)}</p>${extra}</div></div>`;
}

function mailEnvironment(env = {}) {
  return {
    version: env?.version ?? SITE_INFO.version,
    userAgent: env?.userAgent ?? 'не определён'
  };
}

function contactActions(esc, env = {}) {
  const e = value => escapeValue(esc, value);
  const mailEnv = mailEnvironment(env);
  const errorHref = buildMailtoUrl('error', mailEnv);
  const ideaHref = buildMailtoUrl('idea', mailEnv);
  return `<div class="contact-actions inline-actions">
    <a class="primary" href="${e(errorHref)}">Написать об ошибке</a>
    <a class="secondary" href="${e(ideaHref)}">Предложить идею</a>
    <button class="secondary" type="button" data-copy-email>Скопировать адрес</button>
  </div>`;
}

export function aboutPage(esc) {
  const e = value => escapeValue(esc, value);
  return `${pageHeading(esc, 'О проекте', 'Бесплатные финансовые инструменты для продавцов Wildberries и Ozon.')}
    <div class="section-grid info-grid">
      <section class="panel legal">
        <h3>Что такое MarketPilot</h3>
        <p>${e(SITE_INFO.name)} — бесплатные финансовые калькуляторы для продавцов Wildberries и Ozon: прибыль, юнит-экономика, комиссии, логистика, реклама и маржинальность. Расчёты остаются в вашем браузере.</p>
      </section>
      <section class="panel legal">
        <h3>Для кого</h3>
        <p>Сервис создан для продавцов, которые хотят самостоятельно считать экономику товара и хранить отчёты у себя, без регистрации.</p>
      </section>
      <section class="panel legal">
        <h3>Как это работает</h3>
        <ul class="info-list">
          <li>Расчёты и отчёты хранятся на вашем устройстве и не отправляются на сервер.</li>
          <li>Тарифы и комиссии вы вводите вручную по данным личного кабинета: официальные тарифы сервис не подставляет.</li>
          <li>Все расчёты выполняются в рублях.</li>
        </ul>
      </section>
      <section class="panel legal">
        <h3>Создатель</h3>
        <p>Проект создаёт и развивает ${e(SITE_INFO.author)}.</p>
      </section>
      <section class="panel legal">
        <h3>Версия</h3>
        <p>Версия ${e(SITE_INFO.version)}. Обновлено: ${e(SITE_INFO.updatedAt)}.</p>
      </section>
    </div>
    <section class="panel legal">
      <h3>Важно</h3>
      <p>${e(SITE_INFO.name)} не является официальным сервисом Wildberries или Ozon.</p>
      <a class="small-btn" href="#/disclaimer" data-page="disclaimer">Отказ от ответственности</a>
      <div class="contact-actions inline-actions about-links">
        <a class="secondary" href="#/contacts" data-page="contacts">Контакты</a>
        <a class="secondary" href="#/privacy" data-page="privacy">Политика конфиденциальности</a>
      </div>
    </section>`;
}

export function contactsPage(esc, env = {}) {
  const e = value => escapeValue(esc, value);
  return `${pageHeading(esc, 'Контакты', 'Напишите нам, если нашли ошибку или хотите предложить идею.')}
    <div class="section-grid info-grid">
      <section class="panel legal">
        <h3>Электронная почта</h3>
        <p class="contact-address"><a href="mailto:${e(SITE_INFO.email)}">${e(SITE_INFO.email)}</a></p>
        ${contactActions(esc, env)}
      </section>
      <section class="panel legal">
        <h3>Telegram</h3>
        <p>Telegram-канал проекта: <a href="${e(SITE_INFO.telegramUrl)}" target="_blank" rel="noopener noreferrer">${e(SITE_INFO.telegramLabel)}</a></p>
      </section>
      <section class="panel legal">
        <h3>Время работы</h3>
        <p>${e(SITE_INFO.hours)}. Отвечаем ${e(SITE_INFO.responseTime)}.</p>
      </section>
      <section class="panel legal">
        <h3>Что указать в сообщении об ошибке</h3>
        <ul class="info-list">
          <li>Площадку (Wildberries или Ozon).</li>
          <li>Калькулятор или раздел.</li>
          <li>Что вы ввели.</li>
          <li>Что ожидали получить.</li>
          <li>Что получили.</li>
          <li>Браузер и устройство (версия приложения и браузер подставляются в письмо автоматически, вы можете их удалить).</li>
        </ul>
      </section>
    </div>
    <div class="callout">Не присылайте пароли, данные личных кабинетов и персональные данные.</div>`;
}

export function privacyPage(esc) {
  const e = value => escapeValue(esc, value);
  return `${pageHeading(esc, 'Политика конфиденциальности', `Как ${e(SITE_INFO.name)} обращается с данными.`, `<small class="policy-effective">Действует с ${e(SITE_INFO.policyEffective)}.</small>`)}
    <section class="panel legal">
      <h3>1. Кто отвечает за сайт</h3>
      <p>Сайт marketpilot.ru ведёт ${e(SITE_INFO.author)}. Связаться можно по адресу <a href="mailto:${e(SITE_INFO.email)}">${e(SITE_INFO.email)}</a>.</p>

      <h3>2. Какие данные хранятся в вашем браузере</h3>
      <p>Для работы приложения в вашем браузере сохраняются: отчёты, сохранённые товары, история запусков расчётов (до 200 записей), черновики калькуляторов, текущий отчёт, выбранные тема оформления и маркетплейс.</p>

      <h3>3. Где и как хранятся данные</h3>
      <p>Эти данные находятся в localStorage вашего браузера на этом устройстве. Они не отправляются на сервер и не синхронизируются между устройствами. К ним могут получить доступ другие пользователи этого же браузера и профиля. Данные пропадают при очистке данных сайта в настройках браузера, поэтому делайте резервную копию (экспорт JSON).</p>

      <h3>4. Чего сайт не делает</h3>
      <p>Сайт не требует регистрации, не сохраняет ваши расчёты и отчёты на сервере, не подключает аналитику, рекламные пиксели и сторонние сервисы шрифтов и сам не использует cookie.</p>

      <h3>5. Хостинг</h3>
      <p>Для публикации сайта используется GitHub Pages. При открытии страниц хостинг-провайдер может обрабатывать технические данные запросов, например IP-адрес, сведения о браузере и время обращения, в соответствии со своими правилами и политикой конфиденциальности. Владелец сайта не подключает собственную аналитику и не получает эти технические журналы.</p>

      <h3>6. Электронная почта</h3>
      <p>Если вы пишете на <a href="mailto:${e(SITE_INFO.email)}">${e(SITE_INFO.email)}</a>, владелец сайта получает ваше сообщение и адрес отправителя через почтовый сервис Яндекс Почта. Эти сведения используются только для ответа и улучшения проекта. Письма хранятся до ответа на обращение; дольше — с вашего согласия или по вашей просьбе. По вашей просьбе переписка удаляется: напишите на тот же адрес. Письмо с шаблоном, которое открывает сайт, содержит версию приложения и информацию о браузере; вы можете изменить или удалить эти строки до отправки. Сайт сам письма не отправляет.</p>

      <h3>7. Telegram</h3>
      <p>Ссылка на Telegram-канал <a href="${e(SITE_INFO.telegramUrl)}" target="_blank" rel="noopener noreferrer">${e(SITE_INFO.telegramLabel)}</a> ведёт на внешний сервис. При переходе действуют правила Telegram.</p>

      <h3>8. Резервные копии</h3>
      <p>Экспорт создаёт файл JSON на вашем устройстве. В нём содержатся отчёты, товары, история запусков, черновики и настройки. Храните файл в надёжном месте и импортируйте только файлы, которым доверяете.</p>

      <h3>9. Как удалить данные и ваши права</h3>
      <p>Удалите отдельные отчёты и товары в приложении или очистите данные сайта в настройках браузера. Чтобы удалить переписку, напишите на <a href="mailto:${e(SITE_INFO.email)}">${e(SITE_INFO.email)}</a>. Вы также можете запросить сведения об обработке ваших данных, потребовать их уточнения или прекращения обработки — <a href="mailto:${e(SITE_INFO.email)}">${e(SITE_INFO.email)}</a>. Ответ на запрос о предоставлении сведений направляется в течение 10 рабочих дней; при необходимости срок может быть продлён не более чем на 5 рабочих дней с мотивированным уведомлением.</p>

      <h3>10. Изменения политики</h3>
      <p>Политика может обновляться. Дата вступления в силу указана вверху страницы.</p>
    </section>`;
}

export function disclaimerPage(esc) {
  const e = value => escapeValue(esc, value);
  return `${pageHeading(esc, 'Отказ от ответственности', 'Ограничения и назначение финансовых расчётов.', `<small class="policy-effective">Действует с ${escapeValue(esc, SITE_INFO.policyEffective)}.</small>`)}
    <section class="panel legal">
      <p>Расчёты носят информационный характер и зависят от корректности введённых пользователем данных. ${e(SITE_INFO.name)} не гарантирует определённый финансовый результат.</p>
      <p>Тарифы Wildberries и Ozon, включая комиссии, логистику, хранение и дополнительные сборы, могут меняться и зависят от категории, склада, габаритов, региона и условий размещения. Проверяйте официальные значения в кабинетах продавца и документации площадок.</p>
      <p>${e(SITE_INFO.name)} не является официальным сервисом Wildberries или Ozon. Результаты не являются бухгалтерской, налоговой, юридической или инвестиционной рекомендацией.</p>
      <p>Проверяйте результаты по отчётам и личному кабинету перед принятием решений. В программе могут быть ошибки; если вы нашли ошибку, сообщите нам на странице <a href="#/contacts" data-page="contacts">«Контакты»</a>.</p>
      <p>Названия Wildberries и Ozon и связанные товарные знаки принадлежат их правообладателям и используются только для указания назначения сервиса.</p>
      <p>Сервис предоставляется «как есть», без гарантий бесперебойной работы и сохранности данных в браузере. Делайте резервные копии.</p>
      <p>Владелец сайта не несёт ответственности за решения и убытки, связанные с использованием расчётов, в той мере, в какой это допускается применимым законодательством.</p>
      <p>Сайт содержит ссылки на внешние ресурсы (например, Telegram). Их содержание мы не контролируем.</p>
    </section>`;
}

export function feedbackModal(esc, env = {}) {
  const e = value => escapeValue(esc, value);
  return `<div class="modal-head">
      <h2>Сообщить об ошибке или предложить идею</h2>
      <button class="icon-btn" type="button" data-close aria-label="Закрыть окно">✕</button>
    </div>
    <p>Выберите тему, и откроется письмо с готовым шаблоном. Если письмо не открылось, скопируйте адрес и напишите нам из своей почты.</p>
    <p class="contact-address">${e(SITE_INFO.email)}</p>
    ${contactActions(esc, env)}
    <p class="note">${e(SITE_INFO.hours)}. Отвечаем ${e(SITE_INFO.responseTime)}.</p>
    <div class="callout">Не присылайте пароли, данные личных кабинетов и персональные данные.</div>
    <div class="modal-actions"><button class="secondary" type="button" data-close>Отмена</button></div>`;
}
