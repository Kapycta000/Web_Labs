import { beforeEach, expect, it } from 'vitest';
import { updateStats } from './statsCounter.js';

let list, cardsCount, likesCount;
beforeEach(() => {
  document.body.innerHTML = '<ul><li class="card"><button class="card__like-button" aria-pressed="false"></button></li><li class="card"><button class="card__like-button" aria-pressed="true"></button></li></ul><span id="cards"></span><span id="likes"></span>';
  list = document.querySelector('ul');
  cardsCount = document.querySelector('#cards');
  likesCount = document.querySelector('#likes');
});

it('считает карточки и активные лайки', () => {
  updateStats(list, cardsCount, likesCount);
  expect(cardsCount.textContent).toBe('2');
  expect(likesCount.textContent).toBe('1');
});
it('обновляет статистику после лайка и удаления', () => {
  list.querySelector('button').setAttribute('aria-pressed', 'true');
  updateStats(list, cardsCount, likesCount);
  expect(likesCount.textContent).toBe('2');
  list.lastElementChild.remove();
  updateStats(list, cardsCount, likesCount);
  expect(cardsCount.textContent).toBe('1');
  expect(likesCount.textContent).toBe('1');
});
