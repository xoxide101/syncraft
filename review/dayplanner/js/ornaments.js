// Parametric ornamental borders for custom pages. Each border is an assembly
// of four edge strips and four corner ornaments, drawn with SVG paths from
// simple maths: sine waves, arcs, zigzags, dots, lattices, polar roses and
// stepped lines. Pure functions only, so the tests can run them alone.

export const BORDER_STYLES = [
  { id: 'none', label: 'No border' },
  { id: 'wave', label: 'Wave' },
  { id: 'scallop', label: 'Scallop' },
  { id: 'zigzag', label: 'Zigzag' },
  { id: 'dots', label: 'Dots' },
  { id: 'rosette', label: 'Rosette corners' },
  { id: 'lattice', label: 'Lattice' },
  { id: 'deco', label: 'Art Deco' },
];
export const BORDER_IDS = BORDER_STYLES.map((b) => b.id);
export const ACCENTS = [
  { id: 'ink', label: 'Ink', color: '#8b8171' },
  { id: 'rose', label: 'Rose', color: '#c97488' },
  { id: 'amber', label: 'Amber', color: '#d38f2a' },
  { id: 'green', label: 'Green', color: '#4f9a63' },
  { id: 'blue', label: 'Blue', color: '#5a7bd8' },
  { id: 'violet', label: 'Violet', color: '#8a72df' },
];
export const ACCENT_IDS = ACCENTS.map((a) => a.id);

export function accentColor(id) {
  const a = ACCENTS.find((x) => x.id === id);
  return a ? a.color : ACCENTS[0].color;
}

function fmt(n) {
  return Math.round(n * 10) / 10;
}

function strokeAttr(color) {
  return `fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`;
}

// One edge strip. Horizontal strips use a 240 x 24 box; vertical strips swap
// the axes and use a 24 x 240 box so the pattern keeps its shape.
export function edgeSvg(kind, color = ACCENTS[0].color, vertical = false) {
  const P = (x, y) => (vertical ? `${fmt(y)} ${fmt(x)}` : `${fmt(x)} ${fmt(y)}`);
  const vb = vertical ? '0 0 24 240' : '0 0 240 24';
  const stroke = strokeAttr(color);
  let body = '';
  if (kind === 'wave') {
    let d = `M ${P(0, 12)}`;
    for (let x = 4; x <= 240; x += 4) d += ` L ${P(x, 12 + 6 * Math.sin((x / 48) * Math.PI * 2))}`;
    body = `<path d="${d}" ${stroke} />`;
  } else if (kind === 'scallop') {
    let d = '';
    for (let x = 0; x < 240; x += 24) d += `M ${P(x, 19)} Q ${P(x + 12, 1)} ${P(x + 24, 19)} `;
    body = `<path d="${d}" ${stroke} />`;
  } else if (kind === 'zigzag') {
    let d = `M ${P(0, 18)}`;
    for (let x = 12; x <= 240; x += 12) d += ` L ${P(x, x % 24 === 0 ? 18 : 6)}`;
    body = `<path d="${d}" ${stroke} />`;
  } else if (kind === 'dots') {
    for (let x = 12; x < 240; x += 24) {
      body += `<circle cx="${vertical ? 12 : x}" cy="${vertical ? x : 12}" r="2.4" fill="${color}" />`;
    }
  } else if (kind === 'rosette') {
    let d = `M ${P(0, 12)} L ${P(240, 12)}`;
    for (let x = 30; x < 240; x += 60) d += ` M ${P(x, 6)} L ${P(x + 6, 12)} L ${P(x, 18)} L ${P(x - 6, 12)} Z`;
    body = `<path d="${d}" ${stroke} />`;
  } else if (kind === 'lattice') {
    let d = '';
    for (let x = 0; x < 240; x += 24) {
      d += `M ${P(x, 6)} L ${P(x + 12, 12)} L ${P(x + 24, 6)} `;
      d += `M ${P(x, 18)} L ${P(x + 12, 12)} L ${P(x + 24, 18)} `;
    }
    body = `<path d="${d}" ${stroke} />`;
  } else if (kind === 'deco') {
    let d = `M ${P(0, 8)} L ${P(240, 8)} M ${P(0, 16)} L ${P(240, 16)}`;
    for (let x = 18; x < 240; x += 36) d += ` M ${P(x - 5, 12)} L ${P(x, 7)} L ${P(x + 5, 12)} L ${P(x, 17)} Z`;
    body = `<path d="${d}" ${stroke} />`;
  }
  return `<svg viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${body}</svg>`;
}

// One corner ornament in a 64 x 64 box, drawn for the top-left corner. The
// other corners reuse it with a CSS rotation.
export function cornerSvg(kind, color = ACCENTS[0].color) {
  const stroke = strokeAttr(color);
  let body = '';
  if (kind === 'wave') {
    body = `<path d="M 8 40 Q 8 8 40 8" ${stroke} /><circle cx="12" cy="12" r="3" fill="${color}" />`;
  } else if (kind === 'scallop') {
    body = `<path d="M 8 48 Q 8 8 48 8" ${stroke} /><path d="M 8 32 Q 8 8 32 8" ${stroke} />`;
  } else if (kind === 'zigzag') {
    body = `<path d="M 8 40 L 20 28 L 8 16 L 16 8 L 28 20 L 40 8" ${stroke} />`;
  } else if (kind === 'dots') {
    body = `<circle cx="14" cy="14" r="4" fill="${color}" /><circle cx="30" cy="14" r="2.4" fill="${color}" /><circle cx="14" cy="30" r="2.4" fill="${color}" />`;
  } else if (kind === 'rosette') {
    // Polar rose r = 20 * |cos(3 theta)| gives six petals.
    let d = '';
    for (let i = 0; i <= 180; i++) {
      const th = (i / 180) * Math.PI * 2;
      const r = 20 * Math.abs(Math.cos(3 * th));
      d += `${i ? 'L' : 'M'} ${fmt(32 + r * Math.cos(th))} ${fmt(32 + r * Math.sin(th))} `;
    }
    body = `<path d="${d}Z" ${stroke} /><circle cx="32" cy="32" r="3" fill="${color}" />`;
  } else if (kind === 'lattice') {
    body = `<path d="M 8 32 L 32 8 L 56 32 L 32 56 Z M 20 32 L 32 20 L 44 32 L 32 44 Z" ${stroke} />`;
  } else if (kind === 'deco') {
    body = `<path d="M 8 48 L 8 20 L 20 20 L 20 8 L 48 8 M 16 48 L 16 28 L 28 28 L 28 16 L 48 16" ${stroke} />`;
  }
  return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function borderHtml(borderId, accentId) {
  const kind = BORDER_IDS.includes(borderId) ? borderId : 'none';
  if (kind === 'none') return '';
  const color = accentColor(accentId);
  const h = edgeSvg(kind, color, false);
  const v = edgeSvg(kind, color, true);
  const c = cornerSvg(kind, color);
  return `<div class="pp-frame" aria-hidden="true">
      <span class="pp-frame-edge pp-frame-top">${h}</span>
      <span class="pp-frame-edge pp-frame-bottom">${h}</span>
      <span class="pp-frame-edge pp-frame-left">${v}</span>
      <span class="pp-frame-edge pp-frame-right">${v}</span>
      <span class="pp-frame-corner pp-frame-tl">${c}</span>
      <span class="pp-frame-corner pp-frame-tr">${c}</span>
      <span class="pp-frame-corner pp-frame-br">${c}</span>
      <span class="pp-frame-corner pp-frame-bl">${c}</span>
    </div>`;
}
