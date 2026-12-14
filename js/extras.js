// =====================================================
// extras.js — 8 новых возможностей магазина.
//  1. Переключатель языка RU / MN / EN
//  2. «Вы смотрели» — недавно просмотренные товары
//  3. Калькулятор доставки (корзина и карточка товара)
//  4. Вопросы и ответы на странице товара
//  5. Адресная книга в личном кабинете + выбор адреса при оформлении
//  6. «Повторить заказ» (кнопка в account-shop.js, логика здесь не нужна)
//  7. Подписка на новости в подвале с промокодом WELCOME8
//  8. Увеличение фото товара (лайтбокс)
// Данные — в localStorage, как и во всём магазине (это учебный проект без сервера).
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const KEYS = {
    lang: 'shop-lang',
    viewed: 'shop-viewed',
    qa: 'shop-qa',
    addresses: 'shop-addresses',
    subscribers: 'shop-subscribers',
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* хранилище недоступно */ }
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function currentUser() {
    return window.ShopAuth && window.ShopAuth.currentUser ? window.ShopAuth.currentUser() : null;
  }
  function toast(title, text) {
    if (window.ShopNotify && window.ShopNotify.push) window.ShopNotify.push({ title, text, type: 'info' });
  }
  function repaintPrices() {
    if (window.ShopRegion && window.ShopRegion.apply) window.ShopRegion.apply();
  }
  function productImage(p, preferred) {
    const widths = p.widths || [480];
    const w = widths.includes(preferred) ? preferred : widths[0];
    return p.image.replace(/-\d+\.webp$/, `-${w}.webp`);
  }
  function currentProductId() {
    const requested = new URLSearchParams(location.search).get('id');
    return Shop && Shop.byId(requested) ? String(requested) : '2';
  }

  // Старая панель «Aa» удалена: чистим её настройки в браузере.
  try { localStorage.removeItem('shop-a11y'); } catch (e) { /* ignore */ }

  // ===============================
  // 1. Язык RU / MN / EN
  // ===============================
  // Словарь: русский текст -> [монгольский, английский]. Переводятся меню, кнопки,
  // заголовки, подвал и подписи новых блоков. Названия и описания товаров остаются русскими.
  const T = {
    'Главная': ['Нүүр', 'Home'],
    'Каталог': ['Каталог', 'Catalog'],
    'О нас': ['Бидний тухай', 'About us'],
    'Контакты': ['Холбоо барих', 'Contacts'],
    'Сервисы': ['Үйлчилгээ', 'Services'],
    'Избранное': ['Дуртай', 'Favorites'],
    'Личный кабинет': ['Миний хуудас', 'My account'],
    'Войти': ['Нэвтрэх', 'Log in'],
    'Корзина': ['Сагс', 'Cart'],
    'Доставка': ['Хүргэлт', 'Delivery'],
    'Оплата': ['Төлбөр', 'Payment'],
    'Возврат': ['Буцаалт', 'Returns'],
    'Перейти к основному содержимому': ['Үндсэн агуулга руу очих', 'Skip to main content'],
    'Тёмная тема': ['Харанхуй горим', 'Dark theme'],
    'Светлая тема': ['Гэрэлтэй горим', 'Light theme'],
    'Поиск по сайту': ['Сайтаас хайх', 'Site search'],
    'Страна доставки': ['Хүргэлтийн улс', 'Delivery country'],
    'Россия': ['ОХУ', 'Russia'],
    'Беларусь': ['Беларусь', 'Belarus'],
    'Казахстан': ['Казахстан', 'Kazakhstan'],
    'Армения': ['Армени', 'Armenia'],
    'Монголия': ['Монгол', 'Mongolia'],
    'Доставка в 5 стран': ['5 улс руу хүргэнэ', 'Delivery to 5 countries'],
    'Навигация': ['Навигац', 'Navigation'],
    'Покупателям': ['Худалдан авагчдад', 'For buyers'],
    'Вопросы и ответы': ['Асуулт, хариулт', 'Questions and answers'],
    'Как нас найти': ['Биднийг хэрхэн олох вэ', 'How to find us'],
    'Мы на связи': ['Холбоо барих', 'Get in touch'],
    'Ежедневно 9:00–21:00': ['Өдөр бүр 9:00–21:00', 'Daily 9:00–21:00'],
    '© 2014–2026 Mongolz. Все права защищены.': ['© 2014–2026 Mongolz. Бүх эрх хуулиар хамгаалагдсан.', '© 2014–2026 Mongolz. All rights reserved.'],
    'Вверх': ['Дээш', 'Up'],
    'Чат': ['Чат', 'Chat'],
    'Онлайн-чат': ['Онлайн чат', 'Online chat'],
    'Связаться с человеком': ['Оператортой холбогдох', 'Contact a person'],
    'Ваше сообщение': ['Таны мессеж', 'Your message'],
    'Отправить': ['Илгээх', 'Send'],
    'Имя': ['Нэр', 'Name'],
    'В избранное': ['Дуртайд нэмэх', 'Add to favorites'],
    'Заказать': ['Захиалах', 'Order'],
    'Применить': ['Хэрэглэх', 'Apply'],
    'Ваш заказ': ['Таны захиалга', 'Your order'],
    'Хит': ['Эрэлттэй', 'Hit'],
    'Подробнее': ['Дэлгэрэнгүй', 'Details'],
    'Количество': ['Тоо ширхэг', 'Quantity'],
    'Промокод': ['Промо код', 'Promo code'],
    'Телефон': ['Утас', 'Phone'],
    'Перейти в каталог': ['Каталог руу очих', 'Go to catalog'],
    'Показать': ['Харуулах', 'Show'],
    'Сравнение': ['Харьцуулалт', 'Comparison'],
    'Размер': ['Хэмжээ', 'Size'],
    'Итого': ['Нийт', 'Total'],
    'Оформить заказ': ['Захиалга хийх', 'Checkout'],
    'Закрыть': ['Хаах', 'Close'],
    'Описание': ['Тайлбар', 'Description'],
    'Характеристики': ['Үзүүлэлтүүд', 'Specifications'],
    'Отзывы': ['Сэтгэгдэл', 'Reviews'],
    'Отзывы покупателей': ['Худалдан авагчдын сэтгэгдэл', 'Customer reviews'],
    'Регистрация': ['Бүртгүүлэх', 'Sign up'],
    'Пароль': ['Нууц үг', 'Password'],
    'Способ оплаты': ['Төлбөрийн хэлбэр', 'Payment method'],
    'Открыть каталог': ['Каталог нээх', 'Open catalog'],
    'Популярные товары': ['Эрэлттэй бараа', 'Popular products'],
    'Рассчитать заказ': ['Захиалгын тооцоо', 'Calculate the order'],
    'Подарочная упаковка': ['Бэлгийн сав баглаа', 'Gift wrapping'],
    'Самовывоз из офиса': ['Оффисоос авах', 'Pickup from the office'],
    'Курьер по Москве': ['Москва доторх курьер', 'Courier in Moscow'],
    'Доставка по России': ['ОХУ даяар хүргэлт', 'Delivery across Russia'],
    'Международная доставка': ['Олон улсын хүргэлт', 'International delivery'],
    'Очистить корзину': ['Сагс хоослох', 'Clear the cart'],
    'Вам может понравиться': ['Танд таалагдаж магадгүй', 'You may also like'],
    'Оформление заказа': ['Захиалга баталгаажуулах', 'Checkout'],
    'Мои заказы': ['Миний захиалга', 'My orders'],
    'Бонусы': ['Бонус', 'Bonuses'],
    // новые блоки
    'Вы смотрели': ['Таны үзсэн бараа', 'Recently viewed'],
    'Очистить историю': ['Түүх цэвэрлэх', 'Clear history'],
    'Калькулятор доставки': ['Хүргэлтийн тооцоолуур', 'Delivery calculator'],
    'Куда доставить': ['Хаашаа хүргэх', 'Deliver to'],
    'Сумма заказа, руб.': ['Захиалгын дүн, руб.', 'Order amount, RUB'],
    'Рассчитать': ['Тооцоолох', 'Calculate'],
    'Вопросы о товаре': ['Барааны талаарх асуулт', 'Questions about the product'],
    'Задать вопрос': ['Асуулт асуух', 'Ask a question'],
    'Ваш вопрос': ['Таны асуулт', 'Your question'],
    'Ответить': ['Хариулах', 'Reply'],
    'Мои адреса': ['Миний хаяг', 'My addresses'],
    'Добавить адрес': ['Хаяг нэмэх', 'Add an address'],
    'Сохранить адрес': ['Хаяг хадгалах', 'Save address'],
    'Удалить': ['Устгах', 'Delete'],
    'Повторить заказ': ['Захиалгыг давтах', 'Order again'],
    'Подписка на новости': ['Мэдээллийн бүртгэл', 'Newsletter'],
    'Подписаться': ['Бүртгүүлэх', 'Subscribe'],
    'Увеличить фото': ['Зургийг томруулах', 'Enlarge photo'],
    'Купить сразу': ['Шууд худалдан авах', 'Buy now'],
    'Журнал': ['Сэтгүүл', 'Journal'],
    'Мастера': ['Дархчууд', 'Artisans'],
    'Клуб': ['Клуб', 'Club'],
    'Установить приложение': ['Апп суулгах', 'Install the app'],
    'Счёт-квитанция': ['Төлбөрийн баримт', 'Invoice'],

  };

  const LANGS = { ru: 'Русский', mn: 'Монгол', en: 'English' };
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const originals = new Map(); // текстовый узел -> исходный русский текст
  const attrOriginals = new Map(); // элемент -> { attr: исходное значение }
  let lang = 'ru';
  let observer = null;

  function translate(text) {
    if (lang === 'ru') return text;
    const trimmed = text.trim();
    const hit = T[trimmed];
    if (!hit) return text;
    const index = lang === 'mn' ? 0 : 1;
    return text.replace(trimmed, hit[index]);
  }

  function translateNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(parent.tagName) && parent.tagName !== 'OPTION') return;
      if (!originals.has(node)) {
        if (!T[node.nodeValue.trim()]) return;
        originals.set(node, node.nodeValue);
      }
      node.nodeValue = translate(originals.get(node));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (/^(SCRIPT|STYLE)$/.test(node.tagName)) return;
    ATTRS.forEach((attr) => {
      if (!node.hasAttribute(attr)) return;
      const saved = attrOriginals.get(node) || {};
      if (!(attr in saved)) {
        if (!T[node.getAttribute(attr).trim()]) return;
        saved[attr] = node.getAttribute(attr);
        attrOriginals.set(node, saved);
      }
      node.setAttribute(attr, translate(saved[attr]));
    });
    node.childNodes.forEach(translateNode);
  }

  function applyLang(next) {
    lang = LANGS[next] ? next : 'ru';
    write(KEYS.lang, lang);
    document.documentElement.lang = lang;
    if (observer) observer.disconnect();
    // Возвращаем исходный текст и, если нужно, переводим заново.
    originals.forEach((orig, node) => {
      if (!node.isConnected) { originals.delete(node); return; }
      node.nodeValue = translate(orig);
    });
    attrOriginals.forEach((saved, node) => {
      if (!node.isConnected) { attrOriginals.delete(node); return; }
      Object.keys(saved).forEach((attr) => node.setAttribute(attr, translate(saved[attr])));
    });
    if (lang !== 'ru') translateNode(document.body);
    startObserver();
  }

  function startObserver() {
    if (!observer) {
      observer = new MutationObserver((mutations) => {
        if (lang === 'ru') return;
        observer.disconnect();
        mutations.forEach((m) => {
          m.addedNodes.forEach(translateNode);
          if (m.type === 'characterData') {
            originals.delete(m.target);
            translateNode(m.target);
          }
        });
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      });
    }
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function mountLanguage() {
    const anchor = $('#country-select');
    const wrap = el('div', 'lang-switch');
    const select = el('select', 'country-select lang-switch__select');
    select.id = 'lang-select';
    select.setAttribute('aria-label', 'Язык / Language');
    Object.keys(LANGS).forEach((code) => {
      const option = el('option', null, LANGS[code]);
      option.value = code;
      select.append(option);
    });
    wrap.append(select);
    if (anchor) (anchor.closest('.country-switch, .site-header__country, label') || anchor).after(wrap);
    else {
      const header = $('.site-header__inner') || $('.site-header');
      if (header) header.append(wrap);
    }
    const saved = read(KEYS.lang, 'ru');
    select.value = LANGS[saved] ? saved : 'ru';
    select.addEventListener('change', () => applyLang(select.value));
    if (select.value !== 'ru') applyLang(select.value);
  }

  // ===============================
  // 2. Недавно просмотренные
  // ===============================
  function viewedIds() { return read(KEYS.viewed, []).map(String); }

  function rememberView() {
    if (page !== 'product.html' || !Shop) return;
    const id = currentProductId();
    write(KEYS.viewed, [id, ...viewedIds().filter((x) => x !== id)].slice(0, 8));
  }

  function renderViewed() {
    if (!Shop || !['product.html', 'index.html', 'catalog.html', '', 'cart.html'].includes(page)) return;
    const main = $('main');
    if (!main) return;
    const old = $('#recently-viewed');
    if (old) old.remove();
    const skip = page === 'product.html' ? currentProductId() : null;
    const items = viewedIds().filter((id) => id !== skip).map((id) => Shop.byId(id)).filter(Boolean).slice(0, 4);
    if (!items.length) return;

    const section = el('section', 'section rv');
    section.id = 'recently-viewed';
    section.setAttribute('aria-labelledby', 'rv-title');
    const head = el('div', 'rv__head');
    head.append(el('h2', 'section__title', 'Вы смотрели'));
    head.firstChild.id = 'rv-title';
    const clear = el('button', 'button button--ghost', 'Очистить историю');
    clear.type = 'button';
    clear.addEventListener('click', () => { write(KEYS.viewed, []); renderViewed(); });
    head.append(clear);

    const list = el('ul', 'rv__list');
    items.forEach((p) => {
      const li = el('li', 'rv__item');
      const a = el('a', 'rv__link');
      a.href = `product.html?id=${encodeURIComponent(p.id)}`;
      const img = el('img', 'rv__img');
      img.src = productImage(p, 480);
      img.alt = '';
      img.width = 120; img.height = 120; img.loading = 'lazy';
      const name = el('span', 'rv__name', p.label || p.name);
      const price = el('span', 'rv__price');
      price.innerHTML = Shop.priceHtml(p.price);
      a.append(img, name, price);
      li.append(a);
      list.append(li);
    });
    section.append(head, list);
    main.append(section);
    repaintPrices();
  }

  // ===============================
  // 3. Калькулятор доставки
  // ===============================
  const CITIES = [
    { name: 'Москва', key: 'moscow' },
    { name: 'Санкт-Петербург', key: 'country' },
    { name: 'Другой город России', key: 'country' },
    { name: 'Минск', key: 'world' },
    { name: 'Алматы', key: 'world' },
    { name: 'Ереван', key: 'world' },
    { name: 'Улан-Батор', key: 'world' },
    { name: 'Самовывоз из офиса (Москва)', key: 'pickup' },
  ];

  function etaText(daysText) {
    const nums = (daysText.match(/\d+/g) || ['1']).map(Number);
    const from = nums[0];
    const to = nums[1] || nums[0];
    const day = (n) => {
      const d = new Date();
      d.setDate(d.getDate() + n);
      return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    };
    return from === to ? `примерно ${day(from)}` : `с ${day(from)} по ${day(to)}`;
  }

  function buildDeliveryCalc(host, startSum) {
    if (!Shop || !host) return;
    const wrap = el('div', 'dcalc');
    wrap.innerHTML = `
      <h3 class="dcalc__title">Калькулятор доставки</h3>
      <form class="dcalc__form" novalidate>
        <div class="order-form__field">
          <label class="order-form__label" for="dc-city-${host.id}">Куда доставить</label>
          <select class="order-form__input" id="dc-city-${host.id}" name="city">${CITIES.map((c, i) => `<option value="${i}">${Shop.esc(c.name)}</option>`).join('')}</select>
        </div>
        <div class="order-form__field">
          <label class="order-form__label" for="dc-sum-${host.id}">Сумма заказа, руб.</label>
          <input class="order-form__input" id="dc-sum-${host.id}" name="sum" type="number" min="0" step="100" inputmode="numeric" aria-describedby="dc-err-${host.id}">
          <p class="order-form__error" id="dc-err-${host.id}" hidden></p>
        </div>
        <button class="button button--primary" type="submit">Рассчитать</button>
      </form>
      <p class="dcalc__result" role="status" aria-live="polite"></p>`;
    host.append(wrap);

    const form = $('form', wrap);
    const sumInput = $('[name="sum"]', wrap);
    const error = $('.order-form__error', wrap);
    const result = $('.dcalc__result', wrap);
    sumInput.value = Math.round(startSum());

    function run() {
      const sum = Number(sumInput.value);
      if (sumInput.value === '' || !(sum >= 0)) {
        error.textContent = 'Введите сумму заказа числом, например 12000.';
        error.hidden = false;
        sumInput.setAttribute('aria-invalid', 'true');
        result.textContent = '';
        return;
      }
      error.hidden = true;
      sumInput.removeAttribute('aria-invalid');
      const city = CITIES[Number($('[name="city"]', wrap).value)];
      const m = Shop.DELIVERY[city.key];
      const free = m.cost > 0 && m.freeFrom > 0 && sum >= m.freeFrom;
      const cost = free ? 0 : m.cost;
      let text = `${m.label}: ${cost === 0 ? 'бесплатно' : Shop.money(cost)}, срок ${m.days} (${etaText(m.days)}).`;
      if (!free && m.freeFrom > 0) text += ` Бесплатно от ${Shop.money(m.freeFrom)}, не хватает ${Shop.money(m.freeFrom - sum)}.`;
      result.textContent = text;
    }
    form.addEventListener('submit', (event) => { event.preventDefault(); run(); });
    $('[name="city"]', wrap).addEventListener('change', run);
    run();
  }

  function mountDeliveryCalc() {
    if (!Shop) return;
    if (page === 'cart.html') {
      const main = $('main');
      const host = el('section', 'section');
      host.id = 'dcalc-cart';
      main.append(host);
      buildDeliveryCalc(host, () => Shop.cart.count() ? Shop.pricing({}).afterDiscount : 5000);
    }
    if (page === 'product.html') {
      const section = $('#delivery');
      if (!section) return;
      const host = el('div');
      host.id = 'dcalc-product';
      section.append(host);
      const p = Shop.byId(currentProductId());
      buildDeliveryCalc(host, () => p.price);
    }
  }

  // ===============================
  // 4. Вопросы и ответы
  // ===============================
  function mountQA() {
    if (page !== 'product.html' || !Shop) return;
    const reviews = $('#reviews');
    if (!reviews) return;
    const pid = currentProductId();
    const p = Shop.byId(pid);

    const section = el('section', 'section qa');
    section.id = 'questions';
    section.tabIndex = -1;
    section.setAttribute('aria-labelledby', 'qa-title');
    section.innerHTML = `
      <h2 class="section__title" id="qa-title">Вопросы о товаре</h2>
      <ul class="qa__list" id="qa-list"></ul>
      <form class="qa__form" id="qa-form" novalidate>
        <div class="order-form__field">
          <label class="order-form__label" for="qa-name">Имя</label>
          <input class="order-form__input" id="qa-name" name="name" type="text" maxlength="40" aria-describedby="qa-name-error">
          <p class="order-form__error" id="qa-name-error" hidden></p>
        </div>
        <div class="order-form__field">
          <label class="order-form__label" for="qa-text">Ваш вопрос</label>
          <textarea class="order-form__input" id="qa-text" name="text" rows="3" maxlength="300" aria-describedby="qa-text-error"></textarea>
          <p class="order-form__error" id="qa-text-error" hidden></p>
        </div>
        <button class="button button--primary" type="submit">Задать вопрос</button>
        <p class="qa__status" id="qa-status" role="status" aria-live="polite"></p>
      </form>`;
    reviews.before(section);

    const nav = $('.anchor-nav');
    if (nav) {
      const link = el('a', 'button button--secondary', 'Вопросы');
      link.href = '#questions';
      nav.insertBefore(link, nav.lastElementChild);
    }

    const user = currentUser();
    if (user) $('#qa-name').value = user.name || '';
    const isAdmin = !!(window.ShopAuth && window.ShopAuth.isAdmin && window.ShopAuth.isAdmin());

    function all() { return read(KEYS.qa, []); }

    function render() {
      const list = $('#qa-list');
      list.replaceChildren();
      const items = [];
      if (p.warranty) {
        items.push({ author: 'Покупатель', text: 'Какая гарантия на этот товар?', answer: `Гарантия: ${p.warranty}.`, ts: 0, seed: true });
      }
      all().filter((q) => String(q.product) === pid).forEach((q) => items.push(q));
      items.forEach((q) => {
        const li = el('li', 'qa__item');
        li.append(el('p', 'qa__q', q.text));
        li.append(el('p', 'qa__meta', `${q.author}${q.ts ? ` · ${Shop.dateOnly.format(new Date(q.ts))}` : ''}`));
        if (q.answer) {
          const a = el('p', 'qa__a');
          a.append(el('strong', null, 'Mongolz: '), q.answer);
          li.append(a);
        } else {
          li.append(el('p', 'qa__wait', 'Ожидает ответа магазина.'));
          if (isAdmin) {
            const f = el('form', 'qa__reply');
            const label = el('label', 'visually-hidden', 'Ответ магазина');
            const input = el('input', 'order-form__input');
            input.type = 'text'; input.maxLength = 300; input.required = true;
            input.id = `qa-reply-${q.id}`; label.htmlFor = input.id;
            const btn = el('button', 'button button--secondary', 'Ответить');
            btn.type = 'submit';
            f.append(label, input, btn);
            f.addEventListener('submit', (event) => {
              event.preventDefault();
              if (!input.value.trim()) { input.focus(); return; }
              const list2 = all();
              const target = list2.find((x) => x.id === q.id);
              if (target) { target.answer = input.value.trim(); write(KEYS.qa, list2); }
              render();
            });
            li.append(f);
          }
        }
        list.append(li);
      });
    }

    function fail(id, message) {
      const err = $(`#${id}-error`);
      err.textContent = message;
      err.hidden = false;
      $(`#${id}`).setAttribute('aria-invalid', 'true');
    }
    function clearErr(id) {
      $(`#${id}-error`).hidden = true;
      $(`#${id}`).removeAttribute('aria-invalid');
    }

    $('#qa-form').addEventListener('submit', (event) => {
      event.preventDefault();
      clearErr('qa-name'); clearErr('qa-text');
      const name = $('#qa-name').value.trim();
      const text = $('#qa-text').value.trim();
      let bad = null;
      if (name.length < 2) { fail('qa-name', 'Введите имя (минимум 2 символа).'); bad = bad || $('#qa-name'); }
      if (text.length < 10) { fail('qa-text', 'Напишите вопрос подробнее (минимум 10 символов).'); bad = bad || $('#qa-text'); }
      if (bad) { bad.focus(); return; }
      const list = all();
      list.push({ id: `q${Date.now()}`, product: pid, author: name, email: user ? user.email : null, text, ts: Date.now(), answer: '' });
      write(KEYS.qa, list);
      $('#qa-text').value = '';
      $('#qa-status').textContent = 'Вопрос отправлен. Магазин ответит на этой странице.';
      render();
    });
    render();
  }

  // ===============================
  // 5. Адресная книга
  // ===============================
  function addressBook(email) { return (read(KEYS.addresses, {})[email] || []); }
  function saveAddressBook(email, list) {
    const all = read(KEYS.addresses, {});
    all[email] = list;
    write(KEYS.addresses, all);
  }

  function mountAddressBook() {
    if (page !== 'account.html') return;
    const user = currentUser();
    const anchor = $('#purchases');
    if (!user || !anchor) return;

    const card = el('section', 'account-card');
    card.id = 'addresses';
    card.tabIndex = -1;
    card.setAttribute('aria-labelledby', 'addr-title');
    card.innerHTML = `
      <h2 class="account-card__title" id="addr-title">Мои адреса</h2>
      <ul class="addr__list" id="addr-list"></ul>
      <p class="addr__empty" id="addr-empty">Адресов пока нет. Добавьте первый — при оформлении заказа его можно выбрать одним нажатием.</p>
      <form class="addr__form" id="addr-form" novalidate>
        <div class="checkout__grid">
          <div class="order-form__field"><label class="order-form__label" for="addr-title-input">Название (дом, работа)</label>
            <input class="order-form__input" id="addr-title-input" name="title" type="text" maxlength="30"><p class="order-form__error" id="addr-title-input-error" hidden></p></div>
          <div class="order-form__field"><label class="order-form__label" for="addr-city">Город</label>
            <input class="order-form__input" id="addr-city" name="city" type="text" autocomplete="address-level2"><p class="order-form__error" id="addr-city-error" hidden></p></div>
          <div class="order-form__field"><label class="order-form__label" for="addr-street">Улица, дом, квартира</label>
            <input class="order-form__input" id="addr-street" name="street" type="text" autocomplete="street-address"><p class="order-form__error" id="addr-street-error" hidden></p></div>
          <div class="order-form__field"><label class="order-form__label" for="addr-zip">Индекс</label>
            <input class="order-form__input" id="addr-zip" name="zip" type="text" inputmode="numeric" maxlength="6"><p class="order-form__error" id="addr-zip-error" hidden></p></div>
        </div>
        <button class="button button--primary" type="submit">Сохранить адрес</button>
        <p class="qa__status" id="addr-status" role="status" aria-live="polite"></p>
      </form>`;
    anchor.after(card);

    function render() {
      const list = addressBook(user.email);
      const ul = $('#addr-list');
      ul.replaceChildren();
      $('#addr-empty').hidden = list.length > 0;
      list.forEach((a) => {
        const li = el('li', 'addr__item');
        const text = el('p', 'addr__text');
        text.append(el('strong', null, a.title), `${a.city}, ${a.street}${a.zip ? `, ${a.zip}` : ''}`);
        if (a.def) text.append(' ', el('span', 'badge', 'Основной'));
        const actions = el('div', 'addr__actions');
        if (!a.def) {
          const b = el('button', 'button button--ghost', 'Сделать основным');
          b.type = 'button';
          b.addEventListener('click', () => {
            saveAddressBook(user.email, addressBook(user.email).map((x) => ({ ...x, def: x.id === a.id })));
            render();
          });
          actions.append(b);
        }
        const del = el('button', 'button button--ghost', 'Удалить');
        del.type = 'button';
        del.setAttribute('aria-label', `Удалить адрес «${a.title}»`);
        del.addEventListener('click', () => {
          let next = addressBook(user.email).filter((x) => x.id !== a.id);
          if (next.length && !next.some((x) => x.def)) next[0].def = true;
          saveAddressBook(user.email, next);
          render();
        });
        actions.append(del);
        li.append(text, actions);
        ul.append(li);
      });
    }

    const err = (id, msg) => {
      const e = $(`#${id}-error`);
      e.textContent = msg; e.hidden = false;
      $(`#${id}`).setAttribute('aria-invalid', 'true');
    };
    $('#addr-form').addEventListener('submit', (event) => {
      event.preventDefault();
      ['addr-title-input', 'addr-city', 'addr-street', 'addr-zip'].forEach((id) => {
        $(`#${id}-error`).hidden = true; $(`#${id}`).removeAttribute('aria-invalid');
      });
      const f = event.target;
      const data = { title: f.title.value.trim(), city: f.city.value.trim(), street: f.street.value.trim(), zip: f.zip.value.trim() };
      let first = null;
      const check = (ok, id, msg) => { if (!ok) { err(id, msg); first = first || $(`#${id}`); } };
      check(data.title.length >= 2, 'addr-title-input', 'Введите название, например «Дом».');
      check(data.city.length >= 2, 'addr-city', 'Введите город.');
      check(data.street.length >= 5, 'addr-street', 'Укажите улицу и дом (минимум 5 символов).');
      check(!data.zip || /^\d{6}$/.test(data.zip), 'addr-zip', 'Индекс — 6 цифр или оставьте поле пустым.');
      if (first) { first.focus(); return; }
      const list = addressBook(user.email);
      list.push({ id: `a${Date.now()}`, ...data, def: list.length === 0 });
      saveAddressBook(user.email, list);
      f.reset();
      $('#addr-status').textContent = 'Адрес сохранён.';
      render();
    });
    render();
  }

  function mountCheckoutAddresses() {
    if (page !== 'checkout.html') return;
    const user = currentUser();
    const box = $('#co-address');
    if (!user || !box) return;
    const list = addressBook(user.email);
    if (!list.length) return;
    const field = el('div', 'order-form__field addr__pick');
    const label = el('label', 'order-form__label', 'Сохранённый адрес');
    label.htmlFor = 'co-saved-address';
    const select = el('select', 'order-form__input');
    select.id = 'co-saved-address';
    const none = el('option', null, 'Ввести другой адрес');
    none.value = '';
    select.append(none);
    list.forEach((a) => {
      const o = el('option', null, `${a.title}: ${a.city}, ${a.street}`);
      o.value = a.id;
      select.append(o);
    });
    field.append(label, select);
    box.insertBefore(field, box.firstChild);

    function fill(a) {
      [['#co-city', a.city], ['#co-street', a.street], ['#co-zip', a.zip || '']].forEach(([sel, value]) => {
        const input = $(sel);
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }
    select.addEventListener('change', () => {
      const a = list.find((x) => x.id === select.value);
      if (a) fill(a);
    });
    const def = list.find((a) => a.def);
    if (def && !$('#co-city').value && !$('#co-street').value) { select.value = def.id; fill(def); }
  }

  // ===============================
  // 7. Подписка на новости + промокод
  // ===============================
  const WELCOME_CODE = 'WELCOME8';

  function mountNewsletter() {
    const bottom = $('.site-footer__bottom');
    if (!bottom || $('#nl-form')) return;
    const box = el('section', 'nl');
    box.setAttribute('aria-labelledby', 'nl-title');
    box.innerHTML = `
      <div class="nl__text">
        <h2 class="site-footer__title" id="nl-title">Подписка на новости</h2>
        <p class="nl__lead">Подпишитесь и получите промокод на скидку 8% на первый заказ.</p>
      </div>
      <form class="nl__form" id="nl-form" novalidate>
        <label class="visually-hidden" for="nl-email">E-mail</label>
        <input class="order-form__input" id="nl-email" name="email" type="email" placeholder="example@mail.ru" autocomplete="email" aria-describedby="nl-status">
        <button class="button button--primary" type="submit">Подписаться</button>
      </form>
      <p class="nl__status" id="nl-status" role="status" aria-live="polite"></p>`;
    bottom.before(box);

    const form = $('#nl-form');
    const input = $('#nl-email');
    const status = $('#nl-status');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const email = input.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        status.textContent = 'Введите e-mail в формате example@mail.ru';
        status.classList.add('nl__status--error');
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      status.classList.remove('nl__status--error');
      const list = read(KEYS.subscribers, []);
      const isNew = !list.includes(email);
      if (isNew) { list.push(email); write(KEYS.subscribers, list); }
      status.textContent = isNew
        ? `Спасибо за подписку! Ваш промокод ${WELCOME_CODE}: скидка 8%. Введите его в корзине.`
        : `Этот e-mail уже подписан. Ваш промокод: ${WELCOME_CODE} (скидка 8%).`;
      if (isNew) toast('Подписка оформлена', `Промокод ${WELCOME_CODE} даёт скидку 8% на первый заказ.`);
      form.reset();
    });
  }

  // ===============================
  // 8. Лайтбокс для фото товара
  // ===============================
  function mountLightbox() {
    if (page !== 'product.html' || !Shop) return;
    const frame = $('.product-details__image');
    const img = $('#product-image');
    if (!frame || !img) return;
    const p = Shop.byId(currentProductId());

    const open = el('button', 'zoom-btn', 'Увеличить фото');
    open.type = 'button';
    frame.append(open);

    const dialog = el('dialog', 'lightbox');
    dialog.setAttribute('aria-label', 'Фото товара крупно');
    const big = el('img', 'lightbox__img');
    big.alt = img.alt || p.name;
    big.width = 960; big.height = 960;
    const close = el('button', 'button button--primary lightbox__close', 'Закрыть');
    close.type = 'button';
    const hint = el('p', 'lightbox__hint', 'Нажмите на фото, чтобы приблизить. Esc — закрыть.');
    dialog.append(close, big, hint);
    document.body.append(dialog);

    const widths = p.widths || [480];
    big.src = productImage(p, widths[widths.length - 1]);

    function show() {
      big.classList.remove('is-zoomed');
      dialog.showModal();
      close.focus();
    }
    open.addEventListener('click', show);
    img.addEventListener('click', show);
    img.style.cursor = 'zoom-in';
    big.addEventListener('click', () => big.classList.toggle('is-zoomed'));
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => open.focus());
  }

  // ===============================
  // Карточка товара: плавающая панель покупки и «Купить сразу»
  // ===============================
  function mountBuyBar() {
    if (page !== 'product.html' || !Shop) return;
    const cartBtn = $('#product-cart-button');
    const actions = $('.product-details__actions');
    if (!cartBtn || !actions) return;
    const p = Shop.byId(currentProductId());

    // «Купить сразу»: кладёт товар в корзину и ведёт прямо к оформлению.
    const buyNow = el('button', 'button button--primary product-buynow', 'Купить сразу');
    buyNow.type = 'button';
    buyNow.addEventListener('click', () => {
      const qty = Math.max(1, Math.floor(Number(($('#product-quantity') || {}).value) || 1));
      const color = ($('input[name="color"]:checked') || {}).value || (p.colors || [])[0] || '';
      const r = Shop.cart.add(p.id, qty, color);
      if (!r.ok && !Shop.cart.qtyOf(p.id)) {
        toast('Не удалось оформить', r.reason || 'Товара нет в наличии.');
        return;
      }
      window.location.href = 'checkout.html';
    });
    cartBtn.after(buyNow);
    if (p.tag === 'out' || Shop.stock.get(p.id) === 0) buyNow.hidden = true;

    // Плавающая панель появляется, когда основная кнопка ушла за экран.
    const bar = el('div', 'buybar');
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Быстрая покупка');
    bar.hidden = true;
    const info = el('div', 'buybar__info');
    info.append(el('strong', null, p.label || p.name));
    const price = el('span', 'buybar__price');
    price.innerHTML = Shop.priceHtml(p.price);
    info.append(price);
    const add = el('button', 'button button--primary', 'В корзину');
    add.type = 'button';
    add.addEventListener('click', () => cartBtn.click());
    bar.append(info, add);
    document.body.append(bar);
    repaintPrices();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        bar.hidden = entry.isIntersecting || entry.boundingClientRect.top > 0;
      }).observe(cartBtn);
    }
  }

  // ===============================
  // PWA: установка как приложения, офлайн-режим, баннер «нет сети»
  // ===============================
  function mountPwa() {
    // Регистрируем service worker (sw.js) — только на https и localhost.
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }

    // Баннер: сеть пропала / вернулась.
    const banner = el('p', 'net-banner');
    banner.setAttribute('role', 'status');
    banner.hidden = true;
    document.body.append(banner);
    function showNet() {
      if (navigator.onLine) {
        banner.hidden = true;
      } else {
        banner.textContent = 'Нет сети. Вы видите сохранённую версию сайта: каталог и корзина работают, оформить заказ получится после появления интернета.';
        banner.hidden = false;
      }
    }
    window.addEventListener('offline', showNet);
    window.addEventListener('online', () => {
      showNet();
      toast('Сеть появилась', 'Соединение восстановлено.');
    });
    showNet();

    // Кнопка «Установить приложение» появляется, когда браузер разрешает установку.
    let deferred = null;
    const bottom = $('.site-footer__bottom');
    if (!bottom) return;
    const install = el('button', 'button button--secondary pwa-install', 'Установить приложение');
    install.type = 'button';
    install.hidden = true;
    bottom.append(install);
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferred = event;
      install.hidden = false;
    });
    install.addEventListener('click', async () => {
      if (!deferred) return;
      deferred.prompt();
      await deferred.userChoice.catch(() => null);
      deferred = null;
      install.hidden = true;
    });
    window.addEventListener('appinstalled', () => {
      install.hidden = true;
      toast('Приложение установлено', 'Mongolz теперь можно открыть с главного экрана.');
    });
  }

  // ===============================
  // Меню и подвал: новые разделы
  // ===============================
  function mountNavExtra() {
    const list = $('.site-nav__list');
    if (list) {
      const after = list.querySelector('a[href="services.html"]');
      let anchor = after ? after.closest('.site-nav__item') : list.lastElementChild;
      [['journal.html', 'Журнал', ['journal.html', 'article.html']], ['masters.html', 'Мастера', ['masters.html']]].forEach(([href, text, pages]) => {
        if (list.querySelector(`a[href="${href}"]`)) return;
        const li = el('li', 'site-nav__item');
        const a = el('a', 'site-nav__link', text);
        a.href = href;
        if (pages.includes(page)) { a.classList.add('site-nav__link--active'); a.setAttribute('aria-current', 'page'); }
        li.append(a);
        anchor.after(li);
        anchor = li;
      });
    }
    const foot = $('nav[aria-labelledby="footer-buyers"] .site-footer__list');
    if (foot) {
      [['club.html', 'Клуб Mongolz'], ['journal.html', 'Журнал'], ['masters.html', 'Мастера']].forEach(([href, text]) => {
        if (foot.querySelector(`a[href="${href}"]`)) return;
        const li = el('li');
        const a = el('a', null, text);
        a.href = href;
        li.append(a);
        foot.insertBefore(li, foot.children[2] || null);
      });
    }
  }

  // ---------- запуск ----------
  mountNavExtra();
  mountNewsletter();
  rememberView();
  renderViewed();
  mountDeliveryCalc();
  mountQA();
  mountAddressBook();
  mountCheckoutAddresses();
  mountLightbox();
  mountBuyBar();
  mountLanguage();
  mountPwa();
})();
