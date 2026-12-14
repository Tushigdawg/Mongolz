// =====================================================
// journal.js — журнал: список статей с темами и поиском (journal.html)
// и страница статьи (article.html?slug=...). Данные — js/journal-data.js.
// =====================================================
(function () {
  'use strict';

  const ARTICLES = window.JOURNAL || [];
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const fmtDate = (iso) => dateFmt.format(new Date(`${iso}T12:00:00`));
  const minutes = (n) => `${n} мин чтения`;
  const cover = (a) => `images/products/p${a.products[0]}-480.webp`;
  const norm = (s) => String(s).toLowerCase().replace(/ё/g, 'е');

  function card(a) {
    const li = el('article', 'jr-card');
    const link = el('div', 'jr-card__media');
    const img = el('img');
    img.src = cover(a); img.alt = `Иллюстрация к статье: ${a.title}`; img.width = 480; img.height = 480; img.loading = 'lazy';
    link.append(img);
    const body = el('div', 'jr-card__body');
    const meta = el('p', 'jr-card__meta');
    meta.append(el('span', 'badge', a.cat), ` ${fmtDate(a.date)} · ${minutes(a.minutes)}`);
    const title = el('h3', 'jr-card__title');
    const t = el('a', null, a.title);
    t.href = `article.html?slug=${encodeURIComponent(a.slug)}`;
    title.append(t);
    body.append(meta, title, el('p', 'jr-card__text', a.excerpt));
    const more = el('a', 'button button--secondary', 'Читать статью');
    more.href = t.href;
    more.setAttribute('aria-label', `Читать статью: ${a.title}`);
    body.append(more);
    li.append(link, body);
    return li;
  }

  window.JournalUI = { card };

  // ---------- Список ----------
  const grid = $('#jr-grid');
  if (grid && !$('#article')) {
    const cats = ['Все темы', ...Array.from(new Set(ARTICLES.map((a) => a.cat)))];
    let active = 'Все темы';
    const chips = $('#jr-chips');
    const search = $('#jr-search');

    function render() {
      const q = norm(search.value.trim());
      const list = ARTICLES.filter((a) => (active === 'Все темы' || a.cat === active)
        && (!q || norm(`${a.title} ${a.excerpt} ${a.cat} ${a.body.map((b) => b[1]).join(' ')}`).includes(q)));
      grid.replaceChildren(...list.map(card));
      $('#jr-empty').hidden = list.length > 0;
      $('#jr-count').textContent = list.length ? `Статей: ${list.length}` : '';
      chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === active)));
    }
    cats.forEach((c) => {
      const b = el('button', 'jr-chip', c);
      b.type = 'button';
      b.dataset.cat = c;
      b.addEventListener('click', () => { active = c; render(); });
      chips.append(b);
    });
    search.addEventListener('input', render);
    render();
  }

  // ---------- Статья ----------
  const art = $('#article');
  if (art) {
    const slug = new URLSearchParams(location.search).get('slug');
    const a = ARTICLES.find((x) => x.slug === slug);
    if (!a) { $('#ar-missing').hidden = false; return; }
    art.hidden = false;
    document.title = `${a.title} — Mongolz`;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', a.excerpt);
    $('#ar-crumb').textContent = a.title;
    $('#ar-cat').textContent = a.cat;
    $('#ar-date').textContent = fmtDate(a.date);
    $('#ar-min').textContent = minutes(a.minutes);
    $('#ar-title').textContent = a.title;
    $('#ar-lead').textContent = a.excerpt;
    const body = $('#ar-body');
    a.body.forEach(([type, text]) => body.append(el(type === 'h' ? 'h2' : 'p', type === 'h' ? 'article__h' : null, text)));

    // Товары из статьи.
    const Shop = window.Shop;
    const list = $('#ar-products');
    const items = Shop ? a.products.map((id) => Shop.byId(id)).filter(Boolean) : [];
    if (!items.length) $('.article__products').hidden = true;
    items.forEach((p) => {
      const li = el('li', 'rv__item');
      const link = el('a', 'rv__link');
      link.href = `product.html?id=${p.id}`;
      const img = el('img', 'rv__img');
      img.src = p.custom ? p.image : `images/products/p${p.id}-480.webp`; img.alt = ''; img.width = 120; img.height = 120; img.loading = 'lazy';
      const price = el('span', 'rv__price');
      price.innerHTML = Shop.priceHtml(p.price);
      link.append(img, el('span', 'rv__name', p.label || p.name), price);
      li.append(link);
      list.append(li);
    });
    if (window.ShopRegion) window.ShopRegion.apply();

    // Читайте также.
    $('#ar-more').replaceChildren(...ARTICLES.filter((x) => x.slug !== a.slug).slice(0, 3).map(card));

    // Копирование ссылки.
    $('#ar-copy').addEventListener('click', async () => {
      const status = $('#ar-status');
      try {
        await navigator.clipboard.writeText(location.href);
        status.textContent = 'Ссылка скопирована.';
      } catch (e) {
        status.textContent = 'Не удалось скопировать. Скопируйте адрес из строки браузера.';
      }
    });

    // Индикатор чтения.
    const bar = $('#read-progress span');
    function onScroll() {
      const rect = art.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const done = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
      bar.style.width = `${(done * 100).toFixed(1)}%`;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();
