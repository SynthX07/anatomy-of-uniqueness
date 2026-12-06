/**
 * Полноэкранный split-screen просмотр образа.
 * Синхронизация с URL hash (#look-01), клавиатура, focus-trap, inert для фона.
 * Editorial motion: fade/подъём панелей, направленная смена кадра, лупа, свотчи.
 */
import { el, pad2, styleLine, TYPE_TAG, asset } from './dom.js';

export function createModal({ looks, root }) {
  let index = -1;
  let lastFocused = null;
  let hideTimer = null;
  let slideTimer = null;
  let copyTimer = null;
  let copyLocked = false;
  let zoomed = false;
  const background = [...document.body.children].filter((node) => node !== root);

  const img = el('img', { alt: '', decoding: 'async' });
  // стартовое изображение, чтобы не было пустого src до первого открытия
  if (looks.length) {
    img.src = asset(looks[0].image);
    img.width = looks[0].width;
    img.height = looks[0].height;
    img.alt = looks[0].alt;
  }

  const zoomHint = el('span', { class: 'modal__zoom-hint', text: 'УВЕЛИЧИТЬ' });
  const zoomFrame = el('div', { class: 'modal__zoom' }, [img, zoomHint]);
  const figure = el('div', { class: 'modal__figure' }, [zoomFrame]);

  const paletteLabel = el('span', { class: 'modal__palette-label', text: 'Цветовое эхо' });
  const paletteReadout = el('span', { class: 'palette-readout', 'aria-live': 'polite' });
  const paletteLeft = el('div', { class: 'modal__palette-left' }, [paletteLabel, paletteReadout]);
  const swatchRow = el('div', { class: 'modal__palette-swatches' });
  const palette = el('div', { class: 'modal__palette' }, [paletteLeft, swatchRow]);

  const prevBtn = el('button', { class: 'nav-btn', type: 'button', dataset: { nav: 'prev' }, text: '← Пред' });
  const nextBtn = el('button', { class: 'nav-btn', type: 'button', dataset: { nav: 'next' }, text: 'След →' });
  const counter = el('span', { class: 'modal__counter' });

  const closeBtn = el('button', {
    class: 'modal__close',
    type: 'button',
    'aria-label': 'Закрыть просмотр образа',
  }, [el('span', { text: 'Закрыть' }), el('span', { 'aria-hidden': 'true', text: '✕' })]);

  const titleEl = el('h2', { class: 'modal__title', id: 'modal-title' });
  const indexEl = el('p', { class: 'modal__index' });
  const styleEl = el('p', { class: 'modal__style' });
  const annotationEl = el('p', { class: 'modal__annotation' });
  const blocksEl = el('dl', { class: 'modal__blocks' });

  const rightContent = el('div', { class: 'modal__content' }, [
    indexEl,
    titleEl,
    styleEl,
    annotationEl,
    blocksEl,
  ]);
  const right = el('div', { class: 'modal__right', tabindex: '-1' }, [rightContent]);

  const railThumb = el('div', { class: 'modal__rail-thumb' });
  const rail = el('div', { class: 'modal__rail', 'aria-hidden': 'true' }, [railThumb]);

  function updateRail() {
    const max = right.scrollHeight - right.clientHeight;
    if (max < 24) {
      rail.classList.remove('is-active');
      return;
    }
    rail.classList.add('is-active');
    const viewport = right.clientHeight;
    const thumb = Math.max(48, Math.round((viewport / right.scrollHeight) * viewport));
    const travel = viewport - thumb;
    const progress = Math.min(1, Math.max(0, right.scrollTop / max));
    railThumb.style.height = `${thumb}px`;
    railThumb.style.transform = `translateY(${Math.round(progress * travel)}px)`;
  }

  right.addEventListener('scroll', updateRail, { passive: true });
  window.addEventListener('resize', () => {
    if (isOpen()) updateRail();
  });

  const modal = el('div', {
    class: 'modal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'modal-title',
    hidden: true,
  }, [
    closeBtn,
    el('div', { class: 'modal__left' }, [
      figure,
      palette,
      el('div', { class: 'modal__nav' }, [prevBtn, counter, nextBtn]),
    ]),
    right,
    rail,
  ]);

  root.append(modal);

  const isOpen = () => index >= 0;
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canZoom = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ── Лупа деталей протеза (только мышь) ─────────────────────────── */
  function resetZoom() {
    zoomed = false;
    zoomFrame.classList.remove('is-zoomed');
    img.style.transformOrigin = 'center';
    zoomHint.textContent = 'УВЕЛИЧИТЬ';
  }

  zoomFrame.addEventListener('click', () => {
    if (!canZoom()) return;
    zoomed = !zoomed;
    zoomFrame.classList.toggle('is-zoomed', zoomed);
    zoomHint.textContent = zoomed ? '1.8× · СБРОС' : 'УВЕЛИЧИТЬ';
    if (!zoomed) img.style.transformOrigin = 'center';
  });

  zoomFrame.addEventListener('mousemove', (event) => {
    if (!zoomed) return;
    const rect = zoomFrame.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100));
    img.style.transformOrigin = `${x}% ${y}%`;
  });

  /* ── Индикатор и копирование цвета ──────────────────────── */
  function showHex(hex) {
    if (!copyLocked) paletteReadout.textContent = `· ${hex.toUpperCase()}`;
  }
  function clearHex() {
    if (!copyLocked) paletteReadout.textContent = '';
  }

  async function copyHex(hex) {
    let copied = false;
    try {
      await navigator.clipboard.writeText(hex);
      copied = true;
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = hex;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.append(helper);
        helper.select();
        copied = document.execCommand('copy');
        helper.remove();
      } catch {
        copied = false;
      }
    }
    copyLocked = true;
    paletteReadout.textContent = copied ? `· СКОПИРОВАНО ${hex.toUpperCase()}` : `· ${hex.toUpperCase()}`;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyLocked = false;
      paletteReadout.textContent = '';
    }, 1400);
  }

  palette.addEventListener('mouseleave', clearHex);

  /* ── Заполнение ─────────────────────────────────────────── */
  function fill(look) {
    img.src = asset(look.image);
    img.width = look.width;
    img.height = look.height;
    img.alt = look.alt;

    const swatches = look.palette.map((hex) => {
      const btn = el('button', {
        class: 'swatch',
        type: 'button',
        style: `background:${hex}`,
        'data-hex': hex,
        'aria-label': `Скопировать цвет ${hex}`,
      });
      btn.addEventListener('mouseenter', () => showHex(hex));
      btn.addEventListener('focus', () => showHex(hex));
      btn.addEventListener('mouseleave', clearHex);
      btn.addEventListener('blur', clearHex);
      btn.addEventListener('click', () => copyHex(hex));
      return btn;
    });
    swatchRow.replaceChildren(...swatches);

    clearTimeout(copyTimer);
    copyLocked = false;
    paletteReadout.textContent = '';

    indexEl.textContent = `LOOK ${pad2(look.index)} / ${pad2(looks.length)} · ${TYPE_TAG[look.prosthesisType]}`;
    titleEl.textContent = `«${look.title}»`;
    styleEl.textContent = styleLine(look);
    annotationEl.textContent = look.annotation;
    counter.textContent = `${pad2(look.index)} / ${pad2(looks.length)}`;

    blocksEl.replaceChildren(
      ...look.blocks.map((block) =>
        el('div', { class: 'block' }, [
          el('dt', { text: block.label }),
          el('dd', { text: block.text }),
        ]),
      ),
    );

    prevBtn.disabled = look.index === 1;
    nextBtn.disabled = look.index === looks.length;

    // прогрев соседних иллюстраций
    for (const delta of [-1, 1]) {
      const neighbour = looks[look.index - 1 + delta];
      if (neighbour) new Image().src = asset(neighbour.image);
    }
  }

  function animateSlide(delta) {
    if (reduceMotion()) return;
    rightContent.classList.remove('is-slide-next', 'is-slide-prev');
    void rightContent.offsetWidth;
    rightContent.classList.add(delta > 0 ? 'is-slide-next' : 'is-slide-prev');
    clearTimeout(slideTimer);
    slideTimer = setTimeout(() => {
      rightContent.classList.remove('is-slide-next', 'is-slide-prev');
    }, 300);
  }

  function open(nextIndex, { focus = true } = {}) {
    const look = looks[nextIndex];
    if (!look) return;
    clearTimeout(hideTimer);
    if (!isOpen()) {
      lastFocused = document.activeElement;
      document.body.classList.add('modal-open');
      background.forEach((node) => node.setAttribute('inert', ''));
    }
    index = nextIndex;
    resetZoom();
    fill(look);
    modal.hidden = false;
    right.scrollTop = 0;
    updateRail();
    requestAnimationFrame(() => {
      if (isOpen()) modal.classList.add('is-open');
    });
    if (focus) closeBtn.focus({ preventScroll: true });
  }

  function close({ restoreHash = true } = {}) {
    if (!isOpen()) return;
    index = -1;
    resetZoom();
    modal.classList.remove('is-open');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!isOpen()) modal.hidden = true;
    }, reduceMotion() ? 0 : 270);
    document.body.classList.remove('modal-open');
    background.forEach((node) => node.removeAttribute('inert'));
    if (restoreHash && location.hash) {
      history.replaceState(null, '', location.pathname + location.search);
    }
    if (lastFocused && document.contains(lastFocused)) {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
  }

  function go(delta) {
    const next = index + delta;
    if (next < 0 || next >= looks.length) return;
    open(next);
    animateSlide(delta);
    history.pushState(null, '', `#${looks[next].id}`);
  }

  function syncFromHash() {
    let id;
    try {
      id = decodeURIComponent(location.hash.replace('#', ''));
    } catch {
      close({ restoreHash: false });
      return;
    }
    const found = looks.findIndex((look) => look.id === id);
    if (found >= 0) open(found);
    else close({ restoreHash: false });
  }

  closeBtn.addEventListener('click', () => close());
  prevBtn.addEventListener('click', () => go(-1));
  nextBtn.addEventListener('click', () => go(1));
  modal.addEventListener('click', (event) => {
    if (event.target === modal || event.target.classList.contains('modal__left')) close();
  });

  window.addEventListener('hashchange', syncFromHash);
  window.addEventListener('popstate', syncFromHash);

  window.addEventListener('keydown', (event) => {
    if (!isOpen()) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(-1);
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(1);
      return;
    }
    if (event.key === 'Tab') {
      const focusable = [...modal.querySelectorAll('button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  return { open, close, syncFromHash, isOpen };
}
