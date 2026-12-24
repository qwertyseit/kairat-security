// Меню на телефоне для страниц услуг. У главной своё меню внутри index.html.
(() => {
  const burger = document.querySelector('.burger');
  const menu = document.querySelector('.menu');
  const mobileQuery = window.matchMedia('(max-width: 768px)');
  const background = [document.querySelector('.logo'), document.querySelector('main'), document.querySelector('footer')];

  const setOpen = open => {
    open = open && mobileQuery.matches;
    document.body.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    background.forEach(element => { element.inert = open; });
  };

  burger.addEventListener('click', () => setOpen(!document.body.classList.contains('nav-open')));
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !document.body.classList.contains('nav-open')) return;
    setOpen(false);
    burger.focus();
  });
  mobileQuery.addEventListener('change', () => setOpen(false));
})();
