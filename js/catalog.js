// Генерация карточек каталога из массива products (data.js).
// Должен выполняться до main.js: тот берёт готовые карточки для фильтров и сортировки.
const grid = document.querySelector('.product-card')?.parentElement
  || document.querySelector('#products-grid, .products-grid, .product-grid');

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.classList.add(...className.split(' '));
  if (text) node.textContent = text;
  return node;
}

function createCard(item, index) {
  const url = `product.html?id=${item.id}`;
  const card = el('article', item.cardClass);
  Object.assign(card.dataset, { name: item.title, price: item.price, category: item.category, tags: item.tags, order: index + 1 });

  const media = el('div', 'product-card__media');
  const image = el('img', 'product-card__image');
  if (!item.custom) image.srcset = item.widths.map((w) => `${item.image.replace(/-\d+\.webp$/, `-${w}.webp`)} ${w}w`).join(', ');
  image.sizes = '(min-width: 1024px) 300px, (min-width: 640px) 46vw, 92vw';
  image.src = item.image;
  image.alt = item.alt;
  image.width = 480;
  image.height = 480;
  image.loading = 'lazy';
  image.decoding = 'async';
  media.append(image);

  const title = el('h3', 'product-card__title');
  const link = el('a', 'product-card__link', item.title);
  link.href = url;
  title.append(link);

  const price = el('p', 'product-card__price', 'Цена: ');
  const value = el('span', '', `${item.price.toLocaleString('ru-RU')} руб.`);
  value.dataset.rub = item.price;
  price.append(value);

  const body = el('div', 'product-card__body');
  body.append(title, el('p', 'product-card__description', item.short), price,
    el('p', item.isAvailable ? 'stock stock--in' : 'stock', item.isAvailable ? 'В наличии' : 'Под заказ'));

  const more = el('a', 'button button--secondary', 'Подробнее');
  more.href = url;
  const favorite = el('button', 'button button--ghost', 'В избранное');
  favorite.type = 'button';
  favorite.dataset.favorite = '';
  favorite.dataset.id = item.id;
  favorite.setAttribute('aria-pressed', 'false');
  const actions = el('div', 'product-card__actions');
  actions.append(more, favorite);

  card.append(media);
  if (item.badge) card.append(el('span', item.badge[0], item.badge[1]));
  card.append(body, actions);
  return card;
}

if (grid) grid.append(...products.map(createCard));
