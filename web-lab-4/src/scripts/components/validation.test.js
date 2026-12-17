import { beforeEach, describe, expect, it } from 'vitest';
import { enableValidation, clearValidation } from './validation.js';

const settings = {
  formSelector: 'form', inputSelector: 'input', submitButtonSelector: 'button',
  inactiveButtonClass: 'disabled', inputErrorClass: 'invalid', errorClass: 'visible',
};
let form, field, season, button;

function enter(input, value) {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

beforeEach(() => {
  document.body.innerHTML = '<form novalidate><input id="name" required pattern="[a-zA-Z]+" data-error-message="Только буквы"><span id="name-error"></span><input id="season" required pattern="^(Зима|Весна|Лето|Осень)$" data-error-message="Выберите сезон"><span id="season-error"></span><button>OK</button></form>';
  form = document.querySelector('form');
  field = document.querySelector('#name');
  season = document.querySelector('#season');
  button = document.querySelector('button');
  enableValidation(settings);
});

describe('Универсальная валидация', () => {
  it('блокирует пустую форму', () => expect(button.disabled).toBe(true));
  it('показывает кастомное сообщение при нарушении pattern', () => {
    enter(field, '12');
    expect(field.validity.customError).toBe(true);
    expect(document.querySelector('#name-error').textContent).toBe('Только буквы');
    expect(button.disabled).toBe(true);
  });
  it('проверяет сезон и активирует отправку при исправлении', () => {
    enter(field, 'Park');
    enter(season, 'Весной');
    expect(button.disabled).toBe(true);
    expect(document.querySelector('#season-error').textContent).toBe('Выберите сезон');
    for (const value of ['Зима', 'Весна', 'Лето', 'Осень']) {
      enter(season, value);
      expect(button.disabled).toBe(false);
    }
    expect(document.querySelector('#season-error').textContent).toBe('');
  });
  it('сбрасывает кастомную ошибку, CSS и состояние кнопки', () => {
    enter(field, '12');
    clearValidation(form, settings);
    expect(field.validity.customError).toBe(false);
    expect(field.classList.contains('invalid')).toBe(false);
    expect(document.querySelector('#name-error').textContent).toBe('');
    expect(button.disabled).toBe(true);
  });
});
