// Данные товаров. Позже их заменит ответ backend (API).
// Поле alt — альтернативное описание изображения: его используют карточки, страница товара и избранное.
window.SHOP_CATEGORIES = {"clothing": "Одежда", "accessories": "Обувь и аксессуары", "silver": "Серебро и украшения", "culture": "Музыка и игры"};
window.SHOP_PREFIX = {"clothing": "OD", "accessories": "AK", "silver": "SR", "culture": "KU"};
const products = [
  {
    "id": 1,
    "cat": "culture",
    "name": "Шахматный набор ручной работы «Степь», в тканой скрутке",
    "label": "Шахматы «Степь»",
    "price": 6900,
    "tag": "new",
    "short": "Керамические фигурки в образе кочевников, верблюдов и юрт на вышитой льняной доске-скрутке.",
    "long": "Каждая фигурка слеплена и расписана вручную: пешки — монгольские мальчики, ладьи — повозки, слоны — верблюды. Доска вышита традиционным орнаментом, сворачивается в удобный футляр и помещается в рюкзак.",
    "colors": [
      "Бежевый с коричневым"
    ],
    "material": "Керамика, лён, вышивка",
    "size": "Доска ≈ 40 × 40 см",
    "weight": "≈ 1,2 кг",
    "warranty": "Гарантия мастера 12 месяцев",
    "rating": "4,9",
    "reviews": 41,
    "widths": [
      480,
      960
    ],
    "power": "",
    "image": "images/products/p1-480.webp",
    "alt": "Шахматный набор ручной работы: льняная доска-скрутка с коричневыми клетками и вышитым орнаментом по краю, на ней расставлены раскрашенные керамические фигурки кочевников и верблюдов; сзади свёрнутый белый чехол с красной вышивкой",
    "title": "Шахматный набор ручной работы «Степь», в тканой скрутке",
    "category": "culture",
    "isAvailable": true,
    "tags": "new in-stock",
    "cardClass": "product-card product-card--new",
    "badge": [
      "badge badge--new product-card__badge",
      "Новинка"
    ]
  },
  {
    "id": 2,
    "cat": "silver",
    "name": "Шкатулка с серебряной отделкой и всадником на крышке",
    "label": "Серебряная шкатулка",
    "price": 38900,
    "tag": "hit",
    "short": "Шкатулка из текстурного дерева с резным серебряным орнаментом и барельефом всадника.",
    "long": "Основание из тёплого дерева с красивым природным рисунком, пояс из ажурного серебра с растительным орнаментом и круглая крышка с рельефным изображением всадника на коне. Подойдёт для украшений и как подарок.",
    "colors": [
      "Дерево с серебром"
    ],
    "material": "Дерево, серебро",
    "size": "≈ 16 × 16 × 8 см",
    "weight": "≈ 650 г",
    "warranty": "Гарантия мастера 24 месяца",
    "rating": "5,0",
    "reviews": 17,
    "widths": [
      480,
      960
    ],
    "power": "",
    "image": "images/products/p2-480.webp",
    "alt": "Круглая шкатулка из дерева с тёплым природным рисунком, поясом из ажурного серебра с растительным орнаментом и серебряной крышкой с барельефом всадника на коне",
    "title": "Шкатулка с серебряной отделкой и всадником на крышке",
    "category": "silver",
    "isAvailable": true,
    "tags": "hit in-stock",
    "cardClass": "product-card product-card--featured",
    "badge": [
      "badge product-card__badge",
      "Хит"
    ]
  },
  {
    "id": 3,
    "cat": "culture",
    "name": "Морин хуур — монгольская «конская скрипка» с резной головой коня",
    "label": "Морин хуур",
    "price": 54900,
    "tag": "hit",
    "short": "Двухструнный смычковый инструмент с трапециевидным корпусом и резной головой коня на колке.",
    "long": "Морин хуур — символ Монголии, внесённый в список нематериального наследия ЮНЕСКО. Резная голова коня, корпус из дерева с резонаторными отверстиями и глубокий тембр, которым сопровождают горловое пение и длинные песни.",
    "colors": [
      "Янтарный лак"
    ],
    "material": "Дерево, конский волос, резьба",
    "size": "Высота ≈ 100 см",
    "weight": "≈ 2,2 кг",
    "warranty": "Гарантия мастера 12 месяцев",
    "rating": "4,9",
    "reviews": 33,
    "widths": [
      480,
      960
    ],
    "power": "",
    "image": "images/products/p3-480.webp",
    "alt": "Морин хуур на подставке: трапециевидный деревянный корпус янтарного цвета с резонаторными отверстиями, длинный тёмный гриф с двумя струнами и резная голова коня на вершине",
    "title": "Морин хуур — монгольская «конская скрипка» с резной головой коня",
    "category": "culture",
    "isAvailable": true,
    "tags": "hit in-stock",
    "cardClass": "product-card product-card--featured",
    "badge": [
      "badge product-card__badge",
      "Хит"
    ]
  },
  {
    "id": 4,
    "cat": "accessories",
    "name": "Гутулы — традиционные монгольские сапоги с узором и бирюзовой отделкой",
    "label": "Гутулы",
    "price": 18900,
    "tag": "discount",
    "old": 21900,
    "short": "Кожаные сапоги с загнутым носком, тиснёным узором и бирюзовыми вставками.",
    "long": "Традиционные гутулы ручной работы: плотная кожа, аппликации с узором «улзий» (бесконечный узел), прошитые контрастной нитью. Загнутый носок и жёсткая подошва — по старинной кочевой традиции.",
    "colors": [
      "Коричневый с бирюзой"
    ],
    "material": "Натуральная кожа",
    "size": "Размеры 36–46",
    "weight": "≈ 1,4 кг (пара)",
    "warranty": "Гарантия мастера 12 месяцев",
    "rating": "4,8",
    "reviews": 58,
    "widths": [
      480,
      960
    ],
    "power": "",
    "image": "images/products/p4-480.webp",
    "alt": "Гутулы — коричневый кожаный сапог с загнутым носком, чёрными узорными аппликациями с жёлтыми и бирюзовыми точками и ярким бирюзовым кантом",
    "title": "Гутулы — традиционные монгольские сапоги с узором и бирюзовой отделкой",
    "category": "accessories",
    "isAvailable": true,
    "tags": "discount in-stock",
    "cardClass": "product-card product-card--discount",
    "badge": [
      "badge badge--discount product-card__badge",
      "&minus;14%"
    ]
  },
  {
    "id": 5,
    "cat": "accessories",
    "name": "Кожаный пояс с двумя латунными пряжками и цветными вставками",
    "label": "Кожаный пояс",
    "price": 9900,
    "tag": "",
    "short": "Широкий пояс из кожи с резными латунными пряжками и яркими вставками.",
    "long": "Широкий кожаный пояс ручной работы с двумя пряжками, орнаментальными наконечниками и цветными вставками. Подходит к традиционной одежде и к повседневным образам.",
    "colors": [
      "Коричневый"
    ],
    "material": "Кожа, латунь",
    "size": "Длина 90–110 см",
    "weight": "≈ 450 г",
    "warranty": "Гарантия мастера 12 месяцев",
    "rating": "4,7",
    "reviews": 26,
    "widths": [
      480,
      960
    ],
    "power": "",
    "image": "images/products/p5-480.webp",
    "alt": "Широкий коричневый кожаный пояс с двумя резными латунными пряжками, декоративными наконечниками и цветными вставками — красными, жёлтыми, бирюзовыми и чёрными",
    "title": "Кожаный пояс с двумя латунными пряжками и цветными вставками",
    "category": "accessories",
    "isAvailable": true,
    "tags": "in-stock",
    "cardClass": "product-card",
    "badge": null
  },
  {
    "id": 6,
    "cat": "silver",
    "name": "Серьги «Улзий» — бесконечный узел, серебро с фианитами",
    "label": "Серьги «Улзий»",
    "price": 24900,
    "tag": "new",
    "short": "Серёжки-подвески в форме бесконечного узла, усыпанные фианитами, в подарочной коробке.",
    "long": "«Улзий» — монгольский символ счастья и бесконечности. Подвески в форме узла украшены россыпью фианитов, крепятся на удобную застёжку и поставляются в подарочной коробке.",
    "colors": [
      "Серебро"
    ],
    "material": "Серебро, фианиты",
    "size": "Длина ≈ 3,5 см",
    "weight": "≈ 8 г",
    "warranty": "Гарантия мастера 12 месяцев",
    "rating": "4,9",
    "reviews": 22,
    "widths": [
      480,
      960
    ],
    "power": "",
    "image": "images/products/p6-480.webp",
    "alt": "Серьги-подвески «Улзий» в форме бесконечного узла, усыпанные фианитами, в открытой серой подарочной коробке с замшевой подложкой",
    "title": "Серьги «Улзий» — бесконечный узел, серебро с фианитами",
    "category": "silver",
    "isAvailable": true,
    "tags": "new in-stock",
    "cardClass": "product-card product-card--new",
    "badge": [
      "badge badge--new product-card__badge",
      "Новинка"
    ]
  },
  {
    "id": 7,
    "cat": "clothing",
    "name": "Рубашка в монгольском стиле с золотой вышивкой на манжетах",
    "label": "Рубашка с вышивкой",
    "price": 8900,
    "tag": "",
    "short": "Бежевая рубашка с косой застёжкой, стойкой и широкими манжетами с золотым орнаментом.",
    "long": "Свободный крой, косая застёжка на тканых пуговицах-узелках и манжеты с золотым жаккардовым узором. Повседневная вещь с национальным характером.",
    "colors": [
      "Бежевый"
    ],
    "material": "Хлопок, жаккард",
    "size": "Размеры S–XL",
    "weight": "≈ 350 г",
    "warranty": "Гарантия качества 6 месяцев",
    "rating": "4,6",
    "reviews": 19,
    "widths": [
      480,
      960
    ],
    "power": "",
    "image": "images/products/p7-480.webp",
    "alt": "Бежевая рубашка со стойкой, косой застёжкой на тканых пуговицах-узелках и широкими манжетами с золотым узорным орнаментом",
    "title": "Рубашка в монгольском стиле с золотой вышивкой на манжетах",
    "category": "clothing",
    "isAvailable": true,
    "tags": "in-stock",
    "cardClass": "product-card",
    "badge": null
  },
  {
    "id": 8,
    "cat": "clothing",
    "name": "Женский дээл из синего жаккарда с меховой отделкой",
    "label": "Женский дээл",
    "price": 46900,
    "tag": "hit",
    "short": "Длинный синий дээл с тиснёным узором, поясом и меховым воротником и манжетами.",
    "long": "Нарядный женский дээл из переливающегося жаккарда: стойка и манжеты отделаны мехом, застёжка на тканых пуговицах-узелках, на подоле — разрез. Для праздников и торжеств, включая Цаган Сар.",
    "colors": [
      "Синий"
    ],
    "material": "Жаккард, мех, подкладка",
    "size": "Размеры 40–52",
    "weight": "≈ 1,8 кг",
    "warranty": "Гарантия качества 12 месяцев",
    "rating": "4,9",
    "reviews": 37,
    "widths": [
      480,
      960
    ],
    "power": "",
    "image": "images/products/p8-480.webp",
    "alt": "Длинный женский дээл из переливающегося синего жаккарда с тиснёным узором, чёрным меховым воротником и манжетами, поясом и косой застёжкой",
    "title": "Женский дээл из синего жаккарда с меховой отделкой",
    "category": "clothing",
    "isAvailable": true,
    "tags": "hit in-stock",
    "cardClass": "product-card product-card--featured",
    "badge": [
      "badge product-card__badge",
      "Хит"
    ]
  },
  {
    "id": 9,
    "cat": "clothing",
    "name": "Мужской дээл тёмно-синий с узорным поясом",
    "label": "Мужской дээл",
    "price": 32900,
    "tag": "",
    "short": "Классический мужской дээл с косой застёжкой и широким поясом с орнаментом.",
    "long": "Строгий тёмно-синий дээл из плотной ткани с косой застёжкой и отделкой контрастным кантом. К дээлу прилагается широкий пояс с традиционным орнаментом.",
    "colors": [
      "Тёмно-синий"
    ],
    "material": "Шерсть, хлопок, шёлк (пояс)",
    "size": "Размеры 46–60",
    "weight": "≈ 1,6 кг",
    "warranty": "Гарантия качества 12 месяцев",
    "rating": "4,8",
    "reviews": 29,
    "widths": [
      480,
      960
    ],
    "power": "",
    "image": "images/products/p9-480.webp",
    "alt": "Тёмно-синий мужской дээл с косой застёжкой, синим кантом и широким голубым поясом с узором из облаков и узлов",
    "title": "Мужской дээл тёмно-синий с узорным поясом",
    "category": "clothing",
    "isAvailable": true,
    "tags": "in-stock",
    "cardClass": "product-card",
    "badge": null
  },
  {
    "id": 10,
    "cat": "accessories",
    "name": "Шапка-малгай с мехом и бирюзовой парчой",
    "label": "Шапка-малгай",
    "price": 12900,
    "tag": "new",
    "short": "Тёплая шапка с меховой отделкой, парчовым верхом и узелком на макушке.",
    "long": "Парчовый верх с золотой тесьмой и традиционным узелком, широкие меховые наушники и околыш. Тёплая и нарядная шапка в монгольском стиле.",
    "colors": [
      "Бирюзовый с коричневым"
    ],
    "material": "Парча, мех",
    "size": "Размеры 55–60",
    "weight": "≈ 400 г",
    "warranty": "Гарантия качества 6 месяцев",
    "rating": "4,7",
    "reviews": 15,
    "widths": [
      480,
      960
    ],
    "power": "",
    "image": "images/products/p10-480.webp",
    "alt": "Шапка-малгай: бирюзовая парчовая тулья с золотистым узором и золотой тесьмой, чёрный узелок на макушке и широкий тёмно-коричневый меховой околыш с наушниками",
    "title": "Шапка-малгай с мехом и бирюзовой парчой",
    "category": "accessories",
    "isAvailable": true,
    "tags": "new in-stock",
    "cardClass": "product-card product-card--new",
    "badge": [
      "badge badge--new product-card__badge",
      "Новинка"
    ]
  }
];

// ---------- Изменения каталога из админ-панели (вкладка «Товары») ----------
// Хранятся в localStorage: { added: [товары], edits: { id: поля }, removed: [id] }.
// Применяем их к массиву products ДО того, как остальные скрипты начнут им пользоваться.
(function () {
  const KEY = 'shop-catalog-admin';
  function readState() {
    try { return Object.assign({ added: [], edits: {}, removed: [] }, JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch (e) { return { added: [], edits: {}, removed: [] }; }
  }
  function writeState(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (e) { return false; }
  }
  // Заполняет служебные поля карточки (бейдж, класс, теги) по основным полям товара.
  function finalize(p) {
    p.id = Number(p.id);
    p.title = p.name;
    p.category = p.cat;
    p.price = Number(p.price) || 0;
    p.old = Number(p.old) || 0;
    if (p.old > p.price && !p.tag) p.tag = 'discount';
    if (p.tag === 'discount' && !(p.old > p.price)) p.tag = '';
    p.isAvailable = p.tag !== 'out';
    p.tags = ((p.tag || '') + (p.isAvailable ? ' in-stock' : '')).trim();
    const pct = p.old > p.price ? Math.round(((p.old - p.price) / p.old) * 100) : 0;
    const looks = {
      hit: ['product-card product-card--featured', ['badge product-card__badge', 'Хит']],
      new: ['product-card product-card--new', ['badge badge--new product-card__badge', 'Новинка']],
      discount: ['product-card product-card--discount', ['badge badge--discount product-card__badge', '\u2212' + pct + '%']],
    };
    const look = looks[p.tag];
    p.cardClass = look ? look[0] : 'product-card';
    p.badge = look ? look[1] : null;
    if (!p.old) delete p.old;
    return p;
  }
  window.ShopCatalogStore = { KEY, readState, writeState, finalize, base: products.map((p) => p.id) };

  const state = readState();
  for (let i = products.length - 1; i >= 0; i -= 1) {
    const p = products[i];
    if (state.removed.includes(p.id)) { products.splice(i, 1); continue; }
    if (state.edits[p.id]) finalize(Object.assign(p, state.edits[p.id]));
  }
  state.added.forEach((p) => products.push(finalize(Object.assign({}, p))));
})();
window.SHOP_PRODUCTS = products;

// =====================================================
// data.js — данные для JavaScript-блока (КР №4, практическая работа №15).
// Подключается ПЕРЕД main.js: main.js использует переменную product,
// а при обратном порядке в консоли будет ошибка «product is not defined».
// =====================================================

// Объект товара: id, title, category, price, discountPercent, rating, isAvailable.
// Это реальный товар магазина (Морин хуур, product.html?id=3).
// Скидка 10 % — как у промокода NAADAM10 (см. js/shop-core.js).
const product = {
  id: 3,                                                    // number — уникальный номер
  title: 'Морин хуур — монгольская «конская скрипка»',      // string — название
  category: 'culture',                                      // string — категория («Музыка и игры»)
  price: 54900,                                             // number — цена без скидки, руб.
  discountPercent: 10,                                      // number — скидка в процентах
  rating: 4.9,                                              // number — рейтинг
  isAvailable: true,                                        // boolean — есть ли в наличии
};
