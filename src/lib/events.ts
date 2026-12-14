// 기간 일정과 반복 일정 계산. 화면과 저장 계층이 함께 씁니다.
import { addDays, fromKey, toKey } from "./date";
import type { Entry } from "./types";

export type Repeat = "none" | "daily" | "weekdays" | "weekly" | "biweekly" | "monthly" | "yearly";
export type Scope = "one" | "following" | "all";

export const REPEATS: Record<Repeat, string> = {
  none: "반복 안 함",
  daily: "매일",
  weekdays: "평일(월~금)",
  weekly: "매주",
  biweekly: "2주마다",
  monthly: "매월",
  yearly: "매년",
};

/** 한 번에 만들 수 있는 반복 횟수 */
export const MAX_REPEAT = 400;

export const diffDays = (from: string, to: string) =>
  Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86_400_000);

/** 시작일 뒤로 며칠 더 이어지는지. 하루짜리는 0 */
export const spanOf = (e: Pick<Entry, "date" | "endDate">) => (e.endDate ? Math.max(0, diffDays(e.date, e.endDate)) : 0);

/** 그 날에 보여야 하는 항목인지. 00:00에 끝나는 일정은 마지막 날에 표시하지 않습니다. */
export function occursOn(e: Pick<Entry, "date" | "endDate" | "endTime">, day: string) {
  if (day === e.date) return true;
  if (!e.endDate || day < e.date || day > e.endDate) return false;
  return !(day === e.endDate && e.endTime === "00:00");
}

export const overlaps = (e: Pick<Entry, "date" | "endDate" | "endTime">, days: string[]) => days.some((d) => occursOn(e, d));

/** 기간 일정을 그 날 기준으로 표시할 때의 시간 문구 */
export function timeLabel(e: Pick<Entry, "date" | "endDate" | "startTime" | "endTime">, day: string) {
  if (!spanOf(e)) return e.startTime ? e.startTime + (e.endTime ? "–" + e.endTime : "") : "";
  if (day === e.date) return e.startTime ? e.startTime + " 시작" : "시작";
  if (day === e.endDate) return e.endTime ? e.endTime + " 종료" : "종료";
  return "계속";
}

/** 여러 날 일정을 먼저, 그다음 시작 시각 순 */
export const byTime = (a: Entry, b: Entry) =>
  Number(spanOf(b) > 0) - Number(spanOf(a) > 0) || (a.startTime || "").localeCompare(b.startTime || "");

/**
 * 첫 날부터 until 까지의 반복 시작일 목록.
 * 매월·매년 반복에서 그 날짜가 없는 달(31일, 2월 29일)은 건너뜁니다.
 * MAX_REPEAT 를 넘으면 MAX_REPEAT + 1 개까지만 돌려줍니다.
 */
export function repeatDates(start: string, repeat: Repeat, until: string): string[] {
  if (repeat === "none") return [start];
  const first = fromKey(start);
  const out: string[] = [];
  for (let i = 0; out.length <= MAX_REPEAT; i++) {
    let day: string;
    if (repeat === "monthly" || repeat === "yearly") {
      const months = repeat === "monthly" ? i : i * 12;
      const d = new Date(first.getFullYear(), first.getMonth() + months, first.getDate());
      // 날짜가 넘쳐 다음 달로 밀린 경우는 건너뜀
      if (d.getDate() !== first.getDate()) {
        if (toKey(new Date(first.getFullYear(), first.getMonth() + months, 1)) > until) break;
        continue;
      }
      day = toKey(d);
    } else {
      day = addDays(start, i * (repeat === "weekly" ? 7 : repeat === "biweekly" ? 14 : 1));
    }
    if (day > until) break;
    if (repeat === "weekdays" && [0, 6].includes(fromKey(day).getDay())) continue;
    out.push(day);
  }
  return out;
}

const hhmm = (minutes: number) =>
  String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** 1시간 뒤. 하루의 끝(24:00)을 넘기지 않습니다. */
export const plusHour = (time: string) => hhmm(Math.min(toMinutes(time) + 60, 24 * 60));

/** 정시 목록에, 이미 저장된 30분·10분 단위 시각이 있으면 함께 넣습니다. */
export function hourOptions(from: number, to: number, current: string) {
  const list = Array.from({ length: to - from + 1 }, (_, i) => hhmm((from + i) * 60));
  return list.includes(current) ? list : [...list, current].sort();
}

/** "09:00" → "오전 9:00" */
export function koreanTime(time: string) {
  if (time === "24:00") return "밤 12:00";
  const hour = Number(time.slice(0, 2));
  return (hour < 12 ? "오전 " : "오후 ") + (hour % 12 || 12) + time.slice(2);
}
