// Syncraft math: a TeX subset laid out into an SVG figure, in the style of
// NoteCraft (MIT OR Apache-2.0). Pure functions; no DOM, so tests can call it.
//
// Supported: letters, numbers, operators, Greek letters and common symbols,
// superscripts and subscripts, \frac, \sqrt with an optional index, \sum,
// \prod, \int and \lim with limits, \left ... \right delimiters, \text,
// accents, matrix and cases environments, and spacing commands.
// Anything it does not know is kept as literal text. It never throws.

export const TEX_MAX = 4000;
export const TEX_DEPTH_MAX = 40;

export const MATH_EXAMPLES = [
  { name: 'Fraction', tex: '\\frac{a}{b} = \\frac{ac}{bc}' },
  { name: 'Quadratic', tex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
  { name: 'Sum', tex: '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}' },
  { name: 'Integral', tex: '\\int_{0}^{\\infty} e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}' },
  { name: 'Matrix', tex: 'A = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  { name: 'Cases', tex: 'f(x) = \\begin{cases} x^2 & x \\ge 0 \\\\ -x & x < 0 \\end{cases}' },
  { name: 'Greek', tex: '\\alpha + \\beta = \\gamma, \\quad \\pi \\approx 3.14159' },
  { name: 'Limit', tex: '\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1' },
];

const GREEK = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ϵ', varepsilon: 'ε', zeta: 'ζ', eta: 'η',
  theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', omicron: 'ο',
  pi: 'π', varpi: 'ϖ', rho: 'ρ', varrho: 'ϱ', sigma: 'σ', varsigma: 'ς', tau: 'τ', upsilon: 'υ',
  phi: 'ϕ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
};
const GREEK_UP = {
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ',
  Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
};

// [glyph, class]
const SYMBOLS = {
  times: ['×', 'bin'], cdot: ['⋅', 'bin'], div: ['÷', 'bin'], pm: ['±', 'bin'], mp: ['∓', 'bin'],
  ast: ['∗', 'bin'], star: ['⋆', 'bin'], circ: ['∘', 'bin'], bullet: ['•', 'bin'],
  le: ['≤', 'rel'], leq: ['≤', 'rel'], ge: ['≥', 'rel'], geq: ['≥', 'rel'], ne: ['≠', 'rel'],
  neq: ['≠', 'rel'], approx: ['≈', 'rel'], equiv: ['≡', 'rel'], sim: ['∼', 'rel'], simeq: ['≃', 'rel'],
  propto: ['∝', 'rel'], ll: ['≪', 'rel'], gg: ['≫', 'rel'], perp: ['⊥', 'rel'], parallel: ['∥', 'rel'],
  to: ['→', 'rel'], rightarrow: ['→', 'rel'], leftarrow: ['←', 'rel'], leftrightarrow: ['↔', 'rel'],
  Rightarrow: ['⇒', 'rel'], Leftarrow: ['⇐', 'rel'], Leftrightarrow: ['⇔', 'rel'],
  implies: ['⟹', 'rel'], iff: ['⟺', 'rel'], mapsto: ['↦', 'rel'], gets: ['←', 'rel'],
  in: ['∈', 'rel'], notin: ['∉', 'rel'], ni: ['∋', 'rel'], subset: ['⊂', 'rel'], subseteq: ['⊆', 'rel'],
  supset: ['⊃', 'rel'], supseteq: ['⊇', 'rel'], mid: ['∣', 'rel'],
  cup: ['∪', 'bin'], cap: ['∩', 'bin'], setminus: ['∖', 'bin'], land: ['∧', 'bin'], lor: ['∨', 'bin'],
  oplus: ['⊕', 'bin'], otimes: ['⊗', 'bin'],
  infty: ['∞', 'ord'], partial: ['∂', 'ord'], nabla: ['∇', 'ord'], forall: ['∀', 'ord'],
  exists: ['∃', 'ord'], emptyset: ['∅', 'ord'], varnothing: ['∅', 'ord'], angle: ['∠', 'ord'],
  degree: ['°', 'ord'], prime: ['′', 'ord'], ldots: ['…', 'ord'], cdots: ['⋯', 'ord'], dots: ['…', 'ord'],
  vdots: ['⋮', 'ord'], ddots: ['⋱', 'ord'], hbar: ['ℏ', 'ord'], ell: ['ℓ', 'ord'], Re: ['ℜ', 'ord'],
  Im: ['ℑ', 'ord'], aleph: ['ℵ', 'ord'], neg: ['¬', 'ord'], lnot: ['¬', 'ord'],
  langle: ['⟨', 'open'], rangle: ['⟩', 'close'], lfloor: ['⌊', 'open'], rfloor: ['⌋', 'close'],
  lceil: ['⌈', 'open'], rceil: ['⌉', 'close'], lvert: ['|', 'open'], rvert: ['|', 'close'],
  vert: ['|', 'ord'], lVert: ['‖', 'open'], rVert: ['‖', 'close'], backslash: ['\\', 'ord'],
};

const FUNCTIONS = new Set([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh',
  'coth', 'log', 'ln', 'lg', 'exp', 'det', 'dim', 'gcd', 'hom', 'ker', 'deg', 'arg', 'Pr',
]);

const BIG = {
  sum: ['∑', 'big', true], prod: ['∏', 'big', true], coprod: ['∐', 'big', true],
  int: ['∫', 'int', false], iint: ['∬', 'int', false], iiint: ['∭', 'int', false], oint: ['∮', 'int', false],
  bigcup: ['⋃', 'big', true], bigcap: ['⋂', 'big', true],
  lim: ['lim', 'word', true], max: ['max', 'word', true], min: ['min', 'word', true],
  sup: ['sup', 'word', true], inf: ['inf', 'word', true],
};

const ACCENTS = {
  hat: 'hat', widehat: 'hat', bar: 'bar', overline: 'bar', vec: 'vec', dot: 'dot', ddot: 'ddot',
  tilde: 'tilde', widetilde: 'tilde', underline: 'under', mathring: 'circle',
};

const MATRIX_ENVS = new Set(['matrix', 'pmatrix', 'bmatrix', 'Bmatrix', 'vmatrix', 'Vmatrix', 'cases', 'aligned', 'align', 'array', 'smallmatrix']);
const DELIMS = {
  '{': '{', '}': '}', lbrace: '{', rbrace: '}', langle: '⟨', rangle: '⟩', lfloor: '⌊', rfloor: '⌋',
  lceil: '⌈', rceil: '⌉', '|': '‖', vert: '|', lvert: '|', rvert: '|', Vert: '‖', lVert: '‖', rVert: '‖',
  backslash: '\\',
};
const SPACES = {
  ',': 0.17, ':': 0.22, '>': 0.22, ';': 0.28, '!': -0.17, ' ': 0.33, quad: 1, qquad: 2,
  enspace: 0.5, thinspace: 0.17,
};
const ESCAPED = new Set(['{', '}', '%', '$', '&', '#', '_']);

/* --------------------------------------------------------------- parser */

class Parser {
  constructor(src) {
    this.s = src;
    this.i = 0;
    this.depth = 0;
  }

  ws() {
    while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i += 1;
  }

  atEnd() {
    return this.i >= this.s.length;
  }

  // Reads the name after a backslash. A non-letter gives one character.
  readName() {
    const m = /^[A-Za-z]+/.exec(this.s.slice(this.i));
    if (m) {
      this.i += m[0].length;
      return m[0];
    }
    if (this.i < this.s.length) return this.s[this.i++];
    return '';
  }

  // Reads the raw text of a group: { ... } or one token.
  readRaw() {
    this.ws();
    if (this.s[this.i] !== '{') {
      if (this.s[this.i] === '\\') {
        this.i += 1;
        return this.readName();
      }
      return this.i < this.s.length ? this.s[this.i++] : '';
    }
    let depth = 0;
    const start = this.i + 1;
    this.i += 1;
    while (this.i < this.s.length) {
      const c = this.s[this.i];
      if (c === '\\') {
        this.i += 2;
        continue;
      }
      if (c === '{') depth += 1;
      else if (c === '}') {
        if (depth === 0) {
          const out = this.s.slice(start, this.i);
          this.i += 1;
          return out;
        }
        depth -= 1;
      }
      this.i += 1;
    }
    return this.s.slice(start);
  }

  // One TeX argument: a braced group or a single atom.
  parseArg() {
    this.ws();
    if (this.depth >= TEX_DEPTH_MAX) return { k: 'row', items: [] };
    if (this.s[this.i] === '{') {
      this.i += 1;
      this.depth += 1;
      const row = this.parseList({ brace: true });
      this.depth -= 1;
      if (this.s[this.i] === '}') this.i += 1;
      return row;
    }
    this.depth += 1;
    const atom = this.parseAtom();
    this.depth -= 1;
    return atom || { k: 'row', items: [] };
  }

  parseList(stops = {}) {
    const items = [];
    let guard = 0;
    while (guard < 20000) {
      guard += 1;
      this.ws();
      if (this.atEnd()) break;
      const c = this.s[this.i];
      if (c === '}') {
        if (stops.brace) break;
        this.i += 1;
        continue;
      }
      if (c === ']' && stops.square) break;
      if (c === '&' && stops.ampersand) break;
      if (c === '\\') {
        const save = this.i;
        this.i += 1;
        const name = this.readName();
        if (name === '\\' || name === 'cr') {
          this.i = save;
          if (stops.rowbreak) break;
          this.i += name.length + 1;
          items.push({ k: 'space', em: 0.3 });
          continue;
        }
        if (name === 'right' && stops.right) {
          this.i = save;
          break;
        }
        if (name === 'end' && stops.end) {
          this.i = save;
          break;
        }
        this.i = save;
        items.push(this.parseTerm());
        continue;
      }
      if (c === '^' || c === '_' || c === "'") {
        items.push(this.parseScripts({ k: 'row', items: [] }));
        continue;
      }
      const term = this.parseTerm();
      if (term) items.push(term);
      else this.i += 1;
    }
    return { k: 'row', items };
  }

  parseTerm() {
    this.ws();
    const base = this.parseAtom();
    if (!base) return null;
    return this.parseScripts(base);
  }

  parseScripts(base) {
    let sup = null;
    let sub = null;
    let guard = 0;
    while (guard < 200) {
      guard += 1;
      this.ws();
      const c = this.s[this.i];
      if (c === "'") {
        let primes = '';
        while (this.s[this.i] === "'") {
          primes += '′';
          this.i += 1;
        }
        const arg = { k: 'atom', text: primes, cls: 'ord', italic: false };
        sup = sup ? { k: 'row', items: [sup, arg] } : arg;
        continue;
      }
      if (c !== '^' && c !== '_') break;
      this.i += 1;
      const arg = this.parseArg();
      if (c === '^') sup = sup ? { k: 'row', items: [sup, arg] } : arg;
      else sub = sub ? { k: 'row', items: [sub, arg] } : arg;
    }
    if (!sup && !sub) return base;
    if (base.k === 'bigop') return { ...base, sub, sup };
    return { k: 'script', base, sup, sub };
  }

  parseAtom() {
    this.ws();
    if (this.atEnd()) return null;
    const c = this.s[this.i];
    if (c === '{') {
      this.i += 1;
      this.depth += 1;
      const row = this.parseList({ brace: true });
      this.depth -= 1;
      if (this.s[this.i] === '}') this.i += 1;
      return row;
    }
    if (c === '\\') {
      this.i += 1;
      return this.command(this.readName());
    }
    if (/[0-9]/.test(c)) {
      const m = /^[0-9]+(?:\.[0-9]+)?/.exec(this.s.slice(this.i));
      this.i += m[0].length;
      return { k: 'atom', text: m[0], cls: 'ord', italic: false };
    }
    if (/[A-Za-z]/.test(c)) {
      this.i += 1;
      return { k: 'atom', text: c, cls: 'ord', italic: true };
    }
    this.i += 1;
    if (c === '-') return { k: 'atom', text: '−', cls: 'bin' };
    if (c === '+') return { k: 'atom', text: '+', cls: 'bin' };
    if (c === '*') return { k: 'atom', text: '∗', cls: 'bin' };
    if (c === '=' || c === '<' || c === '>') return { k: 'atom', text: c, cls: 'rel' };
    if (c === ',' || c === ';' || c === ':') return { k: 'atom', text: c, cls: 'punct' };
    if (c === '(' || c === '[') return { k: 'atom', text: c, cls: 'open' };
    if (c === ')' || c === ']' || c === '!') return { k: 'atom', text: c, cls: 'close' };
    if (c === '|') return { k: 'atom', text: '|', cls: 'ord' };
    if (c === '~') return { k: 'space', em: 0.33 };
    if (c === '&') return { k: 'space', em: 0.5 };
    if (c === '/') return { k: 'atom', text: '/', cls: 'ord', italic: false };
    if (c === '$' || c === '#' || c === '_' || c === '%') return { k: 'atom', text: c, cls: 'ord', italic: false };
    if (c === ' ' || c === '\n' || c === '\t') return { k: 'space', em: 0.25 };
    return { k: 'atom', text: c, cls: 'ord', italic: false };
  }

  readDelim() {
    this.ws();
    if (this.atEnd()) return '';
    const c = this.s[this.i];
    if (c === '\\') {
      this.i += 1;
      const name = this.readName();
      return DELIMS[name] != null ? DELIMS[name] : name;
    }
    this.i += 1;
    if (c === '.') return '';
    return c;
  }

  command(name) {
    if (name === 'frac' || name === 'dfrac' || name === 'tfrac' || name === 'cfrac') {
      return { k: 'frac', num: this.parseArg(), den: this.parseArg(), forceDisplay: name === 'dfrac' };
    }
    if (name === 'sqrt') {
      this.ws();
      let index = null;
      if (this.s[this.i] === '[') {
        this.i += 1;
        this.depth += 1;
        index = this.parseList({ square: true });
        this.depth -= 1;
        if (this.s[this.i] === ']') this.i += 1;
      }
      return { k: 'sqrt', index, body: this.parseArg() };
    }
    if (name === 'text' || name === 'textrm' || name === 'textbf' || name === 'textit' || name === 'texttt') {
      return { k: 'text', text: this.readRaw() };
    }
    if (name === 'mathrm' || name === 'mathbf' || name === 'mathit' || name === 'mathsf' || name === 'mathtt' || name === 'mathbb' || name === 'mathcal' || name === 'operatorname') {
      return { k: 'text', text: this.readRaw(), math: true };
    }
    if (name === 'left') {
      const open = this.readDelim();
      this.depth += 1;
      const body = this.parseList({ right: true });
      this.depth -= 1;
      let close = '';
      this.ws();
      if (this.s[this.i] === '\\') {
        const save = this.i;
        this.i += 1;
        if (this.readName() === 'right') close = this.readDelim();
        else this.i = save;
      }
      return { k: 'delim', open, close, body };
    }
    if (name === 'right') {
      const stray = this.readDelim();
      return { k: 'literal', text: stray ? '\\right' + stray : '\\right' };
    }
    if (name === 'begin') {
      const env = this.readRaw();
      if (MATRIX_ENVS.has(env)) {
        if (env === 'array') this.readRaw(); // the column spec
        return this.matrix(env);
      }
      return { k: 'literal', text: '\\begin{' + env + '}' };
    }
    if (name === 'end') {
      const env = this.readRaw();
      return { k: 'literal', text: '\\end{' + env + '}' };
    }
    if (ACCENTS[name]) return { k: 'accent', kind: ACCENTS[name], body: this.parseArg() };
    if (BIG[name]) {
      const [ch, kind, limits] = BIG[name];
      return { k: 'bigop', ch, kind, limits, sub: null, sup: null };
    }
    if (FUNCTIONS.has(name)) {
      // \sin x: a thin gap follows the name.
      return { k: 'row', items: [{ k: 'atom', text: name, cls: 'op', italic: false }, { k: 'space', em: 0.16 }] };
    }
    if (GREEK[name]) return { k: 'atom', text: GREEK[name], cls: 'ord', italic: true };
    if (GREEK_UP[name]) return { k: 'atom', text: GREEK_UP[name], cls: 'ord', italic: false };
    if (SYMBOLS[name]) {
      const [ch, cls] = SYMBOLS[name];
      return { k: 'atom', text: ch, cls, italic: false };
    }
    if (SPACES[name] != null) return { k: 'space', em: SPACES[name] };
    if (ESCAPED.has(name)) return { k: 'atom', text: name, cls: 'ord', italic: false };
    if (name === '\\') return { k: 'space', em: 0.3 };
    if (name === 'displaystyle' || name === 'textstyle' || name === 'limits' || name === 'nolimits') return { k: 'space', em: 0 };
    return { k: 'literal', text: '\\' + name };
  }

  matrix(env) {
    const rows = [];
    let row = [];
    const small = env === 'smallmatrix';
    const left = env === 'cases' || env === 'aligned' || env === 'align' || env === 'array';
    let guard = 0;
    while (guard < 5000) {
      guard += 1;
      const cell = this.parseList({ ampersand: true, rowbreak: true, end: true });
      row.push(cell);
      this.ws();
      if (this.atEnd()) break;
      const c = this.s[this.i];
      if (c === '&') {
        this.i += 1;
        continue;
      }
      if (c === '\\') {
        const save = this.i;
        this.i += 1;
        const nm = this.readName();
        if (nm === '\\' || nm === 'cr') {
          rows.push(row);
          row = [];
          continue;
        }
        if (nm === 'end') {
          this.i = save;
          break;
        }
        this.i = save;
        break;
      }
      if (c === '}') {
        this.i += 1;
        break;
      }
      break;
    }
    if (row.length && row.some((cell) => cell.items.length)) rows.push(row);
    // Consume \end{env}.
    this.ws();
    if (this.s[this.i] === '\\') {
      const save = this.i;
      this.i += 1;
      if (this.readName() === 'end') this.readRaw();
      else this.i = save;
    }
    return { k: 'matrix', env, rows, left, small };
  }
}

/* --------------------------------------------------------------- layout */

function fmt(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return String(v === 0 ? 0 : v);
}

function xml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const CHAR_W = {
  '0': 0.5, '1': 0.5, '2': 0.5, '3': 0.5, '4': 0.5, '5': 0.5, '6': 0.5, '7': 0.5, '8': 0.5, '9': 0.5,
  f: 0.36, i: 0.28, j: 0.28, l: 0.28, m: 0.84, w: 0.72, W: 0.92, M: 0.88, r: 0.42, t: 0.36,
  '(': 0.39, ')': 0.39, '[': 0.3, ']': 0.3, '{': 0.48, '}': 0.48,
  '+': 0.78, '-': 0.78, '−': 0.78, '=': 0.78, '<': 0.78, '>': 0.78, '≤': 0.78, '≥': 0.78,
  '≠': 0.78, '≈': 0.78, '±': 0.78, '×': 0.78, '÷': 0.78, '⋅': 0.5, '→': 0.9, '⇒': 0.9,
  ',': 0.28, '.': 0.28, ';': 0.34, ':': 0.34, '!': 0.28, '|': 0.28, '/': 0.5, '∗': 0.5,
  '∑': 0.95, '∏': 0.95, '∫': 0.62, '√': 0.82, '∞': 0.92, '∂': 0.56, 'π': 0.56, 'α': 0.6,
  ' ': 0.33, '′': 0.26,
};

function charW(ch) {
  if (CHAR_W[ch] != null) return CHAR_W[ch];
  const code = ch.codePointAt(0) || 0;
  if (code > 0x2e80) return 0.95;
  if (/[A-Z]/.test(ch)) return 0.68;
  if (/[a-z]/.test(ch)) return 0.52;
  return 0.56;
}

function measure(text, size, italic) {
  let u = 0;
  for (const ch of String(text)) u += charW(ch);
  return u * size * (italic ? 0.96 : 1);
}

function box(w, a, d, draw) {
  return { w: Math.max(0, w), a: Math.max(0, a), d: Math.max(0, d), draw: draw || [] };
}

function shiftOp(op, dx, dy) {
  const out = { ...op };
  if (out.t === 'text') {
    out.x = (out.x || 0) + dx;
    out.y = (out.y || 0) + dy;
  } else if (out.t === 'line') {
    out.x1 += dx; out.x2 += dx; out.y1 += dy; out.y2 += dy;
  } else if (out.t === 'rect') {
    out.x += dx; out.y += dy;
  } else if (out.t === 'path') {
    out.dx = (out.dx || 0) + dx;
    out.dy = (out.dy || 0) + dy;
  }
  return out;
}

function shifted(draw, dx, dy) {
  return draw.map((op) => shiftOp(op, dx, dy));
}

function textBox(text, size, opts = {}) {
  const italic = Boolean(opts.italic);
  const roman = Boolean(opts.roman);
  const family = opts.math ? 'math' : roman ? 'roman' : 'math';
  const width = measure(text, size, italic);
  const draw = [{ t: 'text', x: 0, y: 0, text, size, italic, family }];
  return box(width, size * 0.72, size * 0.22, draw);
}

function spaceBetween(prev, cls) {
  const after = { bin: 0.13, rel: 0.15, punct: 0.12, op: 0.17, big: 0.12 }[prev] || 0;
  const before = { bin: prev ? 0.13 : 0, rel: 0.15, op: 0.05, big: 0.1 }[cls] || 0;
  if ((cls === 'bin' && (!prev || ['bin', 'rel', 'open', 'punct'].includes(prev)))) return 0.06;
  return after + before;
}

function layoutNode(node, size, ctx) {
  if (!node) return box(0, 0, 0, []);
  if (node.k === 'row') return layoutRow(node.items, size, ctx);
  if (node.k === 'atom') {
    const b = textBox(node.text, size, { italic: node.italic });
    if (['(', ')'].includes(node.text)) return box(b.w, size * 0.76, size * 0.24, b.draw);
    if (node.text === '∫' || node.text === '∑') return box(b.w, size * 0.9, size * 0.3, b.draw);
    return b;
  }
  if (node.k === 'text') return textBox(node.text, size, { roman: true, math: node.math });
  if (node.k === 'literal') return textBox(node.text, size, { family: 'math' });
  if (node.k === 'space') return box(Math.max(0, node.em * size), 0, 0, []);
  if (node.k === 'frac') return layoutFrac(node, size, ctx);
  if (node.k === 'sqrt') return layoutSqrt(node, size, ctx);
  if (node.k === 'script') return layoutScript(node, size, ctx);
  if (node.k === 'bigop') return layoutBig(node, size, ctx);
  if (node.k === 'delim') return layoutDelim(node, size, ctx);
  if (node.k === 'accent') return layoutAccent(node, size, ctx);
  if (node.k === 'matrix') return layoutMatrix(node, size, ctx);
  return box(0, 0, 0, []);
}

function layoutRow(items, size, ctx) {
  const boxes = [];
  let prevCls = null;
  for (const item of items) {
    const b = layoutNode(item, size, ctx);
    let cls = 'ord';
    if (item.k === 'atom') cls = item.cls;
    else if (item.k === 'bigop') cls = 'big';
    else if (item.k === 'row' && item.items.length === 1 && item.items[0].k === 'atom') cls = item.items[0].cls;
    const gap = prevCls ? spaceBetween(prevCls, cls) * size : (cls === 'bin' ? 0 : 0);
    boxes.push({ b, gap });
    prevCls = cls;
  }
  let x = 0;
  let a = 0;
  let d = 0;
  const draw = [];
  for (const item of boxes) {
    x += item.gap;
    draw.push(...shifted(item.b.draw, x, 0));
    x += item.b.w;
    a = Math.max(a, item.b.a);
    d = Math.max(d, item.b.d);
  }
  return box(x, a, d, draw);
}

function layoutFrac(node, size, ctx) {
  const display = Boolean(ctx.display || node.forceDisplay);
  const csize = display ? size * 0.95 : size * 0.82;
  const num = layoutNode(node.num, csize, { ...ctx, depth: ctx.depth + 1 });
  const den = layoutNode(node.den, csize, { ...ctx, depth: ctx.depth + 1 });
  const pad = 0.12 * size;
  const axis = 0.26 * size;
  const barY = -axis;
  const w = Math.max(num.w, den.w) + 0.28 * size;
  const numX = (w - num.w) / 2;
  const denX = (w - den.w) / 2;
  const numBase = barY - pad - num.d;
  const denBase = barY + pad + den.a;
  const thick = Math.max(1, 0.05 * size);
  const draw = [
    ...shifted(num.draw, numX, numBase),
    ...shifted(den.draw, denX, denBase),
    { t: 'line', x1: 0.09 * size, y1: barY, x2: w - 0.09 * size, y2: barY, w: thick },
  ];
  const a = -(numBase - num.a);
  const d = denBase + den.d;
  return box(w, a, d, draw);
}

function layoutSqrt(node, size, ctx) {
  const body = layoutNode(node.body, size, { ...ctx, depth: ctx.depth + 1 });
  const index = node.index ? layoutNode(node.index, size * 0.6, { ...ctx, depth: ctx.depth + 1 }) : null;
  const shift = index ? Math.max(0, index.w * 0.55) : 0;
  const top = -(body.a + 0.12 * size);
  const radW = 0.52 * size + (body.a > size * 0.85 ? 0.08 * size : 0);
  const thick = Math.max(1, 0.055 * size);
  const pts = [
    [0, -0.26 * size], [0.15 * size, -0.34 * size], [0.34 * size, body.d + 0.04 * size],
    [radW, top], [radW + body.w + 0.14 * size, top],
  ];
  const dPath = pts.map((p, i) => `${i ? 'L' : 'M'} ${fmt(p[0] + shift)} ${fmt(p[1])}`).join(' ');
  const draw = [];
  if (index) draw.push(...shifted(index.draw, 0.04 * size, -0.58 * size));
  draw.push(...shifted(body.draw, radW + shift + 0.08 * size, 0));
  draw.push({ t: 'path', d: dPath, stroke: thick, fill: false });
  const w = shift + radW + body.w + 0.2 * size;
  const a = Math.max(-top + thick, index ? 0.58 * size + index.a : 0);
  const d = Math.max(body.d, 0.34 * size);
  return box(w, a, d, draw);
}

function layoutScript(node, size, ctx) {
  const base = layoutNode(node.base, size, ctx);
  const ssize = size * 0.7;
  const sup = node.sup ? layoutNode(node.sup, ssize, { ...ctx, depth: ctx.depth + 1 }) : null;
  const sub = node.sub ? layoutNode(node.sub, ssize, { ...ctx, depth: ctx.depth + 1 }) : null;
  const supY = -(Math.max(base.a * 0.62, size * 0.42) + 0.04 * size);
  const subY = Math.max(base.d * 0.4, size * 0.16) + 0.04 * size;
  const x = base.w + 0.035 * size;
  const subX = x + (sup && sub ? Math.min(sup.w * 0.3, 0.09 * size) : 0);
  const draw = [
    ...base.draw,
    ...(sup ? shifted(sup.draw, x, supY) : []),
    ...(sub ? shifted(sub.draw, subX, subY) : []),
  ];
  const w = x + Math.max(sup ? sup.w : 0, sub ? sub.w : 0) + 0.03 * size;
  const a = Math.max(base.a, sup ? (-supY + sup.a) : 0);
  const d = Math.max(base.d, sub ? (subY + sub.d) : 0);
  return box(w, a, d, draw);
}

function layoutBig(node, size, ctx) {
  const display = Boolean(ctx.display);
  const useLimits = node.limits && display;
  const word = node.kind === 'word';
  const opSize = word ? size : display ? size * (node.kind === 'int' ? 1.5 : 1.7) : size * 1.12;
  const symW = measure(node.ch, opSize, false);
  const symA = word ? size * 0.72 : opSize * (node.kind === 'int' ? 0.95 : 0.8);
  const symD = word ? size * 0.22 : opSize * (node.kind === 'int' ? 0.35 : 0.24);
  const symDraw = [{ t: 'text', x: 0, y: 0, text: node.ch, size: opSize, italic: false, family: 'math' }];
  const ssize = size * 0.7;
  const sup = node.sup ? layoutNode(node.sup, ssize, { ...ctx, depth: ctx.depth + 1 }) : null;
  const sub = node.sub ? layoutNode(node.sub, ssize, { ...ctx, depth: ctx.depth + 1 }) : null;
  if (useLimits && (sup || sub)) {
    const w = Math.max(symW, sup ? sup.w : 0, sub ? sub.w : 0) + 0.08 * size;
    const draw = [...shifted(symDraw, (w - symW) / 2, 0)];
    let a = symA;
    let d = symD;
    if (sup) {
      const supBase = -symA - 0.08 * size - sup.d;
      draw.push(...shifted(sup.draw, (w - sup.w) / 2, supBase));
      a = Math.max(a, -supBase + sup.a);
    }
    if (sub) {
      const subBase = symD + 0.08 * size + sub.a;
      draw.push(...shifted(sub.draw, (w - sub.w) / 2, subBase));
      d = Math.max(d, subBase + sub.d);
    }
    return box(w, a, d, draw);
  }
  const x = symW + 0.05 * size;
  const supY = -(Math.max(symA * 0.55, size * 0.42));
  const subY = Math.max(symD * 0.5, size * 0.16);
  const subX = x + (sup && sub ? Math.min(sup.w * 0.3, 0.09 * size) : 0);
  const draw = [
    ...symDraw,
    ...(sup ? shifted(sup.draw, x, supY) : []),
    ...(sub ? shifted(sub.draw, subX, subY) : []),
  ];
  const w = x + Math.max(sup ? sup.w : 0, sub ? sub.w : 0) + 0.03 * size;
  const a = Math.max(symA, sup ? (-supY + sup.a) : 0);
  const d = Math.max(symD, sub ? (subY + sub.d) : 0);
  return box(w, a, d, draw);
}

// A delimiter stretched (or not) to cover `height`, centered on the math axis.
function delimBox(ch, size, height) {
  if (!ch) return box(0, 0, 0, []);
  const sy = Math.max(1, (height + 0.35 * size) / (0.95 * size));
  const baseY = -0.25 * size + 0.25 * size * sy;
  const w = measure(ch, size, false);
  const draw = [{ t: 'text', x: 0, y: baseY, text: ch, size, italic: false, sx: 1, sy, family: 'math' }];
  const a = -(baseY - 0.72 * size * sy);
  const d = Math.max(0, baseY + 0.22 * size * sy);
  return box(w, a, d, draw);
}

function layoutDelim(node, size, ctx) {
  const body = layoutNode(node.body, size, { ...ctx, depth: ctx.depth + 1 });
  const height = body.a + body.d;
  const left = delimBox(node.open, size, height);
  const right = delimBox(node.close, size, height);
  const gap = 0.04 * size;
  const draw = [
    ...left.draw,
    ...shifted(body.draw, left.w + gap, 0),
    ...shifted(right.draw, left.w + gap + body.w + gap, 0),
  ];
  const w = left.w + gap + body.w + gap + right.w;
  const a = Math.max(body.a, left.a, right.a);
  const d = Math.max(body.d, left.d, right.d);
  return box(w, a, d, draw);
}

function layoutAccent(node, size, ctx) {
  const body = layoutNode(node.body, size, { ...ctx, depth: ctx.depth + 1 });
  const draw = [...body.draw];
  let a = body.a;
  let d = body.d;
  const pad = 0.1 * size;
  const thick = Math.max(1, 0.05 * size);
  if (node.kind === 'bar' || node.kind === 'under') {
    const y = node.kind === 'bar' ? -(body.a + pad) : body.d + pad;
    draw.push({ t: 'line', x1: 0.04 * size, y1: y, x2: Math.max(body.w - 0.04 * size, 0.12 * size), y2: y, w: thick });
    if (node.kind === 'bar') a = body.a + pad + thick;
    else d = body.d + pad + thick;
  } else if (node.kind === 'vec') {
    const y = -(body.a + pad);
    const x1 = 0.06 * size;
    const x2 = Math.max(body.w - 0.06 * size, 0.16 * size);
    draw.push({ t: 'line', x1, y1: y, x2, y2: y, w: thick });
    draw.push({
      t: 'path',
      d: `M ${fmt(x2 - 0.14 * size)} ${fmt(y - 0.09 * size)} L ${fmt(x2)} ${fmt(y)} L ${fmt(x2 - 0.14 * size)} ${fmt(y + 0.09 * size)}`,
      stroke: thick, fill: false,
    });
    a = body.a + pad + 0.14 * size;
  } else {
    const glyph = { hat: 'ˆ', tilde: '˜', dot: '˙', ddot: '¨', circle: '˚' }[node.kind] || 'ˆ';
    const gs = size * 0.78;
    const gw = measure(glyph, gs, false);
    const extra = node.kind === 'dot' || node.kind === 'circle' ? 0.3 : node.kind === 'ddot' ? 0.4 : 0.46;
    draw.push({ t: 'text', x: Math.max(0, (body.w - gw) / 2), y: -(body.a + pad) + (node.kind === 'dot' ? 0 : 0.05 * size), text: glyph, size: gs, italic: false, family: 'math' });
    a = body.a + pad + extra * size;
  }
  return box(body.w, a, d, draw);
}

function layoutMatrix(node, size, ctx) {
  const csize = node.small ? size * 0.75 : size * 0.92;
  const rows = node.rows.map((cells) => cells.map((cell) => layoutNode(cell, csize, { ...ctx, depth: ctx.depth + 1 })));
  const cols = Math.max(0, ...rows.map((r) => r.length));
  const colW = new Array(cols).fill(0);
  rows.forEach((r) => r.forEach((b, i) => { colW[i] = Math.max(colW[i], b.w); }));
  const rowGap = 0.38 * csize;
  const colGap = 0.72 * csize;
  const rowA = rows.map((r) => Math.max(0, ...r.map((b) => b.a)));
  const rowD = rows.map((r) => Math.max(0, ...r.map((b) => b.d)));
  const rowH = rowA.map((a, i) => a + rowD[i]);
  const totalH = rowH.reduce((s, h) => s + h, 0) + rowGap * Math.max(0, rows.length - 1);
  const totalW = colW.reduce((s, w) => s + w, 0) + colGap * Math.max(0, cols - 1);
  const draws = [];
  const topY = -0.25 * size - totalH / 2;
  let y = topY;
  rows.forEach((r, ri) => {
    const base = y + rowA[ri];
    let x = 0;
    r.forEach((b, ci) => {
      const cx = node.left ? x : x + (colW[ci] - b.w) / 2;
      draws.push(...shifted(b.draw, cx, base));
      x += colW[ci] + colGap;
    });
    y += rowH[ri] + rowGap;
  });
  const env = node.env === 'align' ? 'aligned' : node.env;
  const pairs = {
    pmatrix: ['(', ')'], bmatrix: ['[', ']'], Bmatrix: ['{', '}'], vmatrix: ['|', '|'],
    Vmatrix: ['‖', '‖'], cases: ['{', ''], smallmatrix: ['(', ')'],
  };
  const [open, close] = pairs[env] || ['', ''];
  const left = delimBox(open, size, totalH);
  const right = delimBox(close, size, totalH);
  const gap = 0.08 * size;
  const contentShift = left.w ? left.w + gap : 0;
  const draw = [
    ...left.draw,
    ...shifted(draws, contentShift, 0),
    ...right.draw.map((op) => shiftOp(op, contentShift + totalW + gap, 0)),
  ];
  const w = contentShift + totalW + (right.w ? gap + right.w : 0);
  const a = Math.max(-topY, left.a, right.a);
  const d = Math.max(topY + totalH, left.d, right.d) + 0.02 * size;
  return box(w, a, d, draw);
}

/* ------------------------------------------------------------------ svg */

const MATH_FONT = "'STIX Two Math', 'Cambria Math', 'Latin Modern Math', 'Times New Roman', serif";
const ROMAN_FONT = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

function opSvg(op, dx, dy) {
  if (op.t === 'text') {
    const x = (op.x || 0) + dx;
    const y = (op.y || 0) + dy;
    const family = op.family === 'roman' ? ROMAN_FONT : MATH_FONT;
    const extra = op.italic ? ' font-style="italic"' : '';
    if ((op.sx && op.sx !== 1) || (op.sy && op.sy !== 1)) {
      return `<text transform="translate(${fmt(x)} ${fmt(y)}) scale(${fmt(op.sx || 1)} ${fmt(op.sy || 1)})" font-size="${fmt(op.size)}" font-family="${family}" fill="currentColor"${extra} xml:space="preserve">${xml(op.text)}</text>`;
    }
    return `<text x="${fmt(x)}" y="${fmt(y)}" font-size="${fmt(op.size)}" font-family="${family}" fill="currentColor"${extra} xml:space="preserve">${xml(op.text)}</text>`;
  }
  if (op.t === 'line') {
    return `<line x1="${fmt(op.x1 + dx)}" y1="${fmt(op.y1 + dy)}" x2="${fmt(op.x2 + dx)}" y2="${fmt(op.y2 + dy)}" stroke="currentColor" stroke-width="${fmt(op.w)}" stroke-linecap="round"/>`;
  }
  if (op.t === 'rect') {
    return `<rect x="${fmt(op.x + dx)}" y="${fmt(op.y + dy)}" width="${fmt(op.w)}" height="${fmt(op.h)}" fill="currentColor"/>`;
  }
  if (op.t === 'path') {
    return `<path d="${op.d}" transform="translate(${fmt((op.dx || 0) + dx)} ${fmt((op.dy || 0) + dy)})" fill="${op.fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${fmt(op.stroke || 1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return '';
}

export function texFigure(tex, opts = {}) {
  const source = String(tex == null ? '' : tex).replace(/\r\n?/g, '\n').trim();
  const size = Number.isFinite(opts.size) && opts.size >= 6 && opts.size <= 400 ? opts.size : 20;
  const display = opts.display !== false;
  if (!source) return { ok: false, svg: '', width: 0, height: 0, source, error: 'The equation is empty.' };
  try {
    const parsed = new Parser(source.slice(0, TEX_MAX)).parseList({});
    const laid = layoutNode(parsed, size, { display, depth: 0 });
    const pad = Math.max(2, size * 0.12);
    const W = laid.w + pad * 2;
    const H = laid.a + laid.d + pad * 2;
    const base = pad + laid.a;
    const body = laid.draw.map((op) => opSvg(op, pad, base)).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(W)} ${fmt(H)}" width="${fmt(W)}" height="${fmt(H)}" role="img" aria-label="${xml(source.slice(0, 200))}" focusable="false"><title>${xml(source.slice(0, 400))}</title>${body}</svg>`;
    return { ok: true, svg, width: W, height: H, source, error: '' };
  } catch (error) {
    return { ok: false, svg: '', width: 0, height: 0, source, error: 'The equation could not be drawn.' };
  }
}

export function texToText(tex) {
  // A plain fallback for search and snippets: commands become their symbols.
  return String(tex == null ? '' : tex)
    .replace(/\\([A-Za-z]+)/g, (_, name) => GREEK[name] || GREEK_UP[name] || (SYMBOLS[name] ? SYMBOLS[name][0] : (BIG[name] ? BIG[name][0] : '')))
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
