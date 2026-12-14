// =====================================================
// returns.js — возврат и обмен.
// 1. Поиск заказа по номеру и e-mail или выбор из своих заказов.
// 2. Выбор товаров, причина, решение.
// 3. Номер возврата, этапы и демонстрационное продвижение статуса.
// =====================================================
(function () {
  'use strict';

  const Services = window.ShopServices;
  if (!Services || !document.getElementById('return-find-form')) return;
  const KEY = Services.KEYS.returns;
  const SEQ = 'shop-return-seq';

  const findForm = document.getElementById('return-find-form');
  const select = document.getElementById('return-order-select');
  const orderInput = document.getElementById('return-order-id');
  const emailInput = document.getElementById('return-email');
  const findError = document.getElementById('return-find-error');
  const orderRoot = document.getElementById('return-order-root');
  const formPanel = document.getElementById('return-form-panel');
  const returnForm = document.getElementById('return-form');
  const status = document.getElementById('return-status');
  const listRoot = document.getElementById('returns-list');
  const empty = document.getElementById('returns-empty');

  const STAGES = [
    { key: 'created', label: 'Заявка создана', text: 'Мы получили заявку и проверим условия.' },
    { key: 'approved', label: 'Возврат одобрен', text: 'Можно передать товар курьеру или в офис.' },
    { key: 'received', label: 'Товар получен', text: 'Проверяем комплектность и состояние.' },
    { key: 'done', label: 'Возврат завершён', text: 'Деньги, бонусы или обмен оформлены.' },
  ];

  let foundOrder = null;

  const getReturns = () => {
    const list = Services.read(KEY, []);
    return Array.isArray(list) ? list : [];
  };
  const saveReturns = (list) => Services.write(KEY, list);

  function setStatus(text, error) {
    status.textContent = text || '';
    status.classList.toggle('svc-form-status--error', Boolean(error));
    status.classList.toggle('svc-form-status--ok', !error && Boolean(text));
  }

  function setFindError(message) {
    findError.textContent = message || '';
    findError.hidden = !message;
  }

  function dateText(ts) {
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ts));
  }

  function shortDate(ts) {
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
  }

  function orderStatus(order) {
    if (order.cancelled) return 'Отменён';
    return window.Shop ? window.Shop.orders.statusText(order) : 'Оформлен';
  }

  function renderOrderSelect() {
    const orders = window.Shop ? window.Shop.orders.all() : [];
    const user = Services.currentUser();
    const mine = user ? orders.filter((order) => order.email === user.email) : orders;
    select.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = mine.length ? 'Выберите заказ' : 'Заказов пока нет';
    select.append(placeholder);
    mine.forEach((order) => {
      const option = document.createElement('option');
      option.value = order.id;
      option.textContent = `${order.id} · ${dateText(order.createdAt)} · ${Services.money(order.total || order.prices.total)}`;
      select.append(option);
    });
    select.disabled = mine.length === 0;
    const hint = document.getElementById('return-orders-hint');
    if (hint) {
      hint.textContent = mine.length
        ? `Найдено заказов: ${mine.length}. Можно выбрать заказ или ввести номер вручную.`
        : 'Заказов в этом браузере нет. Оформите заказ в каталоге или введите номер вручную.';
    }
    if (mine.length === 1) {
      select.value = mine[0].id;
      orderInput.value = mine[0].id;
      emailInput.value = mine[0].email;
    }
  }

  function renderOrder(order) {
    const eligibleByDate = Date.now() - order.createdAt <= 14 * 24 * 60 * 60 * 1000;
    const eligible = !order.cancelled && eligibleByDate;
    const items = order.items.map((item) => {
      const product = Services.productById(item.id);
      const image = item.image || (product ? product.image : 'images/hero-mobile.svg');
      return `
        <div class="ret-item">
          <input type="checkbox" data-return-item value="${item.id}" ${eligible ? '' : 'disabled'} aria-label="Вернуть: ${Services.esc(item.name)}">
          <img src="${Services.esc(image)}" alt="" width="58" height="58" loading="lazy">
          <span class="ret-item__body">
            <span class="ret-item__name">${Services.esc(item.name)}</span>
            <span class="ret-item__meta">${Services.esc(item.color || '')} · ${Services.money(item.price)} × ${item.qty}</span>
          </span>
          <label class="svc-sr" for="ret-qty-${item.id}">Количество для возврата</label>
          <input class="svc-input ret-item__qty" id="ret-qty-${item.id}" type="number" min="1" max="${item.qty}" value="${item.qty}" data-return-qty ${eligible ? '' : 'disabled'}>
        </div>`;
    }).join('');

    orderRoot.innerHTML = `
      <div class="ret-order">
        <div class="ret-order__head">
          <div>
            <h3 class="ret-order__id">${Services.esc(order.id)} · ${dateText(order.createdAt)}</h3>
            <p class="svc-note">${Services.esc(order.name)} · ${Services.esc(order.email)} · ${Services.money(order.total || order.prices.total)}</p>
          </div>
          <span class="svc-badge ${eligible ? 'svc-badge--ok' : 'svc-badge--danger'}">${eligible ? 'Можно оформить возврат' : order.cancelled ? 'Заказ отменён' : 'Срок 14 дней истёк'}</span>
        </div>
        <p class="svc-note">Отметьте товары, которые хотите вернуть. Количество можно изменить.</p>
        <div class="ret-items">${items}</div>
        ${eligible ? '' : '<p class="svc-error">Этот заказ нельзя вернуть через форму. Напишите в поддержку — обсудим исключение.</p>'}
      </div>`;

    formPanel.hidden = !eligible;
    if (eligible) {
      formPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function findOrder(orderId, email) {
    const orders = window.Shop ? window.Shop.orders.all() : [];
    const order = orders.find((item) => item.id === orderId);
    if (!order) {
      setFindError('Заказ с таким номером не найден. Проверьте номер или выберите заказ из списка.');
      return;
    }
    if (email && order.email.toLowerCase() !== email.toLowerCase()) {
      setFindError('E-mail не совпадает с адресом, на который оформлен заказ.');
      return;
    }
    if (!order.cancelled && Date.now() - order.createdAt > 14 * 24 * 60 * 60 * 1000) {
      setFindError('С момента получения прошло больше 14 дней. Напишите в поддержку — рассмотрим обращение отдельно.');
    }
    setFindError('');
    foundOrder = order;
    renderOrder(order);
  }

  select.addEventListener('change', () => {
    const order = (window.Shop ? window.Shop.orders.all() : []).find((item) => item.id === select.value);
    if (!order) return;
    orderInput.value = order.id;
    emailInput.value = order.email;
    setFindError('');
  });

  findForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const orderId = select.value || orderInput.value.trim();
    const email = emailInput.value.trim() || (Services.currentUser() ? Services.currentUser().email : '');
    if (!orderId) {
      setFindError('Выберите заказ или введите его номер.');
      orderInput.focus();
      return;
    }
    if (!email) {
      setFindError('Укажите e-mail, на который оформлен заказ.');
      emailInput.focus();
      return;
    }
    findOrder(orderId, email);
  });

  // Заполняем номер и e-mail заказа из адреса return.html?order=MZ-1001.
  const queryOrder = new URLSearchParams(location.search).get('order');
  if (queryOrder) {
    orderInput.value = queryOrder;
    const order = (window.Shop ? window.Shop.orders.all() : []).find((item) => item.id === queryOrder);
    if (order) emailInput.value = order.email;
  }

  returnForm.addEventListener('submit', (event) => {
    event.preventDefault();
    setStatus('');
    if (!foundOrder) {
      setStatus('Сначала найдите заказ.', true);
      return;
    }
    const orderCard = orderRoot.querySelector('.ret-order');
    const checked = Array.from(orderCard.querySelectorAll('[data-return-item]:checked'));
    if (!checked.length) {
      setStatus('Отметьте хотя бы один товар.', true);
      orderCard.querySelector('[data-return-item]').focus();
      return;
    }
    if (!returnForm.elements.consent.checked) {
      document.getElementById('return-consent-error').hidden = false;
      document.getElementById('return-consent-error').textContent = 'Подтвердите, что товар не использовался.';
      returnForm.elements.consent.focus();
      return;
    }
    document.getElementById('return-consent-error').hidden = true;

    const items = checked.map((checkbox) => {
      const item = foundOrder.items.find((row) => String(row.id) === checkbox.value);
      const qtyInput = orderCard.querySelector(`[data-return-qty][id="ret-qty-${checkbox.value}"]`);
      const qty = Math.min(item.qty, Math.max(1, Number(qtyInput.value) || 1));
      return { id: item.id, name: item.name, price: item.price, qty, color: item.color || '', image: item.image || '' };
    });

    const amount = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const seq = Number(Services.read(SEQ, 0)) + 1;
    Services.write(SEQ, seq);
    const ret = {
      id: `RT-${new Date().getFullYear()}-${1000 + seq}`,
      orderId: foundOrder.id,
      email: foundOrder.email,
      items,
      reason: returnForm.elements.reason.value,
      resolution: returnForm.elements.resolution.value,
      comment: returnForm.elements.comment.value.trim(),
      amount,
      stage: 0,
      createdAt: Date.now(),
      history: [{ stage: 0, ts: Date.now() }],
      cancelled: false,
    };
    const list = getReturns();
    list.unshift(ret);
    saveReturns(list);
    returnForm.reset();
    document.getElementById('return-consent-error').hidden = true;
    renderReturns();
    setStatus(`Возврат ${ret.id} оформлен. Сумма к возврату: ${Services.money(amount)}.`);
    Services.notify({
      type: 'order',
      title: `Возврат ${ret.id} создан`,
      text: `Заказ ${ret.orderId}, сумма ${Services.money(amount)}. Следите за этапами на странице возврата.`,
      href: 'returns.html',
      linkText: 'Открыть возврат',
    });
    document.getElementById('my-returns-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function stageIndex(ret) {
    return Math.min(STAGES.length - 1, Number(ret.stage) || 0);
  }

  function renderReturns() {
    const list = getReturns();
    listRoot.replaceChildren();
    empty.hidden = list.length > 0;

    list.forEach((ret) => {
      const index = stageIndex(ret);
      const current = STAGES[index];
      const card = document.createElement('article');
      card.className = 'ret-card';
      card.dataset.returnId = ret.id;
      const timeline = STAGES.map((stage, i) => `
        <li class="ret-stage ${i < index ? 'is-done' : ''} ${i === index && !ret.cancelled ? 'is-current' : ''}">
          <span class="ret-stage__dot" aria-hidden="true"></span>
          <strong>${stage.label}</strong>
          <span>${i <= index && !ret.cancelled ? stage.text : 'Ожидает'}</span>
        </li>`).join('');

      card.innerHTML = `
        <div class="ret-card__head">
          <div>
            <h3 class="ret-order__id">${Services.esc(ret.id)} · ${Services.money(ret.amount)}</h3>
            <p class="svc-note">Заказ ${Services.esc(ret.orderId)} · создан ${shortDate(ret.createdAt)}</p>
          </div>
          <span class="svc-badge ${ret.cancelled ? 'svc-badge--danger' : index === STAGES.length - 1 ? 'svc-badge--ok' : index > 0 ? 'svc-badge--warn' : ''}">${ret.cancelled ? 'Отменён' : current.label}</span>
        </div>
        <p class="svc-note">${ret.items.map((item) => `${Services.esc(item.name)} — ${item.qty} шт.`).join('; ')}</p>
        <p class="svc-note">Решение: ${{ refund: 'вернуть деньги', exchange: 'обменять', bonus: 'зачислить бонусы' }[ret.resolution] || ret.resolution} · причина: ${{ size: 'не подошёл размер', look: 'не подошло по цвету или фасону', defect: 'брак или повреждение', wrong: 'пришёл не тот товар', other: 'другая причина' }[ret.reason] || Services.esc(ret.reason)}</p>
        ${ret.comment ? `<p class="svc-note">Комментарий: ${Services.esc(ret.comment)}</p>` : ''}
        <ol class="ret-timeline">${timeline}</ol>
        <div class="svc-actions">
          ${!ret.cancelled && index < STAGES.length - 1 ? '<button class="button button--secondary" type="button" data-return-advance>Продвинуть этап (демо)</button>' : ''}
          ${!ret.cancelled && index === 0 ? '<button class="button button--ghost" type="button" data-return-cancel>Отменить заявку</button>' : ''}
          ${!ret.cancelled && index === STAGES.length - 1 ? '<span class="svc-badge svc-badge--ok">Готово</span>' : ''}
        </div>`;
      listRoot.append(card);
    });
  }

  listRoot.addEventListener('click', (event) => {
    const card = event.target.closest('[data-return-id]');
    if (!card) return;
    const list = getReturns();
    const ret = list.find((item) => item.id === card.dataset.returnId);
    if (!ret) return;

    if (event.target.closest('[data-return-cancel]')) {
      ret.cancelled = true;
      ret.history.push({ stage: ret.stage, ts: Date.now(), note: 'cancelled' });
      saveReturns(list);
      renderReturns();
      Services.notify({ type: 'info', title: `Возврат ${ret.id} отменён`, text: 'Заявка отменена. Если передумаете, создайте новую.', href: 'returns.html' });
      return;
    }

    if (event.target.closest('[data-return-advance]')) {
      if (ret.stage < STAGES.length - 1) {
        ret.stage += 1;
        ret.history.push({ stage: ret.stage, ts: Date.now() });
        saveReturns(list);
        renderReturns();
        const stage = STAGES[ret.stage];
        Services.notify({
          type: ret.stage === STAGES.length - 1 ? 'success' : 'order',
          title: `Возврат ${ret.id}: ${stage.label.toLowerCase()}`,
          text: stage.text,
          href: 'returns.html',
          linkText: 'Открыть возврат',
        });
        setStatus(`Этап обновлён: ${stage.label}.`);
      }
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === KEY) renderReturns();
  });

  renderOrderSelect();
  renderReturns();
})();
