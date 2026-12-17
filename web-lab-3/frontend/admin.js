function table(container, headers, rows) {
  const result = node('table', undefined, 'backend-table');
  const header = node('thead');
  const tr = node('tr');
  headers.forEach(text => tr.append(node('th', text)));
  header.append(tr);
  const body = node('tbody');
  for (const cells of rows) {
    const row = node('tr');
    for (const cell of cells) {
      const td = node('td');
      if (cell instanceof HTMLElement) td.append(cell);
      else td.textContent = cell ?? '—';
      row.append(td);
    }
    body.append(row);
  }
  result.append(header, body);
  container.replaceChildren(result);
}

function actionButton(label, callback) {
  const button = node('button', label, 'button');
  button.type = 'button';
  button.addEventListener('click', callback);
  return button;
}

function choice(values, current, onChange) {
  const select = node('select');
  for (const [value, text] of values) {
    const option = node('option', text);
    option.value = value;
    option.selected = value === current;
    select.append(option);
  }
  select.addEventListener('change', () => onChange(select.value));
  return select;
}

async function initializeAdmin() {
  const status = document.querySelector('#admin-status');
  if (!status) return;
  if (state.user?.role !== 'admin') {
    showStatus(status, 'Доступ к панели есть только у администратора.', true);
    return;
  }
  const editor = document.querySelector('#product-editor');
  const productForm = document.querySelector('#product-form');
  const sort = document.querySelector('#admin-sort');
  document.querySelector('#admin-content').hidden = false;

  async function perform(callback) {
    try { await callback(); showStatus(status, 'Данные обновлены.'); await refresh(); }
    catch (error) { showStatus(status, error.message, true); }
  }

  function editProduct(product) {
    for (const input of productForm.elements) {
      if (!input.name) continue;
      if (input.type === 'checkbox') input.checked = Boolean(product[input.name]);
      else input.value = product[input.name] ?? '';
    }
    editor.open = true;
    editor.scrollIntoView({ behavior: 'smooth' });
  }

  async function refresh() {
    const [products, users, feedback] = await Promise.all([
      api('admin/products?sort=' + encodeURIComponent(sort.value)), api('admin/users'), api('admin/feedback')
    ]);
    const categorySelect = productForm.elements.category;
    categorySelect.replaceChildren(...products.categories.map(category => {
      const option = node('option', category.name); option.value = category.id; return option;
    }));
    table(document.querySelector('#admin-products'), ['Название', 'Категория', 'Цена', 'Доступна', 'Действия'],
      products.items.map(product => {
        const controls = node('div');
        controls.append(actionButton('Изменить', () => editProduct(product)),
          actionButton('Удалить', () => {
            if (confirm('Удалить услугу «' + product.name + '»?')) perform(() => api('admin/products/' + product.id, 'DELETE'));
          }));
        return [product.name, product.category_name, formatMoney(product.price), product.available ? 'Да' : 'Нет', controls];
      }));
    table(document.querySelector('#admin-users'), ['Имя', 'Email', 'Последний вход', 'Роль', 'Действие'],
      users.items.map(user => {
        if (user.id === state.user.id) return [user.name, user.email, formatDate(user.last_login), 'Администратор', 'Текущий аккаунт'];
        const role = choice([['user', 'Пользователь'], ['admin', 'Администратор']], user.role,
          value => perform(() => api('admin/users/' + user.id, 'PUT', { role: value })));
        const remove = actionButton('Удалить', () => {
          if (confirm('Удалить пользователя и его данные?')) perform(() => api('admin/users/' + user.id, 'DELETE'));
        });
        return [user.name, user.email, formatDate(user.last_login), role, remove];
      }));
    table(document.querySelector('#admin-feedback'), ['Пользователь', 'Тема', 'Сообщение', 'Оценка', 'Статус', 'Действие'],
      feedback.items.map(item => {
        const selector = choice(Object.entries(statuses), item.status,
          value => perform(() => api('admin/feedback/' + item.id, 'PUT', { status: value })));
        const remove = actionButton('Удалить', () => {
          if (confirm('Удалить обращение?')) perform(() => api('admin/feedback/' + item.id, 'DELETE'));
        });
        return [item.user__email, item.subject, item.message, item.rating, selector, remove];
      }));
  }

  productForm.addEventListener('reset', () => { productForm.elements.id.value = ''; });
  productForm.addEventListener('submit', event => {
    event.preventDefault();
    const data = formData(productForm);
    const id = data.id;
    delete data.id;
    perform(async () => {
      await api(id ? 'admin/products/' + id : 'admin/products', id ? 'PUT' : 'POST', data);
      productForm.reset();
      editor.open = false;
    });
  });
  sort.addEventListener('change', () => refresh().catch(error => showStatus(status, error.message, true)));
  await refresh();
}
