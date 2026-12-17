# Лабораторная работа № 3

Бэкенд архитектурного бюро «Контур» — продолжение лабораторной № 2, вариант 16.

## Запуск (Windows PowerShell)

Установите Python 3.12+ и PostgreSQL. Создайте пустую базу kontur_labs, например командой createdb. Затем в каталоге web-lab-3:

    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    $env:DB_NAME = "kontur_labs"
    $env:DB_USER = "postgres"
    $env:DB_PASSWORD = "ваш пароль PostgreSQL"
    $env:DB_PORT = "5432"
    .\.venv\Scripts\python.exe manage.py check_db
    .\.venv\Scripts\python.exe manage.py migrate
    .\.venv\Scripts\python.exe manage.py seed_demo --admin-email admin@example.test --admin-password "ваш учебный пароль"
    .\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000

Для повторного заполнения каталога используйте python manage.py seed_demo без параметров администратора. Откройте http://127.0.0.1:8000/. Зарегистрируйтесь как обычный пользователь, затем можно войти под созданным администратором. Используйте вымышленные сведения.

## Реализация

- Django + PostgreSQL, ORM и миграции. Конфигурация в kontur/settings.py, проверка соединения через check_db.
- Таблицы products, product_properties, product_images, categories, users, feedback, user_sessions, user_actions, cart_items, orders и django_session.
- API регистрации, входа, выхода, профиля, смены пароля, отзывов, поиска, каталога, истории действий, корзины, заказов и админ-панели.
- HTML-валидация и серверные Django Forms, bcrypt, сессии PostgreSQL и CSRF-защита.
- Личный кабинет, история поиска и просмотров в сессии, корзина в браузере и базе данных, заказы и действия в БД.
- Администратор управляет услугами, сортировкой, ролями пользователей, модерацией обращений.
- Слайдер из трёх слайдов и отдельная скачиваемая политика конфиденциальности.

Источник фотографий и основы проекта: [Portfolio Landing Page](https://www.figma.com/community/file/1309026032774756240/portfolio-landing-page), StarDesign, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
