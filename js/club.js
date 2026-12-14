// =====================================================
// club.js — страница «Клуб Mongolz»: уровни, калькулятор бонусов, личный статус.
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  const levelsBox = document.getElementById('club-levels');
  if (!Shop || !levelsBox) return;

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const num = new Intl.NumberFormat('ru-RU');
  const PERKS = {
    bronze: ['3% бонусами с каждой покупки', '500 бонусов при регистрации', '50 бонусов за отзыв'],
    silver: ['5% бонусами с каждой покупки', 'Всё, что на уровне «Бронза»', 'Приоритетная поддержка'],
    gold: ['7% бонусами с каждой покупки', 'Всё, что на уровне «Серебро»', 'Максимальный возврат бонусами'],
  };

  const account = Shop.user();
  const me = account ? Shop.loyalty.level(account.email) : null;

  Shop.LEVELS.forEach((lv) => {
    const card = el('article', `club-level club-level--${lv.key}`);
    if (me && me.current.key === lv.key) card.classList.add('is-current');
    card.append(el('h3', 'club-level__name', lv.name));
    card.append(el('p', 'club-level__rate', `${lv.rate}%`));
    card.append(el('p', 'club-level__from', lv.from ? `при покупках от ${num.format(lv.from)} ₽` : 'сразу после регистрации'));
    const ul = el('ul', 'club-level__perks');
    PERKS[lv.key].forEach((t) => ul.append(el('li', null, t)));
    card.append(ul);
    if (me && me.current.key === lv.key) card.append(el('p', 'club-level__you', 'Ваш уровень'));
    levelsBox.append(card);
  });

  // Личный статус.
  const box = $('#club-me');
  if (account) {
    const rec = Shop.loyalty.get(account.email);
    const p = el('p', 'club-me__text');
    p.append(el('strong', null, `${num.format(rec.points)} бонусов`), ` · уровень «${me.current.name}»`);
    box.append(p);
    if (me.next) {
      const bar = el('div', 'club-me__bar');
      bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-label', 'Прогресс до следующего уровня');
      bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100');
      bar.setAttribute('aria-valuenow', String(Math.round(me.progress)));
      const fill = el('span');
      fill.style.width = `${me.progress}%`;
      bar.append(fill);
      box.append(bar, el('p', 'club-me__next', `До уровня «${me.next.name}» осталось купить на ${num.format(me.toNext)} ₽.`));
    } else {
      box.append(el('p', 'club-me__next', 'У вас максимальный уровень. Спасибо, что вы с нами!'));
    }
  } else {
    const p = el('p', 'club-me__text', 'Войдите или зарегистрируйтесь — и получите 500 приветственных бонусов. ');
    const a = el('a', 'button button--primary', 'Вступить в клуб');
    a.href = 'login.html';
    box.append(p, a);
  }

  // Калькулятор.
  const sum = $('#club-sum');
  const range = $('#club-range');
  const err = $('#club-sum-error');
  const results = $('#club-results');
  function calc() {
    const v = Number(sum.value);
    if (sum.value === '' || !(v >= 0)) {
      err.textContent = 'Введите сумму числом, например 20000.';
      err.hidden = false;
      sum.setAttribute('aria-invalid', 'true');
      results.replaceChildren();
      return;
    }
    err.hidden = true;
    sum.removeAttribute('aria-invalid');
    results.replaceChildren(...Shop.LEVELS.map((lv) => {
      const li = el('li', `club-result club-result--${lv.key}`);
      const earn = Math.floor((v * lv.rate) / 100);
      li.append(el('span', null, `«${lv.name}» · ${lv.rate}%`), el('strong', null, `+${num.format(earn)} бонусов`));
      return li;
    }));
  }
  sum.addEventListener('input', () => { if (Number(sum.value) >= 1000 && Number(sum.value) <= 150000) range.value = sum.value; calc(); });
  range.addEventListener('input', () => { sum.value = range.value; calc(); });
  $('#club-calc').addEventListener('submit', (e) => e.preventDefault());
  calc();
})();
