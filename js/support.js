// =====================================================
// support.js — центр поддержки: поиск по FAQ и обращения.
// Обращения хранятся в localStorage (shop-tickets), ответ
// поддержки имитируется через небольшую задержку.
// =====================================================
(function () {
  'use strict';

  const Services = window.ShopServices;
  if (!Services || !document.getElementById('faq-list')) return;
  const KEY = Services.KEYS.tickets;
  const SEQ = 'shop-ticket-seq';

  const FAQ = [
    { cat: 'delivery', q: 'Сколько идёт доставка?', a: 'Курьер по Москве — 1–2 дня, по России — 3–7 дней, в Беларусь, Казахстан и Армению — 4–8 дней, в Монголию — 7–10 дней. Точный срок зависит от страны в шапке сайта.', link: ['Доставка и оплата', 'product.html#delivery'] },
    { cat: 'delivery', q: 'Можно ли забрать заказ самому?', a: 'Да, самовывоз из офиса на Новослободской бесплатный. Заказ будет готов через 1 день, мы напишем, когда можно приезжать.', link: ['Как нас найти', 'contacts.html#route'] },
    { cat: 'delivery', q: 'Доставляете ли вы в другие страны?', a: 'Сейчас доставляем в Россию, Беларусь, Казахстан, Армению и Монголию. Международная доставка рассчитывается в калькуляторе на странице товара.' },
    { cat: 'payment', q: 'Какие способы оплаты доступны?', a: 'Банковская карта Visa, Mastercard или «Мир», СБП/QPay по QR-коду, оплата при получении и бонусы (до 30% суммы).', link: ['Оформить заказ', 'cart.html'] },
    { cat: 'payment', q: 'Можно ли оплатить бонусами?', a: 'Да. Бонусами можно покрыть до 30% стоимости заказа. Бонусы начисляются за покупки и отзывы, уровень зависит от суммы покупок.', link: ['Бонусная программа', 'account.html'] },
    { cat: 'return', q: 'Как вернуть товар?', a: 'Возврат возможен в течение 14 дней, если товар не использовался и сохранены ярлыки. Оформите заявку в разделе «Возврат и обмен» — мы присвоим номер и подскажем, как передать товар.', link: ['Возврат и обмен', 'returns.html'] },
    { cat: 'return', q: 'Когда вернутся деньги?', a: 'После получения и проверки товара возврат на карту занимает 3–5 рабочих дней. Если выбрали бонусы — они зачисляются сразу.' },
    { cat: 'return', q: 'Можно ли обменять размер?', a: 'Да, выберите в заявке на возврат «Обменять на другой размер» и укажите нужный размер в комментарии. Наличие уточнит менеджер.' },
    { cat: 'order', q: 'Как узнать статус заказа?', a: 'Откройте страницу заказа по ссылке из уведомления или в личном кабинете. Статусы обновляются автоматически: оформлен, оплачен, собирается, передан в доставку.', link: ['Личный кабинет', 'account.html'] },
    { cat: 'order', q: 'Можно ли отменить заказ?', a: 'Да, до передачи в доставку. Откройте заказ и нажмите «Отменить» — деньги вернутся на способ оплаты.' },
    { cat: 'product', q: 'Как выбрать размер дээла?', a: 'Измерьте обхват груди, талии и бёдер и откройте гид по размерам. Для дээла лучше свободная посадка: если вы между размерами, берите больший.', link: ['Гид по размерам', 'size-guide.html'] },
    { cat: 'product', q: 'Это действительно ручная работа?', a: 'Да, вещи делают мастера в Монголии. Небольшие отличия в орнаменте и оттенке — признак ручной работы, а не брак.' },
    { cat: 'account', q: 'Как зарегистрироваться?', a: 'Нажмите «Войти» в шапке и выберите регистрацию. Пароль хранится в виде соли и хеша, а не в открытом виде.', link: ['Вход и регистрация', 'login.html'] },
    { cat: 'account', q: 'Забыли пароль — что делать?', a: 'В демонстрационной версии восстановление пароля не подключено. Создайте новый аккаунт или напишите в поддержку — поможем вручную.' },
    { cat: 'account', q: 'Где хранятся мои данные?', a: 'В этом учебном проекте данные хранятся в localStorage вашего браузера: аккаунт, корзина, заказы, отзывы и новые сервисы. Они не отправляются на сервер.' },
  ];

  const faqList = document.getElementById('faq-list');
  const faqSearch = document.getElementById('faq-search');
  const faqCategory = document.getElementById('faq-category');
  const faqStatus = document.getElementById('faq-status');
  const faqEmpty = document.getElementById('faq-empty');

  const CATEGORY_NAMES = { delivery: 'Доставка', payment: 'Оплата', return: 'Возврат', order: 'Заказ', product: 'Товар', account: 'Аккаунт' };
  const normalize = (text) => String(text).toLowerCase().replace(/ё/g, 'е');

  function renderFaq() {
    const query = normalize(faqSearch.value.trim());
    const tokens = query.split(/\s+/).filter(Boolean);
    const category = faqCategory.value;

    const list = FAQ.filter((item) => {
      if (category && item.cat !== category) return false;
      const haystack = normalize(`${item.q} ${item.a} ${CATEGORY_NAMES[item.cat]}`);
      return tokens.every((token) => haystack.includes(token));
    });

    faqList.replaceChildren();
    faqEmpty.classList.toggle('svc-hidden', list.length > 0);
    faqStatus.textContent = list.length ? `Найдено вопросов: ${list.length}` : 'Ничего не найдено';

    list.forEach((item) => {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = `${item.q} · ${CATEGORY_NAMES[item.cat]}`;
      const answer = document.createElement('div');
      answer.className = 'sup-faq__answer';
      const p = document.createElement('p');
      p.textContent = item.a;
      answer.append(p);
      if (item.link) {
        const a = document.createElement('a');
        a.href = item.link[1];
        a.textContent = item.link[0];
        answer.append(a);
      }
      details.append(summary, answer);
      faqList.append(details);
    });
  }

  faqSearch.addEventListener('input', renderFaq);
  faqCategory.addEventListener('change', renderFaq);
  renderFaq();

  // ===============================
  // Обращения
  // ===============================
  const form = document.getElementById('ticket-form');
  const listRoot = document.getElementById('tickets-list');
  const empty = document.getElementById('tickets-empty');
  const status = document.getElementById('tickets-status');
  const counter = document.getElementById('ticket-counter');
  const message = document.getElementById('ticket-message');

  const getTickets = () => {
    const list = Services.read(KEY, []);
    return Array.isArray(list) ? list : [];
  };
  const saveTickets = (list) => Services.write(KEY, list);

  function emailValid(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
  }

  function setStatus(text, error) {
    status.textContent = text || '';
    status.classList.toggle('svc-form-status--error', Boolean(error));
    status.classList.toggle('svc-form-status--ok', !error && Boolean(text));
  }

  function setError(id, text) {
    const error = document.getElementById(id);
    if (!error) return;
    error.textContent = text || '';
    error.hidden = !text;
  }

  function dateText(ts) {
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
  }

  function statusBadge(ticket) {
    if (ticket.status === 'closed') return '<span class="svc-badge">Закрыто</span>';
    if (ticket.status === 'progress') return '<span class="svc-badge svc-badge--warn">В работе</span>';
    return '<span class="svc-badge svc-badge--ok">Открыто</span>';
  }

  function renderTickets() {
    const tickets = getTickets();
    listRoot.replaceChildren();
    empty.hidden = tickets.length > 0;

    tickets.forEach((ticket) => {
      const card = document.createElement('article');
      card.className = 'sup-ticket';
      card.dataset.ticketId = ticket.id;

      const messages = ticket.messages.map((item) => `
        <div class="sup-msg sup-msg--${item.from === 'support' ? 'support' : 'client'}">
          <span class="sup-msg__meta">${item.from === 'support' ? 'Поддержка Mongolz' : Services.esc(ticket.name)} · ${dateText(item.ts)}</span>
          ${Services.esc(item.text)}
        </div>`).join('');

      card.innerHTML = `
        <div class="sup-ticket__head">
          <div>
            <h3 class="sup-ticket__id">${Services.esc(ticket.id)} ${statusBadge(ticket)}</h3>
            <p class="sup-ticket__subject">${Services.esc(ticket.subject)} · ${CATEGORY_NAMES[ticket.category] || ticket.category} · ${Services.esc(ticket.email)}</p>
          </div>
          ${ticket.status !== 'closed' ? '<button class="button button--ghost" type="button" data-ticket-close>Закрыть</button>' : ''}
        </div>
        <div class="sup-ticket__messages">${messages}</div>
        ${ticket.status !== 'closed' ? `
          <form class="sup-reply" data-ticket-reply>
            <label class="svc-sr" for="reply-${ticket.id}">Ответ в обращение ${Services.esc(ticket.id)}</label>
            <input class="svc-input" id="reply-${ticket.id}" name="reply" type="text" maxlength="500" placeholder="Добавить сообщение…" autocomplete="off">
            <button class="button button--primary" type="submit">Отправить</button>
          </form>` : ''}`;
      listRoot.append(card);
    });
  }

  function addSupportReply(ticket, text) {
    ticket.messages.push({ from: 'support', text, ts: Date.now() });
    ticket.status = 'progress';
    ticket.updatedAt = Date.now();
    const list = getTickets();
    const index = list.findIndex((item) => item.id === ticket.id);
    if (index >= 0) list[index] = ticket;
    saveTickets(list);
    renderTickets();
  }

  message.addEventListener('input', () => {
    counter.textContent = `${message.value.length} / 1200`;
  });

  function fillUser() {
    const user = Services.currentUser();
    if (!user) return;
    const name = document.getElementById('ticket-name');
    const email = document.getElementById('ticket-email');
    if (name && !name.value) name.value = user.name || '';
    if (email && !email.value) email.value = user.email || '';
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    ['ticket-name-error', 'ticket-email-error', 'ticket-subject-error', 'ticket-message-error', 'ticket-consent-error'].forEach((id) => setError(id, ''));

    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const subject = form.elements.subject.value.trim();
    const text = form.elements.message.value.trim();
    const consent = form.elements.consent.checked;
    let firstInvalid = null;

    if (name.length < 2) { setError('ticket-name-error', 'Введите имя (не менее 2 символов).'); firstInvalid = firstInvalid || form.elements.name; }
    if (!emailValid(email)) { setError('ticket-email-error', 'Введите e-mail в формате example@mail.ru.'); firstInvalid = firstInvalid || form.elements.email; }
    if (subject.length < 5) { setError('ticket-subject-error', 'Опишите тему хотя бы в 5 символах.'); firstInvalid = firstInvalid || form.elements.subject; }
    if (text.length < 10) { setError('ticket-message-error', 'Опишите вопрос подробнее (не менее 10 символов).'); firstInvalid = firstInvalid || message; }
    if (!consent) { setError('ticket-consent-error', 'Подтвердите согласие на обработку данных.'); firstInvalid = firstInvalid || form.elements.consent; }

    if (firstInvalid) {
      setStatus('Проверьте отмеченные поля.', true);
      firstInvalid.focus();
      return;
    }

    const seq = Number(Services.read(SEQ, 0)) + 1;
    Services.write(SEQ, seq);
    const ticket = {
      id: `MZ-T-${1000 + seq}`,
      name,
      email,
      category: form.elements.category.value,
      order: form.elements.order.value.trim(),
      subject,
      priority: form.elements.priority.value,
      status: 'open',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [{ from: 'client', text, ts: Date.now() }],
    };
    const list = getTickets();
    list.unshift(ticket);
    saveTickets(list);
    form.reset();
    counter.textContent = '0 / 1200';
    fillUser();
    renderTickets();
    setStatus(`Обращение ${ticket.id} создано. Ответ появится здесь и в уведомлениях.`);
    document.getElementById('tickets-title').scrollIntoView({ behavior: 'smooth', block: 'start' });

    setTimeout(() => {
      addSupportReply(ticket, `Спасибо, ${ticket.name}! Мы получили обращение ${ticket.id}. Обычно отвечаем в течение 24 часов; по срочным вопросам с высоким приоритетом — быстрее.`);
      Services.notify({
        type: 'order',
        title: `Ответ по обращению ${ticket.id}`,
        text: 'Поддержка приняла обращение и уточнит детали.',
        href: 'support.html',
        linkText: 'Открыть переписку',
      });
      setStatus(`По обращению ${ticket.id} пришёл ответ поддержки.`);
    }, 1400);
  });

  listRoot.addEventListener('click', (event) => {
    const card = event.target.closest('[data-ticket-id]');
    if (!card) return;
    if (!event.target.closest('[data-ticket-close]')) return;

    const list = getTickets();
    const ticket = list.find((item) => item.id === card.dataset.ticketId);
    if (!ticket) return;
    ticket.status = 'closed';
    ticket.updatedAt = Date.now();
    ticket.messages.push({ from: 'support', text: 'Обращение закрыто по инициативе клиента. Если вопрос вернётся — создайте новое обращение.', ts: Date.now() });
    saveTickets(list);
    renderTickets();
    setStatus(`Обращение ${ticket.id} закрыто.`);
  });

  listRoot.addEventListener('submit', (event) => {
    const replyForm = event.target.closest('[data-ticket-reply]');
    if (!replyForm) return;
    event.preventDefault();
    const card = replyForm.closest('[data-ticket-id]');
    const input = replyForm.elements.reply;
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    const list = getTickets();
    const ticket = list.find((item) => item.id === card.dataset.ticketId);
    if (!ticket) return;
    ticket.messages.push({ from: 'client', text, ts: Date.now() });
    ticket.status = 'open';
    ticket.updatedAt = Date.now();
    saveTickets(list);
    renderTickets();
    setStatus(`Сообщение добавлено в ${ticket.id}.`);

    setTimeout(() => {
      addSupportReply(ticket, 'Спасибо за уточнение! Передали информацию менеджеру. Если понадобится дополнительная деталь, напишем здесь.');
    }, 1400);
  });

  fillUser();
  renderTickets();
})();
