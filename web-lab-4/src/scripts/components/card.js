const cardTemplate = document.querySelector('#card-template').content;

export function getTemplate() {
  return cardTemplate.querySelector('.card').cloneNode(true);
}

export function likeCard(button) {
  const liked = button.classList.toggle('card__like-button_is-active');
  button.setAttribute('aria-pressed', String(liked));
  button.setAttribute('aria-label', liked ? 'Убрать лайк' : 'Поставить лайк');
  button.textContent = liked ? '♥' : '♡';
}

export function deleteCard(card) {
  card.remove();
}

export function createCard(data, { onOpenImage, onChange }) {
  const card = getTemplate();
  const image = card.querySelector('.card__image');
  const photo = card.querySelector('.card__photo');
  const like = card.querySelector('.card__like-button');
  image.src = data.link;
  image.alt = data.name;
  card.querySelector('.card__title').textContent = data.name;
  card.querySelector('.card__season').textContent = data.season;
  photo.setAttribute('aria-label', 'Открыть фотографию: ' + data.name);
  photo.addEventListener('click', () => onOpenImage(data));
  like.addEventListener('click', () => { likeCard(like); onChange(); });
  card.querySelector('.card__delete-button').addEventListener('click', () => { deleteCard(card); onChange(); });
  return card;
}
