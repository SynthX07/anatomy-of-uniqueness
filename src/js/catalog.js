/**
 * Каталог: двойная фильтрация (стиль + тип протеза), живые счётчики,
 * рендер сетки карточек.
 */
import { el, pad2, styleLine, TYPE_TAG, asset } from './dom.js';

const STYLES = [
  { key: 'minimalism', label: 'Минимализм' },
  { key: 'neoclassic', label: 'Нео-классика' },
  { key: 'street', label: 'Стритстайл' },
  { key: 'cyberpunk', label: 'Киберпанк' },
];

const TYPES = [
  { key: 'arm', label: 'Рука' },
  { key: 'leg', label: 'Нога' },
];

export function createCatalog({ looks, gridEl, filtersEl, statusEl, counterEl }) {
  const state = { style: 'all', type: 'all' };

  const matches = (look, { style = state.style, type = state.type } = {}) =>
    (style === 'all' || look.styleCategory === style) &&
    (type === 'all' || look.prosthesisType === type);

  const pill = (label, count, active, onClick) => {
    const btn = el('button', {
      class: 'pill',
      type: 'button',
      'aria-pressed': active ? 'true' : 'false',
    }, [
      el('span', { text: label }),
      el('span', { class: 'pill__count', text: String(count) }),
    ]);
    btn.addEventListener('click', onClick);
    return btn;
  };

  function renderFilters() {
    filtersEl.replaceChildren();

    const styleRow = el('div', { class: 'filter-group__row' });
    const styleGroup = el('div', { class: 'filter-group' }, [
      el('span', { class: 'filter-group__label', text: 'Стиль' }),
      styleRow,
    ]);
    styleRow.append(
      pill('Все', looks.filter((l) => matches(l, { style: 'all' })).length, state.style === 'all', () => {
        state.style = 'all';
        update({ animate: true });
      }),
    );
    for (const s of STYLES) {
      styleRow.append(
        pill(s.label, looks.filter((l) => matches(l, { style: s.key })).length, state.style === s.key, () => {
          state.style = s.key;
          update({ animate: true });
        }),
      );
    }

    const typeRow = el('div', { class: 'filter-group__row' });
    const typeGroup = el('div', { class: 'filter-group' }, [
      el('span', { class: 'filter-group__label', text: 'Протез' }),
      typeRow,
    ]);
    typeRow.append(
      pill('Все', looks.filter((l) => matches(l, { type: 'all' })).length, state.type === 'all', () => {
        state.type = 'all';
        update({ animate: true });
      }),
    );
    for (const t of TYPES) {
      typeRow.append(
        pill(t.label, looks.filter((l) => matches(l, { type: t.key })).length, state.type === t.key, () => {
          state.type = t.key;
          update({ animate: true });
        }),
      );
    }

    filtersEl.append(styleGroup, typeGroup);
  }

  function card(look) {
    const link = el('a', {
      class: 'card__link',
      href: `#${look.id}`,
      'aria-label': `Открыть образ ${pad2(look.index)}: ${look.title}`,
    }, [
      el('div', { class: 'card__media' }, [
        el('img', {
          src: asset(look.image),
          width: look.width,
          height: look.height,
          alt: look.alt,
          loading: 'lazy',
          decoding: 'async',
        }),
        el('span', { class: 'card__plus', 'aria-hidden': 'true', text: '+' }),
      ]),
      el('div', { class: 'card__meta' }, [
        el('span', { class: 'idx', text: `${pad2(look.index)} / ${looks.length}` }),
        el('span', { text: TYPE_TAG[look.prosthesisType] }),
      ]),
      el('h3', { class: 'card__title', text: `«${look.title}»` }),
      el('p', { class: 'card__style', text: styleLine(look) }),
      el('p', { class: 'card__text', text: look.annotation }),
    ]);

    return el('article', { class: 'card', dataset: { id: look.id } }, [link]);
  }

  function emptyState() {
    const reset = el('button', { class: 'pill pill--solid', type: 'button', text: 'Сбросить фильтры' });
    reset.addEventListener('click', () => {
      state.style = 'all';
      state.type = 'all';
      update({ animate: true });
    });
    return el('div', { class: 'grid__empty' }, [
      el('p', { class: 'grid__empty-title', text: 'Ничего не найдено' }),
      el('p', {
        class: 'grid__empty-text',
        text: 'В этой комбинации фильтров образов нет. Протезы рук — в минимализме, нео-классике и киберпанке; протезы ног — в минимализме, нео-классике и стритстайле.',
      }),
      reset,
    ]);
  }

  function update({ animate = false } = {}) {
    renderFilters();

    const visible = looks.filter((l) => matches(l));
    if (visible.length === 0) {
      gridEl.replaceChildren(emptyState());
    } else {
      gridEl.replaceChildren(...visible.map(card));
      if (animate) {
        gridEl.querySelectorAll('.card').forEach((node, i) => {
          node.style.setProperty('--i', String(Math.min(i, 5)));
          node.classList.add('card-enter');
        });
      }
    }

    counterEl.textContent = String(visible.length);

    const parts = [`Показано ${visible.length} из ${looks.length}`];
    if (state.style !== 'all') {
      parts.push(STYLES.find((s) => s.key === state.style).label);
    }
    if (state.type !== 'all') {
      parts.push(TYPES.find((t) => t.key === state.type).label);
    }
    statusEl.textContent = parts.join(' · ');
  }

  update();

  return { update, state };
}
