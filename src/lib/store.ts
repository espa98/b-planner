"use client";

import { useSyncExternalStore } from "react";
import { addDays, nowIso, toKey } from "./date";
import { diffDays, MAX_REPEAT, repeatDates, spanOf, type Repeat, type Scope } from "./events";
import type { DayLog, Entry, PlannerData, Settings, Sticker } from "./types";

// 시안 단계에서는 브라우저 localStorage 를 "앱 DB" 대신 씁니다.
// 3단계에서 같은 타입 그대로 Supabase 테이블로 옮깁니다.
const STORAGE_KEY = "b-planner:v1";

type Listener = () => void;
const listeners = new Set<Listener>();
let data: PlannerData | null = null;

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

function seed(today: string): PlannerData {
  const t = nowIso();
  const e = (p: Partial<Entry> & Pick<Entry, "title" | "kind" | "date">): Entry => ({
    id: uid(),
    period: "day",
    done: false,
    updatedAt: t,
    deleted: false,
    ...p,
  });
  return {
    version: 1,
    entries: [
      e({ title: "아침 운동", kind: "event", date: today, startTime: "07:00", endTime: "08:00", category: "health" }),
      e({ title: "프로젝트 회의", kind: "event", date: today, startTime: "10:00", endTime: "11:00", category: "work" }),
      e({ title: "점심 약속", kind: "event", date: today, startTime: "12:30", endTime: "13:30", category: "meet" }),
      e({ title: "영어 공부", kind: "event", date: today, startTime: "20:00", endTime: "21:00", category: "study" }),
      e({ title: "장보기 목록 정리", kind: "todo", date: today, category: "personal", done: true }),
      e({ title: "기획서 초안 보내기", kind: "todo", date: today, category: "work", priority: "high" }),
      e({ title: "책 30쪽 읽기", kind: "todo", date: today, category: "study" }),
      e({ title: "오늘의 메모", kind: "memo", date: today, body: "작은 일부터 하나씩. 저녁엔 일찍 쉬기." }),
      e({ title: "주말 산책", kind: "event", date: addDays(today, 2), category: "personal" }),
      e({ title: "치과 예약", kind: "event", date: addDays(today, 4), startTime: "15:00", category: "personal" }),
      e({ title: "스터디 모임", kind: "event", date: addDays(today, -3), startTime: "19:00", category: "study" }),
      e({ title: "월간 보고", kind: "todo", date: addDays(today, 6), category: "work" }),
      e({ title: "이달의 목표: 매일 30분 운동", kind: "goal", date: today.slice(0, 8) + "01", period: "month" }),
    ],
    stickers: [
      { id: uid(), type: "sticker", art: "sun", date: today, view: "daily", x: 0.42, y: 0.015, scale: 1, rotate: -8 },
      { id: uid(), type: "note", text: "Love\nyourself ♡", color: "yellow", date: today, view: "daily", x: 0.66, y: 0.72, scale: 1, rotate: 4 },
      { id: uid(), type: "sticker", art: "heart", date: today.slice(0, 8) + "01", view: "monthly", x: 0.9, y: 0.02, scale: 1, rotate: 10 },
    ],
    dayLogs: { [today]: { date: today, mood: "😊", score: 7 } },
    settings: { theme: "mint", weekStartsOn: 1 },
  };
}

function load(): PlannerData {
  const today = toKey(new Date());
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PlannerData;
  } catch {
    /* 손상된 데이터면 새로 시작 */
  }
  return seed(today);
}

function getSnapshot(): PlannerData {
  if (!data) data = load();
  return data;
}

function getServerSnapshot(): PlannerData | null {
  return null;
}

function subscribe(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function commit(next: PlannerData) {
  data = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    window.alert("기기에 저장하지 못했습니다. 새로고침 전에 백업을 내려받으세요.")
  }
  listeners.forEach((l) => l());
}

const update = (fn: (d: PlannerData) => PlannerData) => commit(fn(getSnapshot()));

type NewEntry = Omit<Entry, "id" | "updatedAt" | "deleted" | "done" | "period"> & Partial<Entry>;

export const actions = {
  addEntry(p: NewEntry) {
    const entry: Entry = { id: uid(), period: "day", done: false, deleted: false, ...p, updatedAt: nowIso() };
    update((d) => ({ ...d, entries: [...d.entries, entry] }));
    return entry.id;
  },
  /** 일정 등록. 반복이면 until 까지 회차를 미리 만들고, 만든 개수를 돌려줍니다. */
  addRepeated(p: NewEntry, repeat: Repeat, until: string) {
    const dates = repeatDates(p.date, repeat, until);
    if (dates.length > MAX_REPEAT) return 0;
    const span = spanOf(p), seriesId = repeat === "none" ? undefined : uid(), updatedAt = nowIso();
    const made: Entry[] = dates.map((date) => ({
      period: "day", done: false, deleted: false, ...p,
      id: uid(), date, endDate: span ? addDays(date, span) : undefined, seriesId, updatedAt,
    }));
    update((d) => ({ ...d, entries: [...d.entries, ...made] }));
    return made.length;
  },
  /** 이미 있는 일정 하나를 반복 일정으로 바꿉니다. */
  repeatExisting(id: string, patch: Partial<Entry>, repeat: Repeat, until: string) {
    const d = getSnapshot(), old = d.entries.find((e) => e.id === id);
    if (!old) return 0;
    const first: Entry = { ...old, ...patch, seriesId: uid(), updatedAt: nowIso() };
    const dates = repeatDates(first.date, repeat, until);
    if (dates.length > MAX_REPEAT) return 0;
    const span = spanOf(first);
    const rest = dates.filter((date) => date !== first.date).map((date) => ({
      ...first, id: uid(), date, endDate: span ? addDays(date, span) : undefined,
    }));
    commit({ ...d, entries: [...d.entries.map((e) => (e.id === id ? first : e)), ...rest] });
    return rest.length + 1;
  },
  /** 반복 일정 수정. 바꾼 항목만 다른 회차에도 적용해서 회차별로 고친 내용은 남깁니다. */
  editSeries(id: string, patch: Partial<Entry>, scope: Scope) {
    const d = getSnapshot(), old = d.entries.find((e) => e.id === id);
    if (!old) return;
    if (scope === "one" || !old.seriesId) return actions.moveEntry(id, patch);
    const next = { ...old, ...patch };
    const changed: Partial<Entry> = Object.fromEntries(
      Object.entries(patch).filter(([k, v]) => !["date", "endDate"].includes(k) && v !== old[k as keyof Entry]),
    );
    if ("startTime" in changed || "endTime" in changed) Object.assign(changed, { startTime: next.startTime, endTime: next.endTime });
    const delta = diffDays(old.date, next.date), newSpan = spanOf(next), spanChanged = newSpan !== spanOf(old);
    const updatedAt = nowIso();
    commit({
      ...d,
      entries: d.entries.map((e) => {
        if (e.deleted || e.seriesId !== old.seriesId || (scope === "following" && e.date < old.date)) return e;
        const date = addDays(e.date, delta), span = spanChanged ? newSpan : spanOf(e);
        return { ...e, ...changed, date, endDate: span ? addDays(date, span) : undefined, updatedAt };
      }),
    });
  },
  deleteSeries(id: string, scope: Scope) {
    const d = getSnapshot(), old = d.entries.find((e) => e.id === id);
    if (!old) return;
    if (scope === "one" || !old.seriesId) return actions.deleteEntry(id);
    const updatedAt = nowIso();
    update((d) => ({
      ...d,
      entries: d.entries.map((e) =>
        e.seriesId === old.seriesId && (scope === "all" || e.date >= old.date) ? { ...e, deleted: true, updatedAt } : e,
      ),
    }));
  },
  restoreSeries(seriesId: string) {
    const updatedAt = nowIso();
    update((d) => ({
      ...d,
      entries: d.entries.map((e) => (e.deleted && e.seriesId === seriesId ? { ...e, deleted: false, updatedAt } : e)),
    }));
  },
  moveEntry(id:string,patch:Partial<Entry>){
    const d=getSnapshot(),old=d.entries.find(e=>e.id===id);
    if(!old)return;
    const plans=d.entries.filter(e=>!e.deleted&&e.taskId===id&&e.track==="plan"&&e.date===old.date);
    const move=patch.date&&patch.date!==old.date&&plans.length&&confirm("연결된 계획 시간도 옮길까요?");
    if(move&&plans.some(p=>d.entries.some(e=>!e.deleted&&e.date===patch.date&&e.track==="plan"&&e.startTime!<p.endTime!&&e.endTime!>p.startTime!))){
      alert("옮길 날짜에 겹치는 계획이 있습니다. 기존 계획을 정리하거나 할 일만 이동하세요.");return;
    }
    commit({...d,entries:d.entries.map(e=>e.id===id?{...e,...patch,updatedAt:nowIso()}:plans.includes(e)?{...e,title:patch.title||e.title,date:move?patch.date!:e.date,updatedAt:nowIso()}:e)});
  },
  updateEntry(id: string, patch: Partial<Entry>) {
    update((d) => ({
      ...d,
      entries: d.entries.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: nowIso() } : e)),
    }));
  },
  /** 바로 지우지 않고 삭제 표시만 (노션 archive 와 대응) */
  deleteEntry(id: string) {
    actions.updateEntry(id, { deleted: true });
  },
  addSticker(s: Omit<Sticker, "id">) {
    update((d) => ({ ...d, stickers: [...d.stickers, { ...s, id: uid() }] }));
  },
  updateSticker(id: string, patch: Partial<Sticker>) {
    update((d) => ({ ...d, stickers: d.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  },
  removeSticker(id: string) {
    update((d) => ({ ...d, stickers: d.stickers.filter((s) => s.id !== id) }));
  },
  setDayLog(date: string, patch: Partial<DayLog>) {
    update((d) => ({ ...d, dayLogs: { ...d.dayLogs, [date]: { ...d.dayLogs[date], ...patch, date } } }));
  },
  setSettings(patch: Partial<Settings>) {
    update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  },
  restore(next: PlannerData) { commit(next); },
  replaceEntries(entries: Entry[]) { update(d => ({...d, entries})); },
  reset() {
    if (!confirm("현재 기록을 모두 예시로 교체할까요? 기존 기록은 되돌릴 수 없습니다.")) return;
    commit(seed(toKey(new Date())));
  },
};

/** 서버 렌더링 중에는 null, 브라우저에서는 저장된 데이터를 돌려줍니다. */
export function usePlanner() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export const liveEntries = (d: PlannerData) => d.entries.filter((e) => !e.deleted);
