"use client";

import { useSyncExternalStore } from "react";
import { addDays, nowIso, toKey } from "./date";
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
    /* 저장 공간 부족 등은 시안에서는 무시 */
  }
  listeners.forEach((l) => l());
}

const update = (fn: (d: PlannerData) => PlannerData) => commit(fn(getSnapshot()));

export const actions = {
  addEntry(p: Omit<Entry, "id" | "updatedAt" | "deleted" | "done" | "period"> & Partial<Entry>) {
    const entry: Entry = { id: uid(), period: "day", done: false, deleted: false, ...p, updatedAt: nowIso() };
    update((d) => ({ ...d, entries: [...d.entries, entry] }));
    return entry.id;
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
  reset() {
    commit(seed(toKey(new Date())));
  },
};

/** 서버 렌더링 중에는 null, 브라우저에서는 저장된 데이터를 돌려줍니다. */
export function usePlanner() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export const liveEntries = (d: PlannerData) => d.entries.filter((e) => !e.deleted);
