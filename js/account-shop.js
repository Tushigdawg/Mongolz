// =====================================================
// account-shop.js — личный кабинет: покупки, бонусная программа, ссылка на админ-панель.
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  const section = document.getElementById('purchases');
  if (!Shop || !section) return;

  const account = Shop.user();
  if (!account) return; // auth.js сам перенаправит на страницу входа

  const $ = (selector, scope = document) => scope.querySelector(selector);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function renderPurchases() {
    const list = $('#purchases-list');
    const orders = Shop.orders.forUser(account.email);
    list.replaceChildren();
    $('#purchases-empty').hidden = orders.length > 0;
    $('#purchases-count').textContent = orders.length ? `Заказов: ${orders.length}` : '';

    orders.forEach((order) => {
      const li = el('li', 'orders-list__item purchase');
      const head = el('div', 'purchase__head');
      const title = el('h3', 'orders-list__title');
      const link = el('a', 'purchase__link', `Заказ ${order.id}`);
      link.href = `order.html?id=${encodeURIComponent(order.id)}`;
      title.append(link);

      const cls = order.cancelled ? 'cancel' : Shop.orders.isFinal(order) ? 'done' : 'active';
      const status = el('span', `order-status order-status--${cls}`, Shop.orders.statusText(order));
      head.append(title, status);

      const meta = el('p', 'orders-list__meta');
      const count = order.items.reduce((s, i) => s + i.qty, 0);
      meta.append(`${Shop.dateTime.format(new Date(order.createdAt))} · ${count} ${Shop.plural(count, 'товар', 'товара', 'товаров')} · `);
      meta.insertAdjacentHTML('beforeend', Shop.priceHtml(order.total));

      const items = el('p', 'orders-list__meta', order.items.map((i) => `${i.label} × ${i.qty}`).join(', '));
      const again = el('button', 'button button--secondary purchase__again', 'Повторить заказ');
      again.type = 'button';
      again.setAttribute('aria-label', `Повторить заказ ${order.id}`);
      again.addEventListener('click', () => {
        let added = 0;
        let missed = 0;
        order.items.forEach((i) => {
          const r = Shop.cart.add(i.id, i.qty, i.color);
          if (r.ok) added += r.added; else missed += 1;
        });
        if (window.ShopNotify) {
          window.ShopNotify.push({ title: 'Корзина обновлена', text: missed ? `Добавлено товаров: ${added}. Часть позиций недоступна.` : `Товары из заказа ${order.id} добавлены в корзину.`, type: 'info' });
          window.ShopNotify.replayRecent(5000);
        }
        if (added) window.location.href = 'cart.html';
      });
      const invoice = el('a', 'button button--ghost purchase__again', 'Счёт-квитанция');
      invoice.href = `invoice.html?id=${encodeURIComponent(order.id)}`;
      li.append(head, meta, items, again, ' ', invoice);
      list.append(li);
    });
    if (window.ShopRegion) window.ShopRegion.apply();
  }

  function renderLoyalty() {
    const record = Shop.loyalty.get(account.email);
    const level = Shop.loyalty.level(account.email);
    $('#loyalty-points').textContent = new Intl.NumberFormat('ru-RU').format(record.points);
    $('#loyalty-level').textContent = `Уровень «${level.current.name}»: ${level.current.rate}% бонусами с каждой покупки`;
    const bar = $('#loyalty-bar');
    bar.setAttribute('aria-valuenow', String(Math.round(level.progress)));
    $('#loyalty-fill').style.width = `${level.progress}%`;
    $('#loyalty-next').innerHTML = level.next
      ? `До уровня «${Shop.esc(level.next.name)}» осталось купить на ${Shop.priceHtml(level.toNext)}`
      : 'У вас максимальный уровень — спасибо, что вы с нами!';

    const history = $('#loyalty-history');
    history.replaceChildren();
    record.history.slice(0, 8).forEach((h) => {
      const li = el('li', 'orders-list__item loyalty__row');
      li.append(el('span', 'loyalty__text', `${Shop.dateTime.format(new Date(h.ts))} — ${h.text}`));
      li.append(el('strong', h.delta >= 0 ? 'loyalty__plus' : 'loyalty__minus', `${h.delta >= 0 ? '+' : '−'}${Math.abs(h.delta)}`));
      history.append(li);
    });
    if (window.ShopRegion) window.ShopRegion.apply();
  }

  renderPurchases();
  renderLoyalty();
  if (account.role === 'admin') $('#admin-link-card').hidden = false;

  document.addEventListener('shop:change', (event) => {
    const key = event.detail && event.detail.key;
    if (key === Shop.KEYS.orders) renderPurchases();
    if (key === Shop.KEYS.loyalty || key === Shop.KEYS.orders) renderLoyalty();
  });
  document.addEventListener('shop:region-change', () => { renderPurchases(); renderLoyalty(); });

  // Переход по ссылке #purchases сразу ставит фокус на раздел.
  if (window.location.hash === '#purchases') section.focus();
})();
