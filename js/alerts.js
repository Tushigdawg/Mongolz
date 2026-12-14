// =====================================================
// alerts.js — отслеживание цены и поступления товара.
// 1. alerts.html: форма, список целей, проверка условий.
// 2. product.html: кнопки «Следить за ценой» и «Сообщить о поступлении».
// Уведомления создаются через ShopNotify и видны в колокольчике.
// =====================================================
(function () {
  'use strict';

  const Services = window.ShopServices;
  if (!Services) return;
  const KEY = Services.KEYS.watch;
  const products = window.SHOP_PRODUCTS || [];

  const getList = () => {
    const list = Services.read(KEY, []);
    return Array.isArray(list) ? list.filter((item) => Services.productById(item.productId)) : [];
  };
  const saveList = (list) => Services.write(KEY, list);

  function currentEmail() {
    const user = Services.currentUser();
    return user ? user.email : '';
  }

  function emailValid(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
  }

  function stockOf(id) {
    return window.Shop ? window.Shop.stock.get(id) : 10;
  }

  function reached(watch) {
    const product = Services.productById(watch.productId);
    if (!product) return false;
    if (watch.type === 'stock') return stockOf(product.id) > 0;
    return product.price <= Number(watch.target);
  }

  function findWatch(productId, type) {
    return getList().find((item) => String(item.productId) === String(productId) && item.type === type);
  }

  // ===============================
  // Страница alerts.html
  // ===============================
  const form = document.getElementById('watch-form');
  const listRoot = document.getElementById('watch-list');

  if (form && listRoot) {
    const select = document.getElementById('watch-product');
    const typeField = document.getElementById('watch-type');
    const targetField = document.getElementById('watch-target-field');
    const targetInput = document.getElementById('watch-target');
    const emailInput = document.getElementById('watch-email');
    const error = document.getElementById('watch-form-error');
    const status = document.getElementById('watch-status');
    const empty = document.getElementById('watch-empty');
    const checkButton = document.getElementById('watch-check');

    products.forEach((p) => {
      const option = document.createElement('option');
      option.value = String(p.id);
      option.textContent = `${p.label} — ${Services.money(p.price)}`;
      select.append(option);
    });

    if (currentEmail()) emailInput.value = currentEmail();

    function setError(message) {
      error.textContent = message || '';
      error.hidden = !message;
    }

    function setStatus(text, isError) {
      status.textContent = text || '';
      status.classList.toggle('svc-form-status--error', Boolean(isError));
      status.classList.toggle('svc-form-status--ok', !isError && Boolean(text));
    }

    function toggleTarget() {
      const isStock = typeField.value === 'stock';
      targetField.hidden = isStock;
      targetInput.required = !isStock;
    }

    typeField.addEventListener('change', toggleTarget);
    toggleTarget();

    function render() {
      const list = getList();
      listRoot.replaceChildren();
      empty.hidden = list.length > 0;

      list.forEach((watch) => {
        const p = Services.productById(watch.productId);
        const isReached = reached(watch);
        const stock = stockOf(p.id);
        const card = document.createElement('article');
        card.className = 'watch-card';
        card.dataset.watchId = watch.id;

        const badge = watch.notified ? 'Уведомление отправлено' : isReached ? 'Цель достигнута' : 'Активно';
        const badgeClass = watch.notified ? 'svc-badge--ok' : isReached ? 'svc-badge--warn' : '';

        card.innerHTML = `
          <div class="watch-card__head">
            <img class="watch-card__img" src="${Services.esc(p.image)}" alt="${Services.esc(p.alt || p.name)}" width="480" height="480" loading="lazy" decoding="async">
            <div class="watch-card__body">
              <h3 class="watch-card__name"><a href="product.html?id=${p.id}">${Services.esc(p.name)}</a></h3>
              <p class="watch-card__meta">${watch.type === 'stock' ? 'Поступление на склад' : 'Снижение цены'} · ${Services.esc(watch.email)}</p>
              <span class="svc-badge ${badgeClass}">${badge}</span>
            </div>
          </div>
          <div class="watch-card__prices">
            <div><span class="watch-card__meta">Сейчас</span><strong>${Services.money(p.price)}</strong></div>
            ${watch.type === 'price' ? `<div><span class="watch-card__meta">Ваша цель</span><strong>${Services.money(watch.target)}</strong></div>` : ''}
            <div><span class="watch-card__meta">Наличие</span><strong class="watch-stock ${stock > 0 ? 'watch-stock--in' : 'watch-stock--out'}">${stock > 0 ? `В наличии (${stock} шт.)` : 'Нет в наличии'}</strong></div>
          </div>
          ${watch.type === 'price' ? `
            <div class="watch-target">
              <div class="svc-field">
                <label class="svc-label" for="watch-target-${watch.id}">Изменить цель, <span data-currency-label>руб.</span></label>
                <input class="svc-input" id="watch-target-${watch.id}" type="number" min="1" value="${Number(watch.target)}" data-watch-target>
              </div>
              <button class="button button--secondary" type="button" data-watch-save>Сохранить</button>
            </div>` : ''}
          <div class="watch-card__actions">
            <a class="button button--secondary" href="product.html?id=${p.id}">Открыть товар</a>
            ${stock > 0 ? `<button class="button button--primary" type="button" data-cart-add data-id="${p.id}">В корзину</button>` : ''}
            <button class="button button--ghost" type="button" data-watch-check>Проверить</button>
            <button class="button button--ghost" type="button" data-watch-remove>Удалить</button>
          </div>`;
        listRoot.append(card);
      });

      if (window.ShopRegion) window.ShopRegion.apply();
    }

    function checkWatch(watch, silent) {
      if (!reached(watch) || watch.notified) return false;
      watch.notified = true;
      const p = Services.productById(watch.productId);
      Services.notify({
        to: watch.email || undefined,
        type: 'success',
        title: watch.type === 'stock' ? `Товар снова в наличии: ${p.label}` : `Цена снизилась: ${p.label}`,
        text: watch.type === 'stock'
          ? `На складе ${stockOf(p.id)} шт. Можно оформить заказ.`
          : `Сейчас ${Services.money(p.price)} — не выше вашей цели ${Services.money(watch.target)}.`,
        href: `product.html?id=${p.id}`,
        linkText: 'Открыть товар',
      });
      if (!silent) setStatus(`Готово: по товару «${p.label}» отправлено уведомление.`);
      return true;
    }

    function checkAll() {
      const list = getList();
      let hits = 0;
      list.forEach((watch) => { if (checkWatch(watch, true)) hits += 1; });
      saveList(list);
      render();
      if (hits) setStatus(`Проверка завершена: уведомлений отправлено — ${hits}.`);
      else setStatus(`Проверка завершена: ${list.length} ${Services.plural(list.length, 'цель', 'цели', 'целей')}, изменений нет.`);
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      setError('');
      const productId = select.value;
      const type = typeField.value;
      const email = emailInput.value.trim() || currentEmail();
      const target = Number(String(targetInput.value).replace(',', '.'));

      if (!Services.productById(productId)) {
        setError('Выберите товар.');
        select.focus();
        return;
      }
      if (type === 'price' && (!Number.isFinite(target) || target <= 0)) {
        setError('Укажите желаемую цену больше нуля.');
        targetInput.focus();
        return;
      }
      if (!emailValid(email)) {
        setError('Укажите e-mail, чтобы мы знали, кому отправить уведомление.');
        emailInput.focus();
        return;
      }

      const list = getList();
      const existing = list.find((item) => String(item.productId) === String(productId) && item.type === type);
      if (existing) {
        existing.email = email;
        if (type === 'price') existing.target = target;
        existing.notified = false;
        saveList(list);
        setStatus('Отслеживание обновлено.');
      } else {
        list.unshift({
          id: Services.uid('W'),
          productId: Number(productId),
          type,
          target: type === 'price' ? target : null,
          email,
          createdAt: Date.now(),
          notified: false,
        });
        saveList(list);
        setStatus('Отслеживание добавлено. Нажмите «Проверить сейчас», чтобы сравнить с текущей ценой и наличием.');
      }
      form.reset();
      if (currentEmail()) emailInput.value = currentEmail();
      toggleTarget();
      render();
    });

    listRoot.addEventListener('click', (event) => {
      const card = event.target.closest('[data-watch-id]');
      if (!card) return;
      const list = getList();
      const watch = list.find((item) => item.id === card.dataset.watchId);
      if (!watch) return;

      if (event.target.closest('[data-watch-remove]')) {
        saveList(list.filter((item) => item.id !== watch.id));
        setStatus('Отслеживание удалено.');
        render();
        return;
      }
      if (event.target.closest('[data-watch-save]')) {
        const input = card.querySelector('[data-watch-target]');
        const value = Number(String(input.value).replace(',', '.'));
        if (!Number.isFinite(value) || value <= 0) {
          setStatus('Целевая цена должна быть больше нуля.', true);
          input.focus();
          return;
        }
        watch.target = value;
        watch.notified = false;
        saveList(list);
        setStatus('Целевая цена обновлена.');
        render();
        return;
      }
      if (event.target.closest('[data-watch-check]')) {
        const sent = checkWatch(watch, false);
        if (!sent && !watch.notified) setStatus('Пока без изменений: цель ещё не достигнута.');
        else if (!sent && watch.notified) setStatus('Уведомление по этой цели уже отправлено.');
        saveList(list);
        render();
      }
    });

    checkButton.addEventListener('click', checkAll);

    window.addEventListener('storage', (event) => {
      if (event.key === KEY) render();
    });

    render();
  }

  // ===============================
  // Страница товара
  // ===============================
  const productPage = document.querySelector('.product-details');
  if (!productPage) return;

  const productId = new URLSearchParams(location.search).get('id');
  const product = Services.productById(productId);
  if (!product) return;

  const actions = productPage.querySelector('.product-details__actions');
  if (!actions) return;

  const box = document.createElement('div');
  box.className = 'svc-watch-actions';
  box.innerHTML = `
    <button class="button button--secondary" type="button" data-watch-open="price">Следить за ценой</button>
    ${product.tag === 'out' || stockOf(product.id) === 0 ? '<button class="button button--ghost" type="button" data-watch-open="stock">Сообщить о поступлении</button>' : ''}
    <a class="button button--ghost" href="alerts.html">Мои отслеживания</a>`;
  actions.after(box);

  const note = document.createElement('p');
  note.className = 'svc-note';
  note.id = 'product-watch-note';
  note.setAttribute('aria-live', 'polite');
  box.after(note);

  const dialog = document.createElement('dialog');
  dialog.className = 'watch-dialog';
  dialog.id = 'watch-dialog';
  dialog.setAttribute('aria-labelledby', 'watch-dialog-title');
  dialog.innerHTML = `
    <form method="dialog" class="watch-dialog__form" id="watch-dialog-form" novalidate>
      <div class="order-dialog__header">
        <h2 class="order-dialog__title" id="watch-dialog-title">Следить за товаром</h2>
        <button class="order-dialog__close" type="button" data-watch-close aria-label="Закрыть окно">&times;</button>
      </div>
      <p class="svc-note" id="watch-dialog-product"></p>
      <div class="svc-field" id="watch-dialog-target-field">
        <label class="svc-label" for="watch-dialog-target">Желаемая цена, <span data-currency-label>руб.</span></label>
        <input class="svc-input" id="watch-dialog-target" type="number" min="1" inputmode="numeric">
      </div>
      <div class="svc-field">
        <label class="svc-label" for="watch-dialog-email">E-mail для уведомления</label>
        <input class="svc-input" id="watch-dialog-email" type="email" autocomplete="email" placeholder="example@mail.ru">
      </div>
      <p class="svc-error" id="watch-dialog-error" hidden></p>
      <div class="svc-actions">
        <button class="button button--secondary" type="button" data-watch-close>Отмена</button>
        <button class="button button--primary" type="submit">Сохранить</button>
      </div>
    </form>`;
  document.body.append(dialog);

  const dialogForm = dialog.querySelector('#watch-dialog-form');
  const dialogTarget = dialog.querySelector('#watch-dialog-target');
  const dialogEmail = dialog.querySelector('#watch-dialog-email');
  const dialogError = dialog.querySelector('#watch-dialog-error');
  const targetField = dialog.querySelector('#watch-dialog-target-field');
  let dialogType = 'price';

  function updateNote() {
    const priceWatch = findWatch(product.id, 'price');
    const stockWatch = findWatch(product.id, 'stock');
    const parts = [];
    if (priceWatch) parts.push(`цена: цель ${Services.money(priceWatch.target)}`);
    if (stockWatch) parts.push('наличие: ждём поступления');
    note.textContent = parts.length ? `Вы уже следите за товаром (${parts.join('; ')}).` : '';
  }

  function openDialog(type) {
    dialogType = type;
    dialog.querySelector('#watch-dialog-title').textContent = type === 'stock' ? 'Сообщить о поступлении' : 'Следить за ценой';
    dialog.querySelector('#watch-dialog-product').textContent = product.name;
    targetField.hidden = type === 'stock';
    dialogTarget.required = type === 'price';
    const existing = findWatch(product.id, type);
    dialogTarget.value = existing && existing.target ? existing.target : Math.max(1, Math.round(product.price * 0.95));
    dialogEmail.value = (existing && existing.email) || currentEmail();
    dialogError.hidden = true;
    dialogError.textContent = '';
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    setTimeout(() => (type === 'price' ? dialogTarget : dialogEmail).focus(), 30);
  }

  box.addEventListener('click', (event) => {
    const button = event.target.closest('[data-watch-open]');
    if (button) openDialog(button.dataset.watchOpen);
  });

  dialog.querySelectorAll('[data-watch-close]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });

  dialogForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const email = dialogEmail.value.trim() || currentEmail();
    const target = Number(String(dialogTarget.value).replace(',', '.'));
    dialogError.hidden = true;

    if (dialogType === 'price' && (!Number.isFinite(target) || target <= 0)) {
      dialogError.textContent = 'Укажите желаемую цену больше нуля.';
      dialogError.hidden = false;
      dialogTarget.focus();
      return;
    }
    if (!emailValid(email)) {
      dialogError.textContent = 'Укажите корректный e-mail.';
      dialogError.hidden = false;
      dialogEmail.focus();
      return;
    }

    const list = getList();
    const existing = list.find((item) => String(item.productId) === String(product.id) && item.type === dialogType);
    if (existing) {
      existing.email = email;
      if (dialogType === 'price') existing.target = target;
      existing.notified = false;
    } else {
      list.unshift({
        id: Services.uid('W'),
        productId: Number(product.id),
        type: dialogType,
        target: dialogType === 'price' ? target : null,
        email,
        createdAt: Date.now(),
        notified: false,
      });
    }
    saveList(list);
    Services.notify({
      type: 'success',
      title: dialogType === 'stock' ? 'Сообщим о поступлении' : 'Цена под наблюдением',
      text: dialogType === 'stock' ? `${product.label}: напишем, когда появится на складе.` : `${product.label}: сообщим, когда цена опустится до ${Services.money(target)}.`,
      href: 'alerts.html',
      linkText: 'Мои отслеживания',
    });
    dialog.close();
    updateNote();
  });

  updateNote();
})();
