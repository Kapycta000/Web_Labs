const burger = document.querySelector('.burger');
const navigation = document.getElementById(burger.getAttribute('aria-controls'));
const mobile = matchMedia('(max-width: 767px)');

function setMenu(open) {
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  navigation.classList.toggle('nav_collapsed', mobile.matches && !open);
}

burger.hidden = false;
setMenu(false);
mobile.addEventListener('change', () => setMenu(false));
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    burger.focus();
  }
});
document.addEventListener('click', (event) => {
  const open = burger.getAttribute('aria-expanded') === 'true';
  if (open && !burger.contains(event.target) && !navigation.contains(event.target)) {
    if (navigation.contains(document.activeElement)) burger.focus();
    setMenu(false);
  }
});

const collection = document.querySelector('.collection__track');
if (collection) {
  const controls = document.querySelector('.collection__controls');
  const [previous, next] = controls.querySelectorAll('button');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function updateControls() {
    const remaining = collection.scrollWidth - collection.clientWidth;
    controls.hidden = remaining <= 1;
    previous.disabled = collection.scrollLeft <= 1;
    next.disabled = collection.scrollLeft >= remaining - 1;
  }

  controls.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const [first, second] = collection.children;
    collection.scrollBy({
      left: (second.offsetLeft - first.offsetLeft) * Number(button.dataset.scroll),
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  });
  collection.addEventListener('scroll', updateControls, { passive: true });
  new ResizeObserver(updateControls).observe(collection);
  updateControls();
}
