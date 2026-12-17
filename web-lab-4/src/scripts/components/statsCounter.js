export function updateStats(cardList, cardsCount, likesCount) {
  const cards = cardList.querySelectorAll('.card');
  const likes = cardList.querySelectorAll('.card__like-button[aria-pressed="true"]');
  cardsCount.textContent = String(cards.length);
  likesCount.textContent = String(likes.length);
}
