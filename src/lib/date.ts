export const pad = (n: number) => String(n).padStart(2, "0");

export const toKey = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const fromKey = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (key: string, n: number) => {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
};

export const addMonths = (key: string, n: number) => {
  const d = fromKey(key);
  return toKey(new Date(d.getFullYear(), d.getMonth() + n, 1));
};

export const monthStart = (key: string) => key.slice(0, 8) + "01";

export const startOfWeek = (key: string, weekStartsOn: 0 | 1) => {
  const d = fromKey(key);
  const diff = (d.getDay() - weekStartsOn + 7) % 7;
  return addDays(key, -diff);
};

/** 월간 달력에 그릴 날짜 칸 (앞뒤 달 포함, 7의 배수) */
export const monthGrid = (key: string, weekStartsOn: 0 | 1) => {
  const first = monthStart(key);
  const start = startOfWeek(first, weekStartsOn);
  const d = fromKey(first);
  const last = toKey(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  const days: string[] = [];
  let cur = start;
  while (cur <= last || days.length % 7 !== 0) {
    days.push(cur);
    cur = addDays(cur, 1);
  }
  return days;
};

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
export const MONTHS_EN = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
];

export const weekdayLabels = (weekStartsOn: 0 | 1) =>
  weekStartsOn === 1 ? [...WEEKDAYS.slice(1), WEEKDAYS[0]] : WEEKDAYS;

export const nowIso = () => new Date().toISOString();
