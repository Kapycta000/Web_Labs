let activeModal = null;
let previousFocus = null;

export function handleEscUp(event) {
  if (event.key === 'Escape' && activeModal) closeModalWindow(activeModal);
}

function trapFocus(event) {
  if (event.key !== 'Tab' || !activeModal) return;
  const elements = [...activeModal.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]')];
  if (!elements.length) return;
  const first = elements[0];
  const last = elements[elements.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault(); last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault(); first.focus();
  }
}

export function openModalWindow(popup) {
  if (activeModal) closeModalWindow(activeModal);
  previousFocus = document.activeElement;
  activeModal = popup;
  popup.hidden = false;
  document.addEventListener('keyup', handleEscUp);
  document.addEventListener('keydown', trapFocus);
  (popup.querySelector('input') || popup.querySelector('.popup__close')).focus();
}

export function closeModalWindow(popup) {
  popup.hidden = true;
  document.removeEventListener('keyup', handleEscUp);
  document.removeEventListener('keydown', trapFocus);
  activeModal = null;
  previousFocus?.focus();
  previousFocus = null;
}

export function setCloseModalWindowEventListeners(popup) {
  popup.addEventListener('click', event => {
    if (event.target === popup || event.target.closest('.popup__close')) closeModalWindow(popup);
  });
}
