const burger = document.querySelector('.burger');
const navigation = document.getElementById(burger.getAttribute('aria-controls'));
const mobile = matchMedia('(max-width: 767px)');

function setMenu(open) {
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  navigation.classList.toggle('nav_collapsed', mobile.matches && !open);
}

burger.hidden = false;
setMenu(false);
mobile.addEventListener('change', () => setMenu(false));
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    burger.focus();
  }
});
document.addEventListener('click', (event) => {
  const open = burger.getAttribute('aria-expanded') === 'true';
  if (open && !burger.contains(event.target) && !navigation.contains(event.target)) {
    if (navigation.contains(document.activeElement)) burger.focus();
    setMenu(false);
  }
});

const registration = document.querySelector('[data-demo="register"]');
if (registration) {
  const password = registration.elements.password;
  const confirmation = registration.elements.password_confirm;
  const validatePasswords = () => {
    const matches = !confirmation.value || confirmation.value === password.value;
    confirmation.setCustomValidity(matches ? '' : 'Пароли должны совпадать.');
  };
  password.addEventListener('input', validatePasswords);
  confirmation.addEventListener('input', validatePasswords);
  registration.addEventListener('reset', () => confirmation.setCustomValidity(''));
}

const messages = {
  feedback: 'Поля заявки заполнены верно. Данные остались в браузере.',
  register: 'Поля регистрации заполнены верно. Учебная проверка завершена.',
  login: 'Поля входа заполнены верно. Учебная проверка завершена.',
};

for (const form of document.querySelectorAll('[data-demo]')) {
  const button = form.querySelector('button');
  const caption = button.querySelector('[data-button-text]');
  const defaultCaption = caption.textContent;
  const status = form.querySelector('.form__status');

  form.addEventListener('input', () => { status.textContent = ''; });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    status.textContent = '';
    button.disabled = true;
    button.classList.add('button_loading');
    caption.textContent = 'Проверяем…';
    await new Promise((resolve) => setTimeout(resolve, 420));
    form.reset();
    button.disabled = false;
    button.classList.remove('button_loading');
    caption.textContent = defaultCaption;
    status.textContent = messages[form.dataset.demo];
  });
}

for (const link of document.querySelectorAll('.form a[href^="#"]')) {
  link.addEventListener('click', () => {
    document.getElementById(link.hash.slice(1)).open = true;
  });
}

function openLinkedDetails() {
  const details = document.getElementById(location.hash.slice(1));
  if (details instanceof HTMLDetailsElement) details.open = true;
}

openLinkedDetails();
addEventListener('hashchange', openLinkedDetails);

const collection = document.querySelector('.collection__track');
if (collection) {
  const controls = document.querySelector('.collection__controls');
  const [previous, next] = controls.querySelectorAll('button');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function updateControls() {
    const remaining = collection.scrollWidth - collection.clientWidth;
    controls.hidden = remaining <= 1;
    previous.disabled = collection.scrollLeft <= 1;
    next.disabled = collection.scrollLeft >= remaining - 1;
  }

  controls.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const [first, second] = collection.children;
    collection.scrollBy({
      left: (second.offsetLeft - first.offsetLeft) * Number(button.dataset.scroll),
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  });
  collection.addEventListener('scroll', updateControls, { passive: true });
  new ResizeObserver(updateControls).observe(collection);
  updateControls();
}
