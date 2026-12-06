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
  const key = node.dataset.about;
  const value = guide.about?.[key];

  if (key === 'team' && Array.isArray(value)) {
    node.replaceChildren(
      el('ul', { class: 'about__team-list' }, value.map((item) =>
        el('li', {}, [
          el('span', { class: 'about__team-role', text: item.role }),
          ` — ${item.member}`,
        ]),
      )),
    );
  } else if (typeof value === 'string' && value.trim()) {
    node.textContent = value;
  } else {
    node.remove();
  }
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

/* ── Индикатор прогресса чтения ──────────────────────────────── */
const progressBar = document.querySelector('.scroll-progress');
if (progressBar) {
  let ticking = false;
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressBar.style.transform = `scaleX(${value})`;
    ticking = false;
  };
  const scheduleProgress = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateProgress);
  };
  window.addEventListener('scroll', scheduleProgress, { passive: true });
  window.addEventListener('resize', scheduleProgress);
  updateProgress();
}

/* ── Editorial motion: раскрытие при скролле ─────────────────── */
function initEditorialMotion() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  document.documentElement.classList.add('motion-ready');

  const viewportHeight = window.innerHeight;
  const isMobile = window.matchMedia('(max-width: 640px)').matches;
  const targets = [...document.querySelectorAll('.card, .principles__item, .section-rule')];

  const markVisible = (node) => {
    node.classList.remove('reveal-pending');
    node.classList.add('is-visible');
    if (node.classList.contains('section-rule')) node.classList.add('is-drawn');
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        markVisible(entry.target);
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.05, rootMargin: '0px 0px -30px 0px' },
  );

  targets.forEach((node, i) => {
    const rect = node.getBoundingClientRect();
    if (rect.top < viewportHeight && rect.bottom > 0) {
      markVisible(node);
      return;
    }
    if (node.classList.contains('section-rule')) {
      observer.observe(node);
      return;
    }
    node.classList.add('reveal-pending');
    if (node.classList.contains('card') && !isMobile) {
      node.style.transitionDelay = `${(i % 3) * 70}ms`;
    }
    observer.observe(node);
  });
}
initEditorialMotion();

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
