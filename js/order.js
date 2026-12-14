// =====================================================
// order.js — страница заказа: состав, оплата и ОТСЛЕЖИВАНИЕ.
// Статусы меняются сами (shop-core.js → orders.tick): оформлен → оплачен →
// собираем → передан в доставку → в пути → доставлен. На каждом шаге приходит уведомление.
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  const page = document.getElementById('order-page');
  if (!Shop || !page) return;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const account = Shop.user();
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const OFFICE = 'Москва, ул. Новослободская, д. 18';

  // Гость остаётся на странице: ему доступна форма заявки.
  if (!account) return;

  let order = Shop.orders.get(id);
  const allowed = order && (order.email === account.email || account.role === 'admin');
  if (!allowed) {
    $('#order-missing').hidden = false;
    return;
  }
  page.hidden = false;
  document.title = `Заказ ${order.id} — Mongolz`;
  $('#track-next').removeAttribute('role');

  const time = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const clock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // Баннер после покупки.
  if (params.get('new') === '1') {
    const banner = $('#order-thanks');
    banner.textContent = order.payment.method === 'cash'
      ? `Спасибо за заказ! Мы подтвердим его в ближайшее время, оплата — при получении.`
      : `Спасибо за покупку! Оплата прошла успешно. Чек отправлен на ${order.email}.`;
    banner.hidden = false;
    window.history.replaceState(null, '', `order.html?id=${encodeURIComponent(order.id)}`);
  }

  function statusClass(o) {
    if (o.cancelled) return 'order-status order-status--cancel';
    return Shop.orders.isFinal(o) ? 'order-status order-status--done' : 'order-status order-status--active';
  }

  function render() {
    order = Shop.orders.get(id) || order;
    $('#order-title').textContent = `Заказ ${order.id}`;
    $('#order-meta').textContent = `Оформлен ${time.format(new Date(order.createdAt))} · ${order.country}`;
    const status = $('#order-status');
    status.className = statusClass(order);
    status.textContent = Shop.orders.statusText(order);

    renderTrack();
    renderItems();
    renderMoney();
    renderShip();

    const cancel = $('#order-cancel');
    cancel.hidden = !Shop.orders.canCancel(order);
    if (window.ShopRegion) window.ShopRegion.apply();
  }

  function renderTrack() {
    const list = $('#track-list');
    list.replaceChildren();
    const speed = Shop.settings.get().speed;

    order.flow.forEach((key, index) => {
      const entry = order.history.find((h) => h.key === key);
      const isDone = index <= order.stage;
      const isCurrent = !order.cancelled && index === order.stage;
      const li = el('li', `track__step${isDone ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}${order.cancelled && !isDone ? ' is-cancelled' : ''}`);
      if (isCurrent) li.setAttribute('aria-current', 'step');

      const dot = el('span', 'track__dot');
      dot.setAttribute('aria-hidden', 'true');
      dot.textContent = isDone ? '✓' : String(index + 1);
      const body = el('div', 'track__body');
      body.append(el('strong', 'track__title', Shop.stageLabel(order, key)));
      body.append(el('span', 'track__note', Shop.STAGE_TEXT[key].note));
      const when = el('span', 'track__time');
      if (entry) when.textContent = time.format(new Date(entry.ts));
      else if (!order.cancelled) {
        const next = Shop.orders.nextStep(order);
        when.textContent = next && next.key === key ? `ожидаем около ${clock.format(new Date(next.at))}` : 'впереди';
      }
      body.append(when);
      li.append(dot, body);
      list.append(li);
    });

    if (order.cancelled) {
      const li = el('li', 'track__step is-cancelled is-current');
      const dot = el('span', 'track__dot', '×');
      dot.setAttribute('aria-hidden', 'true');
      const body = el('div', 'track__body');
      body.append(el('strong', 'track__title', 'Заказ отменён'));
      body.append(el('span', 'track__time', time.format(new Date(order.cancelled.ts))));
      li.append(dot, body);
      list.append(li);
    }
    $('#track-speed').textContent = speed === 'demo'
      ? 'Демо-режим: статусы меняются каждые 1–2 минуты, чтобы можно было увидеть весь путь заказа. Переключается в админ-панели.'
      : '';
    renderCountdown();
  }

  function renderCountdown() {
    const note = $('#track-next');
    const fresh = Shop.orders.get(id) || order;
    if (fresh.cancelled) { note.textContent = 'Заказ отменён.'; return; }
    if (Shop.orders.isFinal(fresh)) { note.textContent = 'Заказ доставлен. Спасибо, что выбрали Mongolz!'; return; }
    const next = Shop.orders.nextStep(fresh);
    const seconds = Math.max(0, Math.round((next.at - Date.now()) / 1000));
    let left = `${seconds} с`;
    if (seconds >= 7200) left = `${Math.round(seconds / 3600)} ч`;
    else if (seconds >= 90) left = `${Math.round(seconds / 60)} мин`;
    note.textContent = `Следующий этап: «${next.label}» — примерно через ${left}.`;
  }

  function renderItems() {
    const list = $('#order-items');
    list.replaceChildren();
    const delivered = Shop.orders.isFinal(order) && !order.cancelled;
    order.items.forEach((item) => {
      const li = el('li', 'order-items__row');
      const img = el('img', 'order-items__image');
      img.src = item.image;
      img.alt = item.label;
      img.width = 64;
      img.height = 64;
      const info = el('div', 'order-items__info');
      const a = el('a', 'order-items__link', item.name);
      a.href = `product.html?id=${item.id}`;
      info.append(a);
      info.append(el('span', 'order-items__meta', `${item.color ? `${item.color} · ` : ''}${item.qty} × `));
      info.lastChild.insertAdjacentHTML('beforeend', Shop.priceHtml(item.price));
      if (delivered) {
        const review = el('a', 'order-items__review', 'Оставить отзыв (+50 бонусов)');
        review.href = `product.html?id=${item.id}#reviews`;
        info.append(review);
      }
      const total = el('span', 'order-items__total');
      total.innerHTML = Shop.priceHtml(item.price * item.qty);
      li.append(img, info, total);
      list.append(li);
    });
  }

  function renderMoney() {
    const p = order.prices;
    const rows = [`<div><dt>Товары</dt><dd>${Shop.priceHtml(p.subtotal)}</dd></div>`];
    if (p.qtyDiscount) rows.push(`<div class="cart-summary__discount"><dt>Скидка за количество</dt><dd>−${Shop.priceHtml(p.qtyDiscount)}</dd></div>`);
    if (p.promoDiscount) rows.push(`<div class="cart-summary__discount"><dt>Промокод ${Shop.esc(order.promo || '')}</dt><dd>−${Shop.priceHtml(p.promoDiscount)}</dd></div>`);
    rows.push(`<div><dt>Доставка</dt><dd>${p.delivery ? Shop.priceHtml(p.delivery) : 'бесплатно'}</dd></div>`);
    if (p.pointsUsed) rows.push(`<div class="cart-summary__discount"><dt>Оплата бонусами</dt><dd>−${Shop.priceHtml(p.pointsUsed)}</dd></div>`);
    $('#order-lines').innerHTML = rows.join('');
    $('#order-total').innerHTML = Shop.priceHtml(order.total);
    const paid = order.payment.status === 'paid';
    $('#order-payment').textContent = `${order.payment.label}. ${paid ? 'Оплачено.' : 'Оплата при получении.'}${p.earn && !order.cancelled ? ` Бонусов за заказ: ${p.earn}${order.earnCredited ? ' (начислены)' : ' (после получения)'}.` : ''}`;
  }

  function renderShip() {
    const dl = $('#order-ship');
    dl.replaceChildren();
    const add = (term, value) => { dl.append(el('dt', '', term), el('dd', '', value)); };
    add('Получатель', order.name);
    add('Телефон', order.phone);
    add('Способ', order.delivery.label);
    add('Адрес', order.delivery.address ? `${order.delivery.address.city}, ${order.delivery.address.street}${order.delivery.address.zip ? `, ${order.delivery.address.zip}` : ''}` : `Самовывоз: ${OFFICE}`);
    add('Срок', order.delivery.days);
  }

  $('#order-print').addEventListener('click', () => window.print());
  $('#order-invoice').href = `invoice.html?id=${encodeURIComponent(order.id)}`;
  $('#order-cancel').addEventListener('click', () => {
    if (!window.confirm('Отменить заказ? Товары вернутся на склад, а бонусы — на ваш счёт.')) return;
    const result = Shop.orders.cancel(order.id, account.role === 'admin' && order.email !== account.email ? 'admin' : 'customer');
    if (!result.ok && window.ShopNotify) window.ShopNotify.push({ type: 'error', title: 'Отменить не удалось', text: result.error });
    render();
  });

  render();
  setInterval(renderCountdown, 1000);
  document.addEventListener('shop:change', (event) => {
    if (event.detail && event.detail.key === Shop.KEYS.orders) render();
  });
  document.addEventListener('shop:region-change', render);
})();
