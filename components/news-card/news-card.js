/*
 * News card – "Show more" / "Show less" toggle.
 * Adds or removes .is-expanded on the card and keeps the button label and aria-expanded in sync.
 */
document.addEventListener('click', (event) => {
  const toggle = event.target.closest('.wk-news-card__toggle');
  if (!toggle) return;
  const card = toggle.closest('.wk-news-card');
  const expanded = card.classList.toggle('is-expanded');
  toggle.setAttribute('aria-expanded', String(expanded));
  const label = toggle.querySelector('.wk-news-card__toggle-label');
  if (label) label.textContent = expanded ? 'Show less' : 'Show more';
});
