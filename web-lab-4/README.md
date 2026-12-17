# Лабораторная работа № 4 — Mesto

Вариант 16: поле «Сезон съёмки» и statsCounter.js (число карточек и сумма лайков).

## Запуск и проверка

Node.js 20.19 или новее.

    npm ci
    npm run dev
    npm run build
    npm test
    npm run coverage

Vite открывает браузер на порту 3000 и собирает production-версию в dist/. Для просмотра сборки используется npm run preview. В проекте 6 начальных карточек, профиль, аватар, создание/удаление карточек, лайки и открытие фото. Три формы используют один автономный модуль validation.js с HTML5 Constraint Validation API. Сезон допускает только «Зима», «Весна», «Лето» или «Осень».

Изначально указанный в методичке репозиторий Yandex-Practicum/mesto-ad возвращает ошибку 404. Структура и базовые функции реализованы по методическим указаниям. Фотографии из [Portfolio Landing Page](https://www.figma.com/community/file/1309026032774756240/portfolio-landing-page), StarDesign, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Публичное развёртывание: GitHub Pages из ветки gh-pages (папка dist в корне ветки). Приложение использует статическую сборку; для проверки серверных форм и базы данных см. web-lab-3.
