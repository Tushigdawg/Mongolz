// =====================================================
// compare.js — страница сравнения товаров.
// Список хранит services-ui.js в localStorage (shop-compare).
// Таблица подсвечивает минимальную цену и лучший рейтинг.
// =====================================================
(function () {
  'use strict';

  const root = document.getElementById('cmp-root');
  if (!root) return;

  const Services = window.ShopServices;
  const compare = Services.compare;
  const products = window.SHOP_PRODUCTS || [];
  const select = document.getElementById('cmp-select');
  const addButton = document.getElementById('cmp-add');
  const clearButton = document.getElementById('cmp-clear');
  const empty = document.getElementById('cmp-empty');
  const status = document.getElementById('cmp-status');

  const categoryName = (key) => (window.SHOP_CATEGORIES || {})[key] || key;

  function setStatus(text, error) {
    status.textContent = text || '';
    status.classList.toggle('svc-form-status--error', Boolean(error));
    status.classList.toggle('svc-form-status--ok', !error && Boolean(text));
  }

  function fillSelect() {
    const selected = select.value;
    select.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Выберите товар из каталога';
    select.append(placeholder);
    products.forEach((p) => {
      if (compare.has(p.id)) return;
      const option = document.createElement('option');
      option.value = String(p.id);
      option.textContent = `${p.label} — ${Services.money(p.price)}`;
      select.append(option);
    });
    if (Array.from(select.options).some((option) => option.value === selected)) select.value = selected;
  }

  function productHead(p) {
    return `
      <th scope="col">
        <div class="cmp-head">
          <img src="${Services.esc(p.image)}" alt="${Services.esc(p.alt || p.name)}" width="480" height="480" loading="lazy" decoding="async">
          <a class="cmp-head__name" href="product.html?id=${p.id}">${Services.esc(p.name)}</a>
          <button class="cmp-head__remove" type="button" data-cmp-remove="${p.id}" aria-label="Убрать из сравнения: ${Services.esc(p.name)}">Убрать</button>
        </div>
      </th>`;
  }

  function row(label, cells) {
    return `<tr><th scope="row">${label}</th>${cells.join('')}</tr>`;
  }

  function render() {
    const list = compare.list().map((id) => Services.productById(id)).filter(Boolean);
    empty.hidden = list.length > 0;
    root.hidden = list.length === 0;
    fillSelect();

    if (!list.length) {
      root.replaceChildren();
      setStatus('');
      return;
    }

    const minPrice = Math.min(...list.map((p) => p.price));
    const maxRating = Math.max(...list.map((p) => Number(String(p.rating).replace(',', '.')) || 0));

    const head = `<tr><td></td>${list.map(productHead).join('')}</tr>`;

    const priceCells = list.map((p) => {
      const best = p.price === minPrice;
      return `<td class="${best ? 'is-best' : ''}">${Services.money(p.price)}${best ? ' <span class="cmp-best">лучшая цена</span>' : ''}</td>`;
    });

    const ratingCells = list.map((p) => {
      const value = Number(String(p.rating).replace(',', '.')) || 0;
      const best = value === maxRating;
      return `<td class="${best ? 'is-best' : ''}">${Services.esc(p.rating)} из 5 (${p.reviews} отзывов)${best ? ' <span class="cmp-best">лучший рейтинг</span>' : ''}</td>`;
    });

    const availability = list.map((p) => {
      const stock = window.Shop ? window.Shop.stock.get(p.id) : null;
      if (p.tag === 'out' || stock === 0) return '<td><span class="watch-stock watch-stock--out">Нет в наличии</span></td>';
      return `<td><span class="watch-stock watch-stock--in">В наличии${stock != null ? ` (${stock} шт.)` : ''}</span></td>`;
    });

    const actions = list.map((p) => `
      <td>
        <div class="svc-actions">
          <a class="button button--secondary" href="product.html?id=${p.id}">Подробнее</a>
          <button class="button button--primary" type="button" data-cart-add data-id="${p.id}">В корзину</button>
          <button class="button button--ghost" type="button" data-favorite data-id="${p.id}" aria-pressed="false">В избранное</button>
        </div>
      </td>`);

    const table = `
      <div class="cmp-table-wrap" role="region" aria-label="Таблица сравнения товаров" tabindex="0">
        <table class="cmp-table">
          <caption class="svc-sr">Сравнение выбранных товаров</caption>
          <thead>${head}</thead>
          <tbody>
            ${row('Цена', priceCells)}
            ${row('Категория', list.map((p) => `<td>${Services.esc(categoryName(p.cat))}</td>`))}
            ${row('Материал', list.map((p) => `<td>${Services.esc(p.material)}</td>`))}
            ${row('Размер', list.map((p) => `<td>${Services.esc(p.size)}</td>`))}
            ${row('Вес', list.map((p) => `<td>${Services.esc(p.weight)}</td>`))}
            ${row('Гарантия', list.map((p) => `<td>${Services.esc(p.warranty)}</td>`))}
            ${row('Рейтинг', ratingCells)}
            ${row('Наличие', availability)}
            ${row('Цвета', list.map((p) => `<td>${Services.esc(p.colors.join(', '))}</td>`))}
            ${row('Действия', actions)}
          </tbody>
        </table>
      </div>`;

    root.innerHTML = table;
    let favorites = [];
    try { favorites = JSON.parse(localStorage.getItem('shop-favorites') || '[]').map(String); } catch (e) { favorites = []; }
    root.querySelectorAll('[data-favorite]').forEach((button) => {
      const active = favorites.includes(String(button.dataset.id));
      button.setAttribute('aria-pressed', String(active));
      button.textContent = active ? 'В избранном' : 'В избранное';
    });
    setStatus(`В сравнении ${list.length} ${Services.plural(list.length, 'товар', 'товара', 'товаров')}.`);
  }

  addButton.addEventListener('click', () => {
    const id = select.value;
    if (!id) {
      setStatus('Сначала выберите товар в списке.', true);
      select.focus();
      return;
    }
    const result = compare.add(id);
    if (!result.ok) {
      setStatus(result.reason, true);
      return;
    }
    setStatus('Товар добавлен к сравнению.');
    render();
  });

  select.addEventListener('change', () => setStatus(''));

  clearButton.addEventListener('click', () => {
    compare.clear();
    setStatus('Сравнение очищено.');
    render();
  });

  root.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-cmp-remove]');
    if (!remove) return;
    compare.remove(remove.dataset.cmpRemove);
    setStatus('Товар убран из сравнения.');
    render();
  });

  window.addEventListener('storage', (event) => {
    if (event.key === Services.KEYS.compare) render();
  });

  // Можно поделиться ссылкой: compare.html?ids=1,2,3.
  const ids = new URLSearchParams(location.search).get('ids');
  if (ids) {
    ids.split(',').forEach((id) => compare.add(id.trim()));
    history.replaceState(null, '', 'compare.html');
  }

  render();
})();
