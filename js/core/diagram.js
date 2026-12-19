// Syncraft diagrams: Mermaid source drawn as an SVG figure, in the style of
// NoteCraft (MIT OR Apache-2.0). Pure functions; no DOM, so tests can call it.
//
// Supported: flowcharts (flowchart/graph TD, TB, BT, LR, RL), sequence
// diagrams, pie charts, xychart-beta bar/line charts, mind maps, state
// diagrams, class diagrams, entity relationship diagrams, Gantt charts and
// quadrant charts. Other diagram types say so and keep their text. It never
// throws.

export const DIAGRAM_MAX = 6000;
export const DIAGRAM_LINES_MAX = 140;

export const DIAGRAM_EXAMPLES = [
  {
    name: 'Flowchart',
    source: 'flowchart LR\n  A[Idea] --> B[Plan]\n  B --> C[Build]\n  C --> D{Test}\n  D -->|yes| E[Ship]\n  D -->|no| B',
  },
  {
    name: 'Sequence',
    source: 'sequenceDiagram\n  participant A as You\n  participant B as App\n  A->>B: Open note\n  B-->>A: Show page',
  },
  {
    name: 'Pie chart',
    source: 'pie title Notes by kind\n  "Ideas" : 12\n  "Plans" : 8\n  "Tasks" : 5',
  },
  {
    name: 'Bar chart',
    source: 'xychart-beta\n  title "Pages per month"\n  x-axis [Jan, Feb, Mar, Apr]\n  y-axis "Pages" 0 --> 10\n  bar [4, 7, 5, 9]',
  },
  {
    name: 'Line chart',
    source: 'xychart-beta\n  title "Growth"\n  x-axis [1, 2, 3, 4, 5]\n  y-axis 0 --> 20\n  line [2, 6, 9, 14, 18]',
  },
  {
    name: 'Mind map',
    source: 'mindmap\n  root((A notebook))\n    Pages\n      Words\n      Equations\n    Shapes\n    Files',
  },
  {
    name: 'State diagram',
    source: 'stateDiagram-v2\n  [*] --> Ready\n  Ready --> Editing: type\n  Editing --> Saved: pause\n  Saved --> Editing: type again\n  Saved --> [*]',
  },
  {
    name: 'Quadrant chart',
    source: 'quadrantChart\n  title Ideas to try\n  x-axis Low effort --> High effort\n  y-axis Low value --> High value\n  quadrant-1 Do next\n  quadrant-2 Plan\n  quadrant-3 Skip\n  quadrant-4 Maybe\n  Page links: [0.75, 0.82]\n  Ink tools: [0.58, 0.72]\n  Themes: [0.25, 0.3]',
  },
  {
    name: 'Gantt chart',
    source: 'gantt\n  title A small notebook project\n  dateFormat YYYY-MM-DD\n  section Make\n  Sketch :done, a1, 2026-10-01, 2d\n  Write :active, a2, after a1, 3d\n  section Review\n  Share :a3, after a2, 1d',
  },
  {
    name: 'Class diagram',
    source: 'classDiagram\n  class Animal {\n    +String name\n    +eat()\n  }\n  Animal <|-- Duck\n  Duck : +swim()',
  },
  {
    name: 'ER diagram',
    source: 'erDiagram\n  CUSTOMER ||--o{ ORDER : places\n  CUSTOMER {\n    string name\n    string email\n  }\n  ORDER {\n    int id\n    date created\n  }',
  },
];

// The Tableau ten, as NoteCraft uses for its pie slices.
export const SERIES = ['#4E79A7', '#F28E2B', '#E15759', '#76B7B2', '#59A14F', '#EDC948', '#B07AA1', '#FF9DA6', '#9D755D', '#BAB0AC'];

function xml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmt(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return String(v === 0 ? 0 : v);
}

function hashText(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

function textWidth(text, size) {
  return String(text).length * size * 0.58;
}

function cleanLabel(text) {
  return String(text == null ? '' : text)
    .trim()
    .replace(/^"(.*)"$/s, '$1')
    .replace(/^'(.*)'$/s, '$1')
    .replace(/<br\s*\/?>/gi, '\n');
}

function labelLines(label) {
  return String(label || '').split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 4);
}

function svgDoc(width, height, body, source, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(width)} ${fmt(height)}" width="${fmt(width)}" height="${fmt(height)}" role="img" aria-label="${xml(title || source.slice(0, 120))}" focusable="false"><title>${xml(source.slice(0, 400))}</title>${body}</svg>`;
}

/* ------------------------------------------------------------ flowchart */

const FLOW_SHAPES = [
  ['(((', ')))', 'circle'],
  ['((', '))', 'circle'],
  ['([', '])', 'stadium'],
  ['[[', ']]', 'subroutine'],
  ['[(', ')]', 'cylinder'],
  ['{{', '}}', 'hexagon'],
  ['[/', '/]', 'parallelogram'],
  ['[\\', '\\]', 'parallelogram'],
  ['[', ']', 'rect'],
  ['(', ')', 'round'],
  ['{', '}', 'diamond'],
  ['>', ']', 'flag'],
];

function parseFlowNodeRef(text, start) {
  const L = text;
  let i = start;
  while (i < L.length && /\s/.test(L[i])) i += 1;
  const m = /^([A-Za-z0-9_][\w-]*)/.exec(L.slice(i));
  if (!m) return null;
  i += m[0].length;
  const id = m[0];
  let j = i;
  while (j < L.length && /\s/.test(L[j])) j += 1;
  let shape = 'rect';
  let label = null;
  for (const [open, close, kind] of FLOW_SHAPES) {
    if (!L.startsWith(open, j)) continue;
    // `((` must win over `(`, and `([` over `(`: the list is ordered longest first.
    if (open === '(' && L[j + 1] === '(') continue;
    if (open === '[' && (L[j + 1] === '[' || L[j + 1] === '(' || L[j + 1] === '/' || L[j + 1] === '\\')) continue;
    if (open === '{' && L[j + 1] === '{') continue;
    const from = j + open.length;
    const end = L.indexOf(close, from);
    if (end < 0) continue;
    shape = kind;
    label = cleanLabel(L.slice(from, end));
    i = end + close.length;
    return { id, label, shape, next: i };
  }
  return { id, label, shape, next: i };
}

function readFlowEdge(text, start) {
  const L = text;
  let i = start;
  while (i < L.length && /\s/.test(L[i])) i += 1;
  const rest = L.slice(i);
  let m;
  if ((m = /^(-->|---|-\.->|-\.-|==>|===|--x|--o)\s*\|([^|]*)\|/.exec(rest))) {
    const arrow = m[1];
    return { label: m[2].trim(), dashed: arrow.startsWith('-.'), directed: /[>xo]$/.test(arrow), next: i + m[0].length };
  }
  if ((m = /^--\s+([^->][^-]*?)\s+-->\s*/.exec(rest))) {
    return { label: m[1].trim(), dashed: false, directed: true, next: i + m[0].length };
  }
  if ((m = /^-\.\s+(.+?)\s+\.->\s*/.exec(rest))) {
    return { label: m[1].trim(), dashed: true, directed: true, next: i + m[0].length };
  }
  if ((m = /^==\s+(.+?)\s+==>\s*/.exec(rest))) {
    return { label: m[1].trim(), dashed: false, thick: true, directed: true, next: i + m[0].length };
  }
  if ((m = /^(-->>|->>|-->|---|-.->|-\.-|==>|===|--x|--o)\s*/.exec(rest))) {
    const arrow = m[1];
    return { label: '', dashed: arrow.startsWith('-.'), directed: !['---', '-.-', '==='].includes(arrow), next: i + m[0].length };
  }
  return null;
}

function parseFlowchart(lines, direction) {
  const nodes = new Map();
  const order = [];
  const edges = [];
  const touch = (ref) => {
    if (!nodes.has(ref.id)) {
      nodes.set(ref.id, { id: ref.id, label: ref.label != null ? ref.label : ref.id, shape: ref.shape || 'rect' });
      order.push(ref.id);
    } else if (ref.label != null) {
      const node = nodes.get(ref.id);
      node.label = ref.label;
      if (ref.shape) node.shape = ref.shape;
    }
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('%%')) continue;
    if (/^(subgraph|end|classDef|class|style|linkStyle|click|direction|title|accTitle|accDescr)\b/i.test(line)) continue;
    let pos = 0;
    const groups = [];
    let edge = null;
    while (pos < line.length) {
      const ref = parseFlowNodeRef(line, pos);
      if (!ref) break;
      let group = [ref];
      pos = ref.next;
      // A & B --> C
      for (;;) {
        let k = pos;
        while (k < line.length && /\s/.test(line[k])) k += 1;
        if (line[k] !== '&') break;
        const nextRef = parseFlowNodeRef(line, k + 1);
        if (!nextRef) break;
        group.push(nextRef);
        pos = nextRef.next;
      }
      group.forEach(touch);
      if (edge && groups.length) {
        for (const from of groups[groups.length - 1]) {
          for (const to of group) edges.push({ from: from.id, to: to.id, label: edge.label, dashed: edge.dashed, directed: edge.directed, thick: edge.thick });
        }
      }
      groups.push(group);
      const nextEdge = readFlowEdge(line, pos);
      if (!nextEdge) break;
      edge = nextEdge;
      pos = nextEdge.next;
    }
  }
  return { nodes, order, edges, direction };
}

function flowNodeSize(node) {
  const lines = labelLines(node.label);
  const textW = Math.max(20, ...lines.map((line) => textWidth(line, 12)));
  const padX = node.shape === 'diamond' ? 34 : 24;
  const w = Math.max(node.shape === 'circle' ? 46 : 64, textW + padX);
  const h = Math.max(36, lines.length * 16 + 16);
  if (node.shape === 'point') return { w: 18, h: 18, lines: [] };
  if (node.shape === 'diamond') return { w: w + 16, h: h + 14, lines };
  if (node.shape === 'circle') return { w: Math.max(w, h + 10), h: Math.max(h, w - 6), lines };
  return { w, h, lines };
}

function drawFlowchart(fc, source, meta = {}) {
  const { nodes, order, edges, direction } = fc;
  const name = meta.title || 'Flowchart';
  if (!order.length) return { ok: false, svg: '', width: 0, height: 0, source, error: meta.empty || 'The diagram has no nodes.' };
  if (order.length > 90) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The diagram is too large to draw.' };
  // Lay the nodes out from the roots down. A backward edge that closes a
  // loop is drawn, but it does not move the node to a deeper rank.
  const level = new Map(order.map((id) => [id, 0]));
  const outgoing = new Map(order.map((id) => [id, []]));
  const incoming = new Set();
  for (const e of edges) {
    if (e.from === e.to || !outgoing.has(e.from) || !outgoing.has(e.to)) continue;
    outgoing.get(e.from).push(e.to);
    incoming.add(e.to);
  }
  const roots = order.filter((id) => !incoming.has(id));
  const queue = roots.length ? [...roots] : [order[0]];
  const reached = new Set(queue);
  while (queue.length) {
    const id = queue.shift();
    for (const to of outgoing.get(id) || []) {
      if (reached.has(to)) continue;
      reached.add(to);
      level.set(to, (level.get(id) || 0) + 1);
      queue.push(to);
    }
  }
  const byLevel = new Map();
  for (const id of order) {
    const r = level.get(id) || 0;
    if (!byLevel.has(r)) byLevel.set(r, []);
    byLevel.get(r).push(id);
  }
  const ranks = [...byLevel.keys()].sort((a, b) => a - b).map((r) => byLevel.get(r));
  const sizes = new Map(order.map((id) => [id, flowNodeSize(nodes.get(id))]));
  const horizontal = direction === 'LR' || direction === 'RL';
  const reverse = direction === 'RL' || direction === 'BT';
  const gapMain = 54;
  // Size of each rank along the main axis and across it.
  const mainOf = (id) => (horizontal ? sizes.get(id).w : sizes.get(id).h);
  const crossOf = (id) => (horizontal ? sizes.get(id).h : sizes.get(id).w);
  const gapCross = 34;
  const rankMain = ranks.map((list) => Math.max(0, ...list.map(mainOf)));
  const rankCross = ranks.map((list) => list.reduce((s, id) => s + crossOf(id), 0) + gapCross * Math.max(0, list.length - 1));
  const maxCross = Math.max(0, ...rankCross);
  const totalMain = rankMain.reduce((s, v) => s + v, 0) + gapMain * Math.max(0, ranks.length - 1);
  const pos = new Map();
  let mainAt = 0;
  ranks.forEach((list, r) => {
    let crossAt = (maxCross - rankCross[r]) / 2;
    for (const id of list) {
      const size = sizes.get(id);
      const c = crossAt + crossOf(id) / 2;
      const m = mainAt + rankMain[r] / 2;
      pos.set(id, horizontal ? { cx: m, cy: c, ...size } : { cx: c, cy: m, ...size });
      crossAt += crossOf(id) + gapCross;
    }
    mainAt += rankMain[r] + gapMain;
  });
  if (reverse) {
    if (horizontal) for (const p of pos.values()) p.cx = totalMain - p.cx;
    else for (const p of pos.values()) p.cy = totalMain - p.cy;
  }
  const pad = 20;
  const contentW = horizontal ? totalMain : maxCross;
  const contentH = horizontal ? maxCross : totalMain;
  const box = (id) => {
    const p = pos.get(id);
    return { x: p.cx - p.w / 2 + pad, y: p.cy - p.h / 2 + pad, w: p.w, h: p.h, cx: p.cx + pad, cy: p.cy + pad };
  };
  const markerId = 'dg-arr-' + hashText(source);
  const parts = [];
  parts.push(`<defs><marker id="${markerId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor"/></marker></defs>`);

  for (const e of edges) {
    if (!pos.has(e.from) || !pos.has(e.to)) continue;
    const A = box(e.from);
    const B = box(e.to);
    let d;
    let lx;
    let ly;
    let anchor = 'middle';
    if (e.from === e.to) {
      const loop = 30;
      d = `M ${fmt(A.x + A.w)} ${fmt(A.cy - 6)} C ${fmt(A.x + A.w + loop)} ${fmt(A.cy - loop)} ${fmt(A.x + A.w + loop)} ${fmt(A.cy + loop)} ${fmt(A.x + A.w)} ${fmt(A.cy + 8)}`;
      lx = A.x + A.w + loop + 6;
      ly = A.cy - 10;
    } else if (horizontal) {
      const forward = B.cx >= A.cx;
      const sx = forward ? A.x + A.w : A.x;
      const ex = forward ? B.x : B.x + B.w;
      const sy = A.cy;
      const ey = B.cy;
      const span = Math.max(24, Math.abs(ex - sx) * 0.45);
      const dx = forward ? span : -span;
      d = `M ${fmt(sx)} ${fmt(sy)} C ${fmt(sx + dx)} ${fmt(sy)} ${fmt(ex - dx)} ${fmt(ey)} ${fmt(ex)} ${fmt(ey)}`;
      lx = (sx + ex) / 2;
      ly = (sy + ey) / 2 - 6;
    } else {
      const forward = B.cy >= A.cy;
      const sy = forward ? A.y + A.h : A.y;
      const ey = forward ? B.y : B.y + B.h;
      const sx = A.cx;
      const ex = B.cx;
      const span = Math.max(24, Math.abs(ey - sy) * 0.45);
      const dy = forward ? span : -span;
      d = `M ${fmt(sx)} ${fmt(sy)} C ${fmt(sx)} ${fmt(sy + dy)} ${fmt(ex)} ${fmt(ey - dy)} ${fmt(ex)} ${fmt(ey)}`;
      lx = (sx + ex) / 2;
      ly = (sy + ey) / 2 - 6;
    }
    if (e.from !== e.to) {
      const backward = horizontal ? B.cx < A.cx : B.cy < A.cy;
      if (backward && horizontal) ly += 14;
      else if (backward) { lx -= 8; anchor = 'end'; }
    }
    const strokeW = e.thick ? 2.6 : 1.5;
    const dash = e.dashed ? ' stroke-dasharray="5 4"' : '';
    const marker = e.directed ? ` marker-end="url(#${markerId})"` : '';
    parts.push(`<path class="dg-edge" d="${d}" fill="none" stroke="currentColor" stroke-width="${strokeW}"${dash}${marker} opacity="0.82"/>`);
    if (e.label) {
      parts.push(`<text class="dg-edge-label" x="${fmt(lx)}" y="${fmt(ly)}" text-anchor="${anchor}" font-size="10" fill="currentColor">${xml(e.label)}</text>`);
    }
  }

  for (const id of order) {
    const node = nodes.get(id);
    const b = box(id);
    const shape = node.shape;
    const style = 'fill="currentColor" fill-opacity="0.09" stroke="currentColor" stroke-width="1.4"';
    if (shape === 'point') {
      parts.push(`<circle class="dg-node" cx="${fmt(b.cx)}" cy="${fmt(b.cy)}" r="7" fill="currentColor"/>`);
      continue;
    }
    if (shape === 'diamond') {
      parts.push(`<polygon class="dg-node" points="${fmt(b.cx)},${fmt(b.y)} ${fmt(b.x + b.w)},${fmt(b.cy)} ${fmt(b.cx)},${fmt(b.y + b.h)} ${fmt(b.x)},${fmt(b.cy)}" ${style}/>`);
    } else if (shape === 'hexagon') {
      const cut = Math.min(16, b.w * 0.2);
      parts.push(`<polygon class="dg-node" points="${fmt(b.x + cut)},${fmt(b.y)} ${fmt(b.x + b.w - cut)},${fmt(b.y)} ${fmt(b.x + b.w)},${fmt(b.cy)} ${fmt(b.x + b.w - cut)},${fmt(b.y + b.h)} ${fmt(b.x + cut)},${fmt(b.y + b.h)} ${fmt(b.x)},${fmt(b.cy)}" ${style}/>`);
    } else if (shape === 'circle') {
      parts.push(`<ellipse class="dg-node" cx="${fmt(b.cx)}" cy="${fmt(b.cy)}" rx="${fmt(b.w / 2)}" ry="${fmt(b.h / 2)}" ${style}/>`);
    } else if (shape === 'parallelogram') {
      const cut = Math.min(14, b.w * 0.18);
      parts.push(`<polygon class="dg-node" points="${fmt(b.x + cut)},${fmt(b.y)} ${fmt(b.x + b.w)},${fmt(b.y)} ${fmt(b.x + b.w - cut)},${fmt(b.y + b.h)} ${fmt(b.x)},${fmt(b.y + b.h)}" ${style}/>`);
    } else if (shape === 'subroutine') {
      parts.push(`<rect class="dg-node" x="${fmt(b.x)}" y="${fmt(b.y)}" width="${fmt(b.w)}" height="${fmt(b.h)}" rx="3" ${style}/>`);
      parts.push(`<line x1="${fmt(b.x + 8)}" y1="${fmt(b.y)}" x2="${fmt(b.x + 8)}" y2="${fmt(b.y + b.h)}" stroke="currentColor" stroke-width="1.2"/>`);
      parts.push(`<line x1="${fmt(b.x + b.w - 8)}" y1="${fmt(b.y)}" x2="${fmt(b.x + b.w - 8)}" y2="${fmt(b.y + b.h)}" stroke="currentColor" stroke-width="1.2"/>`);
    } else if (shape === 'cylinder') {
      parts.push(`<rect class="dg-node" x="${fmt(b.x)}" y="${fmt(b.y + 6)}" width="${fmt(b.w)}" height="${fmt(b.h - 6)}" rx="4" ${style}/>`);
      parts.push(`<ellipse cx="${fmt(b.cx)}" cy="${fmt(b.y + 7)}" rx="${fmt(b.w / 2)}" ry="6" ${style}/>`);
    } else {
      const rx = shape === 'round' || shape === 'stadium' || shape === 'flag' ? b.h / 2 : 6;
      parts.push(`<rect class="dg-node" x="${fmt(b.x)}" y="${fmt(b.y)}" width="${fmt(b.w)}" height="${fmt(b.h)}" rx="${fmt(rx)}" ${style}/>`);
    }
    const lines = sizes.get(id).lines.length ? sizes.get(id).lines : [node.label || id];
    const lineH = 15;
    const first = b.cy - ((lines.length - 1) * lineH) / 2 + 4;
    lines.forEach((line, i) => {
      parts.push(`<text class="dg-label" x="${fmt(b.cx)}" y="${fmt(first + i * lineH)}" text-anchor="middle" font-size="12" fill="currentColor">${xml(line)}</text>`);
    });
  }
  const width = contentW + pad * 2;
  const height = contentH + pad * 2;
  return { ok: true, svg: svgDoc(width, height, parts.join(''), source, name), width, height, source, error: '', kind: meta.kind || 'flowchart' };
}

/* ------------------------------------------------------------- sequence */

function parseSequence(lines) {
  const actors = new Map();
  const order = [];
  const events = [];
  const touch = (id, name) => {
    if (!actors.has(id)) {
      actors.set(id, name || id);
      order.push(id);
    } else if (name) actors.set(id, name);
  };
  const blocks = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('%%')) continue;
    let m;
    if ((m = /^(?:participant|actor)\s+([A-Za-z0-9_]+)(?:\s+as\s+(.+))?$/i.exec(line))) {
      touch(m[1], m[2] ? cleanLabel(m[2]) : m[1]);
      continue;
    }
    if ((m = /^Note\s+(left of|right of|over)\s+([A-Za-z0-9_]+)(?:\s*,\s*([A-Za-z0-9_]+))?\s*:\s*(.*)$/i.exec(line))) {
      touch(m[2]);
      if (m[3]) touch(m[3]);
      events.push({ t: 'note', side: m[1].toLowerCase(), a: m[2], b: m[3] || null, text: cleanLabel(m[4]) });
      continue;
    }
    if ((m = /^(loop|alt|opt|par|critical|break|rect)\b\s*(.*)$/i.exec(line))) {
      events.push({ t: 'block-start', kind: m[1].toLowerCase(), text: cleanLabel(m[2]) });
      blocks.push(events.length - 1);
      continue;
    }
    if (/^else\b/i.test(line)) {
      events.push({ t: 'else', text: cleanLabel(line.replace(/^else\b/, '')) });
      continue;
    }
    if (/^(end|and)\b/i.test(line)) {
      events.push({ t: 'block-end', kind: line.split(/\s+/)[0].toLowerCase() });
      continue;
    }
    if ((m = /^autonumber|^activate|^deactivate|^create|^destroy/i.exec(line))) continue;
    if ((m = /^([A-Za-z0-9_]+)\s*(-->>|->>|-->|->|--x|-x|--\)|-\))\s*([A-Za-z0-9_]+)\s*:\s*(.*)$/.exec(line))) {
      touch(m[1]);
      touch(m[3]);
      const arrow = m[2];
      events.push({
        t: 'msg', from: m[1], to: m[3], text: cleanLabel(m[4]),
        dashed: arrow.startsWith('--'), directed: !['->'].includes(arrow) ? true : false,
        cross: /[x)]$/.test(arrow) && !arrow.endsWith('>>'),
      });
    }
  }
  return { actors, order, events };
}

function drawSequence(seq, source) {
  const { actors, order, events } = seq;
  if (!order.length) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The diagram has no participants.' };
  if (order.length > 14) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The diagram has too many participants to draw.' };
  const colW = 150;
  const pad = 24;
  const step = 36;
  const width = pad * 2 + colW * order.length;
  const xOf = (id) => pad + colW * order.indexOf(id) + colW / 2;
  const boxH = 30;
  const top = 14;
  // Lay out the event y positions first.
  let y = top + boxH + 30;
  const placed = [];
  for (const ev of events) {
    if (ev.t === 'msg') {
      placed.push({ ...ev, y });
      y += step;
    } else if (ev.t === 'note') {
      const lines = labelLines(ev.text);
      const h = Math.max(26, lines.length * 14 + 12);
      placed.push({ ...ev, y, h, lines });
      y += h + 12;
    } else if (ev.t === 'block-start') {
      placed.push({ ...ev, y });
      y += 16;
    } else if (ev.t === 'else') {
      placed.push({ ...ev, y });
      y += 22;
    } else if (ev.t === 'block-end') {
      placed.push({ ...ev, y });
      y += 14;
    }
  }
  const height = y + 12;
  const parts = [];
  const markerId = 'dg-arr-' + hashText(source);
  parts.push(`<defs><marker id="${markerId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor"/></marker></defs>`);

  // Blocks around the messages.
  const stack = [];
  for (const ev of placed) {
    if (ev.t === 'block-start') {
      stack.push({ start: ev.y, kind: ev.kind, text: ev.text, ev, elses: [] });
    } else if (ev.t === 'else' && stack.length) {
      stack[stack.length - 1].elses.push(ev);
    } else if (ev.t === 'block-end' && stack.length) {
      const blk = stack.pop();
      const x = pad - 8;
      const w = width - pad * 2 + 16;
      parts.push(`<rect x="${fmt(x)}" y="${fmt(blk.start + 4)}" width="${fmt(w)}" height="${fmt(Math.max(20, ev.y - blk.start))}" rx="4" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3" opacity="0.55"/>`);
      parts.push(`<rect x="${fmt(x + 6)}" y="${fmt(blk.start + 2)}" width="${fmt(Math.max(34, textWidth(blk.kind + ' ' + blk.text, 10) + 14))}" height="16" rx="3" fill="currentColor" fill-opacity="0.12"/>`);
      parts.push(`<text class="dg-label" x="${fmt(x + 13)}" y="${fmt(blk.start + 14)}" font-size="10" font-weight="600" fill="currentColor">${xml((blk.kind + (blk.text ? ' ' + blk.text : '')).slice(0, 40))}</text>`);
      for (const el of blk.elses) {
        parts.push(`<line x1="${fmt(x)}" y1="${fmt(el.y)}" x2="${fmt(x + w)}" y2="${fmt(el.y)}" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3" opacity="0.45"/>`);
        if (el.text) parts.push(`<text x="${fmt(x + 8)}" y="${fmt(el.y + 13)}" font-size="10" fill="currentColor">${xml(("[ " + el.text + " ]").slice(0, 40))}</text>`);
      }
    }
  }

  // Lifelines and actor boxes.
  for (const id of order) {
    const name = actors.get(id);
    const cx = xOf(id);
    const w = Math.max(64, Math.min(colW - 16, textWidth(name, 12) + 26));
    parts.push(`<line x1="${fmt(cx)}" y1="${fmt(top + boxH)}" x2="${fmt(cx)}" y2="${fmt(height - 8)}" stroke="currentColor" stroke-width="1" stroke-dasharray="4 4" opacity="0.5"/>`);
    parts.push(`<rect class="dg-node" x="${fmt(cx - w / 2)}" y="${fmt(top)}" width="${fmt(w)}" height="${boxH}" rx="7" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="1.4"/>`);
    parts.push(`<text class="dg-label" x="${fmt(cx)}" y="${fmt(top + boxH / 2 + 4)}" text-anchor="middle" font-size="12" font-weight="600" fill="currentColor">${xml(name.slice(0, 22))}</text>`);
  }

  for (const ev of placed) {
    if (ev.t === 'msg') {
      const x1 = xOf(ev.from);
      const x2 = xOf(ev.to);
      const dash = ev.dashed ? ' stroke-dasharray="5 4"' : '';
      const marker = ev.directed ? ` marker-end="url(#${markerId})"` : '';
      if (ev.from === ev.to) {
        const loop = 36;
        parts.push(`<path d="M ${fmt(x1)} ${fmt(ev.y - 8)} C ${fmt(x1 + loop)} ${fmt(ev.y - 16)} ${fmt(x1 + loop)} ${fmt(ev.y + 12)} ${fmt(x1)} ${fmt(ev.y + 6)}" fill="none" stroke="currentColor" stroke-width="1.5"${dash}${marker}/>`);
        parts.push(`<text class="dg-label" x="${fmt(x1 + loop + 4)}" y="${fmt(ev.y - 2)}" font-size="11" fill="currentColor">${xml(ev.text.slice(0, 34))}</text>`);
      } else {
        const dir = x2 > x1 ? 1 : -1;
        parts.push(`<line x1="${fmt(x1)}" y1="${fmt(ev.y)}" x2="${fmt(x2 - dir * 6)}" y2="${fmt(ev.y)}" stroke="currentColor" stroke-width="1.5"${dash}${marker}/>`);
        if (ev.cross) parts.push(`<path d="M ${fmt(x2 - 10)} ${fmt(ev.y - 5)} L ${fmt(x2)} ${fmt(ev.y + 5)} M ${fmt(x2 - 10)} ${fmt(ev.y + 5)} L ${fmt(x2)} ${fmt(ev.y - 5)}" stroke="currentColor" stroke-width="1.5"/>`);
        parts.push(`<text class="dg-label" x="${fmt((x1 + x2) / 2)}" y="${fmt(ev.y - 6)}" text-anchor="middle" font-size="11" fill="currentColor">${xml(ev.text.slice(0, 38))}</text>`);
      }
    } else if (ev.t === 'note') {
      const lines = ev.lines.length ? ev.lines : [''];
      const w = Math.max(70, Math.min(colW * 2 - 10, Math.max(...lines.map((line) => textWidth(line, 11))) + 22));
      const ax = xOf(ev.a);
      let x = ev.side === 'left of' ? ax - 18 - w : ev.side === 'right of' ? ax + 18 : ax - w / 2;
      if (ev.side === 'over' && ev.b) {
        const bx = xOf(ev.b);
        x = Math.min(ax, bx) - 8;
      }
      const boxW = ev.side === 'over' && ev.b ? Math.abs(xOf(ev.b) - ax) + 16 : w;
      parts.push(`<rect x="${fmt(x)}" y="${fmt(ev.y - 12)}" width="${fmt(boxW)}" height="${fmt(ev.h)}" rx="4" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-width="1"/>`);
      lines.forEach((line, i) => {
        parts.push(`<text class="dg-label" x="${fmt(x + 8)}" y="${fmt(ev.y + 4 + i * 14)}" font-size="11" fill="currentColor">${xml(line.slice(0, 40))}</text>`);
      });
    }
  }
  return { ok: true, svg: svgDoc(width, height, parts.join(''), source, 'Sequence diagram'), width, height, source, error: '', kind: 'sequence' };
}

/* ------------------------------------------------------------------ pie */

function parsePie(lines, firstLine) {
  let title = '';
  const head = firstLine.replace(/^pie\b/i, '').trim();
  const titleHit = /^title\s+(.+)$/i.exec(head);
  if (titleHit) title = cleanLabel(titleHit[1]);
  const items = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('%%')) continue;
    if (/^pie\b/i.test(line)) {
      const rest = line.replace(/^pie\b/i, '').trim();
      const hit = /^title\s+(.+)$/i.exec(rest);
      if (hit) title = cleanLabel(hit[1]);
      continue;
    }
    if (/^title\b/i.test(line)) {
      title = cleanLabel(line.replace(/^title\b/i, ''));
      continue;
    }
    if (/^(showData|accTitle|accDescr)\b/i.test(line)) continue;
    const m = /^"([^"]*)"\s*:\s*(-?[\d.]+)\s*$/.exec(line) || /^([^:]+?)\s*:\s*(-?[\d.]+)\s*$/.exec(line);
    if (!m) continue;
    const value = Math.max(0, Number(m[2]) || 0);
    if (value <= 0) continue;
    items.push({ label: cleanLabel(m[1]), value });
  }
  return { title, items };
}

function drawPie(pie, source) {
  const items = pie.items.slice(0, 12);
  if (!items.length) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The pie chart has no values.' };
  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  const W = 420;
  const rowH = 22;
  const H = Math.max(220, 72 + items.length * rowH + 18);
  const cx = 118;
  const cy = H / 2 + 8;
  const r = Math.min(96, (H - 60) / 2);
  const parts = [];
  if (pie.title) parts.push(`<text class="dg-title" x="${fmt(W / 2)}" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${xml(pie.title.slice(0, 60))}</text>`);
  let a0 = -Math.PI / 2;
  items.forEach((item, i) => {
    const frac = item.value / total;
    const a1 = a0 + frac * Math.PI * 2;
    const mid = (a0 + a1) / 2;
    const x0 = cx + Math.cos(a0) * r;
    const y0 = cy + Math.sin(a0) * r;
    const x1 = cx + Math.cos(a1) * r;
    const y1 = cy + Math.sin(a1) * r;
    const large = frac > 0.5 ? 1 : 0;
    const d = frac >= 0.9999
      ? `M ${fmt(cx - r)} ${fmt(cy)} A ${fmt(r)} ${fmt(r)} 0 1 1 ${fmt(cx + r)} ${fmt(cy)} A ${fmt(r)} ${fmt(r)} 0 1 1 ${fmt(cx - r)} ${fmt(cy)} Z`
      : `M ${fmt(cx)} ${fmt(cy)} L ${fmt(x0)} ${fmt(y0)} A ${fmt(r)} ${fmt(r)} 0 ${large} 1 ${fmt(x1)} ${fmt(y1)} Z`;
    parts.push(`<path d="${d}" fill="${SERIES[i % SERIES.length]}" stroke="#fffdf7" stroke-width="1.5"/>`);
    if (frac >= 0.08) {
      const lx = cx + Math.cos(mid) * r * 0.64;
      const ly = cy + Math.sin(mid) * r * 0.64;
      parts.push(`<text x="${fmt(lx)}" y="${fmt(ly + 3.5)}" text-anchor="middle" font-size="10" font-weight="600" fill="#ffffff">${Math.round(frac * 100)}%</text>`);
    }
    a0 = a1;
  });
  const lx = 240;
  const top = cy - (items.length * rowH) / 2 + 6;
  items.forEach((item, i) => {
    const y = top + i * rowH;
    parts.push(`<rect x="${lx}" y="${fmt(y - 9)}" width="12" height="12" rx="2" fill="${SERIES[i % SERIES.length]}"/>`);
    parts.push(`<text class="dg-label" x="${lx + 19}" y="${fmt(y + 1)}" font-size="11.5" fill="currentColor">${xml(item.label.slice(0, 20))}</text>`);
    parts.push(`<text x="${fmt(W - 16)}" y="${fmt(y + 1)}" text-anchor="end" font-size="11.5" fill="currentColor" opacity="0.75">${fmt(item.value)}</text>`);
  });
  return { ok: true, svg: svgDoc(W, H, parts.join(''), source, 'Pie chart'), width: W, height: H, source, error: '', kind: 'pie' };
}

/* -------------------------------------------------------------- xychart */

function parseList(text) {
  const m = /\[([^\]]*)\]/.exec(text);
  if (!m) return [];
  return m[1].split(',').map((part) => part.trim()).filter(Boolean);
}

function parseXy(lines, firstLine) {
  let title = '';
  let xTitle = '';
  let yTitle = '';
  let xLabels = [];
  let yMin = null;
  let yMax = null;
  const bars = [];
  const linesData = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('%%') || /^xychart-beta/i.test(line)) continue;
    let m;
    if ((m = /^title\s+(.+)$/i.exec(line))) {
      title = cleanLabel(m[1]);
    } else if (/^x-axis\b/i.test(line)) {
      xLabels = parseList(line).map(cleanLabel);
      const q = /^x-axis\s+"([^"]*)"/i.exec(line);
      if (q) xTitle = q[1];
    } else if (/^y-axis\b/i.test(line)) {
      const q = /^y-axis\s+"([^"]*)"/i.exec(line);
      if (q) yTitle = q[1];
      const range = /(-?[\d.]+)\s*-->\s*(-?[\d.]+)/.exec(line);
      if (range) {
        yMin = Number(range[1]);
        yMax = Number(range[2]);
      }
    } else if ((m = /^bar\s+\[([^\]]*)\]/i.exec(line))) {
      bars.push(m[1].split(',').map((v) => Number(v.trim())).filter((v) => Number.isFinite(v)));
    } else if ((m = /^line\s+\[([^\]]*)\]/i.exec(line))) {
      linesData.push({ values: m[1].split(',').map((v) => Number(v.trim())).filter((v) => Number.isFinite(v)), smooth: /smooth/i.test(line) });
    }
  }
  return { title, xTitle, yTitle, xLabels, yMin, yMax, bars, linesData };
}

function drawXy(xy, source) {
  const seriesBars = xy.bars.slice(0, 3);
  const seriesLines = xy.linesData.slice(0, 3);
  const all = [...seriesBars.flat(), ...seriesLines.flatMap((s) => s.values)];
  if (!all.length) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The chart has no values.' };
  const W = 420;
  const H = 260;
  const pad = { l: 46, r: 18, t: 40, b: 38 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const dataMin = Math.min(...all);
  const dataMax = Math.max(...all);
  const yMin = Number.isFinite(xy.yMin) ? xy.yMin : Math.min(0, dataMin);
  const yMaxRaw = Number.isFinite(xy.yMax) ? xy.yMax : Math.max(dataMax, 1);
  const yMax = yMaxRaw === yMin ? yMin + 1 : yMaxRaw;
  const count = Math.max(all.length / Math.max(1, seriesLines.length + seriesBars.length), xy.xLabels.length, 1);
  const labels = xy.xLabels.length ? xy.xLabels : Array.from({ length: Math.round(count) }, (_, i) => String(i + 1));
  const n = Math.max(Math.round(count), labels.length, 1);
  const band = innerW / n;
  const yOf = (v) => pad.t + innerH - ((v - yMin) / (yMax - yMin)) * innerH;
  const parts = [];
  if (xy.title) parts.push(`<text class="dg-title" x="${fmt(W / 2)}" y="22" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${xml(xy.title.slice(0, 60))}</text>`);
  for (let g = 0; g <= 4; g += 1) {
    const v = yMin + ((yMax - yMin) * g) / 4;
    const y = yOf(v);
    parts.push(`<line x1="${fmt(pad.l)}" y1="${fmt(y)}" x2="${fmt(W - pad.r)}" y2="${fmt(y)}" stroke="currentColor" stroke-width="1" opacity="0.16"/>`);
    parts.push(`<text x="${fmt(pad.l - 7)}" y="${fmt(y + 3.5)}" text-anchor="end" font-size="9.5" fill="currentColor" opacity="0.72">${fmt(Math.round(v * 10) / 10)}</text>`);
  }
  parts.push(`<line x1="${fmt(pad.l)}" y1="${fmt(pad.t + innerH)}" x2="${fmt(W - pad.r)}" y2="${fmt(pad.t + innerH)}" stroke="currentColor" stroke-width="1.2" opacity="0.55"/>`);
  parts.push(`<line x1="${fmt(pad.l)}" y1="${fmt(pad.t)}" x2="${fmt(pad.l)}" y2="${fmt(pad.t + innerH)}" stroke="currentColor" stroke-width="1.2" opacity="0.55"/>`);
  labels.slice(0, n).forEach((label, i) => {
    parts.push(`<text x="${fmt(pad.l + band * i + band / 2)}" y="${fmt(H - pad.b + 17)}" text-anchor="middle" font-size="9.5" fill="currentColor" opacity="0.78">${xml(String(label).slice(0, 10))}</text>`);
  });
  const base = pad.t + innerH;
  seriesBars.forEach((values, si) => {
    const groupW = band * 0.66;
    const bw = groupW / seriesBars.length;
    values.slice(0, n).forEach((value, i) => {
      const x = pad.l + band * i + (band - groupW) / 2 + si * bw;
      const y = yOf(Math.max(value, yMin));
      const h = Math.max(0, base - y);
      parts.push(`<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(Math.max(2, bw - 2))}" height="${fmt(h)}" rx="2" fill="${SERIES[si % SERIES.length]}"/>`);
    });
  });
  seriesLines.forEach((series, si) => {
    const colour = SERIES[(seriesBars.length + si) % SERIES.length];
    const pts = series.values.slice(0, n).map((value, i) => [pad.l + band * i + band / 2, yOf(value)]);
    if (pts.length > 1) {
      parts.push(`<polyline points="${pts.map((p) => `${fmt(p[0])},${fmt(p[1])}`).join(' ')}" fill="none" stroke="${colour}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`);
    }
    for (const p of pts) parts.push(`<circle cx="${fmt(p[0])}" cy="${fmt(p[1])}" r="3.2" fill="${colour}"/>`);
  });
  if (xy.yTitle) parts.push(`<text x="${fmt(pad.l - 32)}" y="${fmt(pad.t + innerH / 2)}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.72" transform="rotate(-90 ${fmt(pad.l - 32)} ${fmt(pad.t + innerH / 2)})">${xml(xy.yTitle.slice(0, 24))}</text>`);
  if (xy.xTitle) parts.push(`<text x="${fmt(W / 2)}" y="${fmt(H - 6)}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.72">${xml(xy.xTitle.slice(0, 30))}</text>`);
  return { ok: true, svg: svgDoc(W, H, parts.join(''), source, 'Chart'), width: W, height: H, source, error: '', kind: 'xychart' };
}

/* ------------------------------------------------------------- mind map */

function parseMindNode(text) {
  const s = String(text || '').trim();
  let m;
  if ((m = /^(?:[A-Za-z0-9_]+\s*)?\(\((.*)\)\)$/.exec(s))) return { label: cleanLabel(m[1]), shape: 'circle' };
  if ((m = /^(?:[A-Za-z0-9_]+\s*)?\{\{(.*)\}\}$/.exec(s))) return { label: cleanLabel(m[1]), shape: 'hex' };
  if ((m = /^(?:[A-Za-z0-9_]+\s*)?\[(.*)\]$/.exec(s))) return { label: cleanLabel(m[1]), shape: 'rect' };
  if ((m = /^(?:[A-Za-z0-9_]+\s*)?\)\)(.*)\(\($/.exec(s))) return { label: cleanLabel(m[1]), shape: 'circle' };
  if ((m = /^(?:[A-Za-z0-9_]+\s*)?\)(.*)\($/.exec(s))) return { label: cleanLabel(m[1]), shape: 'round' };
  if ((m = /^(?:[A-Za-z0-9_]+\s*)?\((.*)\)$/.exec(s))) return { label: cleanLabel(m[1]), shape: 'round' };
  return { label: cleanLabel(s), shape: 'rect' };
}

function parseMind(lines) {
  const nodes = [];
  for (const raw of lines) {
    const line = raw.replace(/\t/g, '  ');
    const indent = /^\s*/.exec(line)[0].length;
    let content = line.trim();
    if (!content || content.startsWith('%%') || /^mindmap\b/i.test(content) || content.startsWith('::icon')) continue;
    content = content.replace(/\s*:::.*$/, '').trim();
    if (!content) continue;
    const parsed = parseMindNode(content);
    nodes.push({ label: parsed.label || ' ', shape: parsed.shape, indent, children: [] });
  }
  if (!nodes.length) return null;
  const root = nodes[0];
  const stack = [root];
  for (let i = 1; i < nodes.length; i += 1) {
    const node = nodes[i];
    while (stack.length > 1 && node.indent <= stack[stack.length - 1].indent) stack.pop();
    stack[stack.length - 1].children.push(node);
    stack.push(node);
  }
  return root;
}

function drawMind(root, source) {
  if (!root) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The mind map has no nodes.' };
  const all = [];
  const walk = (node, depth) => {
    node.depth = depth;
    all.push(node);
    for (const ch of node.children) walk(ch, depth + 1);
  };
  walk(root, 0);
  if (all.length > 90) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The mind map is too large to draw.' };
  const sizeOf = (node) => {
    const lines = labelLines(node.label);
    const shown = lines.length ? lines : [node.label || ' '];
    const textW = Math.max(20, ...shown.map((line) => textWidth(line, 11.5)));
    const padX = node === root ? 34 : 22;
    return { w: Math.max(54, textW + padX), h: Math.max(28, shown.length * 14 + 12), lines: shown };
  };
  const pad = 18;
  const rowGap = 12;
  const colGap = 46;
  let nextY = pad;
  const placeRows = (node) => {
    node.size = sizeOf(node);
    if (!node.children.length) {
      node.cy = nextY + node.size.h / 2;
      nextY += node.size.h + rowGap;
    } else {
      for (const ch of node.children) placeRows(ch);
      node.cy = (node.children[0].cy + node.children[node.children.length - 1].cy) / 2;
    }
  };
  placeRows(root);
  const maxDepth = Math.max(...all.map((node) => node.depth));
  const colW = new Array(maxDepth + 1).fill(0);
  for (const node of all) colW[node.depth] = Math.max(colW[node.depth], node.size.w);
  let x = pad;
  const colStart = [];
  for (let d = 0; d <= maxDepth; d += 1) {
    colStart.push(x);
    x += colW[d] + colGap;
  }
  for (const node of all) node.cx = colStart[node.depth] + colW[node.depth] / 2;
  const width = x - colGap + pad;
  const height = nextY - rowGap + pad;
  const boxOf = (node) => ({ x: node.cx - node.size.w / 2, y: node.cy - node.size.h / 2, w: node.size.w, h: node.size.h, cx: node.cx, cy: node.cy });
  const parts = [];
  for (const node of all) {
    const pbox = boxOf(node);
    for (const ch of node.children) {
      const cbox = boxOf(ch);
      const sx = pbox.x + pbox.w;
      const sy = pbox.cy;
      const ex = cbox.x;
      const ey = cbox.cy;
      const mid = (sx + ex) / 2;
      parts.push(`<path class="dg-edge" d="M ${fmt(sx)} ${fmt(sy)} C ${fmt(mid)} ${fmt(sy)} ${fmt(mid)} ${fmt(ey)} ${fmt(ex)} ${fmt(ey)}" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.55"/>`);
    }
  }
  for (const node of all) {
    const b = boxOf(node);
    const isRoot = node === root;
    const rx = node.shape === 'circle' || isRoot ? Math.min(b.h / 2, 18) : 6;
    parts.push(`<rect class="dg-node" x="${fmt(b.x)}" y="${fmt(b.y)}" width="${fmt(b.w)}" height="${fmt(b.h)}" rx="${fmt(rx)}" fill="${isRoot ? SERIES[0] : 'currentColor'}" fill-opacity="${isRoot ? '0.16' : '0.07'}" stroke="currentColor" stroke-width="${isRoot ? '1.6' : '1.2'}"/>`);
    const lines = node.size.lines;
    const lineH = 14;
    const first = b.cy - ((lines.length - 1) * lineH) / 2 + 4;
    lines.forEach((line, i) => {
      parts.push(`<text class="dg-label" x="${fmt(b.cx)}" y="${fmt(first + i * lineH)}" text-anchor="middle" font-size="11.5"${isRoot ? ' font-weight="700"' : ''} fill="currentColor">${xml(line.slice(0, 34))}</text>`);
    });
  }
  return { ok: true, svg: svgDoc(width, height, parts.join(''), source, 'Mind map'), width, height, source, error: '', kind: 'mindmap' };
}

/* ----------------------------------------------------------- state diagram */

function parseState(lines) {
  const nodes = new Map();
  const order = [];
  const edges = [];
  const ensure = (id, label) => {
    if (!nodes.has(id)) {
      nodes.set(id, { id, label: label != null ? label : id, shape: id.startsWith('__point') ? 'point' : 'round' });
      order.push(id);
    } else if (label != null) nodes.get(id).label = label;
  };
  let endCount = 0;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('%%')) continue;
    if (/^(stateDiagram(-v2)?|direction|classDef|class|style|title|accTitle|accDescr)\b/i.test(line)) continue;
    if (/^(note|end note)\b/i.test(line)) continue;
    let m;
    if ((m = /^state\s+"([^"]+)"\s+as\s+([A-Za-z0-9_]+)/i.exec(line))) { ensure(m[2], cleanLabel(m[1])); continue; }
    if ((m = /^([\[\]A-Za-z0-9_*]+)\s*-->\s*([\[\]A-Za-z0-9_*]+)(?:\s*:\s*(.*))?$/.exec(line))) {
      const mapId = (tok, isFrom) => {
        if (tok !== '[*]') return tok;
        if (isFrom) return '__point_start';
        endCount += 1;
        return '__point_end' + endCount;
      };
      const from = mapId(m[1], true);
      const to = mapId(m[2], false);
      ensure(from);
      ensure(to);
      edges.push({ from, to, label: m[3] ? cleanLabel(m[3]) : '', dashed: false, directed: true });
      continue;
    }
    if ((m = /^state\s+([A-Za-z0-9_]+)\s*(?::\s*(.+))?$/i.exec(line))) { ensure(m[1], m[2] ? cleanLabel(m[2]) : null); continue; }
  }
  return { nodes, order, edges, direction: 'TD' };
}

function drawState(st, source) {
  return drawFlowchart(st, source, { title: 'State diagram', kind: 'state', empty: 'The state diagram has no states.' });
}

/* ---------------------------------------------------- shared box layout */

function rankGraph(ids, links) {
  const out = new Map(ids.map((id) => [id, []]));
  const incoming = new Set();
  for (const link of links) {
    if (!out.has(link.from) || !out.has(link.to) || link.from === link.to) continue;
    out.get(link.from).push(link.to);
    incoming.add(link.to);
  }
  const rank = new Map(ids.map((id) => [id, 0]));
  const roots = ids.filter((id) => !incoming.has(id));
  const queue = roots.length ? roots.slice() : (ids.length ? [ids[0]] : []);
  const reached = new Set(queue);
  while (queue.length) {
    const id = queue.shift();
    for (const to of out.get(id) || []) {
      if (reached.has(to)) continue;
      reached.add(to);
      rank.set(to, (rank.get(id) || 0) + 1);
      queue.push(to);
    }
  }
  let last = 0;
  for (const id of ids) if (reached.has(id)) last = Math.max(last, rank.get(id) || 0);
  for (const id of ids) {
    if (reached.has(id)) continue;
    last += 1;
    rank.set(id, last);
    reached.add(id);
  }
  return rank;
}

function columnLayout(ids, links, sizes, gap = 50, rowGap = 22, pad = 20) {
  const rank = rankGraph(ids, links);
  const ranks = [];
  for (const id of ids) {
    const r = rank.get(id) || 0;
    if (!ranks[r]) ranks[r] = [];
    ranks[r].push(id);
  }
  const list = ranks.filter(Boolean);
  const colW = list.map((col) => Math.max(...col.map((id) => sizes.get(id).w)));
  const colH = list.map((col) => col.reduce((sum, id) => sum + sizes.get(id).h, 0) + rowGap * Math.max(0, col.length - 1));
  const maxH = Math.max(0, ...colH);
  const totalW = colW.reduce((sum, w) => sum + w, 0) + gap * Math.max(0, list.length - 1);
  const boxes = new Map();
  let x = pad;
  list.forEach((col, r) => {
    let y = pad + (maxH - colH[r]) / 2;
    for (const id of col) {
      const s = sizes.get(id);
      const bx = x + (colW[r] - s.w) / 2;
      boxes.set(id, { x: bx, y, w: s.w, h: s.h, cx: bx + s.w / 2, cy: y + s.h / 2 });
      y += s.h + rowGap;
    }
    x += colW[r] + gap;
  });
  return { boxes, width: totalW + pad * 2, height: maxH + pad * 2 };
}

function rectEdge(box, tx, ty) {
  const dx = tx - box.cx;
  const dy = ty - box.cy;
  if (!dx && !dy) return { x: box.cx, y: box.cy };
  if (Math.abs(dx) * box.h > Math.abs(dy) * box.w) {
    const s = box.w / 2 / Math.abs(dx || 1);
    return { x: box.cx + dx * s, y: box.cy + dy * s };
  }
  const s = box.h / 2 / Math.abs(dy || 1);
  return { x: box.cx + dx * s, y: box.cy + dy * s };
}

function markerDefs(source) {
  const arrow = 'dg-arr-' + hashText(source);
  const diamond = 'dg-dia-' + hashText(source);
  return {
    arrow,
    diamond,
    defs: `<defs><marker id="${arrow}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor"/></marker><marker id="${diamond}" viewBox="0 0 12 12" refX="6" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M 0 6 L 6 0 L 12 6 L 6 12 z" fill="currentColor"/></marker></defs>`,
  };
}

/* ---------------------------------------------------------- quadrant chart */

function parseQuadrant(lines) {
  let title = '';
  let xLow = 'Low';
  let xHigh = 'High';
  let yLow = 'Low';
  let yHigh = 'High';
  const quadrants = {};
  const points = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('%%') || /^quadrantChart\b/i.test(line)) continue;
    let m;
    if ((m = /^title\s+(.+)$/i.exec(line))) title = cleanLabel(m[1]);
    else if ((m = /^x-axis\s+(.+?)\s*-->\s*(.+)$/i.exec(line))) { xLow = cleanLabel(m[1]); xHigh = cleanLabel(m[2]); }
    else if ((m = /^y-axis\s+(.+?)\s*-->\s*(.+)$/i.exec(line))) { yLow = cleanLabel(m[1]); yHigh = cleanLabel(m[2]); }
    else if ((m = /^quadrant-([1-4])\s+(.+)$/i.exec(line))) quadrants[m[1]] = cleanLabel(m[2]);
    else if ((m = /^(.+?)\s*:\s*\[\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]\s*$/.exec(line))) {
      const x = Math.max(0, Math.min(1, Number(m[2])));
      const y = Math.max(0, Math.min(1, Number(m[3])));
      if (Number.isFinite(x) && Number.isFinite(y)) points.push({ label: cleanLabel(m[1]), x, y });
    }
  }
  return { title, xLow, xHigh, yLow, yHigh, quadrants, points };
}

function drawQuadrant(q, source) {
  if (!q.points.length) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The quadrant chart has no points.' };
  const points = q.points.slice(0, 40);
  const W = 440;
  const x0 = 68;
  const y0 = 44;
  const pw = W - x0 - 22;
  const ph = 300;
  const H = y0 + ph + 50;
  const mx = x0 + pw / 2;
  const my = y0 + ph / 2;
  const parts = [];
  if (q.title) parts.push(`<text class="dg-title" x="${fmt(W / 2)}" y="22" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${xml(q.title.slice(0, 60))}</text>`);
  const quads = [
    ['1', mx, y0, SERIES[4], 0.16, 'end', 'start'],
    ['2', x0, y0, SERIES[0], 0.13, 'start', 'start'],
    ['3', x0, my, SERIES[7], 0.15, 'start', 'end'],
    ['4', mx, my, SERIES[1], 0.14, 'end', 'end'],
  ];
  for (const [key, qx, qy, colour, op, anchor, valign] of quads) {
    parts.push(`<rect x="${fmt(qx)}" y="${fmt(qy)}" width="${fmt(pw / 2)}" height="${fmt(ph / 2)}" fill="${colour}" fill-opacity="${op}"/>`);
    if (q.quadrants[key]) {
      const lx = anchor === 'end' ? qx + pw / 2 - 8 : qx + 8;
      const ly = valign === 'start' ? qy + 15 : qy + ph / 2 - 8;
      parts.push(`<text class="dg-label" x="${fmt(lx)}" y="${fmt(ly)}" text-anchor="${anchor}" font-size="10.5" font-weight="600" fill="currentColor" opacity="0.82">${xml(q.quadrants[key].slice(0, 22))}</text>`);
    }
  }
  parts.push(`<line x1="${fmt(mx)}" y1="${fmt(y0)}" x2="${fmt(mx)}" y2="${fmt(y0 + ph)}" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3" opacity="0.4"/>`);
  parts.push(`<line x1="${fmt(x0)}" y1="${fmt(my)}" x2="${fmt(x0 + pw)}" y2="${fmt(my)}" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3" opacity="0.4"/>`);
  parts.push(`<rect x="${fmt(x0)}" y="${fmt(y0)}" width="${fmt(pw)}" height="${fmt(ph)}" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.5"/>`);
  parts.push(`<text x="${fmt(x0)}" y="${fmt(y0 + ph + 17)}" font-size="9.5" fill="currentColor" opacity="0.72">${xml(q.xLow.slice(0, 20))}</text>`);
  parts.push(`<text x="${fmt(x0 + pw)}" y="${fmt(y0 + ph + 17)}" text-anchor="end" font-size="9.5" fill="currentColor" opacity="0.72">${xml(q.xHigh.slice(0, 20))}</text>`);
  parts.push(`<text x="${fmt(x0 - 8)}" y="${fmt(y0 + 11)}" text-anchor="end" font-size="9.5" fill="currentColor" opacity="0.72">${xml(q.yHigh.slice(0, 18))}</text>`);
  parts.push(`<text x="${fmt(x0 - 8)}" y="${fmt(y0 + ph - 2)}" text-anchor="end" font-size="9.5" fill="currentColor" opacity="0.72">${xml(q.yLow.slice(0, 18))}</text>`);
  points.forEach((pt, i) => {
    const px = x0 + pt.x * pw;
    const py = y0 + (1 - pt.y) * ph;
    const colour = SERIES[i % SERIES.length];
    parts.push(`<circle cx="${fmt(px)}" cy="${fmt(py)}" r="5" fill="${colour}" stroke="#fffdf7" stroke-width="1.2"/>`);
    const label = pt.label.slice(0, 22);
    const left = px > x0 + pw - textWidth(label, 10) - 12;
    parts.push(`<text class="dg-label" x="${fmt(left ? px - 8 : px + 8)}" y="${fmt(py + 3.5)}" text-anchor="${left ? 'end' : 'start'}" font-size="10" fill="currentColor">${xml(label)}</text>`);
  });
  return { ok: true, svg: svgDoc(W, H, parts.join(''), source, 'Quadrant chart'), width: W, height: H, source, error: '', kind: 'quadrant' };
}

/* -------------------------------------------------------------- Gantt */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dayNumber(text) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(text || '').trim());
  if (!m) return NaN;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return NaN;
  return Date.UTC(y, mo - 1, d) / 86400000;
}

function dayText(day) {
  const date = new Date(Math.round(day) * 86400000);
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

function parseGantt(lines) {
  let title = '';
  let todayOff = false;
  let section = '';
  const items = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('%%') || /^gantt\b/i.test(line)) continue;
    let m;
    if ((m = /^title\s+(.+)$/i.exec(line))) { title = cleanLabel(m[1]); continue; }
    if (/^todayMarker\s+off\b/i.test(line)) { todayOff = true; continue; }
    if (/^(dateFormat|axisFormat|excludes|includes|weekday|todayMarker|tickInterval|inclusiveEndDates|topAxis)\b/i.test(line)) continue;
    if ((m = /^section\s+(.*)$/i.exec(line))) { section = cleanLabel(m[1]); continue; }
    if (!(m = /^(.*?)\s*:\s*(.*)$/.exec(line))) continue;
    const name = cleanLabel(m[1]) || 'Task';
    const parts = m[2].split(',').map((part) => part.trim()).filter(Boolean);
    const item = { name, section, id: '', done: false, active: false, crit: false, milestone: false, start: null, after: [], dur: null, endDate: null };
    for (const part of parts) {
      const low = part.toLowerCase();
      if (low === 'done') { item.done = true; continue; }
      if (low === 'active') { item.active = true; continue; }
      if (low === 'crit') { item.crit = true; continue; }
      if (low === 'milestone') { item.milestone = true; item.dur = 0; continue; }
      const day = dayNumber(part);
      if (Number.isFinite(day)) {
        if (item.start == null) item.start = day;
        else item.endDate = day;
        continue;
      }
      let mm;
      if ((mm = /^after\s+(.+)$/i.exec(part))) { item.after = mm[1].trim().split(/\s+/).filter(Boolean); continue; }
      if ((mm = /^(\d+(?:\.\d+)?)\s*([dwmh])$/i.exec(part))) {
        const n = Number(mm[1]);
        const unit = mm[2].toLowerCase();
        item.dur = unit === 'w' ? n * 7 : unit === 'h' ? n / 24 : unit === 'm' ? n / 1440 : n;
        continue;
      }
      if (!item.id && /^[A-Za-z_][\w-]*$/.test(part)) item.id = part;
    }
    items.push(item);
  }
  const base = items.reduce((min, item) => (Number.isFinite(item.start) ? Math.min(min, item.start) : min), Infinity);
  const start0 = Number.isFinite(base) ? base : Math.floor(Date.now() / 86400000);
  const byId = new Map();
  const tasks = [];
  let prevEnd = start0;
  for (const item of items) {
    let start;
    if (Number.isFinite(item.start)) start = item.start;
    else if (item.after.length) {
      const ref = item.after.map((id) => byId.get(id)).find(Boolean);
      start = ref ? ref.end : prevEnd;
    } else start = prevEnd;
    let dur = item.dur;
    if (item.endDate != null && dur == null) dur = Math.max(0, item.endDate - start);
    if (dur == null) dur = 1;
    if (item.milestone) dur = 0;
    const task = { name: item.name, section: item.section, done: item.done, active: item.active, crit: item.crit, milestone: item.milestone, start, end: start + dur };
    tasks.push(task);
    if (item.id) byId.set(item.id, task);
    prevEnd = Math.max(prevEnd, task.end, start + 1);
  }
  return { title, todayOff, tasks };
}

function drawGantt(g, source) {
  const tasks = g.tasks.slice(0, 80);
  if (!tasks.length) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The Gantt chart has no tasks.' };
  if (g.tasks.length > 80) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The Gantt chart is too large to draw.' };
  const rows = [];
  let lastSection = null;
  tasks.forEach((task, i) => {
    if (task.section !== lastSection) {
      if (task.section) rows.push({ type: 'section', name: task.section });
      lastSection = task.section;
    }
    rows.push({ type: 'task', task, index: i });
  });
  const labelW = Math.min(190, Math.max(110, Math.max(...tasks.map((t) => textWidth(t.name.slice(0, 28), 11))) + 18));
  const padL = 18;
  const padR = 20;
  const padT = 48;
  const padB = 34;
  const chartX = padL + labelW;
  const chartW = 300;
  const W = chartX + chartW + padR;
  const rowH = 26;
  const sectionH = 22;
  const rowsH = rows.reduce((sum, row) => sum + (row.type === 'section' ? sectionH : rowH), 0);
  const H = padT + rowsH + padB;
  const minDay = Math.min(...tasks.map((t) => t.start));
  const maxEnd = Math.max(...tasks.map((t) => Math.max(t.end, t.start)));
  const maxDay = Math.max(maxEnd, minDay + 1);
  const span = maxDay - minDay;
  const xOf = (day) => chartX + ((day - minDay) / span) * chartW;
  const parts = [];
  if (g.title) parts.push(`<text class="dg-title" x="${fmt(W / 2)}" y="22" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${xml(g.title.slice(0, 60))}</text>`);
  for (let i = 0; i <= 4; i += 1) {
    const day = minDay + (span * i) / 4;
    const x = xOf(day);
    parts.push(`<line x1="${fmt(x)}" y1="${fmt(padT - 8)}" x2="${fmt(x)}" y2="${fmt(padT + rowsH)}" stroke="currentColor" stroke-width="1" opacity="0.12"/>`);
    const anchor = i === 0 ? 'start' : i === 4 ? 'end' : 'middle';
    parts.push(`<text x="${fmt(x)}" y="${fmt(padT - 14)}" text-anchor="${anchor}" font-size="9.5" fill="currentColor" opacity="0.72">${dayText(day)}</text>`);
  }
  parts.push(`<line x1="${fmt(padL)}" y1="${fmt(padT + rowsH)}" x2="${fmt(W - padR)}" y2="${fmt(padT + rowsH)}" stroke="currentColor" stroke-width="1.2" opacity="0.45"/>`);
  let y = padT;
  for (const row of rows) {
    if (row.type === 'section') {
      parts.push(`<text class="dg-label" x="${fmt(padL)}" y="${fmt(y + 15)}" font-size="11" font-weight="700" fill="currentColor" opacity="0.75">${xml(row.name.slice(0, 28))}</text>`);
      y += sectionH;
      continue;
    }
    const task = row.task;
    parts.push(`<text class="dg-label" x="${fmt(padL)}" y="${fmt(y + 17)}" font-size="11" fill="currentColor">${xml(task.name.slice(0, 30))}</text>`);
    const midY = y + rowH / 2;
    if (task.milestone) {
      const cx = Math.min(W - padR - 7, Math.max(chartX + 7, xOf(task.start)));
      parts.push(`<polygon class="dg-node" points="${fmt(cx)},${fmt(midY - 7)} ${fmt(cx + 7)},${fmt(midY)} ${fmt(cx)},${fmt(midY + 7)} ${fmt(cx - 7)},${fmt(midY)}" fill="${SERIES[row.index % SERIES.length]}" stroke="currentColor" stroke-width="0.8"/>`);
    } else {
      const bx = Math.max(chartX, xOf(task.start));
      const bw = Math.max(4, xOf(task.end) - bx);
      const colour = task.crit ? SERIES[2] : SERIES[row.index % SERIES.length];
      const op = task.done ? '0.5' : '0.92';
      const stroke = task.active ? ' stroke="currentColor" stroke-width="1.6"' : '';
      parts.push(`<rect class="dg-node" x="${fmt(bx)}" y="${fmt(midY - 7)}" width="${fmt(Math.min(bw, W - padR - bx))}" height="14" rx="3" fill="${colour}" fill-opacity="${op}"${stroke}/>`);
    }
    y += rowH;
  }
  const today = Math.floor(Date.now() / 86400000);
  if (!g.todayOff && today >= minDay && today <= maxDay) {
    const x = xOf(today);
    parts.push(`<line x1="${fmt(x)}" y1="${fmt(padT - 4)}" x2="${fmt(x)}" y2="${fmt(padT + rowsH)}" stroke="${SERIES[2]}" stroke-width="1.3" stroke-dasharray="4 3"/>`);
  }
  return { ok: true, svg: svgDoc(W, H, parts.join(''), source, 'Gantt chart'), width: W, height: H, source, error: '', kind: 'gantt' };
}

/* ---------------------------------------------------------- class diagram */

function parseClass(lines) {
  const classes = new Map();
  const order = [];
  const edges = [];
  const ensure = (name) => {
    const id = String(name || '').trim();
    if (!id) return null;
    if (!classes.has(id)) {
      classes.set(id, { id, attrs: [], methods: [] });
      order.push(id);
    }
    return classes.get(id);
  };
  const REL = /^([A-Za-z_]\w*)\s*(?:"[^"]*"\s*)?(<\|--|--\|>|<\|\.\.|\.\.\|>|\*--|--\*|o--|--o|<--|-->|<\.\.|\.\.>|\.\.|--)\s*(?:"[^"]*"\s*)?([A-Za-z_]\w*)(?:\s*:\s*(.*))?$/;
  let current = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('%%')) continue;
    if (/^(classDiagram(-v2)?|direction|title|accTitle|accDescr|note|link|click|style|cssClass|classDef|namespace)\b/i.test(line)) continue;
    if (line === '}') { current = null; continue; }
    let m;
    if ((m = /^class\s+([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*\{?\s*$/.exec(line))) {
      const cls = ensure(m[1]);
      current = line.includes('{') ? cls : null;
      continue;
    }
    if (current) {
      const member = line.trim();
      if (!member) continue;
      if (member.includes('(')) current.methods.push(member);
      else current.attrs.push(member);
      continue;
    }
    if ((m = /^([A-Za-z_]\w*)\s*:\s*(.+)$/.exec(line))) {
      const cls = ensure(m[1]);
      const member = cleanLabel(m[2]);
      if (member.includes('(')) cls.methods.push(member);
      else cls.attrs.push(member);
      continue;
    }
    if ((m = REL.exec(line))) {
      const left = m[1];
      const rel = m[2];
      const right = m[3];
      const label = m[4] ? cleanLabel(m[4]) : '';
      ensure(left);
      ensure(right);
      const dashed = rel.includes('..');
      let from = left;
      let to = right;
      let markerStart = '';
      let markerEnd = '';
      if (rel.startsWith('<')) { from = right; to = left; markerEnd = 'arrow'; }
      else if (rel.endsWith('>')) { markerEnd = 'arrow'; }
      else if (rel.startsWith('*') || rel.startsWith('o')) { markerStart = 'diamond'; }
      else if (rel.endsWith('*') || rel.endsWith('o')) { markerEnd = 'diamond'; }
      edges.push({ from, to, label, dashed, markerStart, markerEnd, layFrom: left, layTo: right });
    }
  }
  return { classes, order, edges };
}

function drawClass(cd, source) {
  const { classes, order, edges } = cd;
  if (!order.length) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The class diagram has no classes.' };
  if (order.length > 40) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The class diagram is too large to draw.' };
  const sizes = new Map();
  for (const id of order) {
    const cls = classes.get(id);
    const attrs = cls.attrs.slice(0, 10).map((line) => String(line).replace(/\s+/g, ' ').slice(0, 34));
    const methods = cls.methods.slice(0, 10).map((line) => String(line).replace(/\s+/g, ' ').slice(0, 34));
    const textW = Math.max(textWidth(id, 11.5) + 26, ...attrs.map((line) => textWidth(line, 10.5)), ...methods.map((line) => textWidth(line, 10.5)), 70);
    const w = Math.min(220, Math.max(90, textW + 20));
    const a = attrs.length;
    const b = methods.length;
    const h = 26 + (a ? 12 + a * 15 : 0) + (b ? 12 + b * 15 : 0) + (a && b ? 1 : 0) + (!a && !b ? 10 : 0);
    sizes.set(id, { w, h, attrs, methods });
  }
  const links = edges.map((e) => ({ from: e.layFrom, to: e.layTo }));
  const { boxes, width, height } = columnLayout(order, links, sizes, 52, 24, 20);
  const markers = markerDefs(source);
  const parts = [markers.defs];
  for (const e of edges) {
    if (e.from === e.to) continue;
    const a = boxes.get(e.from);
    const b = boxes.get(e.to);
    if (!a || !b) continue;
    const p1 = rectEdge(a, b.cx, b.cy);
    const p2 = rectEdge(b, a.cx, a.cy);
    const dx = (p2.x - p1.x) * 0.45;
    const dy = (p2.y - p1.y) * 0.18;
    const d = `M ${fmt(p1.x)} ${fmt(p1.y)} C ${fmt(p1.x + dx)} ${fmt(p1.y + dy)} ${fmt(p2.x - dx)} ${fmt(p2.y - dy)} ${fmt(p2.x)} ${fmt(p2.y)}`;
    const dash = e.dashed ? ' stroke-dasharray="5 4"' : '';
    const ms = e.markerStart === 'diamond' ? ` marker-start="url(#${markers.diamond})"` : '';
    const me = e.markerEnd === 'arrow' ? ` marker-end="url(#${markers.arrow})"` : e.markerEnd === 'diamond' ? ` marker-end="url(#${markers.diamond})"` : '';
    parts.push(`<path class="dg-edge" d="${d}" fill="none" stroke="currentColor" stroke-width="1.4"${dash}${ms}${me} opacity="0.85"/>`);
    if (e.label) {
      parts.push(`<text class="dg-edge-label" x="${fmt((p1.x + p2.x) / 2)}" y="${fmt((p1.y + p2.y) / 2 - 6)}" text-anchor="middle" font-size="10" fill="currentColor">${xml(e.label.slice(0, 28))}</text>`);
    }
  }
  for (const id of order) {
    const s = sizes.get(id);
    const b = boxes.get(id);
    parts.push(`<rect class="dg-node" x="${fmt(b.x)}" y="${fmt(b.y)}" width="${fmt(b.w)}" height="${fmt(b.h)}" rx="4" fill="currentColor" fill-opacity="0.04" stroke="currentColor" stroke-width="1.4"/>`);
    parts.push(`<path d="M ${fmt(b.x + 4)} ${fmt(b.y)} H ${fmt(b.x + b.w - 4)} Q ${fmt(b.x + b.w)} ${fmt(b.y)} ${fmt(b.x + b.w)} ${fmt(b.y + 4)} V ${fmt(b.y + 26)} H ${fmt(b.x)} V ${fmt(b.y + 4)} Q ${fmt(b.x)} ${fmt(b.y)} ${fmt(b.x + 4)} ${fmt(b.y)} Z" fill="currentColor" fill-opacity="0.13"/>`);
    parts.push(`<line x1="${fmt(b.x)}" y1="${fmt(b.y + 26)}" x2="${fmt(b.x + b.w)}" y2="${fmt(b.y + 26)}" stroke="currentColor" stroke-width="1.2"/>`);
    parts.push(`<text class="dg-label" x="${fmt(b.cx)}" y="${fmt(b.y + 17)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="currentColor">${xml(id.slice(0, 24))}</text>`);
    let y = b.y + 26;
    if (s.attrs.length) {
      y += 6;
      for (const line of s.attrs) {
        parts.push(`<text class="dg-label" x="${fmt(b.x + 9)}" y="${fmt(y + 11)}" font-size="10.5" fill="currentColor" opacity="0.9">${xml(line)}</text>`);
        y += 15;
      }
      y += 6;
    }
    if (s.attrs.length && s.methods.length) {
      parts.push(`<line x1="${fmt(b.x)}" y1="${fmt(y)}" x2="${fmt(b.x + b.w)}" y2="${fmt(y)}" stroke="currentColor" stroke-width="1" opacity="0.35"/>`);
      y += 1;
    }
    if (s.methods.length) {
      y += 6;
      for (const line of s.methods) {
        parts.push(`<text class="dg-label" x="${fmt(b.x + 9)}" y="${fmt(y + 11)}" font-size="10.5" font-style="italic" fill="currentColor" opacity="0.9">${xml(line)}</text>`);
        y += 15;
      }
      y += 6;
    }
  }
  return { ok: true, svg: svgDoc(width, height, parts.join(''), source, 'Class diagram'), width, height, source, error: '', kind: 'class' };
}

/* ------------------------------------------------- entity relationships */

function parseEr(lines) {
  const entities = new Map();
  const order = [];
  const rels = [];
  const ensure = (name) => {
    const id = String(name || '').trim();
    if (!id) return null;
    if (!entities.has(id)) {
      entities.set(id, { id, attrs: [] });
      order.push(id);
    }
    return entities.get(id);
  };
  let current = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('%%')) continue;
    if (/^(erDiagram|direction|title|accTitle|accDescr|classDef|class|style)\b/i.test(line)) continue;
    if (line === '}') { current = null; continue; }
    let m;
    if ((m = /^([A-Za-z_][\w-]*)\s*\{\s*$/.exec(line))) { current = ensure(m[1]); continue; }
    if (current) { current.attrs.push(line.replace(/\s+/g, ' ').slice(0, 36)); continue; }
    if ((m = /^([A-Za-z_][\w-]*)\s+([|}{o]+)\s*(--|\.\.)\s*([|}{o]+)\s+([A-Za-z_][\w-]*)\s*(?::\s*(.*))?$/.exec(line))) {
      const left = m[1];
      const right = m[5];
      ensure(left);
      ensure(right);
      rels.push({ left, right, leftCard: m[2], rightCard: m[4], dashed: m[3] === '..', label: m[6] ? cleanLabel(m[6]) : '' });
    }
  }
  return { entities, order, rels };
}

function drawEr(er, source) {
  const { entities, order, rels } = er;
  if (!order.length) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The diagram has no entities.' };
  if (order.length > 40) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The diagram is too large to draw.' };
  const sizes = new Map();
  for (const id of order) {
    const attrs = entities.get(id).attrs.slice(0, 14);
    const tw = Math.max(textWidth(id, 11.5) + 28, ...attrs.map((line) => textWidth(line, 10.5) + 22), 84);
    const w = Math.min(220, Math.max(90, tw));
    const h = 26 + (attrs.length ? 12 + attrs.length * 15 : 10);
    sizes.set(id, { w, h, attrs });
  }
  const links = rels.map((r) => ({ from: r.left, to: r.right }));
  const { boxes, width, height } = columnLayout(order, links, sizes, 78, 24, 20);
  const parts = [];
  for (const r of rels) {
    const a = boxes.get(r.left);
    const b = boxes.get(r.right);
    if (!a || !b || r.left === r.right) continue;
    const p1 = rectEdge(a, b.cx, b.cy);
    const p2 = rectEdge(b, a.cx, a.cy);
    const dx = (p2.x - p1.x) * 0.35;
    const d = `M ${fmt(p1.x)} ${fmt(p1.y)} C ${fmt(p1.x + dx)} ${fmt(p1.y)} ${fmt(p2.x - dx)} ${fmt(p2.y)} ${fmt(p2.x)} ${fmt(p2.y)}`;
    const dash = r.dashed ? ' stroke-dasharray="5 4"' : '';
    parts.push(`<path class="dg-edge" d="${d}" fill="none" stroke="currentColor" stroke-width="1.4"${dash} opacity="0.82"/>`);
    const c1x = p1.x + (p2.x - p1.x) * 0.14;
    const c1y = p1.y + (p2.y - p1.y) * 0.14;
    const c2x = p1.x + (p2.x - p1.x) * 0.86;
    const c2y = p1.y + (p2.y - p1.y) * 0.86;
    parts.push(`<text x="${fmt(c1x)}" y="${fmt(c1y - 4)}" text-anchor="middle" font-size="9.5" fill="currentColor" opacity="0.8">${xml(r.leftCard)}</text>`);
    parts.push(`<text x="${fmt(c2x)}" y="${fmt(c2y - 4)}" text-anchor="middle" font-size="9.5" fill="currentColor" opacity="0.8">${xml(r.rightCard)}</text>`);
    if (r.label) parts.push(`<text class="dg-edge-label" x="${fmt((p1.x + p2.x) / 2)}" y="${fmt((p1.y + p2.y) / 2 - 8)}" text-anchor="middle" font-size="10" fill="currentColor">${xml(r.label.slice(0, 26))}</text>`);
  }
  for (const id of order) {
    const s = sizes.get(id);
    const b = boxes.get(id);
    parts.push(`<rect class="dg-node" x="${fmt(b.x)}" y="${fmt(b.y)}" width="${fmt(b.w)}" height="${fmt(b.h)}" rx="4" fill="currentColor" fill-opacity="0.04" stroke="currentColor" stroke-width="1.4"/>`);
    parts.push(`<path d="M ${fmt(b.x + 4)} ${fmt(b.y)} H ${fmt(b.x + b.w - 4)} Q ${fmt(b.x + b.w)} ${fmt(b.y)} ${fmt(b.x + b.w)} ${fmt(b.y + 4)} V ${fmt(b.y + 26)} H ${fmt(b.x)} V ${fmt(b.y + 4)} Q ${fmt(b.x)} ${fmt(b.y)} ${fmt(b.x + 4)} ${fmt(b.y)} Z" fill="currentColor" fill-opacity="0.13"/>`);
    parts.push(`<line x1="${fmt(b.x)}" y1="${fmt(b.y + 26)}" x2="${fmt(b.x + b.w)}" y2="${fmt(b.y + 26)}" stroke="currentColor" stroke-width="1.2"/>`);
    parts.push(`<text class="dg-label" x="${fmt(b.cx)}" y="${fmt(b.y + 17)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="currentColor">${xml(id.slice(0, 24))}</text>`);
    let y = b.y + 26 + 6;
    for (const line of s.attrs) {
      parts.push(`<text class="dg-label" x="${fmt(b.x + 9)}" y="${fmt(y + 11)}" font-size="10.5" fill="currentColor" opacity="0.9">${xml(line)}</text>`);
      y += 15;
    }
  }
  return { ok: true, svg: svgDoc(width, height, parts.join(''), source, 'Entity relationship diagram'), width, height, source, error: '', kind: 'er' };
}

/* --------------------------------------------------------------- public */

export function mermaidFigure(source, _opts = {}) {
  const text = String(source == null ? '' : source).replace(/\r\n?/g, '\n').trim();
  if (!text) return { ok: false, svg: '', width: 0, height: 0, source: text, error: 'The diagram is empty.' };
  if (text.length > DIAGRAM_MAX) return { ok: false, svg: '', width: 0, height: 0, source: text, error: `The diagram is longer than ${DIAGRAM_MAX} characters.` };
  const lines = text.split('\n');
  if (lines.length > DIAGRAM_LINES_MAX) return { ok: false, svg: '', width: 0, height: 0, source: text, error: `The diagram has more than ${DIAGRAM_LINES_MAX} lines.` };
  const first = lines.find((line) => line.trim() && !line.trim().startsWith('%%')) || '';
  const head = first.trim();
  try {
    let flow = /^(flowchart|graph)\b/i.exec(head);
    if (flow) {
      const dir = /^(?:flowchart|graph)\s+(TD|TB|BT|LR|RL)\b/i.exec(head);
      return drawFlowchart(parseFlowchart(lines.filter((line) => line !== first), (dir ? dir[1] : 'TD').toUpperCase()), text);
    }
    if (/^sequenceDiagram\b/i.test(head)) {
      return drawSequence(parseSequence(lines.filter((line) => line !== first)), text);
    }
    if (/^pie\b/i.test(head)) {
      return drawPie(parsePie(lines, head), text);
    }
    if (/^xychart-beta\b/i.test(head)) {
      return drawXy(parseXy(lines, head), text);
    }
    if (/^mindmap\b/i.test(head)) {
      return drawMind(parseMind(lines.filter((line) => line !== first)), text);
    }
    if (/^stateDiagram(?:-v2)?\b/i.test(head)) {
      return drawState(parseState(lines.filter((line) => line !== first)), text);
    }
    if (/^classDiagram(?:-v2)?\b/i.test(head)) {
      return drawClass(parseClass(lines.filter((line) => line !== first)), text);
    }
    if (/^erDiagram\b/i.test(head)) {
      return drawEr(parseEr(lines.filter((line) => line !== first)), text);
    }
    if (/^gantt\b/i.test(head)) {
      return drawGantt(parseGantt(lines.filter((line) => line !== first)), text);
    }
    if (/^quadrantChart\b/i.test(head)) {
      return drawQuadrant(parseQuadrant(lines), text);
    }
    const kind = head.split(/\s+/)[0] || 'diagram';
    return {
      ok: false, svg: '', width: 0, height: 0, source: text,
      error: `“${kind}” is not drawn here yet. Use flowchart, sequenceDiagram, pie, xychart-beta, mindmap, stateDiagram, classDiagram, erDiagram, gantt or quadrantChart.`,
    };
  } catch (error) {
    return { ok: false, svg: '', width: 0, height: 0, source: text, error: 'The diagram could not be drawn.' };
  }
}

export function diagramKind(source) {
  const first = String(source || '').split(/\r?\n/).map((line) => line.trim()).find((line) => line && !line.startsWith('%%')) || '';
  const name = first.split(/\s+/)[0] || '';
  if (/^(flowchart|graph)$/i.test(name)) return 'flowchart';
  if (/^sequenceDiagram$/i.test(name)) return 'sequence';
  if (/^pie$/i.test(name)) return 'pie';
  if (/^xychart-beta$/i.test(name)) return 'xychart';
  if (/^mindmap$/i.test(name)) return 'mindmap';
  if (/^stateDiagram(-v2)?$/i.test(name)) return 'state';
  if (/^classDiagram(-v2)?$/i.test(name)) return 'class';
  if (/^erDiagram$/i.test(name)) return 'er';
  if (/^gantt$/i.test(name)) return 'gantt';
  if (/^quadrantChart$/i.test(name)) return 'quadrant';
  return '';
}
