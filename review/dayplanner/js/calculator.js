// Small Google-style calculator for the day planner dashboard tile and popup.
// Pure state helpers: no DOM, so the same logic runs in the tile and dialog.

export function calcInitial() {
  return {
    display: '0',
    expression: '',
    acc: null,
    op: null,
    overwrite: true,
    lastOp: null,
    lastOperand: null,
    error: false,
  };
}

export const CALC_KEYS = [
  { key: 'clear', label: 'AC', cls: 'fn clear', aria: 'All clear' },
  { key: 'sign', label: '±', cls: 'fn', aria: 'Change sign' },
  { key: 'percent', label: '%', cls: 'fn', aria: 'Percent' },
  { key: 'divide', label: '÷', cls: 'op', aria: 'Divide' },
  { key: '7', label: '7' },
  { key: '8', label: '8' },
  { key: '9', label: '9' },
  { key: 'multiply', label: '×', cls: 'op', aria: 'Multiply' },
  { key: '4', label: '4' },
  { key: '5', label: '5' },
  { key: '6', label: '6' },
  { key: 'subtract', label: '−', cls: 'op', aria: 'Subtract' },
  { key: '1', label: '1' },
  { key: '2', label: '2' },
  { key: '3', label: '3' },
  { key: 'add', label: '+', cls: 'op', aria: 'Add' },
  { key: '0', label: '0' },
  { key: 'decimal', label: '.' },
  { key: 'back', label: '⌫', cls: 'fn', aria: 'Backspace' },
  { key: 'equals', label: '=', cls: 'eq', aria: 'Equals' },
];

const OP_SYMBOL = { add: '+', subtract: '−', multiply: '×', divide: '÷' };
const OP_FROM_KEY = { add: 'add', subtract: 'subtract', multiply: 'multiply', divide: 'divide' };
const OP_ARITH = { add: '+', subtract: '-', multiply: '*', divide: '/' };

export function calcSymbol(op) {
  return OP_SYMBOL[op] || '';
}

// Keep results short enough for the tile and the popup without losing
// display precision.
export function formatCalcNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  if (Object.is(n, -0) || n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e12 || abs < 1e-9) {
    return n.toExponential(8).replace(/\.?0+e/, 'e').replace('e+', 'e');
  }
  const rounded = Number(n.toPrecision(12));
  if (Object.is(rounded, -0)) return '0';
  return String(rounded);
}

function parseDisplay(display) {
  const n = Number(String(display == null ? '' : display).replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export function normalizeCalcState(raw) {
  const base = calcInitial();
  if (!raw || typeof raw !== 'object') return base;
  const display = typeof raw.display === 'string' && raw.display.trim() ? raw.display.slice(0, 24) : base.display;
  const expression = typeof raw.expression === 'string' ? raw.expression.slice(0, 80) : '';
  const op = raw.op in OP_ARITH ? raw.op : null;
  const lastOp = raw.lastOp in OP_ARITH ? raw.lastOp : null;
  const acc = raw.acc != null && Number.isFinite(Number(raw.acc)) ? Number(raw.acc) : null;
  const lastOperand = raw.lastOperand != null && Number.isFinite(Number(raw.lastOperand)) ? Number(raw.lastOperand) : null;
  return {
    display,
    expression,
    acc,
    op,
    overwrite: raw.overwrite !== false,
    lastOp,
    lastOperand,
    error: Boolean(raw.error) || display === 'Error',
  };
}

function arithmetic(left, op, right) {
  if (left == null || !Number.isFinite(left) || !Number.isFinite(right)) return null;
  if (op === 'divide' && right === 0) return null;
  const a = op === 'add' ? left + right : op === 'subtract' ? left - right : op === 'multiply' ? left * right : left / right;
  return Number.isFinite(a) ? a : null;
}

function errorState(state) {
  return {
    ...calcInitial(),
    display: 'Error',
    expression: 'Cannot divide by 0',
    error: true,
    overwrite: true,
  };
}

function withNumber(state, value, extra = {}) {
  const text = formatCalcNumber(value);
  if (text == null) return errorState(state);
  return { ...state, ...extra, display: text, error: false };
}

function digitFor(state, digit) {
  const base = state.error ? calcInitial() : state;
  const currentDigits = base.overwrite ? '' : base.display.replace(/[-.]/g, '');
  if (currentDigits.length >= 14) return base;
  let display;
  if (base.overwrite) display = digit;
  else if (base.display === '0') display = digit;
  else if (base.display === '-0') display = `-${digit}`;
  else display = `${base.display}${digit}`;
  const freshStart = base.overwrite && base.op == null;
  return {
    ...base,
    display,
    overwrite: false,
    error: false,
    expression: freshStart ? '' : base.expression,
    lastOp: freshStart ? null : base.lastOp,
    lastOperand: freshStart ? null : base.lastOperand,
  };
}

function decimalFor(state) {
  const base = state.error ? calcInitial() : state;
  if (base.overwrite) {
    const freshStart = base.op == null;
    return {
      ...base,
      display: '0.',
      overwrite: false,
      error: false,
      expression: freshStart ? '' : base.expression,
      lastOp: freshStart ? null : base.lastOp,
      lastOperand: freshStart ? null : base.lastOperand,
    };
  }
  if (base.display.includes('.')) return base;
  return { ...base, display: `${base.display}.`, overwrite: false, error: false };
}

function operatorFor(state, op) {
  const base = state.error ? calcInitial() : state;
  const current = parseDisplay(base.display);
  const symbol = calcSymbol(op);
  if (base.op) {
    if (base.overwrite) {
      // Switching operator before typing the second number.
      const accText = formatCalcNumber(base.acc == null ? current : base.acc) || '0';
      return withNumber(base, base.acc == null ? current : base.acc, {
        op,
        overwrite: true,
        expression: `${accText} ${symbol}`,
        lastOp: null,
        lastOperand: null,
      });
    }
    const result = arithmetic(base.acc, base.op, current);
    if (result == null) return errorState(base);
    const text = formatCalcNumber(result);
    if (text == null) return errorState(base);
    return {
      ...base,
      acc: result,
      display: text,
      op,
      overwrite: true,
      expression: `${text} ${symbol}`,
      lastOp: null,
      lastOperand: null,
      error: false,
    };
  }
  const text = formatCalcNumber(current) || '0';
  return {
    ...base,
    acc: current,
    op,
    overwrite: true,
    expression: `${text} ${symbol}`,
    lastOp: null,
    lastOperand: null,
    error: false,
  };
}

function equalsFor(state) {
  const base = state.error ? calcInitial() : state;
  const current = parseDisplay(base.display);
  if (base.op) {
    const left = base.acc;
    const operand = current;
    const result = arithmetic(left, base.op, operand);
    if (result == null) return errorState(base);
    const leftText = formatCalcNumber(left) || '0';
    const rightText = formatCalcNumber(operand) || '0';
    const resultText = formatCalcNumber(result);
    if (resultText == null) return errorState(base);
    const percentExpr = base.expression && base.expression.endsWith('%') ? base.expression : '';
    return {
      ...base,
      display: resultText,
      expression: percentExpr ? `${percentExpr} =` : `${leftText} ${calcSymbol(base.op)} ${rightText} =`,
      acc: null,
      op: null,
      overwrite: true,
      lastOp: base.op,
      lastOperand: operand,
      error: false,
    };
  }
  if (base.lastOp && base.lastOperand != null) {
    const result = arithmetic(current, base.lastOp, base.lastOperand);
    if (result == null) return errorState(base);
    const leftText = formatCalcNumber(current) || '0';
    const rightText = formatCalcNumber(base.lastOperand) || '0';
    const resultText = formatCalcNumber(result);
    if (resultText == null) return errorState(base);
    return {
      ...base,
      display: resultText,
      expression: `${leftText} ${calcSymbol(base.lastOp)} ${rightText} =`,
      acc: null,
      op: null,
      overwrite: true,
      lastOp: base.lastOp,
      lastOperand: base.lastOperand,
      error: false,
    };
  }
  return {
    ...base,
    expression: `${formatCalcNumber(current) || '0'} =`,
    overwrite: true,
    error: false,
  };
}

function percentFor(state) {
  const base = state.error ? calcInitial() : state;
  const current = parseDisplay(base.display);
  let value = current / 100;
  let expression = `${formatCalcNumber(current) || '0'}%`;
  if (base.op && base.acc != null) {
    if (base.op === 'add' || base.op === 'subtract') value = (base.acc * current) / 100;
    expression = `${formatCalcNumber(base.acc) || '0'} ${calcSymbol(base.op)} ${formatCalcNumber(current) || '0'}%`;
  }
  return withNumber(base, value, { overwrite: true, expression });
}

function signFor(state) {
  const base = state.error ? calcInitial() : state;
  const current = parseDisplay(base.display);
  if (current === 0) return base;
  const next = -current;
  const text = formatCalcNumber(next);
  if (text == null) return base;
  const expression = base.overwrite && base.op == null ? '' : base.expression;
  return { ...base, display: text, overwrite: base.overwrite, expression, error: false };
}

function backFor(state) {
  if (state.error) return calcInitial();
  if (state.overwrite) return calcInitial();
  let display = state.display;
  if (display.length <= 1 || (display.length === 2 && display[0] === '-')) display = '0';
  else display = display.slice(0, -1);
  if (display === '-' || display === '') display = '0';
  return { ...state, display, error: false };
}

export function calcPress(state, key) {
  const base = normalizeCalcState(state);
  const k = String(key || '');
  if (k === 'clear') return calcInitial();
  if (/^[0-9]$/.test(k)) return digitFor(base, k);
  if (k === 'decimal' || k === '.') return decimalFor(base);
  if (k in OP_FROM_KEY) return operatorFor(base, OP_FROM_KEY[k]);
  if (k === 'equals' || k === 'enter') return equalsFor(base);
  if (k === 'percent') return percentFor(base);
  if (k === 'sign') return signFor(base);
  if (k === 'back' || k === 'backspace') return backFor(base);
  return base;
}

export function calcKeyFromKeyboard(key) {
  const k = String(key || '');
  if (/^[0-9]$/.test(k)) return k;
  if (k === '.' || k === ',') return 'decimal';
  if (k === '+') return 'add';
  if (k === '-') return 'subtract';
  if (k === '*' || k === 'x' || k === 'X') return 'multiply';
  if (k === '/') return 'divide';
  if (k === '%' ) return 'percent';
  if (k === '=' || k === 'Enter') return 'equals';
  if (k === 'Backspace') return 'back';
  if (k === 'Delete' || k === 'c' || k === 'C') return 'clear';
  if (k === 'Escape') return null;
  return null;
}
