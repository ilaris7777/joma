(() => {
  const cards = [...document.querySelectorAll('.game')], KEY = 'joma_viimeisin_peli';
  const last = localStorage.getItem(KEY); let sel = Math.max(0, cards.findIndex(c => c.getAttribute('href') === last));
  if (last) cards.forEach(c => { if (c.getAttribute('href') === last) c.querySelector('.last').hidden = false; });
  const mark = () => cards.forEach((c, i) => c.classList.toggle('sel', i === sel));
  cards.forEach((c, i) => { c.addEventListener('mouseenter', () => { sel = i; mark(); }); c.addEventListener('click', () => localStorage.setItem(KEY, c.getAttribute('href'))); });
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (/^[1-9]$/.test(e.key) && cards[+e.key - 1]) { cards[+e.key - 1].click(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? cards.length - 1 : 1)) % cards.length; mark(); cards[sel].focus(); }
    else if (e.key === 'Enter' && document.activeElement === document.body) cards[sel].click();
  });
  mark();
})();
