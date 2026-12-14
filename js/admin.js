// =====================================================
// admin.js — админ-панель (доступна только пользователям с ролью admin).
// • Обзор: выручка, заказы, средний чек, график по дням, категории, топ товаров.
// • Заказы: все заказы магазина, смена статуса (покупатель получает уведомление), отмена, экспорт в CSV.
// • Склад: остатки по товарам, предупреждение о низком остатке.
// • Инструменты: скорость статусов (демо/реальная) и демо-данные для графиков.
//
// Проверка роли здесь — учебная: в настоящем проекте права проверяет сервер.
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  const root = document.getElementById('admin');
  if (!Shop || !root) return;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const notify = (options) => { if (window.ShopNotify) window.ShopNotify.push(options); };
  const number = new Intl.NumberFormat('ru-RU');

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // ---------- Доступ ----------
  const account = Shop.user();
  const denied = $('#admin-denied');
  if (!account) {
    denied.innerHTML = 'Админ-панель доступна только администратору. <a href="login.html?next=admin.html">Войти</a>';
    denied.hidden = false;
    return;
  }
  if (account.role !== 'admin') {
    denied.textContent = 'Нет доступа: ваш аккаунт не является администратором.';
    denied.hidden = false;
    return;
  }
  root.hidden = false;

  // ---------- Вкладки ----------
  const tabs = $$('[role="tab"]', root);
  function selectTab(name, focus) {
    tabs.forEach((tab) => {
      const on = tab.dataset.tab === name;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !on;
      if (on && focus) tab.focus();
    });
    if (window.history && window.history.replaceState) window.history.replaceState(null, '', `#${name}`);
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab.dataset.tab));
    tab.addEventListener('keydown', (event) => {
      const keys = { ArrowRight: 1, ArrowLeft: -1 };
      if (event.key === 'Home') { event.preventDefault(); selectTab(tabs[0].dataset.tab, true); }
      else if (event.key === 'End') { event.preventDefault(); selectTab(tabs[tabs.length - 1].dataset.tab, true); }
      else if (keys[event.key]) {
        event.preventDefault();
        selectTab(tabs[(index + keys[event.key] + tabs.length) % tabs.length].dataset.tab, true);
      }
    });
  });

  // ---------- Данные ----------
  const valid = () => Shop.orders.all().filter((o) => !o.cancelled);

  // ---------- Обзор ----------
  const short = (n) => (n >= 1000000 ? `${(n / 1000000).toFixed(1).replace('.', ',')} млн` : n >= 1000 ? `${Math.round(n / 1000)} тыс.` : String(n));

  function renderKpi() {
    const all = Shop.orders.all();
    const ok = valid();
    const revenue = ok.reduce((s, o) => s + o.total, 0);
    const customers = new Set(ok.map((o) => o.email)).size;
    const inWork = ok.filter((o) => !Shop.orders.isFinal(o)).length;
    const cancelled = all.length - ok.length;
    const items = [
      ['Выручка', Shop.priceHtml(revenue)],
      ['Заказов', String(ok.length)],
      ['Средний чек', ok.length ? Shop.priceHtml(Math.round(revenue / ok.length)) : '—'],
      ['Покупателей', String(customers)],
      ['В работе', String(inWork)],
      ['Отменено', String(cancelled)],
    ];
    $('#kpi').innerHTML = items.map(([name, value]) => `<li class="kpi__item"><span class="kpi__name">${name}</span><strong class="kpi__value">${value}</strong></li>`).join('');
  }

  function renderDaysChart() {
    const days = [];
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(start);
      d.setDate(d.getDate() - i);
      days.push({ date: d, value: 0, count: 0 });
    }
    valid().forEach((o) => {
      const d = new Date(o.createdAt);
      d.setHours(0, 0, 0, 0);
      const slot = days.find((x) => x.date.getTime() === d.getTime());
      if (slot) { slot.value += o.total; slot.count += 1; }
    });

    const W = 640;
    const H = 260;
    const pad = { l: 56, r: 8, t: 14, b: 32 };
    const max = Math.max(...days.map((d) => d.value), 1);
    const step = Math.pow(10, Math.floor(Math.log10(max)));
    const top = Math.ceil(max / step) * step;
    const bw = (W - pad.l - pad.r) / days.length;
    const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / top);

    let svg = '';
    for (let i = 0; i <= 4; i += 1) {
      const v = (top / 4) * i;
      svg += `<line class="chart__grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="chart__tick" x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${short(Math.round(v))}</text>`;
    }
    days.forEach((d, i) => {
      const x = pad.l + i * bw + bw * 0.18;
      const h = (H - pad.t - pad.b) * (d.value / top);
      const label = `${String(d.date.getDate()).padStart(2, '0')}.${String(d.date.getMonth() + 1).padStart(2, '0')}`;
      svg += `<rect class="chart__bar" x="${x}" y="${y(d.value)}" width="${bw * 0.64}" height="${Math.max(h, 0)}" rx="3"><title>${label}: ${number.format(d.value)} руб., заказов: ${d.count}</title></rect>`;
      if (i % 2 === 1 || days.length < 8) svg += `<text class="chart__tick" x="${x + bw * 0.32}" y="${H - 10}" text-anchor="middle">${label}</text>`;
    });
    const total = days.reduce((s, d) => s + d.value, 0);
    const best = days.reduce((a, b) => (b.value > a.value ? b : a), days[0]);
    $('#chart-days').innerHTML = `<svg class="chart__svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Выручка за 14 дней: всего ${number.format(total)} руб.${best.value ? `, лучший день — ${best.date.getDate()}.${best.date.getMonth() + 1}` : ''}">${svg}</svg>`;
  }

  function renderCatsChart() {
    const totals = {};
    valid().forEach((o) => o.items.forEach((i) => { totals[i.cat] = (totals[i.cat] || 0) + i.price * i.qty; }));
    const keys = Object.keys(Shop.CATEGORIES);
    const sum = keys.reduce((s, k) => s + (totals[k] || 0), 0);
    const box = $('#chart-cats');
    if (!sum) { box.innerHTML = '<p class="auth-note">Данных пока нет. Создайте демо-заказы на вкладке «Инструменты» или оформите заказ.</p>'; return; }

    const R = 62;
    const C = 2 * Math.PI * R;
    let offset = 0;
    let arcs = '';
    let legend = '';
    keys.forEach((key, index) => {
      const value = totals[key] || 0;
      const part = (value / sum) * C;
      if (value > 0) arcs += `<circle class="donut__seg c${index + 1}" r="${R}" cx="90" cy="90" fill="none" stroke-width="30" stroke-dasharray="${part} ${C - part}" stroke-dashoffset="${-offset}" transform="rotate(-90 90 90)"><title>${Shop.esc(Shop.CATEGORIES[key])}: ${Math.round((value / sum) * 100)}%</title></circle>`;
      offset += part;
      legend += `<li><span class="legend__dot c${index + 1}" aria-hidden="true"></span>${Shop.esc(Shop.CATEGORIES[key])} <strong>${Math.round((value / sum) * 100)}%</strong> <span class="legend__sum">${Shop.priceHtml(value)}</span></li>`;
    });
    box.innerHTML = `<div class="donut"><svg viewBox="0 0 180 180" width="180" height="180" role="img" aria-label="Доли категорий в продажах">${arcs}<text class="donut__center" x="90" y="86" text-anchor="middle">продажи</text><text class="donut__center donut__center--big" x="90" y="106" text-anchor="middle">${short(Math.round(sum))}</text></svg><ul class="legend">${legend}</ul></div>`;
  }

  function renderTop() {
    const stats = {};
    valid().forEach((o) => o.items.forEach((i) => {
      stats[i.id] = stats[i.id] || { qty: 0, sum: 0 };
      stats[i.id].qty += i.qty;
      stats[i.id].sum += i.price * i.qty;
    }));
    const rows = Object.keys(stats).sort((a, b) => stats[b].sum - stats[a].sum).slice(0, 5);
    const table = $('#top-table');
    table.innerHTML = '<caption class="visually-hidden">Пять самых продаваемых товаров</caption><thead><tr><th scope="col">Товар</th><th scope="col">Продано, шт.</th><th scope="col">Выручка</th><th scope="col">На складе</th></tr></thead>';
    const tbody = document.createElement('tbody');
    if (!rows.length) tbody.innerHTML = '<tr><td colspan="4">Продаж пока нет.</td></tr>';
    rows.forEach((id) => {
      const p = Shop.byId(id);
      if (!p) return;
      tbody.insertAdjacentHTML('beforeend', `<tr><th scope="row">${Shop.esc(p.label)}</th><td>${stats[id].qty}</td><td>${Shop.priceHtml(stats[id].sum)}</td><td>${Shop.stock.get(id)}</td></tr>`);
    });
    table.append(tbody);
  }

  function renderOverview() {
    renderKpi();
    renderDaysChart();
    renderCatsChart();
    renderTop();
    if (window.ShopRegion) window.ShopRegion.apply();
  }

  // ---------- Заказы ----------
  const dt = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  function filteredOrders() {
    const mode = $('#orders-filter').value;
    const q = $('#orders-search').value.trim().toLowerCase();
    return Shop.orders.all().filter((o) => {
      if (mode === 'active' && (o.cancelled || Shop.orders.isFinal(o))) return false;
      if (mode === 'delivered' && !(Shop.orders.isFinal(o) && !o.cancelled)) return false;
      if (mode === 'cancelled' && !o.cancelled) return false;
      return !q || `${o.id} ${o.name} ${o.email}`.toLowerCase().includes(q);
    });
  }

  function renderOrders() {
    const list = filteredOrders();
    $('#orders-count').textContent = `Показано заказов: ${list.length} из ${Shop.orders.all().length}`;
    const table = $('#orders-table');
    table.innerHTML = '<caption class="visually-hidden">Заказы магазина</caption><thead><tr><th scope="col">Заказ</th><th scope="col">Клиент</th><th scope="col">Состав</th><th scope="col">Сумма</th><th scope="col">Оплата</th><th scope="col">Статус</th><th scope="col">Действия</th></tr></thead>';
    const tbody = document.createElement('tbody');
    list.slice(0, 100).forEach((o) => {
      const tr = document.createElement('tr');
      const cls = o.cancelled ? 'cancel' : Shop.orders.isFinal(o) ? 'done' : 'active';
      const next = !o.cancelled && !Shop.orders.isFinal(o) ? o.flow[o.stage + 1] : null;
      const idCell = o.isDemo ? `${Shop.esc(o.id)} <span class="tag-demo">демо</span>` : `<a href="order.html?id=${encodeURIComponent(o.id)}">${Shop.esc(o.id)}</a>`;
      tr.innerHTML = `
        <th scope="row">${idCell}<br><small>${dt.format(new Date(o.createdAt))}</small></th>
        <td>${Shop.esc(o.name)}<br><small>${Shop.esc(o.email)}</small></td>
        <td>${o.items.map((i) => `${Shop.esc(i.label)} × ${i.qty}`).join('<br>')}</td>
        <td>${Shop.priceHtml(o.total)}</td>
        <td>${Shop.esc(o.payment.label)}<br><small>${o.payment.status === 'paid' ? 'оплачен' : 'при получении'}</small></td>
        <td><span class="order-status order-status--${cls}">${Shop.esc(Shop.orders.statusText(o))}</span></td>
        <td class="admin-actions"></td>`;
      const actions = $('.admin-actions', tr);
      if (next) {
        const advance = el('button', 'button button--secondary', `→ ${Shop.stageLabel(o, next)}`);
        advance.type = 'button';
        advance.dataset.advance = o.id;
        advance.dataset.key = next;
        advance.setAttribute('aria-label', `Заказ ${o.id}: перевести на этап «${Shop.stageLabel(o, next)}»`);
        actions.append(advance);
      }
      if (Shop.orders.canCancel(o)) {
        const cancel = el('button', 'button button--ghost', 'Отменить');
        cancel.type = 'button';
        cancel.dataset.cancel = o.id;
        cancel.setAttribute('aria-label', `Отменить заказ ${o.id}`);
        actions.append(cancel);
      }
      tbody.append(tr);
    });
    if (!list.length) tbody.innerHTML = '<tr><td colspan="7">Заказов нет.</td></tr>';
    table.append(tbody);
    if (window.ShopRegion) window.ShopRegion.apply();
  }

  $('#orders-table').addEventListener('click', (event) => {
    const advance = event.target.closest('[data-advance]');
    const cancel = event.target.closest('[data-cancel]');
    if (advance) {
      Shop.orders.setStage(advance.dataset.advance, advance.dataset.key);
      notify({ type: 'success', title: 'Статус заказа изменён', text: `${advance.dataset.advance}: клиент получил уведомление.` });
    }
    if (cancel && window.confirm(`Отменить заказ ${cancel.dataset.cancel}?`)) {
      Shop.orders.cancel(cancel.dataset.cancel, 'admin');
      notify({ type: 'info', title: 'Заказ отменён', text: `${cancel.dataset.cancel}: товары вернулись на склад.` });
    }
  });
  $('#orders-filter').addEventListener('change', renderOrders);
  $('#orders-search').addEventListener('input', renderOrders);

  $('#orders-csv').addEventListener('click', () => {
    const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [['Номер', 'Дата', 'Клиент', 'E-mail', 'Телефон', 'Состав', 'Сумма, руб.', 'Оплата', 'Доставка', 'Статус']];
    filteredOrders().forEach((o) => rows.push([
      o.id, new Date(o.createdAt).toLocaleString('ru-RU'), o.name, o.email, o.phone,
      o.items.map((i) => `${i.label} x${i.qty}`).join('; '), o.total, o.payment.label, o.delivery.label, Shop.orders.statusText(o),
    ]));
    const csv = `﻿${rows.map((r) => r.map(cell).join(';')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify({ type: 'success', title: 'Файл CSV скачан', text: `Строк: ${rows.length - 1}` });
  });

  // ---------- Склад ----------
  function renderStock() {
    const table = $('#stock-table');
    table.innerHTML = '<caption class="visually-hidden">Остатки товаров на складе</caption><thead><tr><th scope="col">Товар</th><th scope="col">Цена</th><th scope="col">Остаток, шт.</th><th scope="col">Состояние</th></tr></thead>';
    const tbody = document.createElement('tbody');
    Shop.PRODUCTS.forEach((p) => {
      const n = Shop.stock.get(p.id);
      const state = n === 0 ? ['stock--out', 'Нет в наличии'] : n <= Shop.stock.LOW ? ['stock--low', 'Заканчивается'] : ['stock--in', 'В наличии'];
      const tr = document.createElement('tr');
      tr.innerHTML = `<th scope="row">${Shop.esc(p.label)}</th><td>${Shop.priceHtml(p.price)}</td>
        <td><label class="visually-hidden" for="stock-${p.id}">Остаток: ${Shop.esc(p.label)}</label><input class="order-form__input stock-input" id="stock-${p.id}" type="number" min="0" max="999" value="${n}" data-id="${p.id}"></td>
        <td><span class="stock ${state[0]}">${state[1]}</span></td>`;
      tbody.append(tr);
    });
    table.append(tbody);
    if (window.ShopRegion) window.ShopRegion.apply();
  }

  $('#stock-table').addEventListener('change', (event) => {
    const input = event.target.closest('.stock-input');
    if (!input) return;
    const product = Shop.byId(input.dataset.id);
    Shop.stock.set(product.id, input.value);
    const left = Shop.stock.get(product.id);
    notify({ type: left <= Shop.stock.LOW ? 'error' : 'success', title: 'Остаток обновлён', text: `${product.label}: ${left} шт.${left <= Shop.stock.LOW ? ' — заканчивается.' : ''}` });
    renderStock();
    const again = document.getElementById(`stock-${product.id}`);
    if (again) again.focus();
  });

  // ---------- Инструменты ----------
  const speed = Shop.settings.get().speed;
  $$('input[name="speed"]', root).forEach((radio) => {
    radio.checked = radio.value === speed;
    radio.addEventListener('change', () => {
      Shop.settings.set({ speed: radio.value });
      notify({ type: 'info', title: 'Скорость статусов изменена', text: radio.value === 'demo' ? 'Демо: заказ доставляется за несколько минут.' : 'Реальная: сборка 2 часа, доставка до 4 дней.' });
    });
  });

  const DEMO_NAMES = ['Анужин Батбаяр', 'Иван Петров', 'Сарангэрэл Дорж', 'Мария Соколова', 'Тимур Алиев', 'Болд Эрдэнэ', 'Ольга Ким', 'Нарана Ганбат'];

  function generateDemo() {
    const rnd = (n) => Math.floor(Math.random() * n);
    const methods = [{ method: 'card', label: 'Visa •••• 4242', brand: 'Visa', last4: '4242' }, { method: 'sbp', label: 'СБП — оплата по QR-коду' }, { method: 'cash', label: 'При получении' }];
    const keys = Object.keys(Shop.DELIVERY);
    const created = [];
    const stamp = Date.now().toString(36).slice(-4).toUpperCase();
    for (let i = 0; i < 30; i += 1) {
      const lines = [];
      const count = 1 + rnd(3);
      for (let j = 0; j < count; j += 1) {
        const p = Shop.PRODUCTS[rnd(Shop.PRODUCTS.length)];
        if (lines.some((l) => l.id === p.id)) continue;
        const qty = 1 + rnd(2);
        lines.push({ id: p.id, qty, color: '', product: p, price: p.price, total: p.price * qty });
      }
      const key = keys[rnd(keys.length)];
      const method = methods[rnd(methods.length)];
      const prices = Shop.pricing({ lines, delivery: key, promo: '' });
      const flow = Shop.DELIVERY[key].flow === 'pickup' ? ['created', 'paid', 'packing', 'ready', 'delivered'] : ['created', 'paid', 'packing', 'shipped', 'transit', 'delivered'];
      if (method.method === 'cash') flow[1] = 'confirmed';
      const createdAt = Date.now() - rnd(14) * 86400000 - rnd(20) * 3600000 - 3600000 * 2;
      const cancelled = i % 13 === 7;
      const name = DEMO_NAMES[rnd(DEMO_NAMES.length)];
      const stage = flow.length - 1;
      created.push({
        id: `MZ-D${stamp}${i}`, isDemo: true, email: `demo${rnd(6) + 1}@mongolz.local`, name, phone: '+7 (900) 000-00-00', createdAt,
        items: lines.map((l) => ({ id: l.id, name: l.product.name, label: l.product.label, price: l.price, qty: l.qty, color: '', image: l.product.image, cat: l.product.cat })),
        prices, promo: '', delivery: { key, label: Shop.DELIVERY[key].label, days: Shop.DELIVERY[key].days, address: key === 'pickup' ? null : { city: 'Москва', street: 'ул. Демонстрационная, 1', zip: '' } },
        country: 'Россия', payment: { ...method, status: 'paid' }, flow, stage: cancelled ? 1 : stage,
        history: flow.map((k, idx) => ({ key: k, ts: createdAt + idx * 3600000 })).slice(0, cancelled ? 2 : flow.length),
        cancelled: cancelled ? { ts: createdAt + 7200000, by: 'customer' } : undefined, earnCredited: true, total: prices.total,
      });
    }
    Shop.orders.save(created.concat(Shop.orders.all()));
    $('#demo-status').textContent = 'Создано 30 демо-заказов. Загляните на вкладки «Обзор» и «Заказы».';
    notify({ type: 'success', title: 'Демо-данные созданы', text: '30 заказов за 14 дней.' });
  }

  $('#demo-generate').addEventListener('click', generateDemo);
  $('#demo-clear').addEventListener('click', () => {
    const rest = Shop.orders.all().filter((o) => !o.isDemo);
    const removed = Shop.orders.all().length - rest.length;
    Shop.orders.save(rest);
    $('#demo-status').textContent = removed ? `Удалено демо-заказов: ${removed}.` : 'Демо-заказов нет.';
  });

  // ---------- Запуск ----------
  function renderAll() {
    renderOverview();
    renderOrders();
    renderStock();
  }

  const start = (window.location.hash || '#overview').slice(1);
  renderAll();
  selectTab(tabs.some((t) => t.dataset.tab === start) ? start : 'overview');

  document.addEventListener('shop:change', (event) => {
    const key = event.detail && event.detail.key;
    if (key === Shop.KEYS.orders || key === Shop.KEYS.stock) {
      const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest('#orders-search, .stock-input');
      if (!typing) renderAll();
    }
  });
  document.addEventListener('shop:region-change', renderAll);
})();
