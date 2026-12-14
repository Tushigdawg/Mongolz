// =====================================================
// home.js — главная страница: слайдер, «Выбор дня» с таймером, статьи из журнала.
// =====================================================
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  // ---------- Слайдер ----------
  const slider = $('#home-slider');
  if (slider) {
    const track = $('#slider-track');
    const slides = Array.from(track.children);
    const dots = $('#slider-dots');
    const playBtn = $('#slider-play');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0;
    let timer = null;
    let userPaused = reduce; // при «уменьшить анимацию» автопрокрутка выключена

    slides.forEach((_, i) => {
      const b = el('button', 'slider__dot');
      b.type = 'button';
      b.setAttribute('aria-label', `Слайд ${i + 1} из ${slides.length}`);
      b.addEventListener('click', () => go(i));
      dots.append(b);
    });

    function go(i) {
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(-${index * 100}%)`;
      // inert убирает скрытые слайды из порядка Tab и от скринридера.
      slides.forEach((s, n) => {
        s.inert = n !== index;
        s.removeAttribute('aria-hidden');
      });
      dots.querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-current', String(n === index)));
    }

    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() {
      stop();
      if (userPaused) return;
      timer = setInterval(() => go(index + 1), 6000);
    }

    $('#slider-prev').addEventListener('click', () => { go(index - 1); start(); });
    $('#slider-next').addEventListener('click', () => { go(index + 1); start(); });
    playBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      playBtn.setAttribute('aria-pressed', String(userPaused));
      playBtn.setAttribute('aria-label', userPaused ? 'Запустить автопрокрутку' : 'Остановить автопрокрутку');
      playBtn.textContent = userPaused ? '▶' : 'II';
      start();
    });
    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);
    slider.addEventListener('focusin', stop);
    slider.addEventListener('focusout', start);
    slider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { go(index - 1); start(); }
      if (e.key === 'ArrowRight') { go(index + 1); start(); }
    });
    // Свайп на телефоне.
    let x0 = null;
    slider.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); start(); }
      x0 = null;
    });
    if (userPaused) { playBtn.setAttribute('aria-pressed', 'true'); playBtn.textContent = '▶'; playBtn.setAttribute('aria-label', 'Запустить автопрокрутку'); }
    go(0);
    start();
  }

  // ---------- Выбор дня ----------
  const Shop = window.Shop;
  const dayCard = $('#daypick-card');
  if (Shop && dayCard) {
    const dayNumber = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
    function pick() {
      const pool = Shop.PRODUCTS.filter((p) => p.tag !== 'out' && Shop.stock.get(p.id) > 0);
      return pool.length ? pool[dayNumber() % pool.length] : null;
    }

    let timerNode = null;
    function render() {
      const p = pick();
      dayCard.replaceChildren();
      if (!p) { dayCard.append(el('p', null, 'Сегодня все товары разобраны. Загляните завтра.')); return; }
      const img = el('img', 'daypick__img');
      img.src = p.custom ? p.image : `images/products/p${p.id}-960.webp`;
      img.alt = p.alt || p.name; img.width = 480; img.height = 480; img.loading = 'lazy';
      const body = el('div', 'daypick__body');
      body.append(el('span', 'badge', 'Выбор дня'), el('h3', 'daypick__title', p.name), el('p', null, p.short));
      const price = el('p', 'daypick__price');
      price.innerHTML = Shop.priceHtml(p.price);
      const stock = Shop.stock.label(p.id);
      body.append(price, el('p', stock.cls, stock.text));
      timerNode = el('p', 'daypick__timer');
      body.append(timerNode);
      const actions = el('div', 'daypick__actions');
      const add = el('button', 'button button--primary', 'В корзину');
      add.type = 'button';
      add.addEventListener('click', () => {
        const r = Shop.cart.add(p.id, 1, (p.colors || [])[0] || '');
        if (window.ShopNotify) {
          window.ShopNotify.push(r.ok
            ? { type: 'success', title: 'Добавлено в корзину', text: p.label || p.name, href: 'cart.html', linkText: 'Открыть корзину' }
            : { type: 'error', title: 'Не удалось добавить', text: r.reason || 'Попробуйте позже.' });
        }
        document.dispatchEvent(new CustomEvent('shop:change', { detail: { key: Shop.KEYS.cart } }));
      });
      const more = el('a', 'button button--secondary', 'Подробнее');
      more.href = `product.html?id=${p.id}`;
      more.setAttribute('aria-label', `Подробнее: ${p.label || p.name}`);
      actions.append(add, more);
      body.append(actions);
      dayCard.append(img, body);
      if (window.ShopRegion) window.ShopRegion.apply();
      tick();
    }

    function tick() {
      if (!timerNode) return;
      const now = new Date();
      const end = new Date(now); end.setHours(24, 0, 0, 0);
      const left = Math.max(0, Math.floor((end - now) / 1000));
      if (left === 0) { render(); return; }
      const pad = (n) => String(n).padStart(2, '0');
      timerNode.textContent = `Новый выбор дня через ${pad(Math.floor(left / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
    }
    render();
    setInterval(tick, 1000);
  }

  // ---------- Статьи из журнала ----------
  const jh = $('#journal-home-grid');
  if (jh && window.JOURNAL && window.JournalUI) {
    jh.replaceChildren(...window.JOURNAL.slice(0, 3).map(window.JournalUI.card));
  }
})();
