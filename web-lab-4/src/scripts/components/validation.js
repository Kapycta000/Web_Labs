function showInputError(formElement, inputElement, errorMessage, settings) {
  const errorElement = formElement.querySelector('#' + inputElement.id + '-error');
  errorElement.textContent = errorMessage;
  inputElement.classList.add(settings.inputErrorClass);
  inputElement.setAttribute('aria-invalid', 'true');
  errorElement.classList.add(settings.errorClass);
}

function hideInputError(formElement, inputElement, settings) {
  const errorElement = formElement.querySelector('#' + inputElement.id + '-error');
  errorElement.textContent = '';
  inputElement.classList.remove(settings.inputErrorClass);
  inputElement.removeAttribute('aria-invalid');
  errorElement.classList.remove(settings.errorClass);
}

function checkInputValidity(formElement, inputElement, settings) {
  inputElement.setCustomValidity('');
  if (inputElement.validity.patternMismatch && inputElement.dataset.errorMessage) {
    inputElement.setCustomValidity(inputElement.dataset.errorMessage);
  }
  if (!inputElement.validity.valid) {
    showInputError(formElement, inputElement, inputElement.validationMessage, settings);
  } else {
    hideInputError(formElement, inputElement, settings);
  }
}

function hasInvalidInput(inputList) {
  return inputList.some(inputElement => !inputElement.validity.valid);
}

function disableSubmitButton(buttonElement, settings) {
  buttonElement.disabled = true;
  buttonElement.classList.add(settings.inactiveButtonClass);
}

function enableSubmitButton(buttonElement, settings) {
  buttonElement.disabled = false;
  buttonElement.classList.remove(settings.inactiveButtonClass);
}

function toggleButtonState(inputList, buttonElement, settings) {
  if (hasInvalidInput(inputList)) disableSubmitButton(buttonElement, settings);
  else enableSubmitButton(buttonElement, settings);
}

function setEventListeners(formElement, settings) {
  const inputList = [...formElement.querySelectorAll(settings.inputSelector)];
  const buttonElement = formElement.querySelector(settings.submitButtonSelector);
  toggleButtonState(inputList, buttonElement, settings);
  for (const inputElement of inputList) {
    inputElement.addEventListener('input', () => {
      checkInputValidity(formElement, inputElement, settings);
      toggleButtonState(inputList, buttonElement, settings);
    });
  }
}

export function clearValidation(formElement, settings) {
  for (const inputElement of formElement.querySelectorAll(settings.inputSelector)) {
    inputElement.setCustomValidity('');
    hideInputError(formElement, inputElement, settings);
  }
  disableSubmitButton(formElement.querySelector(settings.submitButtonSelector), settings);
}

export function enableValidation(settings) {
  for (const formElement of document.querySelectorAll(settings.formSelector)) {
    setEventListeners(formElement, settings);
  }
}
