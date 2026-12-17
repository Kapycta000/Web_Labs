const formatMoney = value => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(value);
const formatDate = value => value ? new Date(value).toLocaleString('ru-RU') : '—';
const statuses = { new: 'Новое', in_progress: 'В работе', resolved: 'Решено' };
const state = { user: null, cart: {} };

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function showStatus(element, text, error = false) {
  if (!element) return;
  element.textContent = text;
  element.classList.toggle('status-error', error);
  element.classList.toggle('status-success', !error);
}

async function api(path, method = 'GET', data) {
  const token = document.cookie.split('; ').find(item => item.startsWith('csrftoken='))?.split('=')[1];
  const options = { method, credentials: 'include', headers: { Accept: 'application/json' } };
  if (method !== 'GET') {
    options.headers['X-CSRFToken'] = token || '';
    options.headers['Content-Type'] = 'application/json';
    if (method !== 'DELETE') options.body = JSON.stringify(data || {});
  }
  const response = await fetch('/api/' + path, options);
  const result = await response.json().catch(() => ({ error: 'Ошибка сервера. Обновите страницу.' }));
  if (!response.ok) {
    const fields = Object.values(result.fields || {}).flat().join(' ');
    throw new Error(fields || result.error || 'Запрос не выполнен.');
  }
  return result;
}

function getLocalCart() {
  try { return JSON.parse(localStorage.getItem('kontur-cart-guest')) || {}; }
  catch { return {}; }
}

function renderCartCount() {
  document.querySelector('#cart-count').textContent = Object.values(state.cart).reduce((sum, qty) => sum + qty, 0);
}

function mirrorCart() {
  localStorage.setItem(state.user ? 'kontur-cart-' + state.user.id : 'kontur-cart-guest', JSON.stringify(state.cart));
  renderCartCount();
}

async function setCart(items) {
  const result = await api('cart', 'PUT', { items });
  state.cart = result.items;
  mirrorCart();
}

async function addToCart(product, status) {
  try {
    const items = { ...state.cart, [product.id]: Math.min(99, (state.cart[product.id] || 0) + 1) };
    await setCart(items);
    showStatus(status, 'Услуга добавлена в корзину.');
  } catch (error) { showStatus(status, error.message, true); }
}

function formData(form) {
  const data = Object.fromEntries(new FormData(form));
  for (const checkbox of form.querySelectorAll('input[type="checkbox"]')) data[checkbox.name] = checkbox.checked;
  return data;
}

function configureForm(form) {
  const type = form.dataset.apiForm;
  const status = form.querySelector('.form__status');
  const password = form.elements.password;
  const confirmation = form.elements.confirm_password;
  if (password && confirmation) {
    const validate = () => confirmation.setCustomValidity(!confirmation.value || confirmation.value === password.value ? '' : 'Пароли не совпадают.');
    password.addEventListener('input', validate);
    confirmation.addEventListener('input', validate);
    form.addEventListener('reset', () => confirmation.setCustomValidity(''));
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"],button:not([type])');
    button.disabled = true;
    try {
      const data = formData(form);
      if (type === 'feedback' && !state.user) throw new Error('Войдите в личный кабинет перед отправкой.');
      const result = await api(type, type === 'profile' ? 'PUT' : 'POST', data);
      if (type === 'login') {
        const guest = getLocalCart();
        state.user = result.user;
        state.cart = result.cart;
        const merged = { ...state.cart };
        for (const [id, quantity] of Object.entries(guest)) merged[id] = Math.min(99, (merged[id] || 0) + quantity);
        if (Object.keys(guest).length) {
          await setCart(merged).catch(() => setCart(result.cart));
          localStorage.removeItem('kontur-cart-guest');
        }
        location.href = 'account.html';
        return;
      }
      if (type === 'profile') {
        state.user = result;
        document.querySelector('#account-email').textContent = result.email;
        showStatus(status, 'Профиль обновлён.');
      } else {
        form.reset();
        showStatus(status, result.message || 'Сохранено.');
      }
      if (type === 'password') await renderAccount();
    } catch (error) { showStatus(status, error.message, true); }
    finally { button.disabled = false; }
  });
}

function productCard(product, status) {
  const article = node('article', undefined, 'project-card');
  const media = node('div', undefined, 'project-card__media');
  const image = node('img');
  image.src = product.image;
  image.alt = product.name;
  image.loading = 'lazy';
  media.append(image);
  const body = node('div', undefined, 'project-card__body');
  body.append(node('p', product.category_name, 'eyebrow'), node('h3', product.name),
    node('p', product.short_description), node('strong', formatMoney(product.price), 'catalog-price'));
  const controls = node('div', undefined, 'catalog-actions');
  const details = node('button', 'Подробнее', 'button');
  details.addEventListener('click', () => openProduct(product.id, status));
  const add = node('button', 'В корзину', 'button');
  add.addEventListener('click', () => addToCart(product, status));
  controls.append(details, add);
  body.append(controls);
  article.append(media, body);
  return article;
}

async function openProduct(id, status) {
  try {
    const product = await api('products/' + id);
    const content = document.querySelector('#product-details');
    const image = node('img');
    image.src = product.image;
    image.alt = product.name;
    content.replaceChildren(node('h2', product.name), image, node('p', product.description), node('p', formatMoney(product.price)));
    for (const property of product.properties) content.append(node('p', property.property_name + ': ' + property.property_value));
    const add = node('button', 'В корзину', 'button');
    const detailStatus = node('p');
    detailStatus.setAttribute('role', 'status');
    add.addEventListener('click', () => addToCart(product, detailStatus));
    content.append(add, detailStatus);
    document.querySelector('#product-dialog').showModal();
  } catch (error) { showStatus(status, error.message, true); }
}

async function renderCatalog(query) {
  const results = document.querySelector('#catalog-results');
  const status = document.querySelector('#search-status');
  try {
    const { items } = await api('search?q=' + encodeURIComponent(query));
    results.replaceChildren();
    const sections = new Map();
    for (const product of items) {
      if (!sections.has(product.category_alias)) {
        const section = node('section', undefined, 'catalog__category');
        section.id = product.category_alias;
        const grid = node('div', undefined, 'project-grid');
        section.append(node('h2', product.category_name), grid);
        results.append(section);
        sections.set(product.category_alias, grid);
      }
      sections.get(product.category_alias).append(productCard(product, status));
    }
    showStatus(status, 'Найдено услуг: ' + items.length);
  } catch (error) { showStatus(status, error.message, true); }
}

function renderEntries(target, items, render) {
  target.replaceChildren();
  if (!items.length) target.append(node('p', 'Пока нет записей.'));
  for (const item of items) {
    const entry = node('div', undefined, 'entry');
    entry.append(...render(item));
    target.append(entry);
  }
}

async function renderAccount() {
  const content = document.querySelector('#account-content');
  if (!content) return;
  const status = document.querySelector('#account-status');
  if (!state.user) {
    const link = node('a', 'Войти или зарегистрироваться', 'button');
    link.href = 'contacts.html#register';
    status.replaceChildren(node('p', 'Войдите в аккаунт, чтобы открыть личный кабинет.'), link);
    return;
  }
  content.hidden = false;
  document.querySelector('#account-email').textContent = state.user.email;
  document.querySelector('#profile-name').value = state.user.name;
  document.querySelector('#profile-email').value = state.user.email;
  try {
    const [feedback, orders, actions, session] = await Promise.all(['feedback', 'orders', 'actions', 'session'].map(path => api(path)));
    renderEntries(document.querySelector('#my-feedback'), feedback.items, item => [
      node('h3', item.subject), node('p', item.message), node('small', statuses[item.status] + ' · ' + (item.rating ? item.rating + '/5 · ' : '') + formatDate(item.created_at))]);
    renderEntries(document.querySelector('#my-orders'), orders.items, item => [
      node('h3', 'Заказ №' + item.id + ' — ' + formatMoney(item.total)),
      node('p', item.items.map(product => product.name + ' × ' + product.quantity).join(', ')), node('small', formatDate(item.created_at))]);
    renderEntries(document.querySelector('#my-actions'), actions.items, item => [node('p', item.action), node('small', item.page + ' · ' + formatDate(item.created_at))]);
    for (const [id, values] of [['view-history', session.last_viewed], ['search-history', session.search_history]]) {
      document.querySelector('#' + id).replaceChildren(...(values.length ? values.map(value => node('li', value)) : [node('li', 'Пока нет записей')]));
    }
  } catch (error) { showStatus(status, error.message, true); }
}

async function renderCart() {
  const content = document.querySelector('#cart-content');
  if (!content) return;
  const status = document.querySelector('#cart-status');
  try {
    const { items } = await api('search?q=');
    const products = items.filter(product => state.cart[product.id]);
    const total = products.reduce((sum, product) => sum + Number(product.price) * state.cart[product.id], 0);
    content.replaceChildren();
    if (!products.length) content.append(node('p', 'Корзина пока пуста.'));
    for (const product of products) {
      const row = node('article', undefined, 'cart-row');
      const image = node('img'); image.src = product.image; image.alt = product.name;
      const name = node('div'); name.append(node('h3', product.name), node('p', formatMoney(product.price)));
      const quantity = node('input'); quantity.type = 'number'; quantity.min = '1'; quantity.max = '99';
      quantity.value = state.cart[product.id]; quantity.setAttribute('aria-label', 'Количество: ' + product.name);
      const remove = node('button', 'Удалить', 'button');
      quantity.addEventListener('change', async () => {
        if (!quantity.reportValidity()) return;
        await updateCart({ ...state.cart, [product.id]: Number(quantity.value) });
      });
      remove.addEventListener('click', () => {
        const next = { ...state.cart }; delete next[product.id]; updateCart(next);
      });
      row.append(image, name, quantity, remove); content.append(row);
    }
    document.querySelector('#cart-total').textContent = 'Итого: ' + formatMoney(total);
    document.querySelector('#checkout').disabled = products.length === 0;
  } catch (error) { showStatus(status, error.message, true); }
  async function updateCart(items) {
    try { await setCart(items); await renderCart(); }
    catch (error) { showStatus(status, error.message, true); }
  }
}

function slider() {
  const image = document.querySelector('#slide-image');
  if (!image) return;
  const slides = [
    ['assets/landing.webp', 'Архитектура', 'Современный дом у воды'],
    ['assets/landing-grid-1.webp', 'Интерьеры', 'Светлый интерьер галереи'],
    ['assets/landing-wide.webp', 'Городская среда', 'Городское пространство среди деревьев']
  ];
  let index = 0;
  for (const button of document.querySelectorAll('[data-slide]')) {
    button.addEventListener('click', () => {
      index = (index + Number(button.dataset.slide) + slides.length) % slides.length;
      image.src = slides[index][0]; image.alt = slides[index][2];
      document.querySelector('#slide-title').textContent = slides[index][1];
      document.querySelector('#slide-count').textContent = (index + 1) + ' / ' + slides.length;
    });
  }
}

async function initialize() {
  const session = await api('session');
  state.user = session.user;
  state.cart = state.user ? session.cart : getLocalCart();
  renderCartCount();
  if (state.user?.role === 'admin') document.querySelector('[data-admin-link]').hidden = false;
  for (const form of document.querySelectorAll('[data-api-form]')) configureForm(form);
  const search = document.querySelector('#search-form');
  if (search) {
    search.addEventListener('submit', event => { event.preventDefault(); renderCatalog(search.elements.q.value); });
    document.querySelector('#close-product').addEventListener('click', () => document.querySelector('#product-dialog').close());
    await renderCatalog('');
  }
  document.querySelector('#logout')?.addEventListener('click', async () => { await api('logout', 'POST'); location.href = 'contacts.html#login'; });
  document.querySelector('#checkout')?.addEventListener('click', async () => {
    try {
      if (!state.user) throw new Error('Войдите в личный кабинет, чтобы оформить заказ.');
      const result = await api('orders', 'POST');
      state.cart = {}; mirrorCart(); await renderCart();
      showStatus(document.querySelector('#cart-status'), result.message);
    } catch (error) { showStatus(document.querySelector('#cart-status'), error.message, true); }
  });
  slider();
  await renderAccount();
  await renderCart();
  if (typeof initializeAdmin === 'function') await initializeAdmin();
}

document.addEventListener('DOMContentLoaded', () => initialize().catch(error => {
  const status = document.querySelector('[role="status"]');
  if (status) showStatus(status, error.message, true);
}));
