import { beforeEach, expect, it } from 'vitest';
import { openModalWindow, setCloseModalWindowEventListeners } from './modal.js';

let popup, trigger;
beforeEach(() => {
  document.body.innerHTML = '<button id="outside">Open</button><div hidden><button class="popup__close">Close</button><input></div>';
  popup = document.querySelector('div');
  trigger = document.querySelector('#outside');
  trigger.focus();
  setCloseModalWindowEventListeners(popup);
});
it('закрывается по Escape и возвращает фокус', () => {
  openModalWindow(popup);
  expect(popup.hidden).toBe(false);
  expect(document.activeElement).toBe(popup.querySelector('input'));
  document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape' }));
  expect(popup.hidden).toBe(true);
  expect(document.activeElement).toBe(trigger);
});
it('закрывается по оверлею и крестику', () => {
  openModalWindow(popup);
  popup.click();
  expect(popup.hidden).toBe(true);
  openModalWindow(popup);
  popup.querySelector('.popup__close').click();
  expect(popup.hidden).toBe(true);
});
