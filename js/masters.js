// =====================================================
// masters.js — страница «Мастера»: мастерские-партнёры и их изделия.
// =====================================================
(function () {
  'use strict';

  const Shop = window.Shop;
  const list = document.getElementById('ms-list');
  if (!list || !Shop) return;

  const WORKSHOPS = [
    { id: 'teneg', name: 'Мастерская «Тэнгэр»', craft: 'Одежда', place: 'Улан-Батор', since: 2014, team: 8, mark: 'Т',
      text: 'Шьют дээлы, рубашки и праздничную одежду. Ткани подбирают по сезону: хлопок и шерсть для повседневной одежды, парча и жаккард — для праздничной. Узоры на воротниках и подолах наносят и вышивают вручную.',
      facts: ['Размерный ряд 42–58', 'Индивидуальный пошив по меркам', 'Меховая отделка вручную'], products: [8, 9, 7] },
    { id: 'altan', name: 'Мастерская «Алтан гол»', craft: 'Серебро', place: 'Улан-Батор', since: 2016, team: 5, mark: 'А',
      text: 'Работают с серебром: ковка, чеканка, гравировка. Традиционные узоры — улзий, облака, волны — переносят на украшения и шкатулки. Каждое изделие проходит ручную полировку.',
      facts: ['Серебро и фианиты', 'Гравировка по заказу', 'Ручная полировка'], products: [2, 6] },
    { id: 'huh-had', name: 'Кожевенная мастерская «Хөх хад»', craft: 'Кожа и мех', place: 'Архангайский аймак', since: 2015, team: 5, mark: 'Х',
      text: 'Выделывают кожу и шьют гутулы, пояса и шапки-малгай. Подошву и голенище сшивают вручную, декор выполняют тиснением и бирюзовыми вставками. Традиционный крой сохраняют без изменений.',
      facts: ['Натуральная кожа', 'Ручной шов', 'Тиснение и бирюзовые вставки'], products: [4, 5, 10] },
    { id: 'huur', name: 'Мастерская «Хуур»', craft: 'Музыка и игры', place: 'Дархан', since: 2018, team: 4, mark: 'Х',
      text: 'Делают морин хуур с резной головой коня и настольные игры в кочевом стиле. Дерево выдерживают несколько месяцев, струны и смычок изготавливают из конского волоса.',
      facts: ['Резьба по дереву', 'Конский волос', 'Шахматные наборы ручной росписи'], products: [3, 1] },
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  let active = 'Все';
  const chips = $('#ms-chips');
  ['Все', ...WORKSHOPS.map((w) => w.craft)].forEach((c) => {
    const b = el('button', 'jr-chip', c);
    b.type = 'button';
    b.dataset.cat = c;
    b.addEventListener('click', () => { active = c; render(); });
    chips.append(b);
  });

  function workshop(w) {
    const card = el('article', 'ms-card');
    card.id = w.id;
    card.setAttribute('aria-labelledby', `ms-${w.id}-title`);
    const mark = el('div', 'ms-card__mark', w.mark);
    mark.setAttribute('aria-hidden', 'true');
    const main = el('div', 'ms-card__main');
    const title = el('h2', 'ms-card__title', w.name);
    title.id = `ms-${w.id}-title`;
    const meta = el('p', 'ms-card__meta');
    meta.append(el('span', 'badge', w.craft), ` ${w.place} · с ${w.since} года · мастеров: ${w.team}`);
    const facts = el('ul', 'ms-card__facts');
    w.facts.forEach((f) => facts.append(el('li', null, f)));
    main.append(title, meta, el('p', null, w.text), facts);

    const prods = el('ul', 'rv__list ms-card__products');
    w.products.map((id) => Shop.byId(id)).filter(Boolean).forEach((p) => {
      const li = el('li', 'rv__item');
      const a = el('a', 'rv__link');
      a.href = `product.html?id=${p.id}`;
      const img = el('img', 'rv__img');
      img.src = p.custom ? p.image : `images/products/p${p.id}-480.webp`; img.alt = ''; img.width = 120; img.height = 120; img.loading = 'lazy';
      const price = el('span', 'rv__price');
      price.innerHTML = Shop.priceHtml(p.price);
      a.append(img, el('span', 'rv__name', p.label || p.name), price);
      li.append(a);
      prods.append(li);
    });
    card.append(mark, main, prods);
    return card;
  }

  function render() {
    list.replaceChildren(...WORKSHOPS.filter((w) => active === 'Все' || w.craft === active).map(workshop));
    chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === active)));
    if (window.ShopRegion) window.ShopRegion.apply();
  }
  render();
  document.addEventListener('shop:region-change', render);
})();
