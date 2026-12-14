// =====================================================
// checkout.js — оформление заказа: контакты, доставка, оплата, бонусы.
//
// Способы оплаты (учебная имитация, настоящих платежей нет):
//   • банковская карта — проверка номера по алгоритму Луна, срока и CVC;
//     данные карты нигде не сохраняются, в заказ попадают только бренд и 4 последние цифры;
//   • СБП (Россия) и QPay (Монголия) — окно с QR-кодом, таймером и подтверждением;
//   • оплата при получении.
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  const root = document.getElementById('checkout');
  if (!Shop || !root) return;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const notify = (options) => { if (window.ShopNotify) window.ShopNotify.push(options); };

  const account = Shop.user();
  if (!account) {
    window.location.replace('login.html?next=checkout.html');
    return;
  }

  if (!Shop.cart.count()) {
    $('#checkout-empty').hidden = false;
    return;
  }
  root.hidden = false;

  const form = $('#checkout-form');
  const errorBox = $('#checkout-error');
  const submit = $('#co-submit');

  const PAYMENTS = [
    { key: 'card', label: 'Банковская карта', note: 'Visa, Mastercard, Мир' },
    { key: 'sbp', label: 'СБП — оплата по QR-коду', note: 'Система быстрых платежей (Россия)', regions: ['RU'] },
    { key: 'qpay', label: 'QPay — оплата по QR-коду', note: 'Кошельки и банки Монголии', regions: ['MN'] },
    { key: 'cash', label: 'При получении', note: 'Наличными или картой курьеру', noWorld: true },
  ];

  const state = {
    delivery: window.ShopRegion && window.ShopRegion.code === 'RU' ? 'moscow' : 'world',
    payment: 'card',
    usePoints: false,
  };

  // ---------- Поля формы ----------
  function setError(field, message) {
    const error = document.getElementById(`${field.id}-error`);
    field.setAttribute('aria-invalid', 'true');
    if (error) { error.textContent = message; error.hidden = false; }
  }

  function clearError(field) {
    const error = document.getElementById(`${field.id}-error`);
    field.removeAttribute('aria-invalid');
    if (error) { error.textContent = ''; error.hidden = true; }
  }

  form.addEventListener('input', (event) => {
    if (event.target.hasAttribute && event.target.hasAttribute('aria-invalid')) clearError(event.target);
  });

  $('#co-name').value = account.name;
  $('#co-email').value = account.email;

  function applyRegionToForm() {
    const region = window.ShopRegion ? window.ShopRegion.current : null;
    const phone = $('#co-phone');
    if (region) {
      phone.placeholder = region.example;
      $('#co-phone-hint').textContent = `Например: ${region.example}`;
    }
  }

  // ---------- Доставка и оплата ----------
  function choiceHtml(name, value, checked, title, note, disabled) {
    return `<label class="choice${disabled ? ' is-disabled' : ''}">
      <input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}${disabled ? ' disabled' : ''}>
      <span><strong>${Shop.esc(title)}</strong><small>${note}</small></span>
    </label>`;
  }

  function currentPrices(extra) {
    return Shop.pricing({ delivery: state.delivery, usePoints: state.usePoints, email: account.email, ...(extra || {}) });
  }

  function renderDelivery() {
    const base = Shop.pricing({ delivery: null });
    const html = Object.keys(Shop.DELIVERY).map((key) => {
      const method = Shop.DELIVERY[key];
      const free = method.cost > 0 && method.freeFrom > 0 && base.afterDiscount >= method.freeFrom;
      let price = method.cost === 0 ? 'бесплатно' : free ? 'бесплатно' : Shop.priceHtml(method.cost);
      if (method.freeFrom && !free) price += `, бесплатно от ${Shop.priceHtml(method.freeFrom)}`;
      return choiceHtml('delivery', key, state.delivery === key, method.label, `${price} · ${method.days}`, false);
    }).join('');
    $('#co-delivery-group').innerHTML = `<legend class="visually-hidden">Способ доставки</legend>${html}`;
    $('#co-address').hidden = state.delivery === 'pickup';
  }

  function availablePayments() {
    const code = window.ShopRegion ? window.ShopRegion.code : 'RU';
    return PAYMENTS.filter((p) => (!p.regions || p.regions.includes(code)) && !(p.noWorld && state.delivery === 'world'));
  }

  function renderPayment() {
    const list = availablePayments();
    if (!list.some((p) => p.key === state.payment)) state.payment = 'card';
    $('#co-pay-group').innerHTML = `<legend class="visually-hidden">Способ оплаты</legend>` +
      list.map((p) => choiceHtml('payment', p.key, state.payment === p.key, p.label, Shop.esc(p.note), false)).join('');
    $('#pay-card').hidden = state.payment !== 'card';
    $('#pay-qr').hidden = !(state.payment === 'sbp' || state.payment === 'qpay');
    $('#pay-cash').hidden = state.payment !== 'cash';
    $('#co-card-error').hidden = $('#co-card-error').textContent === '';
    submit.textContent = state.payment === 'cash' ? 'Оформить заказ' : state.payment === 'card' ? 'Оплатить и оформить' : 'Перейти к оплате';
  }

  form.addEventListener('change', (event) => {
    const target = event.target;
    if (target.name === 'delivery') { state.delivery = target.value; renderAll(); }
    if (target.name === 'payment') { state.payment = target.value; renderPayment(); }
    if (target.id === 'co-points') { state.usePoints = target.checked; renderSummary(); }
  });

  // ---------- Итоги ----------
  function renderBonus() {
    const box = $('#co-bonus-box');
    const base = Shop.pricing({ delivery: null, usePoints: false, email: account.email });
    const cap = Shop.loyalty.maxSpend(base.afterDiscount, account.email);
    const record = Shop.loyalty.get(account.email);
    box.hidden = false;
    const checkbox = $('#co-points');
    checkbox.disabled = cap === 0;
    if (cap === 0) { state.usePoints = false; checkbox.checked = false; }
    $('#co-points-label').innerHTML = cap > 0
      ? `Списать ${cap} бонусов (−${Shop.priceHtml(cap)}). На счёте: ${record.points}`
      : `Бонусов на счёте: ${record.points}. Накопите больше — ими можно оплатить до 30% заказа.`;
  }

  function renderSummary() {
    const prices = currentPrices();
    const items = $('#co-items');
    items.replaceChildren();
    Shop.cart.lines().forEach((l) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${Shop.esc(l.product.label)} × ${l.qty}</span><span>${Shop.priceHtml(l.total)}</span>`;
      items.append(li);
    });

    const rows = [`<div><dt>Товары</dt><dd>${Shop.priceHtml(prices.subtotal)}</dd></div>`];
    if (prices.qtyDiscount) rows.push(`<div class="cart-summary__discount"><dt>Скидка за количество</dt><dd>−${Shop.priceHtml(prices.qtyDiscount)}</dd></div>`);
    if (prices.promoDiscount) rows.push(`<div class="cart-summary__discount"><dt>Промокод ${Shop.esc(Shop.promo.get())}</dt><dd>−${Shop.priceHtml(prices.promoDiscount)}</dd></div>`);
    rows.push(`<div><dt>Доставка</dt><dd>${prices.delivery ? Shop.priceHtml(prices.delivery) : 'бесплатно'}</dd></div>`);
    if (prices.pointsUsed) rows.push(`<div class="cart-summary__discount"><dt>Оплата бонусами</dt><dd>−${Shop.priceHtml(prices.pointsUsed)}</dd></div>`);
    $('#co-lines').innerHTML = rows.join('');
    $('#co-total').innerHTML = Shop.priceHtml(prices.total);
    $('#co-earn').textContent = prices.earn ? `После получения заказа начислим ${prices.earn} бонусов.` : '';
    if (window.ShopRegion) window.ShopRegion.apply();
  }

  function renderAll() {
    renderDelivery();
    renderPayment();
    renderBonus();
    renderSummary();
    applyRegionToForm();
    if (window.ShopRegion) window.ShopRegion.apply();
  }

  // ---------- Карта: формат, Луна, срок ----------
  const cardInput = $('#co-card');
  const expInput = $('#co-card-exp');
  const cvcInput = $('#co-card-cvc');

  function luhn(number) {
    let sum = 0;
    let alt = false;
    for (let i = number.length - 1; i >= 0; i -= 1) {
      let n = Number(number[i]);
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
      alt = !alt;
    }
    return number.length > 0 && sum % 10 === 0;
  }

  function brandOf(number) {
    if (/^220[0-4]/.test(number)) return 'Мир';
    if (/^4/.test(number)) return 'Visa';
    if (/^5[1-5]/.test(number) || /^2(2[2-9]|[3-6]\d|7[01])/.test(number)) return 'Mastercard';
    if (/^62/.test(number)) return 'UnionPay';
    return '';
  }

  cardInput.addEventListener('input', () => {
    const digits = cardInput.value.replace(/\D/g, '').slice(0, 19);
    cardInput.value = digits.replace(/(.{4})/g, '$1 ').trim();
    $('#co-card-brand').textContent = brandOf(digits);
  });

  expInput.addEventListener('input', () => {
    const digits = expInput.value.replace(/\D/g, '').slice(0, 4);
    expInput.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  });

  cvcInput.addEventListener('input', () => { cvcInput.value = cvcInput.value.replace(/\D/g, '').slice(0, 3); });

  // ---------- Проверка ----------
  function validate() {
    const problems = [];
    const fail = (field, message) => { setError(field, message); problems.push({ field, message }); };
    $$('[aria-invalid="true"]', form).forEach(clearError);

    const name = $('#co-name');
    const email = $('#co-email');
    const phone = $('#co-phone');
    if (name.value.trim().length < 2) fail(name, 'Введите имя (не менее 2 символов)');
    if (!email.value.trim()) fail(email, 'Введите e-mail');
    else if (!email.checkValidity()) fail(email, 'Введите e-mail в формате example@mail.ru');

    const region = window.ShopRegion ? window.ShopRegion.current : null;
    if (!phone.value.trim()) fail(phone, 'Введите телефон');
    else if (region && !new RegExp(region.pattern).test(phone.value.trim())) fail(phone, `Введите телефон: не меньше 10 цифр`);

    if (state.delivery !== 'pickup') {
      const city = $('#co-city');
      const street = $('#co-street');
      if (city.value.trim().length < 2) fail(city, 'Укажите город');
      if (street.value.trim().length < 5) fail(street, 'Укажите улицу, дом и квартиру');
    }

    if (state.payment === 'card') {
      const digits = cardInput.value.replace(/\D/g, '');
      if (digits.length < 13) fail(cardInput, 'Введите номер карты полностью');
      else if (!luhn(digits)) fail(cardInput, 'Номер карты введён неверно — проверьте цифры');

      const holder = $('#co-card-name');
      if (!/^[A-Za-z][A-Za-z .'-]{1,}$/.test(holder.value.trim())) fail(holder, 'Введите имя как на карте, латинскими буквами');

      const match = /^(\d{2})\/(\d{2})$/.exec(expInput.value);
      if (!match) fail(expInput, 'Введите срок в формате ММ/ГГ');
      else {
        const month = Number(match[1]);
        const year = 2000 + Number(match[2]);
        const now = new Date();
        const expired = year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);
        if (month < 1 || month > 12) fail(expInput, 'Месяц должен быть от 01 до 12');
        else if (expired) fail(expInput, 'Срок действия карты истёк');
      }
      if (cvcInput.value.length !== 3) fail(cvcInput, 'CVC — три цифры на обороте карты');
    }

    const agree = $('#co-agree');
    if (!agree.checked) fail(agree, 'Подтвердите согласие');
    return problems;
  }

  function showSummary(problems) {
    errorBox.innerHTML = '';
    const title = document.createElement('h3');
    title.className = 'error-summary__title';
    title.textContent = 'Проверьте форму';
    const list = document.createElement('ul');
    list.className = 'error-summary__list';
    problems.forEach((p) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${p.field.id}`;
      a.textContent = p.message;
      a.addEventListener('click', (event) => { event.preventDefault(); p.field.focus(); });
      li.append(a);
      list.append(li);
    });
    errorBox.append(title, list);
    errorBox.hidden = false;
    errorBox.focus();
  }

  function showFailure(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
    errorBox.focus();
  }

  // ---------- Окно QR ----------
  const dialog = $('#pay-dialog');

  function mulberry32(seed) {
    let a = seed;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Рисуем «похожий на QR» узор: три угловых квадрата и случайные модули. Он не кодирует данных.
  function drawQr(seed) {
    const size = 29;
    const rand = mulberry32(seed);
    const cell = 6;
    let rects = '';
    const finder = (x, y) => `<rect x="${x * cell}" y="${y * cell}" width="${7 * cell}" height="${7 * cell}" fill="#111"/><rect x="${(x + 1) * cell}" y="${(y + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#fff"/><rect x="${(x + 2) * cell}" y="${(y + 2) * cell}" width="${3 * cell}" height="${3 * cell}" fill="#111"/>`;
    const inFinder = (x, y) => (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (!inFinder(x, y) && rand() > 0.52) rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}"/>`;
      }
    }
    const full = size * cell;
    $('#pay-qr-box').innerHTML = `<svg viewBox="-12 -12 ${full + 24} ${full + 24}" width="220" height="220" aria-hidden="true" focusable="false"><rect x="-12" y="-12" width="${full + 24}" height="${full + 24}" fill="#fff"/><g fill="#111">${rects}</g>${finder(0, 0)}${finder(size - 7, 0)}${finder(0, size - 7)}</svg>`;
  }

  // Возвращает Promise<boolean>: true — «оплачено».
  function askQrPayment(amount, methodLabel) {
    return new Promise((resolve) => {
      $('#pay-dialog-title').textContent = methodLabel;
      $('#pay-dialog-amount').innerHTML = Shop.priceHtml(amount);
      if (window.ShopRegion) window.ShopRegion.apply();
      drawQr(Math.round(amount) + Date.now() % 997);

      let left = 600;
      const timer = $('#pay-dialog-timer');
      const paint = () => { timer.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; };
      paint();
      let finished = false;

      const finish = (result, reason) => {
        if (finished) return;
        finished = true;
        clearInterval(tick);
        $('#pay-dialog-ok').removeEventListener('click', ok);
        $('#pay-dialog-cancel').removeEventListener('click', cancel);
        $('#pay-dialog-close').removeEventListener('click', cancel);
        dialog.removeEventListener('close', cancel);
        if (dialog.open) dialog.close();
        if (!result && reason) notify({ type: 'error', title: 'Оплата не завершена', text: reason });
        resolve(result);
      };
      const ok = () => finish(true);
      const cancel = () => finish(false, 'Вы закрыли окно оплаты. Заказ не оформлен.');
      const tick = setInterval(() => {
        left -= 1;
        paint();
        if (left <= 0) finish(false, 'Время на оплату истекло. Попробуйте ещё раз.');
      }, 1000);

      $('#pay-dialog-ok').addEventListener('click', ok);
      $('#pay-dialog-cancel').addEventListener('click', cancel);
      $('#pay-dialog-close').addEventListener('click', cancel);
      dialog.addEventListener('close', cancel);
      dialog.showModal();
      $('#pay-dialog-ok').focus();
    });
  }

  // ---------- Отправка ----------
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function setBusy(busy) {
    submit.disabled = busy;
    submit.classList.toggle('button--loading', busy);
    if (busy) submit.textContent = 'Обрабатываем';
    else renderPayment();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.hidden = true;
    const problems = validate();
    if (problems.length) {
      showSummary(problems);
      return;
    }

    setBusy(true);
    const prices = currentPrices();
    const payment = { method: state.payment, label: PAYMENTS.find((p) => p.key === state.payment).label };

    if (state.payment === 'card') {
      const digits = cardInput.value.replace(/\D/g, '');
      await delay(1400);
      // Тестовая карта, которую «банк» всегда отклоняет.
      if (digits === '4000000000000002') {
        setBusy(false);
        const message = 'Банк отклонил операцию (тестовая карта). Попробуйте другую карту или другой способ оплаты.';
        setError(cardInput, 'Операция отклонена банком');
        showFailure(message);
        notify({ type: 'error', title: 'Оплата не прошла', text: 'Банк отклонил операцию. Заказ не оформлен, деньги не списаны.' });
        return;
      }
      const brand = brandOf(digits) || 'Карта';
      payment.brand = brand;
      payment.last4 = digits.slice(-4);
      payment.label = `${brand} •••• ${payment.last4}`;
    } else if (state.payment === 'sbp' || state.payment === 'qpay') {
      const paid = await askQrPayment(prices.total, payment.label);
      if (!paid) { setBusy(false); return; }
    } else {
      await delay(500);
    }

    const address = state.delivery === 'pickup' ? null : {
      city: $('#co-city').value.trim(), street: $('#co-street').value.trim(), zip: $('#co-zip').value.trim(),
    };
    const result = Shop.orders.place({
      name: $('#co-name').value.trim(),
      phone: $('#co-phone').value.trim(),
      delivery: state.delivery,
      address,
      payment,
      usePoints: state.usePoints,
    });

    if (!result.ok) {
      setBusy(false);
      showFailure(result.error);
      notify({ type: 'error', title: 'Заказ не оформлен', text: result.error });
      if (result.stockIssue) renderAll();
      return;
    }
    if (window.ShopNotify) window.ShopNotify.replayRecent(8000);
    window.location.href = `order.html?id=${encodeURIComponent(result.order.id)}&new=1`;
  });

  renderAll();
  document.addEventListener('shop:region-change', renderAll);
  document.addEventListener('shop:change', (event) => {
    const key = event.detail && event.detail.key;
    if (key === Shop.KEYS.cart || key === Shop.KEYS.loyalty) {
      if (!Shop.cart.count() && !submit.disabled) window.location.reload();
      else { renderBonus(); renderSummary(); }
    }
  });
})();
