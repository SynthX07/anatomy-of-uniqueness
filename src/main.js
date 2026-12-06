import './styles.css';

import looks from './data/looks.json';
import guide from './data/guide.json';

import { el, pad2 } from './js/dom.js';
import { createCatalog } from './js/catalog.js';
import { createModal } from './js/modal.js';

/* ── Тексты из guide.json ────────────────────────────────────── */
for (const node of document.querySelectorAll('[data-text]')) {
  const value = guide[node.dataset.text];
  if (typeof value === 'string' && value.trim()) node.textContent = value;
  else node.remove();
}

for (const node of document.querySelectorAll('[data-about]')) {
  const value = guide.about?.[node.dataset.about];
  if (typeof value === 'string' && value.trim()) node.textContent = value;
  else node.remove();
}

/* ── 5 приёмов ───────────────────────────────────────────────── */
const principlesList = document.getElementById('principles-list');
if (principlesList) {
  principlesList.replaceChildren(
    ...guide.principles.map((item, i) =>
      el('li', { class: 'principles__item' }, [
        el('span', { class: 'principles__num', text: pad2(i + 1) }),
        el('h3', { class: 'principles__name', text: item.label }),
        el('p', { class: 'principles__text', text: item.text }),
      ]),
    ),
  );
}

/* ── Каталог + модалка ───────────────────────────────────────── */
const modal = createModal({ looks, root: document.getElementById('modal-root') });

createCatalog({
  looks,
  gridEl: document.getElementById('grid'),
  filtersEl: document.getElementById('filters'),
  statusEl: document.getElementById('catalog-status'),
  counterEl: document.getElementById('visible-count'),
});

/* Возврат к фильтрам — только на мобильном, после двух экранов прокрутки */
const toFilters = document.querySelector('.to-filters');
if (toFilters) {
  const filters = document.getElementById('filters');
  const updateToFilters = () => {
    const isMobile = window.matchMedia('(max-width: 640px)').matches;
    toFilters.hidden = !(isMobile && window.scrollY >= window.innerHeight * 2);
  };
  window.addEventListener('scroll', updateToFilters, { passive: true });
  window.addEventListener('resize', updateToFilters);
  toFilters.addEventListener('click', () => {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    filters.scrollIntoView({ behavior, block: 'start' });
  });
  updateToFilters();
}

/* Открытие по прямой ссылке #look-03 */
if (location.hash) modal.syncFromHash();
