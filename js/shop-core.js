// =====================================================
// shop-core.js — «ядро» магазина без интерфейса.
// Корзина, склад, расчёт цены, заказы, отслеживание, бонусная программа.
//
// Как и auth.js, это учебная имитация без сервера: данные лежат в localStorage.
// В реальном проекте всё это делает backend и база данных.
// Подключается после notify.js, auth.js и products.js.
// =====================================================
(function () {
  'use strict';

  const PRODUCTS = window.SHOP_PRODUCTS || [];
  const CATEGORIES = window.SHOP_CATEGORIES || {};
  const KEYS = {
    cart: 'shop-cart',
    promo: 'shop-promo',
    stock: 'shop-stock',
    orders: 'shop-orders-v2',
    seq: 'shop-order-seq',
    loyalty: 'shop-loyalty',
    settings: 'shop-settings',
    lock: 'shop-tick-lock',
  };

  // ---------- Хранилище ----------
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
    document.dispatchEvent(new CustomEvent('shop:change', { detail: { key } }));
  }

  // Изменения из других вкладок.
  window.addEventListener('storage', (event) => {
    if (event.key && event.key.indexOf('shop-') === 0) {
      document.dispatchEvent(new CustomEvent('shop:change', { detail: { key: event.key, external: true } }));
    }
  });

  const user = () => (window.ShopAuth ? window.ShopAuth.currentUser() : null);
  const notify = (options) => { if (window.ShopNotify) window.ShopNotify.push(options); };
  const byId = (id) => PRODUCTS.find((p) => String(p.id) === String(id));

  // ---------- Вспомогательное ----------
  function esc(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function money(rub) {
    if (window.ShopRegion) return window.ShopRegion.format(rub);
    return `${new Intl.NumberFormat('ru-RU').format(rub)} руб.`;
  }

  // Цена в виде <span data-rub>: features.js сам пересчитает её при смене страны.
  function priceHtml(rub) {
    return `<span data-rub="${Math.round(rub)}">${esc(money(rub))}</span>`;
  }

  function plural(n, one, few, many) {
    const last = n % 10;
    const lastTwo = n % 100;
    if (last === 1 && lastTwo !== 11) return one;
    if (last >= 2 && last <= 4 && (lastTwo < 10 || lastTwo >= 20)) return few;
    return many;
  }

  const dateTime = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const dateOnly = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

  // ---------- Настройки ----------
  const settings = {
    get() { return { speed: 'demo', ...read(KEYS.settings, {}) }; },
    set(patch) { write(KEYS.settings, { ...settings.get(), ...patch }); },
  };

  // ---------- Склад ----------
  const DEFAULT_STOCK = { 1: 12, 2: 5, 3: 4, 4: 9, 5: 14, 6: 7, 7: 10, 8: 3, 9: 6, 10: 8 };

  const stock = {
    get(id) {
      const saved = read(KEYS.stock, {});
      if (saved[id] != null) return Math.max(0, Number(saved[id]));
      const p = byId(id);
      if (p && p.tag === 'out') return 0;
      return DEFAULT_STOCK[id] != null ? DEFAULT_STOCK[id] : 10;
    },
    set(id, value) {
      const saved = read(KEYS.stock, {});
      saved[id] = Math.max(0, Math.floor(Number(value) || 0));
      write(KEYS.stock, saved);
    },
    change(id, delta) { stock.set(id, stock.get(id) + delta); },
    // «Осталось 3 шт.» показываем, когда товара мало.
    LOW: 3,
    label(id) {
      const n = stock.get(id);
      if (n === 0) return { cls: 'stock stock--out', text: 'Нет в наличии' };
      if (n <= stock.LOW) return { cls: 'stock stock--low', text: `Осталось ${n} шт.` };
      return { cls: 'stock stock--in', text: `В наличии (${n} шт.)` };
    },
  };

  // ---------- Корзина ----------
  // Строка корзины: { id, qty, color }. Ключ строки — «id|цвет».
  const lineKey = (id, color) => `${id}|${color || ''}`;

  const cart = {
    items() {
      const list = read(KEYS.cart, []);
      return Array.isArray(list) ? list.filter((l) => byId(l.id)) : [];
    },
    save(list) { write(KEYS.cart, list); },
    qtyOf(id) { return cart.items().filter((l) => String(l.id) === String(id)).reduce((s, l) => s + l.qty, 0); },
    count() { return cart.items().reduce((sum, l) => sum + l.qty, 0); },

    // Возвращает { ok, added, capped, reason }.
    add(id, qty, color) {
      const product = byId(id);
      qty = Math.max(1, Math.floor(Number(qty) || 1));
      if (!product) return { ok: false, added: 0, reason: 'Товар не найден.' };
      const available = stock.get(id);
      if (available === 0) return { ok: false, added: 0, reason: 'Товара нет в наличии.' };

      const list = cart.items();
      const inCart = cart.qtyOf(id);
      const room = available - inCart;
      if (room <= 0) return { ok: false, added: 0, reason: `В корзине уже весь остаток: ${available} шт.` };

      const toAdd = Math.min(qty, room);
      const existing = list.find((l) => lineKey(l.id, l.color) === lineKey(id, color));
      if (existing) existing.qty += toAdd;
      else list.push({ id: Number(id), qty: toAdd, color: color || '' });
      cart.save(list);
      return { ok: true, added: toAdd, capped: toAdd < qty, product };
    },

    setQty(key, qty) {
      const list = cart.items();
      const line = list.find((l) => lineKey(l.id, l.color) === key);
      if (!line) return { ok: false };
      qty = Math.floor(Number(qty) || 0);
      if (qty <= 0) return cart.remove(key);
      const others = list.filter((l) => String(l.id) === String(line.id) && l !== line).reduce((s, l) => s + l.qty, 0);
      const max = Math.max(0, stock.get(line.id) - others);
      line.qty = Math.min(qty, max);
      cart.save(list.filter((l) => l.qty > 0));
      return { ok: true, capped: qty > max, max };
    },

    remove(key) {
      cart.save(cart.items().filter((l) => lineKey(l.id, l.color) !== key));
      return { ok: true };
    },

    clear() { cart.save([]); },

    // Строки с данными товара и суммой.
    lines() {
      return cart.items().map((l) => {
        const p = byId(l.id);
        return {
          key: lineKey(l.id, l.color), id: l.id, qty: l.qty, color: l.color, product: p,
          price: p.price, total: p.price * l.qty, stock: stock.get(l.id),
        };
      });
    },
  };

  // ---------- Промокоды и расчёт цены ----------
  const PROMOS = { NAADAM10: 10, MONGOLZ5: 5, SUMMER7: 7, WELCOME8: 8 };
  // Промокоды, созданные в админ-панели (вкладка «Промокоды»): процент, срок и лимит применений.
  const customPromos = {
    KEY: 'shop-promos-admin',
    all() { return read(customPromos.KEY, []); },
    save(list) { write(customPromos.KEY, list); },
    status(r) {
      if (r.off) return 'off';
      if (r.expires && r.expires < new Date().toISOString().slice(0, 10)) return 'expired';
      if (r.limit && r.used >= r.limit) return 'exhausted';
      return 'active';
    },
    use(code) {
      const list = customPromos.all();
      const rec = list.find((r) => r.code === code);
      if (rec) { rec.used = (rec.used || 0) + 1; customPromos.save(list); }
    },
  };
  customPromos.all().forEach((r) => { if (customPromos.status(r) === 'active') PROMOS[r.code] = r.percent; });

  const QTY_DISCOUNT = { from: 3, percent: 5 };
  const MAX_DISCOUNT = 15;
  const POINTS_SHARE = 0.3; // бонусами можно оплатить до 30% суммы

  const promo = {
    get() { return read(KEYS.promo, ''); },
    // Возвращает { ok, percent, message }.
    apply(code) {
      const clean = String(code || '').trim().toUpperCase();
      if (!clean) { write(KEYS.promo, ''); return { ok: true, percent: 0, message: 'Промокод убран.' }; }
      if (!PROMOS[clean]) {
        const rec = customPromos.all().find((r) => r.code === clean);
        const why = rec ? { expired: 'Срок действия промокода истёк.', exhausted: 'Лимит применений промокода исчерпан.', off: 'Промокод отключён.' }[customPromos.status(rec)] : '';
        return { ok: false, percent: 0, message: why || 'Такого промокода нет. Попробуйте NAADAM10.' };
      }
      write(KEYS.promo, clean);
      return { ok: true, percent: PROMOS[clean], message: `Промокод ${clean} применён: скидка ${PROMOS[clean]}%.` };
    },
    percent() { return PROMOS[promo.get()] || 0; },
  };

  const DELIVERY = {
    pickup: { label: 'Самовывоз из офиса', cost: 0, freeFrom: 0, days: 'готов через 1 день', flow: 'pickup' },
    moscow: { label: 'Курьер по Москве', cost: 500, freeFrom: 30000, days: '1–2 дня', flow: 'courier' },
    country: { label: 'Доставка по России', cost: 1200, freeFrom: 50000, days: '3–7 дней', flow: 'courier' },
    world: { label: 'Международная доставка', cost: 4500, freeFrom: 0, days: '7–14 дней', flow: 'courier' },
  };

  // ---------- Бонусная программа ----------
  const LEVELS = [
    { key: 'bronze', name: 'Бронза', from: 0, rate: 3 },
    { key: 'silver', name: 'Серебро', from: 30000, rate: 5 },
    { key: 'gold', name: 'Золото', from: 100000, rate: 7 },
  ];
  const WELCOME_BONUS = 500;
  const REVIEW_BONUS = 50;

  const loyalty = {
    // Запись создаётся при первом обращении; новому покупателю — приветственные бонусы.
    get(email) {
      email = email || (user() && user().email);
      if (!email) return null;
      const all = read(KEYS.loyalty, {});
      if (!all[email]) {
        all[email] = { points: WELCOME_BONUS, spent: 0, history: [{ ts: Date.now(), delta: WELCOME_BONUS, text: 'Приветственный бонус' }], reviewed: [] };
        write(KEYS.loyalty, all);
        notify({ to: email, type: 'bonus', title: `Вам начислено ${WELCOME_BONUS} бонусов`, text: 'Приветственный подарок: бонусами можно оплатить до 30% заказа.', href: 'account.html' });
      }
      return all[email];
    },
    save(email, record) {
      const all = read(KEYS.loyalty, {});
      all[email] = record;
      write(KEYS.loyalty, all);
    },
    add(email, delta, text) {
      const record = loyalty.get(email);
      record.points = Math.max(0, record.points + delta);
      record.history.unshift({ ts: Date.now(), delta, text });
      record.history = record.history.slice(0, 40);
      loyalty.save(email, record);
    },
    level(email) {
      const record = loyalty.get(email);
      const spent = record ? record.spent : 0;
      let current = LEVELS[0];
      LEVELS.forEach((lvl) => { if (spent >= lvl.from) current = lvl; });
      const next = LEVELS[LEVELS.indexOf(current) + 1] || null;
      return { current, next, spent, toNext: next ? Math.max(0, next.from - spent) : 0, progress: next ? Math.min(100, ((spent - current.from) / (next.from - current.from)) * 100) : 100 };
    },
    maxSpend(afterDiscount, email) {
      const record = loyalty.get(email);
      return record ? Math.min(record.points, Math.floor(afterDiscount * POINTS_SHARE)) : 0;
    },
  };

  // opts: { lines, delivery: ключ, usePoints: true|false|число, email }
  function pricing(opts) {
    const lines = opts.lines || cart.lines();
    const subtotal = lines.reduce((s, l) => s + l.total, 0);
    const qty = lines.reduce((s, l) => s + l.qty, 0);
    const qtyPct = qty >= QTY_DISCOUNT.from ? QTY_DISCOUNT.percent : 0;
    const promoPct = opts.promo !== undefined ? (PROMOS[opts.promo] || 0) : promo.percent();
    const pct = Math.min(MAX_DISCOUNT, qtyPct + promoPct);
    const discount = Math.round((subtotal * pct) / 100);
    const qtyDiscount = Math.min(discount, Math.round((subtotal * qtyPct) / 100));
    const promoDiscount = discount - qtyDiscount;
    const afterDiscount = subtotal - discount;

    const method = DELIVERY[opts.delivery] || null;
    let delivery = 0;
    let freeDelivery = false;
    if (method) {
      freeDelivery = method.cost > 0 && method.freeFrom > 0 && afterDiscount >= method.freeFrom;
      delivery = freeDelivery ? 0 : method.cost;
    }

    let pointsUsed = 0;
    if (opts.usePoints && opts.email) {
      const cap = loyalty.maxSpend(afterDiscount, opts.email);
      pointsUsed = opts.usePoints === true ? cap : Math.min(cap, Math.max(0, Math.floor(Number(opts.usePoints) || 0)));
    }

    const total = afterDiscount + delivery - pointsUsed;
    const rate = opts.email ? loyalty.level(opts.email).current.rate : LEVELS[0].rate;
    const earn = Math.floor(((afterDiscount - pointsUsed) * rate) / 100);

    return { subtotal, qty, qtyPct, qtyDiscount, promoPct, promoDiscount, discount, afterDiscount, delivery, freeDelivery, pointsUsed, total, earn, rate };
  }

  // ---------- Заказы и отслеживание ----------
  const FLOWS = {
    courier: ['created', 'paid', 'packing', 'shipped', 'transit', 'delivered'],
    pickup: ['created', 'paid', 'packing', 'ready', 'delivered'],
  };

  // Через сколько секунд после оформления наступает этап. «demo» — минуты, «real» — как в жизни.
  const OFFSETS = {
    demo: { confirmed: 15, packing: 40, shipped: 100, transit: 160, ready: 100, delivered: { courier: 260, pickup: 200 } },
    real: { confirmed: 1800, packing: 7200, shipped: 86400, transit: 172800, ready: 86400, delivered: { courier: 345600, pickup: 172800 } },
  };

  const STAGE_TEXT = {
    created: { label: 'Заказ оформлен', note: 'Мы получили ваш заказ.' },
    paid: { label: 'Оплата получена', note: 'Оплата прошла успешно.' },
    confirmed: { label: 'Заказ подтверждён', note: 'Оплата — при получении.' },
    packing: { label: 'Собираем заказ', note: 'Мастера упаковывают вашу покупку.' },
    shipped: { label: 'Передан в доставку', note: 'Заказ у службы доставки.' },
    transit: { label: 'В пути', note: 'Заказ едет к вам.' },
    ready: { label: 'Готов к выдаче', note: 'Можно забирать в офисе.' },
    delivered: { label: 'Доставлен', note: 'Заказ у вас. Спасибо за покупку!' },
  };

  function stageLabel(order, key) {
    if (key === 'delivered' && order.flow.includes('ready')) return 'Получен';
    return (STAGE_TEXT[key] || { label: key }).label;
  }

  function stageOffset(order, key, speed) {
    const table = OFFSETS[speed] || OFFSETS.demo;
    if (key === 'delivered') return table.delivered[order.flow.includes('ready') ? 'pickup' : 'courier'];
    return table[key] || 0;
  }

  const orders = {
    all() {
      const list = read(KEYS.orders, []);
      return Array.isArray(list) ? list : [];
    },
    save(list) { write(KEYS.orders, list); },
    get(id) { return orders.all().find((o) => o.id === id) || null; },
    forUser(email) { return orders.all().filter((o) => o.email === email); },

    isFinal(order) { return order.cancelled || order.flow[order.stage] === 'delivered'; },
    currentKey(order) { return order.flow[order.stage]; },
    statusText(order) {
      if (order.cancelled) return 'Отменён';
      return stageLabel(order, order.flow[order.stage]);
    },
    // Отменить можно до передачи в доставку.
    canCancel(order) {
      if (order.cancelled) return false;
      const key = order.flow[order.stage];
      return key === 'created' || key === 'paid' || key === 'confirmed' || key === 'packing';
    },

    // Время следующего этапа (для подсказки «следующий шаг через…»).
    nextStep(order) {
      if (orders.isFinal(order)) return null;
      const key = order.flow[order.stage + 1];
      const speed = settings.get().speed;
      return { key, label: stageLabel(order, key), at: order.createdAt + stageOffset(order, key, speed) * 1000 };
    },

    // Оформление заказа. Всё пересчитывается заново из корзины: данные формы не доверяются.
    place(data) {
      const account = user();
      if (!account) return { ok: false, error: 'Войдите в аккаунт, чтобы оформить заказ.' };
      const lines = cart.lines();
      if (!lines.length) return { ok: false, error: 'Корзина пуста.' };

      for (const line of lines) {
        const have = stock.get(line.id);
        if (line.qty > have) {
          return { ok: false, error: have === 0 ? `Товар «${line.product.label}» закончился.` : `Товара «${line.product.label}» осталось только ${have} шт.`, stockIssue: true };
        }
      }

      const delivery = DELIVERY[data.delivery];
      if (!delivery) return { ok: false, error: 'Выберите способ доставки.' };
      const prices = pricing({ lines, delivery: data.delivery, usePoints: data.usePoints, email: account.email });
      const cash = data.payment.method === 'cash';
      const flow = (FLOWS[delivery.flow]).slice();
      if (cash) flow[1] = 'confirmed';

      const seq = Number(read(KEYS.seq, 1000)) + 1;
      write(KEYS.seq, seq);
      const now = Date.now();
      const order = {
        id: `MZ-${seq}`,
        email: account.email,
        name: data.name,
        phone: data.phone,
        createdAt: now,
        items: lines.map((l) => ({ id: l.id, name: l.product.name, label: l.product.label, price: l.price, qty: l.qty, color: l.color, image: l.product.image, cat: l.product.cat })),
        prices,
        promo: promo.get(),
        delivery: { key: data.delivery, label: delivery.label, days: delivery.days, address: data.address || null },
        country: window.ShopRegion ? window.ShopRegion.current.name : 'Россия',
        payment: { ...data.payment, status: cash ? 'pending' : 'paid' },
        flow,
        stage: cash ? 0 : 1,
        history: cash ? [{ key: 'created', ts: now }] : [{ key: 'created', ts: now }, { key: 'paid', ts: now }],
        earnCredited: false,
        total: prices.total,
      };

      lines.forEach((l) => stock.change(l.id, -l.qty));
      if (prices.pointsUsed > 0) loyalty.add(account.email, -prices.pointsUsed, `Оплата бонусами, заказ ${order.id}`);
      orders.save([order, ...orders.all()]);
      cart.clear();
      if (promo.get()) customPromos.use(promo.get());
      promo.apply('');

      notify({ type: 'order', title: `Заказ ${order.id} оформлен`, text: `Сумма ${money(order.total)}. Следите за статусом на странице заказа.`, href: `order.html?id=${order.id}`, linkText: 'Открыть заказ' });
      notify({ type: 'success', title: cash ? 'Оплата при получении' : 'Оплата прошла успешно', text: cash ? 'Заплатите курьеру или в офисе при получении.' : `${order.payment.label}. Чек доступен на странице заказа.` });
      if (prices.earn > 0) notify({ type: 'bonus', title: `Будет начислено ${prices.earn} бонусов`, text: 'Бонусы поступят на счёт после получения заказа.' });

      // Низкий остаток — сообщение администраторам.
      lines.forEach((l) => {
        const left = stock.get(l.id);
        if (left <= stock.LOW) lowStockAlert(l.product, left);
      });
      return { ok: true, order };
    },

    // Переход на следующий этап (по времени или по команде администратора).
    advance(order, toIndex, ts) {
      while (order.stage < toIndex) {
        order.stage += 1;
        const key = order.flow[order.stage];
        order.history.push({ key, ts: ts || Date.now() });
        if (key === 'delivered') finishOrder(order);
        const text = STAGE_TEXT[key];
        if (order.isDemo) continue; // демо-заказы админки не рассылают уведомлений
        notify({
          to: order.email,
          type: key === 'delivered' ? 'success' : 'order',
          title: `${order.id}: ${stageLabel(order, key).toLowerCase()}`,
          text: key === 'delivered' && order.prices.earn > 0 ? `${text.note} Начислено ${order.prices.earn} бонусов.` : text.note,
          href: `order.html?id=${order.id}`,
          linkText: 'Отследить',
        });
      }
    },

    // Администратор переводит заказ на нужный этап (только вперёд).
    setStage(id, key) {
      const list = orders.all();
      const order = list.find((o) => o.id === id);
      if (!order || order.cancelled) return false;
      const index = order.flow.indexOf(key);
      if (index <= order.stage) return false;
      orders.advance(order, index);
      orders.save(list);
      return true;
    },

    cancel(id, by) {
      const list = orders.all();
      const order = list.find((o) => o.id === id);
      if (!order || !orders.canCancel(order)) return { ok: false, error: 'Заказ уже передан в доставку, отменить его нельзя.' };
      order.cancelled = { ts: Date.now(), by: by || 'customer' };
      order.history.push({ key: 'cancelled', ts: Date.now() });
      if (!order.isDemo) order.items.forEach((i) => stock.change(i.id, i.qty));
      const refund = order.isDemo ? 0 : order.prices.pointsUsed;
      if (refund > 0) loyalty.add(order.email, refund, `Возврат бонусов, заказ ${order.id}`);
      orders.save(list);
      if (!order.isDemo) notify({
        to: order.email, type: 'info', title: `Заказ ${order.id} отменён`,
        text: order.payment.status === 'paid' ? 'Деньги вернутся на способ оплаты в течение 3–5 дней.' : 'Заказ отменён, оплаты не было.',
        href: `order.html?id=${order.id}`,
      });
      return { ok: true };
    },

    // Проверка времени: переводит заказы на нужный этап. Вызывается при загрузке страницы и раз в несколько секунд.
    tick() {
      const now = Date.now();
      // «Замок» не даёт двум вкладкам одновременно менять статусы (и не рассылает событий).
      const lock = Number(read(KEYS.lock, 0));
      if (now - lock < 1500) return;
      mem[KEYS.lock] = now;
      try { localStorage.setItem(KEYS.lock, String(now)); } catch (e) { /* ничего не делаем */ }

      const speed = settings.get().speed;
      const list = orders.all();
      let changed = false;
      list.forEach((order) => {
        if (orders.isFinal(order)) return;
        let target = order.stage;
        order.flow.forEach((key, index) => {
          if (index > order.stage && now >= order.createdAt + stageOffset(order, key, speed) * 1000) target = Math.max(target, index);
        });
        if (target > order.stage) {
          // Время каждого этапа — расчётное, чтобы история была точной, даже если вы вернулись через час.
          const prevAdvance = orders.advance;
          while (order.stage < target) {
            const nextKey = order.flow[order.stage + 1];
            prevAdvance(order, order.stage + 1, order.createdAt + stageOffset(order, nextKey, speed) * 1000);
          }
          changed = true;
        }
      });
      if (changed) orders.save(list);
    },
  };

  function finishOrder(order) {
    if (order.payment.status === 'pending') order.payment.status = 'paid';
    if (order.isDemo) return;
    if (!order.earnCredited) {
      order.earnCredited = true;
      loyalty.add(order.email, order.prices.earn, `Покупка, заказ ${order.id}`);
      const record = loyalty.get(order.email);
      const before = loyalty.level(order.email).current;
      record.spent += order.prices.afterDiscount;
      loyalty.save(order.email, record);
      const after = loyalty.level(order.email).current;
      if (after.key !== before.key) {
        notify({ to: order.email, type: 'bonus', title: `Новый уровень: ${after.name}`, text: `Теперь вы получаете ${after.rate}% бонусами с каждой покупки.`, href: 'account.html' });
      }
    }
  }

  function lowStockAlert(product, left) {
    // Сообщение получают администраторы (у них есть role: admin).
    try {
      const users = read('shop-users', {});
      Object.keys(users).filter((email) => users[email].role === 'admin').forEach((email) => {
        notify({ to: email, type: 'error', title: left === 0 ? `Товар закончился: ${product.label}` : `Заканчивается: ${product.label}`, text: left === 0 ? 'На складе 0 шт.' : `На складе осталось ${left} шт.`, href: 'admin.html#stock' });
      });
    } catch (e) { /* ничего не делаем */ }
  }

  // ---------- Публичный объект ----------
  window.Shop = {
    PRODUCTS, CATEGORIES, KEYS, byId, read, write, esc, money, priceHtml, plural, dateTime, dateOnly,
    settings, stock, cart, promo, customPromos, pricing, DELIVERY, PROMOS, LEVELS, REVIEW_BONUS, loyalty, orders,
    stageLabel, STAGE_TEXT, lowStockAlert, user,
  };

  if (user()) loyalty.get(); // при первом заходе создаём счёт и дарим приветственные бонусы

  // Ставим фоновую проверку статусов: сразу, затем каждые 5 секунд.
  orders.tick();
  setInterval(orders.tick, 5000);
})();
