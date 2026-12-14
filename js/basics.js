// Лаборатория JavaScript (lab.html): малые опыты из практической работы №15.
// Результаты выводятся и в Console, и на страницу (через textContent).

function show(id, lines) {
  const text = lines.join('\n');
  console.log(text);
  const out = document.getElementById(id);
  if (out) out.textContent = text;
}

// 1. Подключение скрипта.
console.log('Скрипт запущен');
document.querySelector('#result').textContent = 'JavaScript работает';
show('out-1', ['Скрипт запущен', 'defer: скрипт выполняется после разбора HTML, поэтому #result уже существует.']);

// 2. Переменная, тип, свойство: let — новое присваивание, const — ссылка на объект постоянна, но свойство менять можно.
{
  const item = { title: 'Лампа', price: 1200, isAvailable: true };
  let amount = 1;
  amount += 1;
  item.price = 1100;
  show('out-2', [
    `amount = ${amount}`,
    `typeof item.price = ${typeof item.price}`,
    `${item.title} ${item.price}`,
  ]);
}

// 3. Строка → число. Number('') даёт 0, поэтому пустую строку проверяем отдельно.
{
  const samples = ['1100', 'abc', ''];
  const lines = [];
  for (const raw of samples) {
    const value = Number(raw);
    const valid = raw.trim() !== '' && Number.isFinite(value);
    lines.push(`'${raw}' -> ${value}, корректная цена: ${valid}`);
  }
  show('out-3', lines);
}

// 4. Выражение и ветвление (три состояния: есть со скидкой / есть без скидки / нет).
{
  const price = 1000;
  const discountPercent = 10;
  const isAvailable = true;
  const finalPrice = price - price * discountPercent / 100;
  let message;
  if (isAvailable && finalPrice < price) {
    message = `Товар доступен со скидкой ${finalPrice}`;
  } else if (isAvailable) {
    message = 'Товар есть, но скидки нет';
  } else {
    message = 'Товара нет в наличии';
  }
  show('out-4', [`finalPrice = ${finalPrice}`, message]);
}

// 5. Параметр, return и область видимости.
{
  function discountedPrice(price, percent) {
    const discount = price * percent / 100; // локальная переменная: снаружи недоступна
    return price - discount;
  }
  show('out-5', [
    `discountedPrice(500, 20) = ${discountedPrice(500, 20)}`,
    `discountedPrice(500, 0) = ${discountedPrice(500, 0)}`,
    `discountedPrice(500, 25) = ${discountedPrice(500, 25)}`,
    `typeof discount снаружи функции: ${typeof discount}`,
  ]);
}

// 6. innerHTML и textContent. Обработчик в строке безвредный: только меняет заголовок вкладки.
{
  const attack = '<img src=x onerror="document.title = \'Сработал чужой код!\'">';
  const out = document.getElementById('out-6');
  document.getElementById('xss-unsafe').addEventListener('click', () => {
    out.innerHTML = attack; // небезопасно: строка воспринимается как HTML
  });
  document.getElementById('xss-safe').addEventListener('click', () => {
    out.textContent = attack; // безопасно: строка остаётся обычным текстом
  });
}
