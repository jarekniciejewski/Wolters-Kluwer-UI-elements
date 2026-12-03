/*
 * Basic text elements – small behaviours.
 * - Tab navigation: click or Left/Right/Home/End moves aria-selected; fires "wk-tab-change".
 * - Document meta data: "Show more" / "Show less" toggles .is-expanded.
 * - Highlighted resources: each header toggles its panel (aria-expanded + hidden).
 */
document.addEventListener('click', (event) => {
  const tab = event.target.closest('.wk-doc-tab[role="tab"]');
  if (tab) { selectTab(tab); return; }

  const meta = event.target.closest('.wk-meta__toggle');
  if (meta) {
    const box = meta.closest('.wk-meta');
    const expanded = box.classList.toggle('is-expanded');
    meta.setAttribute('aria-expanded', String(expanded));
    meta.textContent = expanded ? 'Show less' : 'Show more';
    return;
  }

  const res = event.target.closest('.wk-resource__toggle');
  if (res) {
    const panel = document.getElementById(res.getAttribute('aria-controls'));
    const open = res.getAttribute('aria-expanded') !== 'true';
    res.setAttribute('aria-expanded', String(open));
    if (panel) panel.hidden = !open;
  }
});

document.addEventListener('keydown', (event) => {
  const tab = event.target.closest('.wk-doc-tab[role="tab"]');
  if (!tab) return;
  const tabs = [...tab.closest('[role="tablist"]').querySelectorAll('.wk-doc-tab[role="tab"]')];
  const i = tabs.indexOf(tab);
  const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  const target = tabs[(next + tabs.length) % tabs.length];
  selectTab(target);
  target.focus();
});

function selectTab(tab) {
  const list = tab.closest('[role="tablist"]');
  list.querySelectorAll('.wk-doc-tab[role="tab"]').forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  list.dispatchEvent(new CustomEvent('wk-tab-change', { bubbles: true, detail: { tab } }));
}
