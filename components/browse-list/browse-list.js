/*
 * Browse list – favourite star toggle.
 * Flips aria-pressed on .wk-browse-row__favourite; the CSS shows the matching star and tooltip.
 * Listen for the "wk-favourite-change" event to save the choice:
 *   list.addEventListener('wk-favourite-change', e => save(e.detail.row, e.detail.selected));
 */
document.addEventListener('click', (event) => {
  const button = event.target.closest('.wk-browse-row__favourite');
  if (!button || button.disabled) return;
  const selected = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(selected));
  button.dispatchEvent(new CustomEvent('wk-favourite-change', {
    bubbles: true,
    detail: { selected, row: button.closest('.wk-browse-row') }
  }));
});
