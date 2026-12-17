import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.resetModules());
it('создаёт карточку, обрабатывает лайк, просмотр и удаление', async () => {
  document.body.innerHTML = '<template id="card-template"><li class="card"><button class="card__photo"><img class="card__image"></button><h3 class="card__title"></h3><span class="card__season"></span><button class="card__like-button"></button><button class="card__delete-button"></button></li></template>';
  const { createCard } = await import('./card.js');
  const onChange = vi.fn();
  const onOpenImage = vi.fn();
  const data = { name: 'Парк', link: 'https://example.test/park.jpg', season: 'Осень' };
  const card = createCard(data, { onOpenImage, onChange });
  document.body.append(card);
  expect(card.querySelector('.card__title').textContent).toBe('Парк');
  card.querySelector('.card__photo').click();
  expect(onOpenImage).toHaveBeenCalledWith(data);
  card.querySelector('.card__like-button').click();
  expect(card.querySelector('.card__like-button').getAttribute('aria-pressed')).toBe('true');
  card.querySelector('.card__like-button').click();
  expect(card.querySelector('.card__like-button').getAttribute('aria-pressed')).toBe('false');
  card.querySelector('.card__delete-button').click();
  expect(card.isConnected).toBe(false);
  expect(onChange).toHaveBeenCalledTimes(3);
});
