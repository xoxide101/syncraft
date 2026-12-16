// Time and date formats for the dashboard clock tile.
// The styles follow common iOS, Android, minimal and analog clock widgets.

export const CLOCK_STYLES = ['ios', 'android', 'minimal', 'bold', 'serif', 'analog', 'analogLarge'];
export const CLOCK_TIME_FORMATS = ['12h', '24h'];
export const CLOCK_DATE_FORMATS = ['long', 'medium', 'dmy', 'mdy'];
export const CLOCK_FONTS = ['default', 'rounded', 'serif', 'hand', 'mono', 'condensed'];

export const CLOCK_STYLE_LABELS = { ios: 'iOS', android: 'Android', minimal: 'Minimal', bold: 'Bold', serif: 'Serif', analog: 'Analog', analogLarge: 'Analog big' };
export const CLOCK_FONT_LABELS = { default: 'Default', rounded: 'Rounded', serif: 'Serif', hand: 'Hand', mono: 'Mono', condensed: 'Condensed' };
export const CLOCK_DATE_LABELS = {
  long: 'Long date',
  medium: 'Short date',
  dmy: 'DD/MM/YYYY',
  mdy: 'MM/DD/YYYY',
};

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function asDate(value) {
  if (value instanceof Date) return value;
  if (value == null || value === '') return new Date(NaN);
  return new Date(value);
}

// Parts for the live clock: main time, seconds (when shown), AM/PM and full text.
export function clockTimeParts(value, format = '12h', seconds = false) {
  const d = asDate(value);
  if (!Number.isFinite(d.getTime())) return { main: '', seconds: '', period: '', text: '' };
  const h = d.getHours();
  const m = d.getMinutes();
  const s = d.getSeconds();
  const sec = seconds ? pad2(s) : '';
  let main = '';
  let period = '';
  if (format === '24h') {
    main = `${pad2(h)}:${pad2(m)}`;
  } else {
    const hr = h % 12 || 12;
    main = `${hr}:${pad2(m)}`;
    period = h < 12 ? 'AM' : 'PM';
  }
  const text = `${main}${sec ? `:${sec}` : ''}${period ? ` ${period}` : ''}`;
  return { main, seconds: sec, period, text };
}

export function formatClockDate(value, format = 'long') {
  const d = asDate(value);
  if (!Number.isFinite(d.getTime())) return '';
  const day = d.getDate();
  const month = d.getMonth();
  const year = d.getFullYear();
  if (format === 'medium') return `${DAYS_SHORT[d.getDay()]} ${day} ${MONTHS_SHORT[month]}`;
  if (format === 'dmy') return `${pad2(day)}/${pad2(month + 1)}/${year}`;
  if (format === 'mdy') return `${pad2(month + 1)}/${pad2(day)}/${year}`;
  return `${DAYS[d.getDay()]}, ${day} ${MONTHS[month]}`;
}

// Rotation degrees for the hour, minute and second hands of an analog face.
export function clockAngles(value) {
  const d = asDate(value);
  if (!Number.isFinite(d.getTime())) return { hour: 0, minute: 0, second: 0 };
  const s = d.getSeconds();
  const m = d.getMinutes();
  const h = d.getHours();
  return {
    hour: ((h % 12) + m / 60 + s / 3600) * 30,
    minute: (m + s / 60) * 6,
    second: s * 6,
  };
}

// ISO week number, from 1 to 53.
export function clockWeek(value) {
  const d = asDate(value);
  if (!Number.isFinite(d.getTime())) return 0;
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
}

export function localZoneName() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time';
  } catch (err) {
    return 'Local time';
  }
}
