"use client";
import { useState } from "react";
import { addDays } from "@/lib/date";
import { diffDays, hourOptions, koreanTime, plusHour } from "@/lib/events";
import type { Entry } from "@/lib/types";

/**
 * 날짜, 하루 종일, 시작·마침 시각 입력.
 * 시작 시각이나 날짜를 바꾸면 마침 시각은 1시간 뒤로 맞추고,
 * 직접 고른 마침 시각은 시작보다 늦으면 그대로 둡니다.
 */
export function TimeFields({ entry, date: initialDate, timed, ranged }: { entry?: Entry; date: string; timed: boolean; ranged: boolean }) {
  const [date, setDate] = useState(entry?.date || initialDate);
  const [endDate, setEndDate] = useState(entry?.endDate || "");
  const [allDay, setAllDay] = useState(!!entry && !entry.startTime);
  const [start, setStart] = useState(entry?.startTime || "09:00");
  const [end, setEnd] = useState(entry?.endTime || plusHour(entry?.startTime || "09:00"));
  const overDays = ranged && endDate > date;

  const changeDate = (next: string) => {
    // 여러 날 일정은 기간 길이를 유지한 채 함께 옮깁니다.
    if (next && date && endDate) setEndDate(addDays(next, diffDays(date, endDate)));
    setDate(next);
    setEnd(plusHour(start));
  };

  return (
    <>
      <input type="date" aria-label="날짜" name="date" required value={date} onChange={(e) => changeDate(e.target.value)} />
      {timed && (
        <>
          <label className="text-sm">
            <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> 하루 종일
          </label>
          {!allDay && (
            <div className="flex items-center gap-1">
              <select
                className="flex-1"
                aria-label="시작"
                name="start"
                value={start}
                onChange={(e) => {
                  setStart(e.target.value);
                  setEnd(plusHour(e.target.value));
                }}
              >
                {hourOptions(0, 23, start).map((t) => (
                  <option key={t} value={t}>{koreanTime(t)}</option>
                ))}
              </select>
              ~
              <select
                className="flex-1"
                aria-label="종료"
                name="end"
                value={end}
                // 하루 안에서 시작보다 이르거나 같은 시각을 고르면 1시간 뒤로 되돌립니다.
                onChange={(e) => setEnd(overDays || e.target.value > start ? e.target.value : plusHour(start))}
              >
                {hourOptions(overDays ? 0 : 1, 24, end).map((t) => (
                  <option key={t} value={t}>{koreanTime(t)}</option>
                ))}
              </select>
            </div>
          )}
        </>
      )}
      {ranged && (
        <label className="grid gap-1 text-sm">
          종료일 (여러 날 일정)
          <input type="date" name="endDate" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </label>
      )}
    </>
  );
}
