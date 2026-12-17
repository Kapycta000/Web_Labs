import '../styles/index.css';
import { initialCards } from './cards.js';
import { createCard } from './components/card.js';
import { openModalWindow, closeModalWindow, setCloseModalWindowEventListeners } from './components/modal.js';
import { enableValidation, clearValidation } from './components/validation.js';
import { updateStats } from './components/statsCounter.js';

const validationSettings = {
  formSelector: '.popup__form',
  inputSelector: '.popup__input',
  submitButtonSelector: '.popup__button',
  inactiveButtonClass: 'popup__button_disabled',
  inputErrorClass: 'popup__input_type_error',
  errorClass: 'popup__error_visible',
};

const cardList = document.querySelector('.places__list');
const cardsCount = document.querySelector('#cards-count');
const likesCount = document.querySelector('#likes-count');
const profileName = document.querySelector('.profile__name');
const profileDescription = document.querySelector('.profile__description');
const profileAvatar = document.querySelector('.profile__avatar');
const editPopup = document.querySelector('.popup_type_edit');
const newCardPopup = document.querySelector('.popup_type_new-card');
const avatarPopup = document.querySelector('.popup_type_avatar');
const imagePopup = document.querySelector('.popup_type_image');
const editForm = document.forms['edit-profile'];
const newCardForm = document.forms['new-place'];
const avatarForm = document.forms['edit-avatar'];
const previewImage = imagePopup.querySelector('.popup__image');
const previewCaption = imagePopup.querySelector('.popup__caption');

function refreshStats() {
  updateStats(cardList, cardsCount, likesCount);
}

function openImage(data) {
  previewImage.src = data.link;
  previewImage.alt = data.name;
  previewCaption.textContent = data.name + ' · ' + data.season;
  openModalWindow(imagePopup);
}

function addCard(data, prepend = true) {
  const card = createCard(data, { onOpenImage: openImage, onChange: refreshStats });
  if (prepend) cardList.prepend(card);
  else cardList.append(card);
  refreshStats();
}

function resetForm(form) {
  form.reset();
  clearValidation(form, validationSettings);
}

for (const popup of document.querySelectorAll('.popup')) setCloseModalWindowEventListeners(popup);
enableValidation(validationSettings);
initialCards.forEach(card => addCard(card, false));

document.querySelector('.profile__edit-button').addEventListener('click', () => {
  editForm.elements.name.value = profileName.textContent;
  editForm.elements.description.value = profileDescription.textContent;
  clearValidation(editForm, validationSettings);
  openModalWindow(editPopup);
});
document.querySelector('.profile__add-button').addEventListener('click', () => {
  resetForm(newCardForm);
  openModalWindow(newCardPopup);
});
document.querySelector('.profile__avatar-button').addEventListener('click', () => {
  resetForm(avatarForm);
  openModalWindow(avatarPopup);
});

editForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!editForm.checkValidity()) return;
  profileName.textContent = editForm.elements.name.value;
  profileDescription.textContent = editForm.elements.description.value;
  clearValidation(editForm, validationSettings);
  closeModalWindow(editPopup);
});
newCardForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!newCardForm.checkValidity()) return;
  addCard({ name: newCardForm.elements.name.value, link: newCardForm.elements.link.value, season: newCardForm.elements.season.value });
  resetForm(newCardForm);
  closeModalWindow(newCardPopup);
});
avatarForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!avatarForm.checkValidity()) return;
  profileAvatar.src = avatarForm.elements.avatar.value;
  resetForm(avatarForm);
  closeModalWindow(avatarPopup);
});
