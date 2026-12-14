// =====================================================
// services-ui.js — общий слой новых сервисов магазина.
// 1. Пункт «Сервисы» в меню и ссылки в подвале.
// 2. Сравнение товаров: кнопки в карточках и нижняя панель.
// Панель «Aa» (доступность) удалена по решению заказчика.
// Данные сервисов хранятся в localStorage, как и остальной магазин.
// =====================================================
(function () {
  'use strict';

  const PRODUCTS = window.SHOP_PRODUCTS || [];
  const CATEGORIES = window.SHOP_CATEGORIES || {};
  const KEYS = {
    compare: 'shop-compare',
    watch: 'shop-watchlist',
    giftcards: 'shop-giftcards',
    tickets: 'shop-tickets',
    returns: 'shop-returns',
  };
  const MAX_COMPARE = 4;
  const mem = {};

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return key in mem ? mem[key] : fallback;
    }
  }

  function write(key, value) {
    mem[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* работаем в памяти страницы */ }
    document.dispatchEvent(new CustomEvent('services:change', { detail: { key } }));
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function money(rub) {
    if (window.ShopRegion) return window.ShopRegion.format(rub);
    return `${new Intl.NumberFormat('ru-RU').format(rub)} руб.`;
  }

  function plural(n, one, few, many) {
    const last = n % 10;
    const lastTwo = n % 100;
    if (last === 1 && lastTwo !== 11) return one;
    if (last >= 2 && last <= 4 && (lastTwo < 10 || lastTwo >= 20)) return few;
    return many;
  }

  function productById(id) {
    return PRODUCTS.find((p) => String(p.id) === String(id)) || null;
  }

  function currentUser() {
    return window.ShopAuth ? window.ShopAuth.currentUser() : null;
  }

  function currentEmail() {
    const user = currentUser();
    return user ? user.email : 'guest';
  }

  function notify(options) {
    if (window.ShopNotify) window.ShopNotify.push(options);
  }

  function uid(prefix) {
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `${prefix}-${Date.now().toString(36).slice(-4).toUpperCase()}-${random}`;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function pageName() {
    // Работает и на сервере, и при открытии файла напрямую (file:///C:/...).
    return (window.location.pathname.split(/[\\/]/).pop() || 'index.html').toLowerCase();
  }

  // ===============================
  // 1. Навигация и подвал
  // ===============================
  const SERVICE_PAGES = ['services.html', 'gift-finder.html', 'compare.html', 'size-guide.html', 'alerts.html', 'support.html', 'returns.html', 'gift-cards.html'];

  function mountNav() {
    const list = document.querySelector('.site-nav__list');
    if (!list) return;
    const existing = list.querySelector('a[href="services.html"]');
    if (existing) {
      if (SERVICE_PAGES.includes(pageName())) {
        existing.classList.add('site-nav__link--active');
        existing.setAttribute('aria-current', 'page');
      }
      return;
    }
    const li = el('li', 'site-nav__item');
    li.dataset.servicesLink = '';
    const a = el('a', 'site-nav__link', 'Сервисы');
    a.href = 'services.html';
    if (SERVICE_PAGES.includes(pageName())) {
      a.classList.add('site-nav__link--active');
      a.setAttribute('aria-current', 'page');
    }
    li.append(a);
    const catalogItem = list.querySelector('a[href="catalog.html"]');
    const anchor = catalogItem ? catalogItem.closest('.site-nav__item') : null;
    if (anchor) anchor.after(li);
    else list.append(li);
  }

  function mountFooter() {
    const list = document.querySelector('nav[aria-labelledby="footer-buyers"] .site-footer__list');
    if (!list || list.querySelector('[data-services-footer]')) return;
    const links = [
      ['gift-finder.html', 'Подбор подарка'],
      ['compare.html', 'Сравнение товаров'],
      ['size-guide.html', 'Гид по размерам'],
      ['alerts.html', 'Отслеживание цены'],
      ['support.html', 'Поддержка'],
      ['returns.html', 'Возврат и обмен'],
      ['gift-cards.html', 'Подарочные сертификаты'],
    ];
    links.forEach(([href, text]) => {
      const li = el('li');
      li.dataset.servicesFooter = '';
      const a = el('a', '', text);
      a.href = href;
      li.append(a);
      list.append(li);
    });
  }

  // ===============================
  // 2. Сравнение
  // ===============================
  const compare = {
    list() {
      const saved = read(KEYS.compare, []);
      return Array.isArray(saved) ? saved.map(String).filter((id) => productById(id)).slice(0, MAX_COMPARE) : [];
    },
    save(list) { write(KEYS.compare, list.map(String).slice(0, MAX_COMPARE)); },
    has(id) { return compare.list().includes(String(id)); },
    add(id) {
      const list = compare.list();
      if (!productById(id)) return { ok: false, reason: 'Товар не найден.' };
      if (list.includes(String(id))) return { ok: true, added: false };
      if (list.length >= MAX_COMPARE) return { ok: false, reason: `Можно сравнить не больше ${MAX_COMPARE} товаров.` };
      compare.save(list.concat(String(id)));
      return { ok: true, added: true };
    },
    remove(id) { compare.save(compare.list().filter((x) => x !== String(id))); },
    toggle(id) {
      if (compare.has(id)) { compare.remove(id); return { ok: true, active: false }; }
      const result = compare.add(id);
      return { ok: result.ok, active: result.ok, reason: result.reason };
    },
    clear() { compare.save([]); },
    count() { return compare.list().length; },
  };

  function idFromCard(card) {
    const link = card && card.querySelector('a[href*="product.html?id="]');
    if (link) return new URL(link.getAttribute('href'), location.href).searchParams.get('id');
    return null;
  }

  function paintCompareButton(button) {
    const id = button.dataset.compare;
    const active = compare.has(id);
    button.setAttribute('aria-pressed', String(active));
    button.textContent = active ? 'В сравнении' : 'Сравнить';
    const product = productById(id);
    if (product) button.setAttribute('aria-label', `${active ? 'Убрать из сравнения' : 'Сравнить'}: ${product.name}`);
    button.classList.toggle('is-compared', active);
  }

  function mountCompareButtons() {
    document.querySelectorAll('.product-card__actions').forEach((actions) => {
      if (actions.querySelector('[data-compare]')) return;
      const id = idFromCard(actions.closest('.product-card'));
      const product = productById(id);
      if (!product) return;
      const button = el('button', 'button button--ghost svc-compare-btn', 'Сравнить');
      button.type = 'button';
      button.dataset.compare = String(id);
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', `Сравнить: ${product.name}`);
      actions.append(button);
    });

    const productActions = document.querySelector('.product-details__actions');
    if (productActions && !productActions.querySelector('[data-compare]')) {
      const id = new URLSearchParams(location.search).get('id');
      const product = productById(id);
      if (product) {
        const button = el('button', 'button button--ghost svc-compare-btn', 'Сравнить');
        button.type = 'button';
        button.dataset.compare = String(id);
        button.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-label', `Сравнить: ${product.name}`);
        productActions.append(button);
      }
    }
    document.querySelectorAll('[data-compare]').forEach(paintCompareButton);
  }

  let tray = null;

  function renderTray() {
    const count = compare.count();
    // На самой странице сравнения нижняя панель не нужна.
    if (!count || pageName() === 'compare.html') {
      if (tray) tray.hidden = true;
      return;
    }
    if (!tray) {
      tray = el('aside', 'cmp-tray');
      tray.setAttribute('aria-label', 'Панель сравнения товаров');
      const text = el('p', 'cmp-tray__text');
      const link = el('a', 'button button--primary cmp-tray__open', 'Сравнить');
      link.href = 'compare.html';
      const clear = el('button', 'button button--ghost cmp-tray__clear', 'Очистить');
      clear.type = 'button';
      clear.addEventListener('click', () => { compare.clear(); paintAllCompare(); });
      tray.append(text, link, clear);
      document.body.append(tray);
    }
    tray.hidden = false;
    const text = tray.querySelector('.cmp-tray__text');
    const n = compare.count();
    text.textContent = `${n} ${plural(n, 'товар', 'товара', 'товаров')} в сравнении`;
    tray.querySelector('.cmp-tray__open').setAttribute('aria-label', `Открыть сравнение, товаров: ${n}`);
  }

  function paintAllCompare() {
    document.querySelectorAll('[data-compare]').forEach(paintCompareButton);
    renderTray();
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-compare]');
    if (!button) return;
    event.preventDefault();
    const result = compare.toggle(button.dataset.compare);
    paintAllCompare();
    const product = productById(button.dataset.compare);
    if (!result.ok) {
      notify({ type: 'error', title: 'Сравнение заполнено', text: result.reason, href: 'compare.html', linkText: 'Открыть сравнение' });
      return;
    }
    notify({
      type: 'info',
      title: result.active ? 'Добавлено к сравнению' : 'Убрано из сравнения',
      text: product ? product.label : '',
      href: 'compare.html',
      linkText: result.active ? 'Открыть сравнение' : '',
    });
  });

  // Если сравнение изменили на другой вкладке.
  window.addEventListener('storage', (event) => {
    if (event.key === KEYS.compare) paintAllCompare();
  });

  // ===============================
  // 2.1. Блок «Мои сервисы» в личном кабинете
  // ===============================
  function mountAccountServices() {
    if (pageName() !== 'account.html') return;
    const account = document.querySelector('.account');
    if (!account || document.getElementById('account-services-card')) return;

    const card = document.createElement('section');
    card.className = 'account-card';
    card.id = 'account-services-card';
    card.setAttribute('aria-labelledby', 'account-services-title');
    card.innerHTML = `
      <h2 class="account-card__title" id="account-services-title">Мои сервисы</h2>
      <p>Отслеживание цены, обращения в поддержку, возвраты и подарочные сертификаты — в одном месте.</p>
      <ul class="account-services">
        <li><a href="alerts.html">Отслеживание цены и наличия</a><span>Цели и уведомления по товарам</span></li>
        <li><a href="support.html">Обращения в поддержку</a><span>История переписки и статусы</span></li>
        <li><a href="returns.html">Возвраты и обмен</a><span>Номера возвратов и этапы</span></li>
        <li><a href="gift-cards.html">Подарочные сертификаты</a><span>Коды, баланс и печать</span></li>
        <li><a href="compare.html">Сравнение товаров</a><span>До четырёх вещей рядом</span></li>
        <li><a href="size-guide.html">Гид по размерам</a><span>Сохранённые мерки</span></li>
      </ul>`;

    const anchor = document.getElementById('admin-link-card');
    if (anchor) anchor.before(card);
    else account.append(card);
  }

  // ===============================
  // Публичный API и запуск
  // ===============================
  window.ShopServices = {
    KEYS, PRODUCTS, CATEGORIES, MAX_COMPARE,
    read, write, esc, money, plural, productById, currentUser, currentEmail, notify, uid, el,
    compare, pageName,
  };

  mountNav();
  mountFooter();
  mountAccountServices();
  mountCompareButtons();
  renderTray();

  // Новые карточки могут появиться после фильтрации/подгрузки.
  const grid = document.querySelector('.products-grid, #fav-grid');
  if (grid && 'MutationObserver' in window) {
    const observer = new MutationObserver(() => mountCompareButtons());
    observer.observe(grid, { childList: true });
  }
})();
