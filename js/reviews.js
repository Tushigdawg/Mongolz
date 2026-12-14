// =====================================================
// reviews.js — отзывы и рейтинг на странице товара.
// • Оставить отзыв может любой вошедший пользователь, один отзыв на товар (его можно изменить и удалить).
// • Метка «Проверенная покупка» — только у тех, кто заказал этот товар (заказ не отменён).
// • «Полезно» — один голос от пользователя; сортировка и фильтр по числу звёзд;
//   распределение оценок (гистограмма); +50 бонусов за первый отзыв о купленном товаре.
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  const root = document.getElementById('reviews-root');
  if (!Shop || !root) return;

  const KEY = 'shop-reviews';
  const productId = new URLSearchParams(window.location.search).get('id');
  const product = Shop.byId(productId);
  if (!product) return;

  const notify = (options) => { if (window.ShopNotify) window.ShopNotify.push(options); };
  const state = { sort: 'new', stars: 0, editing: false };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  const all = () => Shop.read(KEY, {});
  const list = () => (Array.isArray(all()[productId]) ? all()[productId] : []);
  function save(reviews) {
    const data = all();
    data[productId] = reviews;
    Shop.write(KEY, data);
  }

  function hasPurchased(email) {
    return Shop.orders.forUser(email).some((o) => !o.cancelled && o.items.some((i) => String(i.id) === String(productId)));
  }

  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

  function shortName(name) {
    const parts = String(name).trim().split(/\s+/);
    return parts.length > 1 ? `${parts[0]} ${parts[1].charAt(0)}.` : parts[0];
  }

  // Рейтинг в шапке товара: исходная оценка каталога + отзывы пользователей сайта.
  function updateHeaderRating(reviews) {
    const line = document.getElementById('product-rating');
    if (!line || !reviews.length) return;
    const baseRating = parseFloat(String(product.rating).replace(',', '.')) || 0;
    const baseCount = Number(product.reviews) || 0;
    const sum = reviews.reduce((s, r) => s + r.rating, 0);
    const avg = (baseRating * baseCount + sum) / (baseCount + reviews.length);
    const count = baseCount + reviews.length;
    line.textContent = `Рейтинг: ${avg.toFixed(1).replace('.', ',')} из 5 (${count} ${Shop.plural(count, 'отзыв', 'отзыва', 'отзывов')})`;
  }

  function render() {
    const account = Shop.user();
    const reviews = list();
    updateHeaderRating(reviews);
    root.replaceChildren();

    root.append(renderSummary(reviews));
    root.append(renderForm(account, reviews));
    root.append(renderList(account, reviews));
  }

  function renderSummary(reviews) {
    const box = el('div', 'rv-summary');
    const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

    const score = el('div', 'rv-score');
    score.append(el('p', 'rv-score__num', reviews.length ? avg.toFixed(1).replace('.', ',') : '—'));
    const starsEl = el('p', 'rv-score__stars', stars(Math.round(avg)));
    starsEl.setAttribute('aria-label', reviews.length ? `Средняя оценка ${avg.toFixed(1)} из 5` : 'Оценок пока нет');
    score.append(starsEl);
    score.append(el('p', 'rv-score__count', reviews.length ? `${reviews.length} ${Shop.plural(reviews.length, 'отзыв', 'отзыва', 'отзывов')} на сайте` : 'Отзывов пока нет'));

    const bars = el('ul', 'rv-bars');
    bars.setAttribute('aria-label', 'Распределение оценок');
    for (let n = 5; n >= 1; n -= 1) {
      const count = reviews.filter((r) => r.rating === n).length;
      const percent = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
      const li = el('li', 'rv-bars__row');
      const button = el('button', `rv-bars__button${state.stars === n ? ' is-active' : ''}`);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(state.stars === n));
      button.setAttribute('aria-label', `Показать отзывы на ${n} ${Shop.plural(n, 'звезду', 'звезды', 'звёзд')}: ${count}`);
      button.dataset.stars = String(n);
      const label = el('span', 'rv-bars__label', `${n} ★`);
      const track = el('span', 'rv-bars__track');
      const fill = el('span', 'rv-bars__fill');
      fill.style.width = `${percent}%`;
      track.append(fill);
      button.append(label, track, el('span', 'rv-bars__count', String(count)));
      li.append(button);
      bars.append(li);
    }
    bars.addEventListener('click', (event) => {
      const button = event.target.closest('[data-stars]');
      if (!button) return;
      const n = Number(button.dataset.stars);
      state.stars = state.stars === n ? 0 : n;
      render();
      const again = root.querySelector(`[data-stars="${n}"]`);
      if (again) again.focus();
    });

    box.append(score, bars);
    return box;
  }

  function renderForm(account, reviews) {
    const wrap = el('div', 'rv-form-wrap');
    if (!account) {
      const p = el('p', 'rv-note');
      p.append('Чтобы оставить отзыв, ');
      const a = el('a', '', 'войдите в аккаунт');
      a.href = 'login.html';
      p.append(a, '.');
      wrap.append(p);
      return wrap;
    }

    const mine = reviews.find((r) => r.email === account.email);
    if (mine && !state.editing) {
      wrap.append(el('p', 'rv-note', 'Ваш отзыв опубликован. Его можно изменить или удалить в списке ниже.'));
      return wrap;
    }

    const verified = hasPurchased(account.email);
    const form = el('form', 'rv-form');
    form.noValidate = true;
    form.setAttribute('aria-label', 'Написать отзыв');
    form.innerHTML = `
      <h3 class="rv-form__title">${mine ? 'Изменить отзыв' : 'Написать отзыв'}</h3>
      <p class="rv-note">${verified ? 'Вы покупали этот товар: у отзыва будет метка «Проверенная покупка».' : 'Вы ещё не покупали этот товар, поэтому метки «Проверенная покупка» не будет.'}</p>
      <fieldset class="rv-rating">
        <legend class="order-form__label">Ваша оценка <span class="order-form__required" aria-hidden="true">*</span></legend>
        <div class="rv-rating__stars">
          ${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" id="rv-star-${n}" value="${n}"${mine && mine.rating === n ? ' checked' : ''}><label for="rv-star-${n}" title="${n} из 5"><span class="visually-hidden">${n} из 5</span>★</label>`).join('')}
        </div>
        <p class="order-form__error" id="rv-rating-error" hidden></p>
      </fieldset>
      <div class="order-form__field">
        <label class="order-form__label" for="rv-text">Отзыв <span class="order-form__required" aria-hidden="true">*</span></label>
        <textarea class="order-form__textarea" id="rv-text" name="text" rows="4" maxlength="1000" aria-describedby="rv-text-error rv-text-hint" placeholder="Что понравилось, как качество, подошёл ли размер"></textarea>
        <small class="order-form__hint" id="rv-text-hint"><span id="rv-text-count">0</span> / 1000, минимум 10 символов</small>
        <p class="order-form__error" id="rv-text-error" hidden></p>
      </div>
      <div class="order-form__actions">
        <button class="button button--primary" type="submit">${mine ? 'Сохранить' : 'Опубликовать'}</button>
        ${mine ? '<button class="button button--secondary" type="button" data-cancel>Отмена</button>' : ''}
      </div>`;
    const text = form.querySelector('#rv-text');
    text.value = mine ? mine.text : '';
    const count = form.querySelector('#rv-text-count');
    count.textContent = String(text.value.length);
    text.addEventListener('input', () => { count.textContent = String(text.value.length); });

    const cancel = form.querySelector('[data-cancel]');
    if (cancel) cancel.addEventListener('click', () => { state.editing = false; render(); });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const rating = Number((form.querySelector('input[name="rating"]:checked') || {}).value || 0);
      const body = text.value.trim();
      const ratingError = form.querySelector('#rv-rating-error');
      const textError = form.querySelector('#rv-text-error');
      ratingError.hidden = true;
      textError.hidden = true;
      text.removeAttribute('aria-invalid');
      let bad = null;
      if (!rating) { ratingError.textContent = 'Поставьте оценку от 1 до 5'; ratingError.hidden = false; bad = form.querySelector('input[name="rating"]'); }
      if (body.length < 10) { textError.textContent = 'Напишите хотя бы 10 символов'; textError.hidden = false; text.setAttribute('aria-invalid', 'true'); bad = bad || text; }
      if (bad) { bad.focus(); return; }

      const current = list();
      const existing = current.find((r) => r.email === account.email);
      if (existing) {
        Object.assign(existing, { rating, text: body, edited: Date.now() });
      } else {
        current.unshift({ id: Date.now().toString(36), email: account.email, name: account.name, rating, text: body, ts: Date.now(), helpful: [] });
      }
      save(current);
      state.editing = false;

      notify({ type: 'success', title: existing ? 'Отзыв обновлён' : 'Спасибо за отзыв!', text: `${product.label}: ${rating} из 5` });
      // Бонус — один раз за товар и только после покупки.
      const record = Shop.loyalty.get(account.email);
      if (!existing && verified && !(record.reviewed || []).includes(String(productId))) {
        record.reviewed = (record.reviewed || []).concat(String(productId));
        Shop.loyalty.save(account.email, record);
        Shop.loyalty.add(account.email, Shop.REVIEW_BONUS, `Отзыв о товаре «${product.label}»`);
        notify({ type: 'bonus', title: `+${Shop.REVIEW_BONUS} бонусов за отзыв`, text: 'Спасибо, что помогаете другим покупателям.', href: 'account.html#loyalty' });
      }
      render();
      const added = root.querySelector('.rv-item--mine');
      if (added) added.scrollIntoView({ block: 'nearest' });
    });

    wrap.append(form);
    return wrap;
  }

  function renderList(account, reviews) {
    const box = el('div', 'rv-list-wrap');
    let items = reviews.slice();
    if (state.stars) items = items.filter((r) => r.rating === state.stars);
    const sorters = {
      new: (a, b) => b.ts - a.ts,
      helpful: (a, b) => b.helpful.length - a.helpful.length || b.ts - a.ts,
      high: (a, b) => b.rating - a.rating || b.ts - a.ts,
      low: (a, b) => a.rating - b.rating || b.ts - a.ts,
    };
    items.sort(sorters[state.sort]);

    const toolbar = el('div', 'rv-toolbar');
    const label = el('label', 'order-form__label', 'Сортировка');
    label.htmlFor = 'rv-sort';
    const select = el('select', 'order-form__select');
    select.id = 'rv-sort';
    [['new', 'Сначала новые'], ['helpful', 'Сначала полезные'], ['high', 'Сначала с высокой оценкой'], ['low', 'Сначала с низкой оценкой']].forEach(([value, text]) => {
      const option = el('option', '', text);
      option.value = value;
      option.selected = state.sort === value;
      select.append(option);
    });
    select.addEventListener('change', () => { state.sort = select.value; render(); root.querySelector('#rv-sort').focus(); });
    toolbar.append(label, select);
    if (state.stars) {
      const reset = el('button', 'button button--ghost', `Сбросить фильтр: ${state.stars} ★`);
      reset.type = 'button';
      reset.addEventListener('click', () => { state.stars = 0; render(); });
      toolbar.append(reset);
    }
    if (reviews.length) box.append(toolbar);

    const ul = el('ul', 'rv-list');
    ul.setAttribute('aria-label', 'Отзывы покупателей');
    if (!items.length) {
      box.append(el('p', 'rv-note', reviews.length ? 'Отзывов с такой оценкой нет.' : 'Будьте первым, кто оставит отзыв об этом товаре.'));
    }

    items.forEach((review) => {
      const own = account && review.email === account.email;
      const li = el('li', `rv-item${own ? ' rv-item--mine' : ''}`);
      const head = el('div', 'rv-item__head');
      const starsEl = el('span', 'rv-item__stars', stars(review.rating));
      starsEl.setAttribute('aria-label', `Оценка ${review.rating} из 5`);
      head.append(starsEl, el('strong', 'rv-item__name', shortName(review.name)));
      if (hasPurchased(review.email)) head.append(el('span', 'rv-badge', 'Проверенная покупка'));
      head.append(el('time', 'rv-item__date', `${Shop.dateOnly.format(new Date(review.ts))}${review.edited ? ' (изменён)' : ''}`));
      li.append(head, el('p', 'rv-item__text', review.text));

      const actions = el('div', 'rv-item__actions');
      const voted = account && review.helpful.includes(account.email);
      const helpful = el('button', 'button button--ghost rv-helpful', `Полезно${review.helpful.length ? ` (${review.helpful.length})` : ''}`);
      helpful.type = 'button';
      helpful.setAttribute('aria-pressed', String(!!voted));
      helpful.disabled = !account || own;
      helpful.title = !account ? 'Войдите, чтобы голосовать' : own ? 'Нельзя голосовать за свой отзыв' : '';
      helpful.addEventListener('click', () => {
        const current = list();
        const target = current.find((r) => r.id === review.id);
        target.helpful = voted ? target.helpful.filter((e) => e !== account.email) : target.helpful.concat(account.email);
        save(current);
        render();
      });
      actions.append(helpful);

      if (own) {
        const edit = el('button', 'button button--ghost', 'Изменить');
        edit.type = 'button';
        edit.addEventListener('click', () => { state.editing = true; render(); const f = root.querySelector('.rv-form'); if (f) f.scrollIntoView({ block: 'center' }); });
        actions.append(edit);
      }
      if (own || (account && account.role === 'admin')) {
        const del = el('button', 'button button--ghost', own ? 'Удалить' : 'Удалить (модератор)');
        del.type = 'button';
        del.addEventListener('click', () => {
          if (!window.confirm('Удалить отзыв?')) return;
          save(list().filter((r) => r.id !== review.id));
          notify({ type: 'info', title: 'Отзыв удалён', text: product.label });
          render();
        });
        actions.append(del);
      }
      li.append(actions);
      ul.append(li);
    });
    if (items.length) box.append(ul);
    return box;
  }

  render();
  document.addEventListener('shop:change', (event) => {
    const key = event.detail && event.detail.external && event.detail.key;
    if (key === KEY || key === Shop.KEYS.orders) render();
  });
})();
