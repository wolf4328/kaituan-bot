// 台灣時間（UTC+8，沒有日光節約）的日期工具
const OFF = 8 * 3600 * 1000;
export const WD = '日一二三四五六';
export const pad = (n) => String(n).padStart(2, '0');

// 把任何時間轉成台灣時間的年月日時分
export function tp(date) {
  const d = new Date(new Date(date).getTime() + OFF);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay(), hh: d.getUTCHours(), mm: d.getUTCMinutes() };
}
// 用台灣時間的年月日時分建立 Date
export function mk(y, m, d, hh = 0, mm = 0) {
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - OFF);
}
export const ymd = (date) => { const p = tp(date); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
export const fromYmd = (s, hh = 0, mm = 0) => { const [y, m, d] = s.split('-').map(Number); return mk(y, m, d, hh, mm); };
export const dayLabel = (date) => { const p = tp(date); return `${p.m}/${p.d}（${WD[p.wd]}）`; };
export const hm = (date) => { const p = tp(date); return `${pad(p.hh)}:${pad(p.mm)}`; };
export const full = (date) => `${dayLabel(date)} ${hm(date)}`;
export const ts = (date, f = 'F') => `<t:${Math.floor(new Date(date).getTime() / 1000)}:${f}>`;
export const addDays = (date, n) => new Date(new Date(date).getTime() + n * 86400000);
export const addMin = (date, n) => new Date(new Date(date).getTime() + n * 60000);
export function todayStart() { const p = tp(new Date()); return mk(p.y, p.m, p.d); }

// 中文數字 → 數字（支援 0～59，例如 八、十二、二十、四十五、兩）
function cnNum(t) {
  if (/^\d+$/.test(t)) return +t;
  const D = { 零: 0, 〇: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  if (!/^[零〇一二兩三四五六七八九十]+$/.test(t)) return NaN;
  const i = t.indexOf('十');
  if (i < 0) return t.length === 1 ? D[t] : NaN;
  const tens = i === 0 ? 1 : D[t.slice(0, i)];
  const ones = t.slice(i + 1) ? D[t.slice(i + 1)] : 0;
  return tens * 10 + (ones ?? NaN);
}
// 解析時間，回傳 [時, 分]。支援：21:00、2100、晚上8點、晚上八點半、下午3點、8pm、8:30pm
// 沒寫早晚的「8點」「8」「8:30」一律當晚上；兩位數的 24 小時制（例如 10:00、09:30）照原樣
export function parseHM(input) {
  let s = String(input || '').trim().toLowerCase()
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/：/g, ':').replace(/\s+/g, '');
  let period = null;
  const pm = /^(凌晨|半夜|清晨|早上|上午|早|中午|下午|傍晚|晚上|晚間|夜晚|夜間|晚|夜)/.exec(s);
  if (pm) { period = pm[1]; s = s.slice(pm[1].length); }
  const ap = /(a\.?m\.?|p\.?m\.?)$/.exec(s);
  if (ap) { period = ap[1][0] === 'a' ? '早上' : '晚上'; s = s.slice(0, -ap[1].length); }
  let h, mi = 0, literal24 = false;
  let m;
  if ((m = /^(\d{1,2})[:.](\d{2})$/.exec(s))) { h = +m[1]; mi = +m[2]; literal24 = m[1].length === 2; }
  else if ((m = /^(\d{2})(\d{2})$/.exec(s))) { h = +m[1]; mi = +m[2]; literal24 = true; }
  else if ((m = /^([0-9零〇一二兩三四五六七八九十]+)(?:點|点|時|时)(?:(半)|([0-9零〇一二兩三四五六七八九十]+)分?)?$/.exec(s))) {
    h = cnNum(m[1]); mi = m[2] ? 30 : m[3] ? cnNum(m[3]) : 0;
  } else if ((m = /^([0-9零〇一二兩三四五六七八九十]+)$/.exec(s))) h = cnNum(m[1]);
  else return null;
  if (!Number.isInteger(h) || !Number.isInteger(mi) || mi > 59 || h > 23) return null;
  const P = ['下午', '傍晚', '晚上', '晚間', '夜晚', '夜間', '晚', '夜'];
  if (period && P.includes(period)) { if (h < 12) h += 12; }
  else if (period === '中午') { if (h < 11) h += 12; }
  else if (['凌晨', '半夜', '清晨', '早上', '上午', '早'].includes(period)) { if (h === 12) h = 0; }
  else if (!literal24 && h >= 1 && h <= 11) h += 12; // 沒寫早晚：當晚上
  return h > 23 ? null : [h, mi];
}
export const TIME_HINT = '例如 `21:00`、`晚上9點`、`晚上八點半`、`9pm`';
// "11/21"、"2026/11/21"、"11-21" → Date（台灣當天 00:00）。沒寫年份時自動判斷今年或明年
export function parseMD(s) {
  const m = /(?:(\d{4})[/-])?(\d{1,2})[/-](\d{1,2})/.exec(s || '');
  if (!m) return null;
  const mo = +m[2], d = +m[3];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  let y = m[1] ? +m[1] : tp(new Date()).y;
  let date = mk(y, mo, d);
  if (!m[1] && date < addDays(todayStart(), -30)) date = mk(y + 1, mo, d);
  const p = tp(date);
  if (p.m !== mo || p.d !== d) return null;
  return date;
}
export function withTime(date, [h, mi]) { const p = tp(date); return mk(p.y, p.m, p.d, h, mi); }
