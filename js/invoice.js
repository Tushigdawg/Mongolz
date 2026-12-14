// =====================================================
// invoice.js — счёт-квитанция по заказу (invoice.html?id=MZ-1001).
// Показывает товары, скидку, доставку, НДС 20 % (цены уже с НДС) и сумму прописью.
// Печать и «Сохранить в PDF» — через window.print() и стили @media print.
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  const box = document.getElementById('invoice');
  if (!Shop || !box) return;
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const rub = (n) => `${new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} ₽`;

  // ---------- Сумма прописью ----------
  const ONES_M = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  const ONES_F = ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  const TEENS = ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
  const TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
  const HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];

  function triple(n, female) {
    const words = [];
    words.push(HUNDREDS[Math.floor(n / 100)]);
    const rest = n % 100;
    if (rest >= 10 && rest < 20) words.push(TEENS[rest - 10]);
    else {
      words.push(TENS[Math.floor(rest / 10)]);
      words.push((female ? ONES_F : ONES_M)[rest % 10]);
    }
    return words.filter(Boolean).join(' ');
  }

  function numberToWords(n) {
    if (n === 0) return 'ноль';
    const parts = [];
    const millions = Math.floor(n / 1000000);
    const thousands = Math.floor((n % 1000000) / 1000);
    const units = n % 1000;
    if (millions) parts.push(`${triple(millions, false)} ${Shop.plural(millions, 'миллион', 'миллиона', 'миллионов')}`);
    if (thousands) parts.push(`${triple(thousands, true)} ${Shop.plural(thousands, 'тысяча', 'тысячи', 'тысяч')}`);
    if (units) parts.push(triple(units, false));
    return parts.join(' ');
  }

  function moneyInWords(total) {
    const whole = Math.floor(total);
    const kop = Math.round((total - whole) * 100);
    const words = numberToWords(whole);
    return `${words.charAt(0).toUpperCase()}${words.slice(1)} ${Shop.plural(whole, 'рубль', 'рубля', 'рублей')} ${String(kop).padStart(2, '0')} ${Shop.plural(kop, 'копейка', 'копейки', 'копеек')}`;
  }
  window.ShopInvoice = { numberToWords, moneyInWords };

  // ---------- Доступ ----------
  const account = Shop.user();
  if (!account) { $('#inv-guest').hidden = false; return; }
  const id = new URLSearchParams(window.location.search).get('id');
  const order = Shop.orders.get(id);
  if (!order || !(order.email === account.email || account.role === 'admin')) { $('#inv-missing').hidden = false; return; }

  box.hidden = false;
  document.title = `Счёт-квитанция ${order.id} — Mongolz`;
  $('#inv-back').href = `order.html?id=${encodeURIComponent(order.id)}`;
  $('#inv-back').textContent = 'К заказу';

  const created = new Date(order.createdAt);
  $('#inv-number').textContent = `№ СК-${order.id}`;
  $('#inv-date').textContent = `от ${Shop.dateOnly.format(created)}`;

  const stamp = $('#inv-stamp');
  if (order.cancelled) { stamp.textContent = 'ЗАКАЗ ОТМЕНЁН'; stamp.classList.add('invoice__stamp--bad'); }
  else if (order.payment && order.payment.status === 'paid') stamp.textContent = 'ОПЛАЧЕНО';
  else { stamp.textContent = 'К ОПЛАТЕ ПРИ ПОЛУЧЕНИИ'; stamp.classList.add('invoice__stamp--wait'); }

  $('#inv-buyer').textContent = [order.name, order.phone, order.email].filter(Boolean).join(', ');
  const addr = order.delivery && order.delivery.address;
  $('#inv-ship').textContent = `${order.delivery ? order.delivery.label : '—'}${addr ? `: ${addr.city}, ${addr.street}${addr.zip ? `, ${addr.zip}` : ''}` : ''}`;

  // Таблица товаров.
  const table = $('#inv-table');
  table.innerHTML = '<caption class="visually-hidden">Товары в счёте</caption><thead><tr><th scope="col">№</th><th scope="col">Наименование</th><th scope="col">Кол-во</th><th scope="col">Цена</th><th scope="col">Сумма</th></tr></thead>';
  const body = document.createElement('tbody');
  order.items.forEach((item, i) => {
    const tr = document.createElement('tr');
    tr.append(el('td', null, String(i + 1)));
    const name = el('th', null, item.name || item.label);
    name.scope = 'row';
    if (item.color) name.append(el('span', 'invoice__small', ` (${item.color})`));
    tr.append(name, el('td', null, `${item.qty} шт.`), el('td', null, rub(item.price)), el('td', null, rub(item.price * item.qty)));
    body.append(tr);
  });
  table.append(body);

  // Итоги.
  const p = order.prices || {};
  const subtotal = order.items.reduce((s, i) => s + i.price * i.qty, 0);
  const totals = $('#inv-totals');
  const row = (label, value, strong) => {
    const wrap = el('div', strong ? 'invoice__row invoice__row--total' : 'invoice__row');
    wrap.append(el('dt', null, label), el('dd', null, value));
    totals.append(wrap);
  };
  row('Товары', rub(subtotal));
  if (p.discount) row('Скидка', `− ${rub(p.discount)}`);
  row('Доставка', order.delivery && p.delivery ? rub(p.delivery) : 'бесплатно');
  if (p.pointsUsed) row('Оплачено бонусами', `− ${rub(p.pointsUsed)}`);
  row('Итого к оплате', rub(order.total), true);

  $('#inv-words').textContent = `Всего: ${moneyInWords(order.total)}.`;
  const vat = (order.total * 20) / 120;
  $('#inv-vat').textContent = `В том числе НДС 20 %: ${rub(vat)}.`;
  $('#inv-payment').textContent = `Оплата: ${order.payment ? order.payment.label : '—'}.`;

  $('#inv-print').addEventListener('click', () => window.print());
})();
