// =====================================================
// size-guide.js — калькулятор размеров дээла, обуви и шапки.
// Мерки сохраняются в localStorage (shop-measures).
// Формулы демонстрационные, но дают реалистичный размер по таблицам.
// =====================================================
(function () {
  'use strict';

  const page = document.getElementById('sg-panel-clothing');
  if (!page) return;

  const Services = window.ShopServices;
  const KEY = 'shop-measures';
  const tabs = Array.from(document.querySelectorAll('.sg-tab'));
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  const savedStatus = document.getElementById('sg-saved');

  // ---------- Сохранённые мерки ----------
  function loadSaved() {
    const saved = Services.read(KEY, {});
    if (!saved || typeof saved !== 'object') return {};
    return saved;
  }

  function saveSaved(patch) {
    const saved = { ...loadSaved(), ...patch };
    Services.write(KEY, saved);
    savedStatus.textContent = 'Мерки сохранены на этом устройстве.';
  }

  function fillForm(form, values) {
    Object.keys(values).forEach((name) => {
      const field = form.elements[name];
      if (field && values[name] != null) field.value = values[name];
    });
  }

  // ---------- Вкладки ----------
  function selectTab(index, focus) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.setAttribute('tabindex', active ? '0' : '-1');
      panels[i].hidden = !active;
    });
    if (focus) tabs[index].focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(index, false));
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length;
      selectTab(next, true);
    });
  });
  selectTab(0, false);

  function numberValue(input) {
    const raw = String(input.value || '').replace(',', '.').trim();
    if (!raw) return NaN;
    return Number(raw);
  }

  function setError(id, message) {
    const error = document.getElementById(id);
    if (!error) return;
    error.textContent = message || '';
    error.hidden = !message;
  }

  // ---------- Одежда ----------
  const clothingForm = document.getElementById('sg-clothing-form');
  const clothingResult = document.getElementById('sg-clothing-result');

  const CLOTHING_SIZES = [
    { ru: 42, label: 'XS', chest: [80, 84], waist: [62, 66], hips: [86, 90] },
    { ru: 44, label: 'S', chest: [84, 88], waist: [66, 70], hips: [90, 94] },
    { ru: 46, label: 'S', chest: [88, 92], waist: [70, 74], hips: [94, 98] },
    { ru: 48, label: 'M', chest: [92, 100], waist: [74, 82], hips: [98, 104] },
    { ru: 50, label: 'L', chest: [100, 104], waist: [82, 86], hips: [104, 108] },
    { ru: 52, label: 'L', chest: [104, 108], waist: [86, 90], hips: [108, 112] },
    { ru: 54, label: 'XL', chest: [108, 116], waist: [90, 98], hips: [112, 120] },
    { ru: 56, label: 'XXL', chest: [116, 120], waist: [98, 102], hips: [120, 124] },
    { ru: 58, label: 'XXL', chest: [120, 124], waist: [102, 106], hips: [124, 128] },
  ];

  function clothingSize(chest) {
    // Основной параметр — обхват груди. Берём ближайшую табличную строку.
    let best = CLOTHING_SIZES[0];
    let bestDistance = Infinity;
    CLOTHING_SIZES.forEach((size) => {
      const mid = (size.chest[0] + size.chest[1]) / 2;
      const distance = Math.abs(mid - chest);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = size;
      }
    });
    return best;
  }

  function calculateClothing(event) {
    event.preventDefault();
    setError('sg-clothing-error', '');
    const chest = numberValue(clothingForm.elements.chest);
    const waist = numberValue(clothingForm.elements.waist);
    const hips = numberValue(clothingForm.elements.hips);
    const height = numberValue(clothingForm.elements.height);

    if (!Number.isFinite(chest) || chest < 60 || chest > 160) {
      setError('sg-clothing-error', 'Введите обхват груди от 60 до 160 см.');
      clothingForm.elements.chest.focus();
      return;
    }
    if (Number.isFinite(waist) && (waist < 50 || waist > 150)) {
      setError('sg-clothing-error', 'Обхват талии должен быть от 50 до 150 см.');
      clothingForm.elements.waist.focus();
      return;
    }
    if (Number.isFinite(hips) && (hips < 60 || hips > 170)) {
      setError('sg-clothing-error', 'Обхват бёдер должен быть от 60 до 170 см.');
      clothingForm.elements.hips.focus();
      return;
    }

    const size = clothingSize(chest);
    const heightNote = Number.isFinite(height) && height >= 175
      ? 'Для роста от 175 см рекомендуем удлинённый крой — укажите это в комментарии к заказу.'
      : Number.isFinite(height) && height <= 158
        ? 'Для роста до 158 см подойдёт укороченный крой — напишите нам при заказе.'
        : 'Стандартная длина дээла подойдёт под ваш рост.';

    const waistText = Number.isFinite(waist) ? `, талия ${waist} см` : '';
    const hipsText = Number.isFinite(hips) ? `, бёдра ${hips} см` : '';
    document.getElementById('sg-clothing-size').textContent = `RU ${size.ru} · ${size.label}`;
    document.getElementById('sg-clothing-text').textContent = `Обхват груди ${chest} см${waistText}${hipsText}. ${heightNote}`;
    clothingResult.hidden = false;
    saveSaved({
      gender: clothingForm.elements.gender.value,
      height: clothingForm.elements.height.value,
      chest: clothingForm.elements.chest.value,
      waist: clothingForm.elements.waist.value,
      hips: clothingForm.elements.hips.value,
    });
    clothingResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  clothingForm.addEventListener('submit', calculateClothing);

  // ---------- Обувь ----------
  const shoesForm = document.getElementById('sg-shoes-form');
  const shoesResult = document.getElementById('sg-shoes-result');

  const SHOE_SIZES = [
    { min: 22.5, max: 23.0, ru: 35, eu: 36, usW: '5,5', usM: '—' },
    { min: 23.0, max: 23.5, ru: 36, eu: 37, usW: '6', usM: '—' },
    { min: 23.5, max: 24.0, ru: 37, eu: 38, usW: '7', usM: '—' },
    { min: 24.0, max: 24.5, ru: 38, eu: 39, usW: '8', usM: '6' },
    { min: 24.5, max: 25.0, ru: 39, eu: 40, usW: '9', usM: '7' },
    { min: 25.0, max: 25.5, ru: 40, eu: 41, usW: '10', usM: '8' },
    { min: 25.5, max: 26.0, ru: 41, eu: 42, usW: '11', usM: '9' },
    { min: 26.0, max: 26.5, ru: 42, eu: 43, usW: '—', usM: '10' },
    { min: 26.5, max: 27.0, ru: 43, eu: 44, usW: '—', usM: '11' },
    { min: 27.0, max: 27.5, ru: 44, eu: 45, usW: '—', usM: '12' },
    { min: 27.5, max: 28.0, ru: 45, eu: 46, usW: '—', usM: '13' },
  ];

  function calculateShoes(event) {
    event.preventDefault();
    setError('sg-shoes-error', '');
    const foot = numberValue(shoesForm.elements.foot);
    const fullness = shoesForm.elements.fullness.value;

    if (!Number.isFinite(foot) || foot < 20 || foot > 32) {
      setError('sg-shoes-error', 'Введите длину стопы от 20 до 32 см.');
      shoesForm.elements.foot.focus();
      return;
    }

    const match = SHOE_SIZES.find((size) => foot >= size.min && foot < size.max)
      || (foot >= 28 ? SHOE_SIZES[SHOE_SIZES.length - 1] : SHOE_SIZES[0]);
    const advice = fullness === 'wide'
      ? 'У вас широкая стопа: возьмите на полразмера больше и примерьте с тонким носком.'
      : fullness === 'narrow'
        ? 'У вас узкая стопа: берите свой размер, гутулы плотно держат ногу.'
        : 'Полнота обычная: берите размер по длине стопы.';

    document.getElementById('sg-shoes-size').textContent = `RU ${match.ru} / EU ${match.eu}`;
    document.getElementById('sg-shoes-text').textContent = `Длина стопы ${foot} см. US: женский ${match.usW}, мужской ${match.usM}. ${advice}`;
    shoesResult.hidden = false;
    saveSaved({ foot: shoesForm.elements.foot.value, fullness });
    shoesResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  shoesForm.addEventListener('submit', calculateShoes);

  // ---------- Шапка ----------
  const hatForm = document.getElementById('sg-hat-form');
  const hatResult = document.getElementById('sg-hat-result');

  function calculateHat(event) {
    event.preventDefault();
    setError('sg-hat-error', '');
    const head = numberValue(hatForm.elements.head);

    if (!Number.isFinite(head) || head < 48 || head > 66) {
      setError('sg-hat-error', 'Введите обхват головы от 48 до 66 см.');
      hatForm.elements.head.focus();
      return;
    }

    const size = head <= 54 ? 54 : head <= 56 ? 56 : head <= 58 ? 58 : head <= 60 ? 60 : head <= 62 ? 62 : 64;
    const label = { 54: 'XS/S', 56: 'S/M', 58: 'M/L', 60: 'L/XL', 62: 'XL/XXL', 64: 'XXL' }[size] || 'XXL';
    document.getElementById('sg-hat-size').textContent = `${size} · ${label}`;
    document.getElementById('sg-hat-text').textContent = `Обхват головы ${head} см. Шапка-малгай сидит плотно; если любите свободнее, возьмите на размер больше.`;
    hatResult.hidden = false;
    saveSaved({ head: hatForm.elements.head.value });
    hatResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  hatForm.addEventListener('submit', calculateHat);

  // ---------- Сброс и восстановление ----------
  document.querySelectorAll('[data-sg-reset]').forEach((button) => {
    button.addEventListener('click', () => {
      const panel = button.closest('.sg-panel');
      const form = panel.querySelector('form');
      form.reset();
      panel.querySelectorAll('.sg-result').forEach((result) => { result.hidden = true; });
      panel.querySelectorAll('.svc-error').forEach((error) => { error.hidden = true; });
      const saved = loadSaved();
      const keys = panel.id === 'sg-panel-clothing'
        ? ['gender', 'height', 'chest', 'waist', 'hips']
        : panel.id === 'sg-panel-shoes' ? ['foot', 'fullness'] : ['head'];
      keys.forEach((key) => { delete saved[key]; });
      Services.write(KEY, saved);
      savedStatus.textContent = 'Мерки этой категории сброшены.';
    });
  });

  const saved = loadSaved();
  fillForm(clothingForm, saved);
  fillForm(shoesForm, saved);
  fillForm(hatForm, saved);
  if (Object.keys(saved).length) savedStatus.textContent = 'Сохранённые мерки подставлены в форму.';
})();
