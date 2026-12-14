// Базовая валидация формы заявки на order.html.
const form = document.querySelector('#request-form');

const rules = {
  name: (v) => (v.length >= 2 ? '' : 'Введите имя (не короче 2 букв).'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Введите e-mail вида name@mail.ru.'),
  phone: (v) => (/^\+?[\d\s()-]+$/.test(v) && v.replace(/\D/g, '').length >= 10 ? '' : 'Введите телефон: не меньше 10 цифр.'),
};

if (form) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    let valid = true;
    Object.entries(rules).forEach(([name, check]) => {
      const input = form.elements[name];
      const message = check(input.value.trim());
      form.querySelector(`[data-for="${name}"]`).textContent = message;
      input.classList.toggle('is-invalid', Boolean(message));
      if (message) valid = false;
    });
    form.querySelector('#request-status').textContent = valid ? 'Заявка подготовлена.' : '';
    if (valid) {
      // Если сайт запущен через Go-сервер, отправляем заявку ему.
      if (location.protocol !== 'file:') {
        const status = form.querySelector('#request-status');
        fetch('/api/request', { method: 'POST', body: new URLSearchParams(new FormData(form)) })
          .then(async (response) => {
            if (!response.ok) throw new Error();
            status.textContent = await response.text();
            form.reset();
          })
          .catch(() => { status.textContent = 'Сервер не принял заявку.'; });
      } else {
        form.reset();
      }
    }
  });
}
