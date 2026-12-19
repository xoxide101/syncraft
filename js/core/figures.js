// Syncraft figures: equations and diagrams inside a note, a card or a document
// line. The source stays in a data attribute; the drawing is an SVG figure made
// on demand, so a saved note holds only a little text and draws again on load.
// The idea comes from NoteCraft. Pure helpers plus a small DOM pass.

import { texFigure, TEX_MAX } from './math.js?v=1';
import { mermaidFigure, DIAGRAM_MAX } from './diagram.js?v=1';

function esc(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function attr(text) {
  // Escape first, then keep each newline in the attribute as &#10;.
  return esc(String(text == null ? '' : text).replace(/\r\n?/g, '\n')).replace(/\n/g, '&#10;');
}

// The markup kept in a rich note. It survives the sanitiser: the SVG inside is
// drawn again each time the note opens.
export function mathFigureHtml(tex, opts = {}) {
  const source = String(tex == null ? '' : tex).replace(/\r\n?/g, '\n').trim().slice(0, TEX_MAX);
  const display = opts.display !== false;
  return `<span class="craft-figure craft-math" data-tex="${attr(source)}" data-display="${display ? '1' : '0'}">${esc(source)}</span>`;
}

export function diagramFigureHtml(source) {
  const text = String(source == null ? '' : source).replace(/\r\n?/g, '\n').trim().slice(0, DIAGRAM_MAX);
  return `<span class="craft-figure craft-diagram" data-mermaid="${attr(text)}">${esc(text)}</span>`;
}

export function figureHtml(mode, source, opts = {}) {
  return mode === 'diagram' || mode === 'mermaid' ? diagramFigureHtml(source) : mathFigureHtml(source, opts);
}

// Draws one element from its stored source.
export function drawFigure(el, mode, source, display) {
  if (!el || typeof document === 'undefined') return { ok: false, error: 'No page to draw on.' };
  const res = mode === 'diagram' ? mermaidFigure(source) : texFigure(source, { display });
  el.dataset.figureRendered = '1';
  el.dataset.figureOk = res.ok ? '1' : '0';
  el.classList.add('craft-figure', mode === 'diagram' ? 'craft-diagram' : 'craft-math');
  if (mode !== 'diagram') el.dataset.display = display ? '1' : '0';
  el.setAttribute('contenteditable', 'false');
  if (res.ok) {
    el.classList.remove('craft-figure-error');
    el.classList.add('craft-figure-ok');
    el.innerHTML = res.svg;
    el.setAttribute('title', (mode === 'diagram' ? 'Diagram: ' : 'Equation: ') + String(source || '').slice(0, 180));
  } else {
    el.classList.remove('craft-figure-ok');
    el.classList.add('craft-figure-error');
    el.innerHTML = `<span class="figure-error">${esc(res.error || 'The figure could not be drawn.')}</span><code class="figure-src">${esc(source)}</code>`;
    el.setAttribute('title', res.error || 'The figure could not be drawn.');
  }
  return res;
}

// Finds every equation and diagram under `root` and draws it. Safe to call
// again: an element that already shows its figure is skipped.
export function enhanceFigures(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return 0;
  let count = 0;
  const seen = new Set();
  const pick = (el, mode, source, display) => {
    if (!el || seen.has(el)) return;
    seen.add(el);
    if (el.dataset.figureRendered === '1') return;
    drawFigure(el, mode, source, display);
    count += 1;
  };
  // Stored wrappers in rich notes: <span class="craft-math" data-tex="...">
  for (const el of root.querySelectorAll('[data-tex]')) {
    pick(el, 'math', el.dataset.tex || el.textContent || '', el.dataset.display !== '0');
  }
  // Stored wrappers for diagrams: data-mermaid, or a Mermaid code block.
  for (const el of root.querySelectorAll('[data-mermaid]')) {
    pick(el, 'diagram', el.dataset.mermaid || el.textContent || '', true);
  }
  for (const el of root.querySelectorAll('pre.mermaid, code.language-mermaid, code.mermaid')) {
    const source = el.textContent || '';
    if (!el.dataset.mermaid) el.dataset.mermaid = source;
    const block = el.closest('pre.mermaid') || el;
    pick(block, 'diagram', source, true);
  }
  return count;
}
