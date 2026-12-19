// Syncraft diagrams: Mermaid source drawn as an SVG figure, in the style of
// NoteCraft (MIT OR Apache-2.0). Pure functions; no DOM, so tests can call it.
//
// Supported: flowcharts (flowchart/graph TD, TB, BT, LR, RL), sequence
// diagrams, pie charts and xychart-beta bar/line charts.
// Other diagram types say so and keep their text. It never throws.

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
  if (node.shape === 'diamond') return { w: w + 16, h: h + 14, lines };
  if (node.shape === 'circle') return { w: Math.max(w, h + 10), h: Math.max(h, w - 6), lines };
  return { w, h, lines };
}

function drawFlowchart(fc, source) {
  const { nodes, order, edges, direction } = fc;
  if (!order.length) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The diagram has no nodes.' };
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
    const strokeW = e.thick ? 2.6 : 1.5;
    const dash = e.dashed ? ' stroke-dasharray="5 4"' : '';
    const marker = e.directed ? ` marker-end="url(#${markerId})"` : '';
    parts.push(`<path class="dg-edge" d="${d}" fill="none" stroke="currentColor" stroke-width="${strokeW}"${dash}${marker} opacity="0.82"/>`);
    if (e.label) {
      parts.push(`<text class="dg-edge-label" x="${fmt(lx)}" y="${fmt(ly)}" text-anchor="middle" font-size="10" fill="currentColor">${xml(e.label)}</text>`);
    }
  }

  for (const id of order) {
    const node = nodes.get(id);
    const b = box(id);
    const shape = node.shape;
    const style = 'fill="currentColor" fill-opacity="0.09" stroke="currentColor" stroke-width="1.4"';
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
  return { ok: true, svg: svgDoc(width, height, parts.join(''), source, 'Flowchart'), width, height, source, error: '', kind: 'flowchart' };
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
    const kind = head.split(/\s+/)[0] || 'diagram';
    return {
      ok: false, svg: '', width: 0, height: 0, source: text,
      error: `“${kind}” is not drawn here yet. Use flowchart, sequenceDiagram, pie or xychart-beta.`,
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
  return '';
}
