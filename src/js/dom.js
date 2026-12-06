/** Мелкие помощники: создание элементов, форматирование. */

export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of [].concat(children)) {
    if (child) node.append(child);
  }
  return node;
}

/** Путь к файлу из public/ с учётом base (подпуть GitHub Pages). */
export const asset = (path) => `${import.meta.env.BASE_URL}${path}`;

export const pad2 = (n) => String(n).padStart(2, '0');

export const TYPE_TAG = { arm: '[РУКА]', leg: '[НОГА]' };
export const TYPE_LABEL = { arm: 'Рука', leg: 'Нога' };

/** «Минимализм / Авангард — учёба, галерея, креативный офис» */
export function styleLine(look) {
  return look.situation ? `${look.styleLabel} — ${look.situation}` : look.styleLabel;
}
