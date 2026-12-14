// 1단계 문서의 "노션 호환 데이터 모델"을 그대로 옮긴 타입입니다.
// entries 는 나중에 노션 데이터베이스 하나와 1:1로 동기화됩니다.

export type EntryKind = "event" | "todo" | "memo" | "goal" | "timeblock";
export type PeriodUnit = "day" | "week" | "month" | "year";
export type Priority = "high" | "normal" | "low";
export type CategoryId = "work" | "study" | "health" | "personal" | "meet";

export interface Entry {
  id: string;
  /** 노션: title */
  title: string;
  /** 노션: select */
  kind: EntryKind;
  /** 노션: date (start). YYYY-MM-DD */
  date: string;
  /** 노션: date (end). YYYY-MM-DD, 하루짜리면 비움 */
  endDate?: string;
  /** 반복으로 만든 일정끼리 같은 값 */
  seriesId?: string;
  /** HH:MM, 종일이면 비움 */
  startTime?: string;
  endTime?: string;
  track?: "plan" | "actual";
  timeClass?: "focus" | "life" | "rest";
  taskId?: string;
  /** 시간 계획의 목적 */
  purpose?: string;
  /** 실천 평가 점수(1~5)와 한 줄 평가 */
  score?: number;
  review?: string;
  pinned?: boolean;
  /** 노션: select. 목표가 어느 기간 것인지 */
  period: PeriodUnit;
  /** 노션: checkbox */
  done: boolean;
  /** 노션: select */
  category?: CategoryId;
  /** 노션: select */
  priority?: Priority;
  /** 노션: rich_text */
  body?: string;
  /** 노션 동기화 키. 연동 전에는 비어 있음 */
  notionPageId?: string;
  /** ISO 시각. 노션 last_edited_time 과 비교 */
  updatedAt: string;
  /** 노션: archive */
  deleted: boolean;
}

export type StickerView = "daily" | "monthly" | "weekly";

/** 스티커와 포스트잇 (앱 전용, 노션으로 보내지 않음) */
export interface Sticker {
  id: string;
  type: "sticker" | "note";
  /** type=sticker 일 때 스티커 종류 */
  pinned?: boolean;
  art?: string;
  /** type=note 일 때 글과 색 */
  text?: string;
  color?: string;
  /** 붙인 날짜 (일간은 그 날, 월간은 그 달의 1일) */
  date: string;
  view: StickerView;
  /** 페이지 안 위치, 0~1 비율 */
  x: number;
  y: number;
  scale: number;
  rotate: number;
}

/** 하루 기록 (앱 전용) */
export interface DayLog {
  date: string;
  mood?: string;
  score?: number;
  note?: string;
}

export type ThemeId = "mint" | "lavender" | "peach" | "sky" | "beige";

export interface Settings {
  theme: ThemeId;
  blocks?: string[];
  hidden?: string[];
  weekStartsOn: 0 | 1;
}

export interface PlannerData {
  version: 1;
  entries: Entry[];
  stickers: Sticker[];
  dayLogs: Record<string, DayLog>;
  settings: Settings;
}
