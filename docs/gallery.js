const stage = document.querySelector('.stage');
const preview = stage.querySelector('.phone img');
const buttons = stage.querySelectorAll('button[data-screen]');
for (const button of buttons) {
  button.addEventListener('click', () => {
    const screen = button.dataset.screen;
    stage.dataset.screen = screen;
    preview.src = 'media/' + screen + '.jpg';
    preview.alt = button.dataset.alt;
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
  });
}

