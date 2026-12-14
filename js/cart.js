// =====================================================
// cart.js — корзина на всех страницах.
// 1. Значок корзины в шапке и ссылки в подвале.
// 2. Кнопки «В корзину» (карточки, страница товара, избранное).
// 3. Остатки на складе в карточках.
// 4. Страница cart.html: список, количество, промокод, итоги, рекомендации.
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  if (!Shop) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const notify = (options) => { if (window.ShopNotify) window.ShopNotify.push(options); };
  const SVG_CART = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 4h2l2.2 11h10.6L20 8H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>';

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // ---------- Шапка и подвал ----------
  function mountHeader() {
    const anchor = $('#fav-link');
    if (!anchor || $('#cart-link')) return;
    const link = el('a', 'icon-button cart-link');
    link.id = 'cart-link';
    link.href = 'cart.html';
    link.innerHTML = `${SVG_CART}<span class="cart-link__text">Корзина</span><span class="cart-link__count" id="cart-count" hidden>0</span>`;
    anchor.after(link);
    if (window.location.pathname.split('/').pop() === 'cart.html') link.setAttribute('aria-current', 'page');
  }

  function mountFooter() {
    const list = $('nav[aria-labelledby="footer-buyers"] .site-footer__list');
    if (!list || $('[data-footer-cart]', list)) return;
    const li = el('li');
    li.dataset.footerCart = '';
    li.innerHTML = '<a href="cart.html">Корзина</a>';
    const li2 = el('li');
    li2.innerHTML = '<a href="account.html#purchases">Мои заказы</a>';
    list.prepend(li, li2);
    const account = Shop.user();
    if (account && account.role === 'admin') {
      const li3 = el('li');
      li3.innerHTML = '<a href="admin.html">Админ-панель</a>';
      list.append(li3);
    }
  }

  function updateBadge() {
    const count = Shop.cart.count();
    const badge = $('#cart-count');
    const link = $('#cart-link');
    if (!badge || !link) return;
    badge.textContent = String(count);
    badge.hidden = count === 0;
    link.setAttribute('aria-label', count ? `Корзина, товаров: ${count}` : 'Корзина');
  }

  // ---------- Кнопки «В корзину» ----------
  function productIdOf(button) {
    if (button.dataset.id) return button.dataset.id;
    const card = button.closest('.product-card');
    const link = card && card.querySelector('a[href*="product.html?id="]');
    if (link) return new URL(link.getAttribute('href'), location.href).searchParams.get('id');
    return new URLSearchParams(location.search).get('id');
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-cart-add]');
    if (!button) return;
    const id = productIdOf(button);
    let qty = 1;
    let color = '';
    if (button.dataset.optionsFrom) {
      const box = document.getElementById(button.dataset.optionsFrom);
      const q = box && box.querySelector('input[name="quantity"]');
      const c = box && box.querySelector('input[name="color"]:checked');
      qty = q ? Math.max(1, parseInt(q.value, 10) || 1) : 1;
      color = c ? c.value : '';
    }
    const result = Shop.cart.add(id, qty, color);
    if (!result.ok) {
      notify({ type: 'error', title: 'Не удалось добавить', text: result.reason, href: 'cart.html', linkText: 'Корзина' });
      return;
    }
    const name = result.product.label;
    notify({
      type: 'success',
      title: 'Добавлено в корзину',
      text: `${name} × ${result.added}${result.capped ? ` (больше нет на складе, добавили максимум)` : ''}`,
      href: 'cart.html',
      linkText: 'Перейти в корзину',
    });
    button.classList.add('is-added');
    setTimeout(() => button.classList.remove('is-added'), 900);
  });

  // Кнопка в карточках, у которых её ещё нет (каталог, избранное).
  function injectCardButtons() {
    $$('.product-card').forEach((card) => {
      const actions = $('.product-card__actions', card);
      if (!actions || $('[data-cart-add]', actions)) return;
      const link = $('a[href*="product.html?id="]', card);
      if (!link) return;
      const id = new URL(link.getAttribute('href'), location.href).searchParams.get('id');
      const product = Shop.byId(id);
      if (!product) return;
      const button = el('button', 'button button--primary', 'В корзину');
      button.type = 'button';
      button.dataset.cartAdd = '';
      button.dataset.id = id;
      button.setAttribute('aria-label', `В корзину: ${product.name}`);
      actions.append(button);
    });
  }

  // Остатки: «Осталось 3 шт.», «Нет в наличии» и блокировка кнопки.
  function paintStock() {
    $$('.product-card').forEach((card) => {
      const button = $('[data-cart-add]', card);
      const link = $('a[href*="product.html?id="]', card);
      if (!link) return;
      const id = new URL(link.getAttribute('href'), location.href).searchParams.get('id');
      if (!Shop.byId(id)) return;
      const info = Shop.stock.label(id);
      const note = $('.stock', card);
      if (note) { note.className = info.cls; note.textContent = info.text; }
      if (button) {
        const out = Shop.stock.get(id) === 0;
        button.disabled = out;
        button.textContent = out ? 'Нет в наличии' : 'В корзину';
      }
    });

    const productStock = $('#product-stock');
    const id = new URLSearchParams(location.search).get('id');
    if (productStock && Shop.byId(id)) {
      const info = Shop.stock.label(id);
      productStock.className = info.cls;
      productStock.textContent = Shop.stock.get(id) > 0 ? `${info.text}. Отправим завтра` : info.text;
      const qty = $('#product-quantity');
      if (qty) qty.max = String(Math.max(1, Math.min(10, Shop.stock.get(id))));
      const addButton = $('#product-cart-button');
      if (addButton) addButton.disabled = Shop.stock.get(id) === 0;
    }
  }

  // ---------- Страница корзины ----------
  const root = $('#cart');

  function renderCart() {
    if (!root) return;
    const active = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.focus : null;
    const lines = Shop.cart.lines();
    const list = $('#cart-list');
    const empty = $('#cart-empty');
    const summary = $('#cart-summary');
    list.replaceChildren();
    empty.hidden = lines.length > 0;
    summary.hidden = lines.length === 0;
    $('#cart-title-count').textContent = lines.length ? `${Shop.cart.count()} ${Shop.plural(Shop.cart.count(), 'товар', 'товара', 'товаров')}` : '';

    lines.forEach((line) => {
      const p = line.product;
      const li = el('li', 'cart-item');

      const img = el('img', 'cart-item__image');
      img.src = p.image;
      img.alt = p.label;
      img.width = 96;
      img.height = 96;
      img.loading = 'lazy';

      const info = el('div', 'cart-item__info');
      const title = el('h3', 'cart-item__title');
      const a = el('a', 'cart-item__link', p.name);
      a.href = `product.html?id=${p.id}`;
      title.append(a);
      info.append(title);
      if (line.color) info.append(el('p', 'cart-item__meta', `Цвет: ${line.color}`));
      const unit = el('p', 'cart-item__meta');
      unit.innerHTML = `Цена за шт.: ${Shop.priceHtml(line.price)}`;
      info.append(unit);
      if (line.stock <= Shop.stock.LOW) info.append(el('p', 'cart-item__warn', `На складе осталось ${line.stock} шт.`));

      const qty = el('div', 'qty');
      qty.setAttribute('role', 'group');
      qty.setAttribute('aria-label', `Количество: ${p.label}`);
      const minus = el('button', 'qty__button', '−');
      minus.type = 'button';
      minus.dataset.act = 'minus';
      minus.dataset.key = line.key;
      minus.dataset.focus = `minus-${line.key}`;
      minus.setAttribute('aria-label', 'Уменьшить количество');
      const input = el('input', 'qty__input');
      input.type = 'number';
      input.min = '1';
      input.max = String(line.stock);
      input.value = String(line.qty);
      input.inputMode = 'numeric';
      input.dataset.key = line.key;
      input.dataset.focus = `input-${line.key}`;
      input.setAttribute('aria-label', `Количество: ${p.label}`);
      const plus = el('button', 'qty__button', '+');
      plus.type = 'button';
      plus.dataset.act = 'plus';
      plus.dataset.key = line.key;
      plus.dataset.focus = `plus-${line.key}`;
      plus.setAttribute('aria-label', 'Увеличить количество');
      plus.disabled = line.qty >= line.stock;
      qty.append(minus, input, plus);

      const total = el('p', 'cart-item__total');
      total.innerHTML = Shop.priceHtml(line.total);

      const remove = el('button', 'button button--ghost cart-item__remove', 'Удалить');
      remove.type = 'button';
      remove.dataset.act = 'remove';
      remove.dataset.key = line.key;
      remove.setAttribute('aria-label', `Удалить из корзины: ${p.label}`);

      li.append(img, info, qty, total, remove);
      list.append(li);
    });

    renderSummary(lines);
    renderRecommendations(lines);
    if (window.ShopRegion) window.ShopRegion.apply();
    if (active) { const again = $(`[data-focus="${active}"]`); if (again) again.focus(); }
  }

  function renderSummary(lines) {
    const prices = Shop.pricing({ lines, delivery: null });
    const rows = $('#cart-lines');
    const html = [];
    html.push(`<div><dt>Товары (${prices.qty})</dt><dd>${Shop.priceHtml(prices.subtotal)}</dd></div>`);
    if (prices.qtyDiscount) html.push(`<div class="cart-summary__discount"><dt>Скидка ${prices.qtyPct}% за ${3}+ товара</dt><dd>−${Shop.priceHtml(prices.qtyDiscount)}</dd></div>`);
    if (prices.promoDiscount) html.push(`<div class="cart-summary__discount"><dt>Промокод ${Shop.esc(Shop.promo.get())}</dt><dd>−${Shop.priceHtml(prices.promoDiscount)}</dd></div>`);
    rows.innerHTML = html.join('');
    $('#cart-total').innerHTML = Shop.priceHtml(prices.afterDiscount);

    const account = Shop.user();
    const checkout = $('#cart-checkout');
    checkout.href = account ? 'checkout.html' : 'login.html?next=checkout.html';
    checkout.textContent = account ? 'Перейти к оформлению' : 'Войти и оформить заказ';
    $('#cart-login-note').hidden = !!account;
    const bonus = $('#cart-bonus');
    if (account) {
      bonus.hidden = false;
      bonus.textContent = `За этот заказ вы получите около ${prices.earn} бонусов (уровень «${Shop.loyalty.level(account.email).current.name}»).`;
    } else {
      bonus.hidden = false;
      bonus.textContent = `Войдите: за регистрацию дарим ${500} бонусов, а с каждой покупки возвращаем до 7%.`;
    }
    const input = $('#cart-promo');
    if (document.activeElement !== input) input.value = Shop.promo.get();
  }

  function renderRecommendations(lines) {
    const box = $('#cart-recs');
    if (!box) return;
    const inCart = new Set(lines.map((l) => String(l.id)));
    const cats = new Set(lines.map((l) => l.product.cat));
    const pool = Shop.PRODUCTS.filter((p) => !inCart.has(String(p.id)) && Shop.stock.get(p.id) > 0);
    pool.sort((a, b) => (cats.has(b.cat) ? 1 : 0) - (cats.has(a.cat) ? 1 : 0) || (b.tag === 'hit') - (a.tag === 'hit'));
    const picks = pool.slice(0, 3);
    box.hidden = picks.length === 0;
    const grid = $('#cart-recs-grid');
    grid.replaceChildren();
    picks.forEach((p) => {
      const card = el('article', 'rec-card');
      const img = el('img', 'rec-card__image');
      img.src = p.image;
      img.alt = '';
      img.width = 120;
      img.height = 120;
      img.loading = 'lazy';
      const body = el('div', 'rec-card__body');
      const h = el('h3', 'rec-card__title');
      const a = el('a', 'rec-card__link', p.label);
      a.href = `product.html?id=${p.id}`;
      h.append(a);
      const price = el('p', 'rec-card__price');
      price.innerHTML = Shop.priceHtml(p.price);
      const add = el('button', 'button button--secondary', 'В корзину');
      add.type = 'button';
      add.dataset.cartAdd = '';
      add.dataset.id = String(p.id);
      add.setAttribute('aria-label', `В корзину: ${p.name}`);
      body.append(h, price, add);
      card.append(img, body);
      grid.append(card);
    });
  }

  if (root) {
    root.addEventListener('click', (event) => {
      const button = event.target.closest('[data-act]');
      if (!button) return;
      const key = button.dataset.key;
      const line = Shop.cart.items().find((l) => `${l.id}|${l.color || ''}` === key);
      if (button.dataset.act === 'remove') {
        const removed = Shop.byId(line ? line.id : 0);
        Shop.cart.remove(key);
        if (removed) notify({ type: 'info', title: 'Товар удалён из корзины', text: removed.label });
      }
      if (line && button.dataset.act === 'plus') {
        const res = Shop.cart.setQty(key, line.qty + 1);
        if (res.capped) notify({ type: 'info', title: 'Это весь остаток', text: `На складе только ${res.max} шт.` });
      }
      if (line && button.dataset.act === 'minus') Shop.cart.setQty(key, line.qty - 1);
    });

    root.addEventListener('change', (event) => {
      const input = event.target.closest('.qty__input');
      if (!input) return;
      const res = Shop.cart.setQty(input.dataset.key, input.value);
      if (res.capped) notify({ type: 'info', title: 'Это весь остаток', text: `На складе только ${res.max} шт.` });
      renderCart();
    });

    $('#cart-promo-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const result = Shop.promo.apply($('#cart-promo').value);
      const status = $('#cart-promo-status');
      status.textContent = result.message;
      status.classList.toggle('is-error', !result.ok);
      if (result.ok && result.percent) notify({ type: 'success', title: 'Промокод применён', text: result.message });
      renderCart();
    });

    $('#cart-clear').addEventListener('click', () => {
      if (!Shop.cart.count()) return;
      if (!window.confirm('Очистить корзину?')) return;
      Shop.cart.clear();
      notify({ type: 'info', title: 'Корзина очищена' });
    });
  }

  // ---------- Запуск ----------
  mountHeader();
  mountFooter();
  injectCardButtons();
  updateBadge();
  paintStock();
  renderCart();

  document.addEventListener('shop:change', (event) => {
    const key = event.detail && event.detail.key;
    if (key === Shop.KEYS.cart || key === Shop.KEYS.promo || key === Shop.KEYS.stock || key === Shop.KEYS.loyalty) {
      updateBadge();
      paintStock();
      renderCart();
    }
  });
  document.addEventListener('shop:region-change', renderCart);
})();
