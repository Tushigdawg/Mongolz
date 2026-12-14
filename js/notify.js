// =====================================================
// notify.js — уведомления.
// 1. Всплывающие «тосты» (появляются сразу, когда что-то отправили или купили).
// 2. Центр уведомлений: колокольчик в шапке, список, «непрочитанные».
// 3. Системные уведомления браузера (Notification API), если пользователь разрешил.
//
// Уведомления хранятся в localStorage отдельно для каждого пользователя
// (ключ — e-mail или «guest»). Поэтому, если администратор меняет статус заказа,
// покупатель увидит уведомление при следующем заходе на сайт.
// Использование из других файлов: ShopNotify.push({ title, text, type, href, to })
// =====================================================
(function () {
  'use strict';

  const KEY = 'shop-notes';
  const BROWSER_KEY = 'shop-notify-browser';
  const MAX_PER_USER = 50;
  const TOAST_LIFETIME = 6500;
  const mem = {};

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return key in mem ? mem[key] : fallback;
    }
  }

  function write(key, value) {
    mem[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* работаем в памяти страницы */ }
  }

  function me() {
    const user = window.ShopAuth ? window.ShopAuth.currentUser() : null;
    return user ? user.email : 'guest';
  }

  const ICONS = {
    success: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/>',
    order: '<path d="M3 4h2l2.2 11h10.6L20 8H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    bonus: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3z"/>',
  };

  function icon(type) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[type] || ICONS.info}</svg>`;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // ---------- Тосты ----------
  let toastBox = null;

  function getToastBox() {
    if (toastBox) return toastBox;
    toastBox = el('div', 'toasts');
    toastBox.id = 'toasts';
    toastBox.setAttribute('role', 'region');
    toastBox.setAttribute('aria-label', 'Всплывающие уведомления');
    document.body.append(toastBox);
    return toastBox;
  }

  function showToast(note) {
    const box = getToastBox();
    const toast = el('div', `toast toast--${note.type || 'info'}`);
    toast.setAttribute('role', note.type === 'error' ? 'alert' : 'status');

    const iconBox = el('span', 'toast__icon');
    iconBox.innerHTML = icon(note.type);
    const body = el('div', 'toast__body');
    body.append(el('strong', 'toast__title', note.title));
    if (note.text) body.append(el('span', 'toast__text', note.text));
    if (note.href) {
      const link = el('a', 'toast__link', note.linkText || 'Открыть');
      link.href = note.href;
      body.append(link);
    }
    const close = el('button', 'toast__close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Закрыть уведомление');

    let timer = null;
    const remove = () => {
      clearTimeout(timer);
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 220);
    };
    const start = () => { timer = setTimeout(remove, TOAST_LIFETIME); };
    close.addEventListener('click', remove);
    toast.addEventListener('mouseenter', () => clearTimeout(timer));
    toast.addEventListener('mouseleave', start);
    toast.addEventListener('focusin', () => clearTimeout(timer));
    toast.addEventListener('focusout', start);

    toast.append(iconBox, body, close);
    box.append(toast);
    while (box.children.length > 4) box.firstElementChild.remove();
    start();
  }

  // ---------- Уведомления браузера ----------
  function browserSupported() {
    return 'Notification' in window;
  }

  function browserEnabled() {
    return browserSupported() && Notification.permission === 'granted' && read(BROWSER_KEY, true) !== false;
  }

  function browserNotify(note) {
    if (!browserEnabled()) return;
    try {
      const n = new Notification(note.title, { body: note.text || '', tag: note.id });
      if (note.href) n.addEventListener('click', () => { window.focus(); window.location.href = note.href; });
    } catch (e) { /* некоторые браузеры разрешают уведомления только через Service Worker */ }
  }

  // ---------- Хранилище ----------
  const readAll = () => read(KEY, {});

  function push(options) {
    const note = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ts: Date.now(),
      title: options.title || 'Уведомление',
      text: options.text || '',
      type: options.type || 'info',
      href: options.href || '',
      linkText: options.linkText || '',
      read: false,
      toasted: false,
    };
    const box = options.to || me();
    const all = readAll();
    const list = Array.isArray(all[box]) ? all[box] : [];

    // Тост и системное уведомление — только если оно адресовано тому, кто сейчас на сайте.
    if (box === me()) {
      note.toasted = true;
      showToast(note);
      browserNotify(note);
    }

    list.unshift(note);
    all[box] = list.slice(0, MAX_PER_USER);
    write(KEY, all);
    renderBell();
    return note;
  }

  function mine() {
    const all = readAll();
    return Array.isArray(all[me()]) ? all[me()] : [];
  }

  function saveMine(list) {
    const all = readAll();
    all[me()] = list;
    write(KEY, all);
  }

  // Уведомления, созданные «пока вас не было» или на предыдущей странице (например, после оформления заказа).
  function toastPending() {
    const list = mine();
    let changed = false;
    list.forEach((note) => {
      if (!note.toasted && !note.read && Date.now() - note.ts < 20000) {
        note.toasted = true;
        changed = true;
        showToast(note);
      } else if (!note.toasted) {
        note.toasted = true;
        changed = true;
      }
    });
    if (changed) saveMine(list);
  }

  // ---------- Колокольчик ----------
  let bell = null;

  function timeAgo(ts) {
    const seconds = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (seconds < 45) return 'только что';
    if (seconds < 3600) return `${Math.round(seconds / 60)} мин назад`;
    if (seconds < 86400) return `${Math.round(seconds / 3600)} ч назад`;
    return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  }

  function mountBell() {
    const anchor = document.getElementById('fav-link') || document.querySelector('.theme-toggle');
    if (!anchor || document.getElementById('notify')) return;

    bell = el('div', 'notify');
    bell.id = 'notify';
    bell.innerHTML = `
      <button class="icon-button notify__button" id="notify-button" type="button" aria-expanded="false" aria-controls="notify-panel" aria-label="Уведомления">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15L6 17z"/><path d="M10 21.5a2 2 0 0 0 4 0"/></svg>
        <span class="notify__count" id="notify-count" hidden>0</span>
      </button>
      <section class="notify__panel" id="notify-panel" aria-labelledby="notify-title" hidden>
        <div class="notify__head">
          <h2 class="notify__title" id="notify-title">Уведомления</h2>
          <div class="notify__tools">
            <button class="notify__tool" type="button" data-notify="read">Прочитать все</button>
            <button class="notify__tool" type="button" data-notify="clear">Очистить</button>
          </div>
        </div>
        <ul class="notify__list" id="notify-list"></ul>
        <p class="notify__empty" id="notify-empty" hidden>Пока нет уведомлений. Они появятся, когда вы добавите товар в корзину, оформите заказ или отправите заявку.</p>
        <div class="notify__foot">
          <button class="notify__tool" type="button" id="notify-browser"></button>
          <p class="notify__hint" id="notify-browser-hint" role="status"></p>
        </div>
      </section>`;
    anchor.after(bell);

    const button = bell.querySelector('#notify-button');
    const panel = bell.querySelector('#notify-panel');

    function place() {
      const rect = button.getBoundingClientRect();
      panel.style.top = `${Math.round(rect.bottom + 8)}px`;
    }

    function open() {
      renderBell();
      panel.hidden = false;
      place();
      button.setAttribute('aria-expanded', 'true');
    }

    function close(returnFocus) {
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      if (returnFocus) button.focus();
    }

    button.addEventListener('click', () => (panel.hidden ? open() : close(false)));
    document.addEventListener('click', (event) => { if (!panel.hidden && !bell.contains(event.target)) close(false); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !panel.hidden) close(true); });
    window.addEventListener('resize', () => { if (!panel.hidden) place(); });

    panel.addEventListener('click', (event) => {
      const tool = event.target.closest('[data-notify]');
      if (tool) {
        if (tool.dataset.notify === 'read') saveMine(mine().map((n) => ({ ...n, read: true })));
        if (tool.dataset.notify === 'clear') saveMine([]);
        renderBell();
        return;
      }
      const item = event.target.closest('[data-note-id]');
      if (item) {
        const list = mine();
        const note = list.find((n) => n.id === item.dataset.noteId);
        if (note) { note.read = true; saveMine(list); }
        renderBell();
        if (note && note.href) window.location.href = note.href;
      }
    });

    bell.querySelector('#notify-browser').addEventListener('click', async () => {
      const hint = bell.querySelector('#notify-browser-hint');
      if (!browserSupported()) { hint.textContent = 'Этот браузер не поддерживает системные уведомления.'; return; }
      if (Notification.permission === 'granted') {
        write(BROWSER_KEY, !browserEnabled());
      } else if (Notification.permission === 'denied') {
        hint.textContent = 'Уведомления запрещены в настройках браузера для этого сайта.';
      } else {
        try { await Notification.requestPermission(); } catch (e) { /* ничего не делаем */ }
        if (Notification.permission === 'granted') write(BROWSER_KEY, true);
        else hint.textContent = 'Разрешение не выдано. Для файла, открытого двойным щелчком, браузеры часто его не дают — запустите сайт через localhost.';
      }
      renderBell();
    });
  }

  function renderBell() {
    if (!bell) return;
    const list = mine();
    const unread = list.filter((n) => !n.read).length;
    const count = bell.querySelector('#notify-count');
    count.textContent = unread > 9 ? '9+' : String(unread);
    count.hidden = unread === 0;
    bell.querySelector('#notify-button').setAttribute('aria-label', unread ? `Уведомления, непрочитанных: ${unread}` : 'Уведомления');

    const ul = bell.querySelector('#notify-list');
    ul.replaceChildren();
    list.forEach((note) => {
      const li = el('li', 'notify__item');
      const btn = el('button', `notify__row notify__row--${note.type}${note.read ? '' : ' is-unread'}`);
      btn.type = 'button';
      btn.dataset.noteId = note.id;
      const ic = el('span', 'notify__icon');
      ic.innerHTML = icon(note.type);
      const body = el('span', 'notify__body');
      body.append(el('strong', 'notify__item-title', note.title));
      if (note.text) body.append(el('span', 'notify__item-text', note.text));
      body.append(el('span', 'notify__time', timeAgo(note.ts)));
      btn.append(ic, body);
      if (!note.read) {
        const dot = el('span', 'notify__dot');
        dot.setAttribute('aria-label', 'не прочитано');
        btn.append(dot);
      }
      li.append(btn);
      ul.append(li);
    });
    bell.querySelector('#notify-empty').hidden = list.length > 0;
    bell.querySelector('[data-notify="read"]').disabled = unread === 0;
    bell.querySelector('[data-notify="clear"]').disabled = list.length === 0;

    const toggle = bell.querySelector('#notify-browser');
    if (!browserSupported()) toggle.hidden = true;
    else if (Notification.permission === 'granted') toggle.textContent = browserEnabled() ? 'Уведомления в браузере: включены' : 'Уведомления в браузере: выключены';
    else toggle.textContent = 'Включить уведомления в браузере';
  }

  // Перед переходом на другую страницу: свежие уведомления покажутся там ещё раз.
  function replayRecent(ms) {
    const list = mine();
    list.forEach((note) => { if (note.type !== 'info' && note.type !== 'error' && note.title.indexOf('корзин') < 0 && Date.now() - note.ts < (ms || 5000)) note.toasted = false; });
    saveMine(list);
  }

  window.ShopNotify = { push, replayRecent, list: mine, unread: () => mine().filter((n) => !n.read).length };

  mountBell();
  renderBell();
  toastPending();

  // Если уведомления изменила другая вкладка (или админ в другом окне).
  window.addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === 'shop-session') {
      renderBell();
      toastPending();
    }
  });

  // Время в списке «обновляется» раз в минуту.
  setInterval(() => { if (bell && !bell.querySelector('#notify-panel').hidden) renderBell(); }, 60000);
})();
