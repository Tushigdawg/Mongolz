// =====================================================
// gift-cards.js — подарочные сертификаты.
// Создание, код, предпросмотр, печать, проверка баланса и список.
// Сертификаты хранятся в localStorage (shop-giftcards).
// =====================================================
(function () {
  'use strict';

  const Services = window.ShopServices;
  const form = document.getElementById('gc-form');
  if (!Services || !form) return;
  const KEY = Services.KEYS.giftcards;

  const design = document.getElementById('gc-design');
  const customField = document.getElementById('gc-custom-field');
  const customInput = document.getElementById('gc-custom');
  const customError = document.getElementById('gc-custom-error');
  const dateInput = document.getElementById('gc-date');
  const message = document.getElementById('gc-message');
  const counter = document.getElementById('gc-counter');
  const result = document.getElementById('gc-result');
  const resultCode = document.getElementById('gc-result-code');
  const resultText = document.getElementById('gc-result-text');
  const error = document.getElementById('gc-form-error');
  const preview = document.getElementById('gc-preview');
  const previewAmount = document.getElementById('gc-preview-amount');
  const previewTo = document.getElementById('gc-preview-to');
  const previewCode = document.getElementById('gc-preview-code');
  const listRoot = document.getElementById('gc-list');
  const empty = document.getElementById('gc-empty');
  const checkForm = document.getElementById('gc-check-form');
  const checkStatus = document.getElementById('gc-check-status');
  let lastCreated = null;

  const rub = (value) => `${new Intl.NumberFormat('ru-RU').format(Math.round(value))} ₽`;
  const dateText = (ts) => new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ts));
  const emailValid = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());

  const getCards = () => {
    const list = Services.read(KEY, []);
    return Array.isArray(list) ? list : [];
  };
  const saveCards = (list) => Services.write(KEY, list);

  function setError(id, text) {
    const box = document.getElementById(id);
    if (!box) return;
    box.textContent = text || '';
    box.hidden = !text;
  }

  function setStatus(text, isError) {
    checkStatus.textContent = text || '';
    checkStatus.classList.toggle('svc-form-status--error', Boolean(isError));
    checkStatus.classList.toggle('svc-form-status--ok', !isError && Boolean(text));
  }

  function selectedAmount() {
    const input = form.querySelector('input[name="amount"]:checked');
    if (!input) return NaN;
    if (input.value === 'custom') return Number(String(customInput.value).replace(',', '.'));
    return Number(input.value);
  }

  function toggleCustom() {
    const input = form.querySelector('input[name="amount"]:checked');
    const isCustom = input && input.value === 'custom';
    customField.hidden = !isCustom;
    customInput.required = isCustom;
    if (isCustom) setTimeout(() => customInput.focus(), 20);
    updatePreview();
  }

  form.querySelectorAll('input[name="amount"]').forEach((input) => input.addEventListener('change', toggleCustom));

  function randomCode() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const group = () => {
      let text = '';
      if (window.crypto && crypto.getRandomValues) {
        const bytes = new Uint8Array(4);
        crypto.getRandomValues(bytes);
        bytes.forEach((byte) => { text += alphabet[byte % alphabet.length]; });
      } else {
        for (let i = 0; i < 4; i += 1) text += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
      return text;
    };
    return `MZ-${group()}-${group()}`;
  }

  function uniqueCode() {
    const cards = getCards();
    let code = randomCode();
    while (cards.some((card) => card.code === code)) code = randomCode();
    return code;
  }

  function updatePreview(record) {
    const amount = record ? record.amount : selectedAmount();
    const recipient = record ? record.recipient : form.elements.recipient.value.trim();
    const chosenDesign = record ? record.design : design.value;
    preview.className = `gc-preview gc-preview--${chosenDesign}`;
    previewAmount.textContent = Number.isFinite(amount) && amount > 0 ? rub(amount) : '— ₽';
    previewTo.textContent = recipient ? `Получатель: ${recipient}` : 'Получатель: —';
    previewCode.textContent = record ? record.code : 'MZ-••••-••••';
  }

  form.addEventListener('input', () => updatePreview());
  design.addEventListener('change', () => updatePreview());

  message.addEventListener('input', () => {
    counter.textContent = `${message.value.length} / 200`;
  });

  const today = new Date();
  const maxDate = new Date(today.getTime() + 365 * 24 * 60 * 60 * 1000);
  const toIso = (date) => date.toISOString().slice(0, 10);
  dateInput.min = toIso(today);
  dateInput.max = toIso(maxDate);
  dateInput.value = toIso(new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000));

  const user = Services.currentUser();
  if (user) {
    form.elements.sender.value = user.name || '';
    form.elements.buyerEmail.value = user.email || '';
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    setError('gc-form-error', '');
    setError('gc-custom-error', '');
    setError('gc-consent-error', '');

    const amount = selectedAmount();
    const recipient = form.elements.recipient.value.trim();
    const recipientEmail = form.elements.recipientEmail.value.trim();
    const sender = form.elements.sender.value.trim();
    const buyerEmail = form.elements.buyerEmail.value.trim();
    const consent = form.elements.consent.checked;
    let firstInvalid = null;
    const problems = [];

    if (!Number.isFinite(amount) || amount < 1000 || amount > 100000) {
      problems.push('Сумма должна быть от 1 000 до 100 000 ₽.');
      if (form.querySelector('input[name="amount"]:checked').value === 'custom') setError('gc-custom-error', 'Сумма должна быть от 1 000 до 100 000 ₽.');
      firstInvalid = form.elements.custom;
    }
    if (recipient.length < 2) {
      problems.push('Введите имя получателя.');
      firstInvalid = firstInvalid || form.elements.recipient;
    }
    if (!emailValid(recipientEmail)) {
      problems.push('Введите e-mail получателя в формате example@mail.ru.');
      firstInvalid = firstInvalid || form.elements.recipientEmail;
    }
    if (!emailValid(buyerEmail)) {
      problems.push('Введите ваш e-mail для чека.');
      firstInvalid = firstInvalid || form.elements.buyerEmail;
    }
    if (!consent) {
      setError('gc-consent-error', 'Подтвердите согласие с условиями.');
      firstInvalid = firstInvalid || form.elements.consent;
    }

    if (firstInvalid) {
      setError('gc-form-error', problems.join(' '));
      firstInvalid.focus();
      return;
    }

    const card = {
      code: uniqueCode(),
      amount,
      balance: amount,
      design: design.value,
      recipient,
      recipientEmail,
      sender,
      message: message.value.trim(),
      deliverAt: dateInput.value,
      buyerEmail,
      createdAt: Date.now(),
      expiresAt: new Date(today.getTime() + 365 * 24 * 60 * 60 * 1000).getTime(),
      status: 'active',
    };
    const cards = getCards();
    cards.unshift(card);
    saveCards(cards);
    lastCreated = card;

    result.hidden = false;
    resultCode.textContent = card.code;
    resultText.textContent = `Сертификат на ${rub(amount)} для ${recipient}. Действует до ${dateText(card.expiresAt)}. Код сохранён в разделе «Мои сертификаты».`;
    previewCode.textContent = card.code;
    updatePreview(card);
    renderList();
    Services.notify({
      type: 'bonus',
      title: 'Подарочный сертификат создан',
      text: `${rub(amount)} для ${recipient}. Код ${card.code}.`,
      href: 'gift-cards.html',
      linkText: 'Открыть сертификаты',
    });
    result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  document.getElementById('gc-copy').addEventListener('click', async () => {
    if (!lastCreated) return;
    try {
      await navigator.clipboard.writeText(lastCreated.code);
      checkStatus.textContent = `Код ${lastCreated.code} скопирован.`;
      checkStatus.classList.add('svc-form-status--ok');
    } catch (e) {
      checkStatus.textContent = `Код: ${lastCreated.code}`;
    }
  });

  function printCertificate(card) {
    if (!card) return;
    updatePreview(card);
    document.body.classList.add('gc-printing');
    window.print();
    setTimeout(() => document.body.classList.remove('gc-printing'), 800);
  }

  document.getElementById('gc-print').addEventListener('click', () => printCertificate(lastCreated));

  document.getElementById('gc-new').addEventListener('click', () => {
    result.hidden = true;
    form.reset();
    customField.hidden = true;
    customInput.required = false;
    message.value = '';
    counter.textContent = '0 / 200';
    dateInput.value = toIso(new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000));
    const userNow = Services.currentUser();
    if (userNow) {
      form.elements.sender.value = userNow.name || '';
      form.elements.buyerEmail.value = userNow.email || '';
    }
    updatePreview();
    form.elements.recipient.focus();
  });

  function statusOf(card) {
    if (card.status === 'used') return { text: 'Использован', cls: 'svc-badge--danger' };
    if (card.expiresAt && card.expiresAt < Date.now()) return { text: 'Истёк', cls: 'svc-badge--danger' };
    return { text: 'Активен', cls: 'svc-badge--ok' };
  }

  function renderList() {
    const cards = getCards();
    listRoot.replaceChildren();
    empty.hidden = cards.length > 0;

    cards.forEach((card) => {
      const item = document.createElement('article');
      item.className = 'gc-item';
      item.dataset.gcCode = card.code;
      const current = statusOf(card);
      item.innerHTML = `
        <div>
          <p class="gc-item__code">${Services.esc(card.code)}</p>
          <p class="gc-item__meta">${card.recipient ? `Для: ${Services.esc(card.recipient)} · ` : ''}${rub(card.amount)} · до ${dateText(card.expiresAt)}</p>
        </div>
        <div class="svc-actions">
          <span class="svc-badge ${current.cls}">${current.text}</span>
          <button class="button button--secondary" type="button" data-gc-show>Показать</button>
          <button class="button button--ghost" type="button" data-gc-print>Печать</button>
        </div>`;
      listRoot.append(item);
    });
  }

  listRoot.addEventListener('click', (event) => {
    const item = event.target.closest('[data-gc-code]');
    if (!item) return;
    const card = getCards().find((row) => row.code === item.dataset.gcCode);
    if (!card) return;
    if (event.target.closest('[data-gc-show]')) {
      updatePreview(card);
      checkStatus.textContent = `Сертификат ${card.code}: баланс ${rub(card.balance)}, действует до ${dateText(card.expiresAt)}.`;
      checkStatus.classList.add('svc-form-status--ok');
      preview.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (event.target.closest('[data-gc-print]')) {
      printCertificate(card);
    }
  });

  checkForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const code = checkForm.elements.code.value.trim().toUpperCase().replace(/\s+/g, '');
    if (!code) {
      setStatus('Введите код сертификата.', true);
      checkForm.elements.code.focus();
      return;
    }
    const card = getCards().find((row) => row.code === code);
    if (!card) {
      setStatus(`Сертификат ${code} не найден. Проверьте код — он состоит из латинских букв и цифр.`, true);
      return;
    }
    const current = statusOf(card);
    setStatus(`Сертификат ${card.code}: номинал ${rub(card.amount)}, баланс ${rub(card.balance)}, статус «${current.text}», действует до ${dateText(card.expiresAt)}.`);
    updatePreview(card);
  });

  updatePreview();
  renderList();
})();
