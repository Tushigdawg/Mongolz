// =====================================================
// admin-catalog.js — вкладки админ-панели «Товары» и «Промокоды».
//  • Товары: добавить / изменить / удалить товар, загрузить фото, задать остаток.
//    Изменения хранятся в localStorage (shop-catalog-admin) и применяются в js/data.js
//    при загрузке любой страницы — каталог, карточка товара и корзина видят их сразу.
//  • Промокоды: код, процент, срок действия, лимит применений, счётчик использований.
// Учебная имитация: в настоящем проекте это таблицы базы данных и API на сервере.
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  const Store = window.ShopCatalogStore;
  const account = Shop && Shop.user();
  if (!Shop || !Store || !account || account.role !== 'admin') return;

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const notify = (o) => { if (window.ShopNotify) window.ShopNotify.push(o); };
  const CATS = window.SHOP_CATEGORIES || {};

  // ===============================
  // Товары
  // ===============================
  const table = $('#prod-table');
  const dialog = $('#prod-dialog');
  const form = $('#prod-form');
  const confirmBox = $('#prod-confirm');
  let photoData = '';
  let pendingDelete = null;

  Object.keys(CATS).forEach((key) => {
    const o = el('option', null, CATS[key]);
    o.value = key;
    $('#pf-cat').append(o);
  });

  function renderProducts() {
    table.replaceChildren();
    table.append(el('caption', 'visually-hidden', 'Товары магазина'));
    const head = document.createElement('thead');
    head.innerHTML = '<tr><th scope="col">Фото</th><th scope="col">Товар</th><th scope="col">Категория</th><th scope="col">Цена</th><th scope="col">Остаток</th><th scope="col">Действия</th></tr>';
    table.append(head);
    const body = document.createElement('tbody');
    Shop.PRODUCTS.forEach((p) => {
      const tr = document.createElement('tr');
      const photoCell = document.createElement('td');
      const img = el('img', 'adm-thumb');
      img.src = p.image; img.alt = ''; img.width = 48; img.height = 48; img.loading = 'lazy';
      photoCell.append(img);
      const name = el('th', null, p.label || p.name);
      name.scope = 'row';
      if (p.custom) name.append(' ', el('span', 'badge', 'новый'));
      const cat = el('td', null, CATS[p.cat] || p.cat);
      const price = document.createElement('td');
      price.innerHTML = Shop.priceHtml(p.price);
      const stock = el('td', null, `${Shop.stock.get(p.id)} шт.`);
      const actions = el('td', 'adm-actions');
      const edit = el('button', 'button button--secondary', 'Изменить');
      edit.type = 'button';
      edit.setAttribute('aria-label', `Изменить: ${p.label || p.name}`);
      edit.addEventListener('click', () => openForm(p));
      const del = el('button', 'button button--danger', 'Удалить');
      del.type = 'button';
      del.setAttribute('aria-label', `Удалить: ${p.label || p.name}`);
      del.addEventListener('click', () => askDelete(p));
      actions.append(edit, del);
      tr.append(photoCell, name, cat, price, stock, actions);
      body.append(tr);
    });
    table.append(body);
    if (window.ShopRegion) window.ShopRegion.apply();
  }

  function setErr(name, message) {
    const err = $(`#pf-${name}-error`);
    const input = $(`#pf-${name}`);
    if (!err) return;
    err.textContent = message || '';
    err.hidden = !message;
    if (input) { if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
  }

  function openForm(p) {
    form.reset();
    ['name', 'label', 'price', 'old', 'stock', 'short', 'photo'].forEach((n) => setErr(n, ''));
    photoData = '';
    const preview = $('#pf-preview');
    preview.hidden = true;
    $('#prod-dialog-title').textContent = p ? `Изменить товар: ${p.label || p.name}` : 'Новый товар';
    if (p) {
      form.id.value = p.id;
      form.name.value = p.name;
      form.label.value = p.label || '';
      form.cat.value = p.cat;
      form.tag.value = p.tag === 'discount' ? '' : (p.tag || '');
      form.price.value = p.price;
      form.old.value = p.old || '';
      form.stock.value = Shop.stock.get(p.id);
      form.material.value = p.material || '';
      form.short.value = p.short || '';
      form.long.value = p.long || '';
      preview.src = p.image; preview.hidden = false;
    } else {
      form.id.value = '';
      form.stock.value = 10;
    }
    dialog.showModal();
    form.name.focus();
  }

  // Уменьшаем фото до 640 px и сохраняем как JPEG (data URL), чтобы влезть в localStorage.
  function readPhoto(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 640 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
      img.src = url;
    });
  }

  $('#pf-photo').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    setErr('photo', '');
    photoData = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) { setErr('photo', 'Выберите файл-изображение (JPG, PNG или WebP).'); event.target.value = ''; return; }
    if (file.size > 5 * 1024 * 1024) { setErr('photo', 'Файл больше 5 МБ. Выберите фото поменьше.'); event.target.value = ''; return; }
    try {
      photoData = await readPhoto(file);
      const preview = $('#pf-preview');
      preview.src = photoData;
      preview.hidden = false;
    } catch (e) {
      setErr('photo', 'Не удалось прочитать изображение.');
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    ['name', 'label', 'price', 'old', 'stock', 'short'].forEach((n) => setErr(n, ''));
    const v = {
      id: form.id.value ? Number(form.id.value) : null,
      name: form.name.value.trim(),
      label: form.label.value.trim(),
      cat: form.cat.value,
      tag: form.tag.value,
      price: Number(form.price.value),
      old: form.old.value === '' ? 0 : Number(form.old.value),
      stock: form.stock.value === '' ? NaN : Number(form.stock.value),
      material: form.material.value.trim(),
      short: form.short.value.trim(),
      long: form.long.value.trim(),
    };
    let first = null;
    const bad = (n, m) => { setErr(n, m); first = first || $(`#pf-${n}`); };
    if (v.name.length < 5) bad('name', 'Название — минимум 5 символов.');
    if (v.label.length < 2) bad('label', 'Короткое название — минимум 2 символа.');
    if (!(v.price >= 1) || !Number.isInteger(v.price)) bad('price', 'Цена — целое число от 1 рубля.');
    if (v.old && v.old <= v.price) bad('old', 'Старая цена должна быть больше новой (или оставьте поле пустым).');
    if (!(v.stock >= 0) || !Number.isInteger(v.stock)) bad('stock', 'Остаток — целое число, 0 или больше.');
    if (v.short.length < 10) bad('short', 'Краткое описание — минимум 10 символов.');
    if (!v.id && !photoData) bad('photo', 'Для нового товара загрузите фото.');
    if (first) { first.focus(); return; }

    const state = Store.readState();
    const fields = {
      name: v.name, label: v.label, cat: v.cat, tag: v.tag, price: v.price, old: v.old,
      material: v.material || '—', short: v.short, long: v.long || v.short,
    };
    let id = v.id;
    if (!id) {
      const all = Shop.PRODUCTS.map((p) => p.id).concat(state.removed, state.added.map((p) => p.id));
      id = Math.max(0, ...all) + 1;
      state.added.push(Object.assign({
        id, size: '—', weight: '—', warranty: 'Гарантия мастера 12 месяцев', rating: '0', reviews: 0,
        colors: ['Стандарт'], widths: [480], power: '', alt: v.name, custom: true, image: photoData,
      }, fields));
    } else if (state.added.some((p) => p.id === id)) {
      const rec = state.added.find((p) => p.id === id);
      Object.assign(rec, fields);
      if (photoData) rec.image = photoData;
    } else {
      state.edits[id] = Object.assign(state.edits[id] || {}, fields);
      if (photoData) Object.assign(state.edits[id], { image: photoData, custom: true, widths: [480], alt: v.name });
    }
    if (!Store.writeState(state)) {
      setErr('photo', 'Не хватило места в браузере. Загрузите фото поменьше.');
      return;
    }
    Shop.stock.set(id, v.stock);
    notify({ type: 'success', title: v.id ? 'Товар обновлён' : 'Товар добавлен', text: `${v.label}: ${v.price} руб., остаток ${v.stock} шт.`, href: `product.html?id=${id}`, linkText: 'Открыть товар' });
    dialog.close();
    if (window.ShopNotify && window.ShopNotify.replayRecent) window.ShopNotify.replayRecent(5000);
    window.location.hash = '#products';
    window.location.reload();
  });

  $('#prod-cancel').addEventListener('click', () => dialog.close());
  $('#prod-add').addEventListener('click', () => openForm(null));

  function askDelete(p) {
    pendingDelete = p;
    $('#prod-confirm-text').textContent = `«${p.label || p.name}» исчезнет из каталога. Уже оформленные заказы не изменятся.`;
    confirmBox.showModal();
  }
  $('#prod-confirm-no').addEventListener('click', () => confirmBox.close());
  $('#prod-confirm-yes').addEventListener('click', () => {
    const p = pendingDelete;
    if (!p) return;
    const state = Store.readState();
    if (state.added.some((x) => x.id === p.id)) state.added = state.added.filter((x) => x.id !== p.id);
    else if (!state.removed.includes(p.id)) state.removed.push(p.id);
    delete state.edits[p.id];
    Store.writeState(state);
    notify({ type: 'info', title: 'Товар удалён', text: `${p.label || p.name} убран из каталога.` });
    confirmBox.close();
    if (window.ShopNotify && window.ShopNotify.replayRecent) window.ShopNotify.replayRecent(5000);
    window.location.hash = '#products';
    window.location.reload();
  });

  $('#prod-reset').addEventListener('click', () => {
    pendingDelete = null;
    try { localStorage.removeItem(Store.KEY); } catch (e) { /* ignore */ }
    window.location.hash = '#products';
    window.location.reload();
  });

  // ===============================
  // Промокоды
  // ===============================
  const promoTable = $('#promo-table');
  const promoForm = $('#promo-form');
  const promoStatus = $('#promo-status');
  const STATUS = { active: 'Активен', expired: 'Срок истёк', exhausted: 'Лимит исчерпан', off: 'Отключён' };
  const today = () => new Date().toISOString().slice(0, 10);

  function renderPromos() {
    promoTable.replaceChildren();
    promoTable.append(el('caption', 'visually-hidden', 'Промокоды магазина'));
    const head = document.createElement('thead');
    head.innerHTML = '<tr><th scope="col">Код</th><th scope="col">Скидка</th><th scope="col">Срок</th><th scope="col">Применений</th><th scope="col">Статус</th><th scope="col">Действия</th></tr>';
    promoTable.append(head);
    const body = document.createElement('tbody');
    const custom = Shop.customPromos.all();
    const customCodes = custom.map((r) => r.code);
    ['NAADAM10', 'MONGOLZ5', 'SUMMER7', 'WELCOME8'].forEach((code) => {
      if (customCodes.includes(code)) return;
      const tr = document.createElement('tr');
      const th = el('th', null, code); th.scope = 'row';
      tr.append(th, el('td', null, `${Shop.PROMOS[code]}%`), el('td', null, 'без срока'), el('td', null, '—'), el('td', null, 'Встроенный'), el('td', null, '—'));
      body.append(tr);
    });
    custom.forEach((r) => {
      const tr = document.createElement('tr');
      const th = el('th', null, r.code); th.scope = 'row';
      const st = Shop.customPromos.status(r);
      const used = `${r.used || 0}${r.limit ? ` из ${r.limit}` : ''}`;
      const actions = el('td', 'adm-actions');
      const toggle = el('button', 'button button--secondary', r.off ? 'Включить' : 'Отключить');
      toggle.type = 'button';
      toggle.setAttribute('aria-label', `${r.off ? 'Включить' : 'Отключить'} промокод ${r.code}`);
      toggle.addEventListener('click', () => {
        const list = Shop.customPromos.all();
        const rec = list.find((x) => x.code === r.code);
        rec.off = !rec.off;
        Shop.customPromos.save(list);
        renderPromos();
      });
      const del = el('button', 'button button--danger', 'Удалить');
      del.type = 'button';
      del.setAttribute('aria-label', `Удалить промокод ${r.code}`);
      del.addEventListener('click', () => {
        Shop.customPromos.save(Shop.customPromos.all().filter((x) => x.code !== r.code));
        promoStatus.textContent = `Промокод ${r.code} удалён.`;
        renderPromos();
      });
      actions.append(toggle, del);
      const stCell = el('td');
      stCell.append(el('span', `stock ${st === 'active' ? 'stock--in' : 'stock--out'}`, STATUS[st]));
      tr.append(th, el('td', null, `${r.percent}%`), el('td', null, r.expires ? `до ${r.expires.split('-').reverse().join('.')}` : 'без срока'), el('td', null, used), stCell, actions);
      body.append(tr);
    });
    promoTable.append(body);
  }

  function pErr(name, message) {
    const err = $(`#pr-${name}-error`);
    const input = $(`#pr-${name}`);
    err.textContent = message || '';
    err.hidden = !message;
    if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }

  promoForm.addEventListener('submit', (event) => {
    event.preventDefault();
    ['code', 'percent', 'expires', 'limit'].forEach((n) => pErr(n, ''));
    promoStatus.textContent = '';
    const code = promoForm.code.value.trim().toUpperCase();
    const percent = Number(promoForm.percent.value);
    const expires = promoForm.expires.value;
    const limit = Number(promoForm.limit.value || 0);
    let first = null;
    const bad = (n, m) => { pErr(n, m); first = first || $(`#pr-${n}`); };
    if (!/^[A-Z0-9]{3,16}$/.test(code)) bad('code', 'Код — 3–16 символов: латинские буквы и цифры.');
    else if (['NAADAM10', 'MONGOLZ5', 'SUMMER7', 'WELCOME8'].includes(code) || Shop.customPromos.all().some((r) => r.code === code)) bad('code', 'Такой промокод уже существует.');
    if (!Number.isInteger(percent) || percent < 1 || percent > 15) bad('percent', 'Скидка — целое число от 1 до 15 (максимум на сайте 15%).');
    if (expires && expires < today()) bad('expires', 'Дата не может быть в прошлом.');
    if (!Number.isInteger(limit) || limit < 0) bad('limit', 'Лимит — целое число, 0 или больше.');
    if (first) { first.focus(); return; }
    const list = Shop.customPromos.all();
    list.push({ code, percent, expires, limit, used: 0, off: false, created: Date.now() });
    Shop.customPromos.save(list);
    promoForm.reset();
    promoForm.limit.value = 0;
    promoStatus.textContent = `Промокод ${code} создан: скидка ${percent}%.`;
    notify({ type: 'success', title: 'Промокод создан', text: `${code} — скидка ${percent}%${limit ? `, лимит ${limit}` : ''}.` });
    renderPromos();
  });

  renderProducts();
  renderPromos();
  document.addEventListener('shop:region-change', renderProducts);
})();
