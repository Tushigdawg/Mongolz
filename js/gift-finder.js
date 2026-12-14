// =====================================================
// gift-finder.js — подбор подарка в четыре шага.
// Сопоставляет ответы с товарами из data.js и показывает три
// лучших варианта с процентом совпадения и объяснением.
// =====================================================
(function () {
  'use strict';

  const root = document.getElementById('gift-finder');
  if (!root) return;

  const Services = window.ShopServices;
  const products = (window.SHOP_PRODUCTS || []).slice();
  const form = document.getElementById('gf-form');
  const steps = Array.from(root.querySelectorAll('.gf-step'));
  const results = document.getElementById('gf-results');
  const list = document.getElementById('gf-list');
  const status = document.getElementById('gf-status');
  const stepNow = document.getElementById('gf-step-now');
  const progressBar = document.getElementById('gf-progress-bar');
  const progressLabel = document.getElementById('gf-progress-label');
  const labels = ['Повод', 'Получатель', 'Бюджет', 'Интересы'];
  let current = 1;

  // Черты товаров: кому, для какого повода и что важно.
  const TRAITS = {
    1: { audience: ['child', 'home', 'man'], occasions: ['birthday', 'newyear', 'treat'], interests: ['games', 'traditions'], why: 'ручная роспись и игра, в которую втягивается вся семья' },
    2: { audience: ['woman', 'home'], occasions: ['wedding', 'birthday', 'newyear'], interests: ['beauty', 'traditions'], why: 'серебро и дерево, вещь для украшений и памяти' },
    3: { audience: ['man', 'home'], occasions: ['birthday', 'wedding'], interests: ['music', 'traditions'], why: 'живой звук степи и резная голова коня' },
    4: { audience: ['woman', 'man'], occasions: ['birthday', 'newyear'], interests: ['practical', 'beauty'], why: 'кожа, орнамент и удобство на каждый день' },
    5: { audience: ['man', 'woman'], occasions: ['birthday', 'newyear'], interests: ['practical', 'beauty'], why: 'латунные пряжки и кожа, которые видно издалека' },
    6: { audience: ['woman'], occasions: ['birthday', 'wedding', 'newyear'], interests: ['beauty', 'traditions'], why: 'бесконечный узел «улзий» и фианиты' },
    7: { audience: ['man', 'woman'], occasions: ['birthday', 'newyear', 'treat'], interests: ['practical', 'beauty'], why: 'золотая вышивка на каждый день и праздник' },
    8: { audience: ['woman'], occasions: ['wedding', 'birthday', 'newyear'], interests: ['beauty', 'traditions', 'practical'], why: 'жаккард, мех и силуэт настоящего дээла' },
    9: { audience: ['man'], occasions: ['wedding', 'birthday', 'newyear'], interests: ['practical', 'traditions'], why: 'классический мужской дээл с узорным поясом' },
    10: { audience: ['woman', 'man', 'child'], occasions: ['birthday', 'newyear'], interests: ['practical', 'traditions', 'beauty'], why: 'тёплая шапка с мехом и бирюзовой парчой' },
  };

  const BUDGETS = {
    low: { min: 0, max: 10000 },
    mid: { min: 10000, max: 30000 },
    high: { min: 30000, max: 60000 },
    premium: { min: 60000, max: Infinity },
  };

  function selected(name) {
    const input = form.querySelector(`input[name="${name}"]:checked`);
    return input ? input.value : '';
  }

  function setStatus(text, error) {
    status.textContent = text || '';
    status.classList.toggle('svc-form-status--error', Boolean(error));
    status.classList.toggle('svc-form-status--ok', !error && Boolean(text));
  }

  function showStep(number) {
    current = Math.max(1, Math.min(4, number));
    steps.forEach((step) => { step.hidden = Number(step.dataset.step) !== current; });
    stepNow.textContent = String(current);
    progressLabel.textContent = labels[current - 1];
    progressBar.style.width = `${current * 25}%`;
    setStatus('');
    const first = steps[current - 1].querySelector('input');
    if (first) first.focus({ preventScroll: true });
  }

  function validateStep(number) {
    const names = ['occasion', 'recipient', 'budget', 'interest'];
    if (!selected(names[number - 1])) {
      setStatus('Выберите один вариант, чтобы продолжить.', true);
      return false;
    }
    return true;
  }

  root.querySelectorAll('[data-gf-next]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!validateStep(current)) return;
      showStep(current + 1);
    });
  });

  root.querySelectorAll('[data-gf-back]').forEach((button) => {
    button.addEventListener('click', () => showStep(current - 1));
  });

  form.addEventListener('change', () => setStatus(''));

  function score(product, answers) {
    const traits = TRAITS[product.id] || { audience: [], occasions: [], interests: [], why: '' };
    let points = 0;
    const reasons = [];
    const budget = BUDGETS[answers.budget];

    if (product.price >= budget.min && product.price < budget.max) {
      points += 4;
      reasons.push('попадает в бюджет');
    } else if (product.price < budget.min) {
      points += 1;
      reasons.push('дешевле бюджета');
    } else {
      points -= 3;
    }

    if (traits.audience.includes(answers.recipient)) {
      points += 3;
      reasons.push({ woman: 'для женщины', man: 'для мужчины', child: 'для ребёнка', home: 'для дома' }[answers.recipient]);
    }

    if (traits.occasions.includes(answers.occasion)) {
      points += 2;
      reasons.push({ birthday: 'подходит на день рождения', wedding: 'уместно на свадьбе', newyear: 'праздничный вариант', treat: 'приятный подарок без повода' }[answers.occasion]);
    }

    if (traits.interests.includes(answers.interest)) {
      points += 3;
      reasons.push({
        traditions: 'традиции и ручная работа',
        music: 'музыка',
        beauty: 'красота и украшения',
        games: 'игры и общение',
        practical: 'практичность',
      }[answers.interest]);
    }

    if (product.tag === 'hit') points += 0.5;
    if (product.tag === 'new') points += 0.25;
    if (traits.why) reasons.push(traits.why);

    return { product, points, reasons: reasons.filter(Boolean).slice(0, 4) };
  }

  function renderResults(answers) {
    const ranked = products
      .map((product) => score(product, answers))
      .sort((a, b) => b.points - a.points)
      .slice(0, 3);

    list.replaceChildren();
    ranked.forEach((item, index) => {
      const p = item.product;
      const match = Math.max(58, Math.min(98, Math.round(55 + item.points * 5)));
      const card = document.createElement('article');
      card.className = 'gf-result';
      card.innerHTML = `
        <div class="gf-result__media"><img src="${Services.esc(p.image)}" alt="${Services.esc(p.alt || p.name)}" width="480" height="480" loading="lazy" decoding="async"></div>
        <div class="gf-result__body">
          <div class="gf-result__head">
            <span class="svc-badge">${index === 0 ? 'Лучшее совпадение' : 'Тоже подойдёт'}</span>
            <h3 class="gf-result__title"><a href="product.html?id=${p.id}">${Services.esc(p.name)}</a></h3>
          </div>
          <p class="gf-result__text">${Services.esc(p.short)}</p>
          <p class="gf-result__price">${Services.money(p.price)}</p>
          <div class="gf-match"><span>${match}%</span><span class="gf-match__track" aria-hidden="true"><span class="gf-match__bar" style="width:${match}%"></span></span><span class="svc-sr">совпадение</span></div>
          <ul class="gf-result__reasons">${item.reasons.map((reason) => `<li>${Services.esc(reason)}</li>`).join('')}</ul>
          <div class="svc-actions">
            <a class="button button--secondary" href="product.html?id=${p.id}">Подробнее</a>
            <button class="button button--primary" type="button" data-cart-add data-id="${p.id}">В корзину</button>
            <button class="button button--ghost" type="button" data-favorite data-id="${p.id}" aria-pressed="false">В избранное</button>
            <button class="button button--ghost" type="button" data-compare="${p.id}" aria-pressed="false">Сравнить</button>
          </div>
        </div>`;
      list.append(card);
    });

    // Кнопки в результатах созданы после общей отрисовки — выставляем их состояние.
    let favorites = [];
    try { favorites = JSON.parse(localStorage.getItem('shop-favorites') || '[]').map(String); } catch (e) { favorites = []; }
    list.querySelectorAll('[data-favorite]').forEach((button) => {
      const active = favorites.includes(String(button.dataset.id));
      button.setAttribute('aria-pressed', String(active));
      button.textContent = active ? 'В избранном' : 'В избранное';
    });
    list.querySelectorAll('[data-compare]').forEach((button) => {
      const active = Services.compare.has(button.dataset.compare);
      button.setAttribute('aria-pressed', String(active));
      button.textContent = active ? 'В сравнении' : 'Сравнить';
    });

    results.hidden = false;
    const title = document.getElementById('gf-results-title');
    title.textContent = `Три подарка для вас: ${answers.occasion === 'wedding' ? 'свадьба' : answers.occasion === 'birthday' ? 'день рождения' : answers.occasion === 'newyear' ? 'праздник' : 'без повода'}`;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    title.setAttribute('tabindex', '-1');
    title.focus({ preventScroll: true });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validateStep(4)) return;
    const answers = {
      occasion: selected('occasion'),
      recipient: selected('recipient'),
      budget: selected('budget'),
      interest: selected('interest'),
    };
    renderResults(answers);
  });

  const restart = document.getElementById('gf-restart');
  if (restart) {
    restart.addEventListener('click', () => {
      form.reset();
      results.hidden = true;
      showStep(1);
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  showStep(1);
})();
