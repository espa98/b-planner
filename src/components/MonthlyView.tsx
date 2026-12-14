"use client";

import {summary} from "@/lib/times";
import {byTime,occursOn} from "@/lib/events";
import { addMonths, fromKey, monthGrid, monthStart, MONTHS_EN, weekdayLabels } from "@/lib/date";
import { actions, liveEntries } from "@/lib/store";
import { CATEGORIES } from "@/lib/theme";
import type { PlannerData } from "@/lib/types";
import { AddLine, NavBtn, SectionTitle } from "./DailyView";
import { StickerLayer, StickerTray } from "./StickerLayer";

export function MonthlyView({
  data,
  month,
  today,
  onMonth,
  onOpenDay,
}: {
  data: PlannerData;
  month: string; // 그 달 1일
  today: string;
  onMonth: (m: string) => void;
  onOpenDay: (d: string) => void;
}) {
  const ws = data.settings.weekStartsOn;
  const days = monthGrid(month, ws);
  const m = fromKey(month);
  const ym = month.slice(0, 7);
  const all = liveEntries(data);
  const goals = all.filter((e) => e.kind === "goal" && e.period === "month" && e.date.startsWith(ym));
  const monthMemo = all.find((e) => e.kind === "memo" && e.period === "month" && e.date === month);

  return (
    <div className="paper relative mx-auto w-full max-w-6xl p-5 md:p-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-end gap-4">
          <div>
            <p className="hand text-lg text-[var(--muted)]">{m.getFullYear()}</p>
            <h1 className="hand text-5xl leading-none">
              {MONTHS_EN[m.getMonth()]}
              <span className="ml-3 align-middle text-2xl">{m.getMonth() + 1}월</span>
            </h1>
          </div>
          <div className="mb-1 flex gap-1">
            <NavBtn label="이전 달" onClick={() => onMonth(addMonths(month, -1))}>‹</NavBtn>
            <NavBtn label="다음 달" onClick={() => onMonth(addMonths(month, 1))}>›</NavBtn>
          </div>
        </div>
        <StickerTray date={month} view="monthly" />
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_15rem]">
        <section aria-label="월간 달력">
          <div className="grid grid-cols-7 border-b border-[var(--line)] pb-1 text-center text-xs font-semibold text-[var(--muted)]">
            {weekdayLabels(ws).map((w) => (
              <div key={w} className={w === "일" ? "text-rose-400" : w === "토" ? "text-sky-500" : ""}>
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const inMonth = day.startsWith(ym);
              const daily=all.filter(e=>e.period==="day"&&occursOn(e,day));
              const items=daily.filter(e=>e.kind==="event").sort(byTime);
              const tasks=daily.filter(e=>e.kind==="todo"), notes=daily.filter(e=>e.kind==="memo"&&e.body).length;
              const mood = data.dayLogs[day]?.mood;
              const dow = fromKey(day).getDay();
              return (
                <button
                  key={day}
                  onClick={() => onOpenDay(day)}
                  aria-label={`${day} 일간 보기`}
                  className={`flex min-h-20 flex-col items-stretch gap-0.5 border-b border-r border-[var(--line)] p-1 text-left align-top transition hover:bg-[var(--soft)] md:min-h-28 md:p-1.5 ${
                    inMonth ? "" : "opacity-35"
                  }`}
                >
                  <span className="flex items-center justify-between">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums ${
                        day === today ? "bg-[var(--accent)] font-bold text-white" : dow === 0 ? "text-rose-400" : dow === 6 ? "text-sky-500" : ""
                      }`}
                    >
                      {Number(day.slice(8))}
                    </span>
                    {mood && <span className="text-sm">{mood}</span>}
                  </span>
                  <span className="text-[10px] sm:hidden">{items.length>0&&"●"+items.length}</span>
                  <span className="text-[10px]">{tasks.length>0&&"✓"+tasks.filter(t=>t.done).length+"/"+tasks.length} {notes>0&&"✎"+notes}</span>
                  {items.slice(0, 2).map((e) => {
                    const c = e.category ? CATEGORIES[e.category].color : "var(--accent)";
                    return (
                      <span
                        key={e.id}
                        className={`hidden sm:block truncate rounded px-1 text-[11px] leading-4 ${e.done ? "line-through opacity-60" : ""}`}
                        style={{ background: `${c}55` }}
                      >
                        {e.kind === "todo" ? "☐ " : ""}
                        {e.title}
                      </span>
                    );
                  })}
                  {items.length > 2 && <span className="px-1 text-[11px] text-[var(--muted)]">+{items.length - 2}개 더</span>}
                </button>
              );
            })}
          </div>
        </section>

        <aside className="flex flex-col gap-6">
          <p className="text-sm">{summary(all.filter(e=>e.date.startsWith(ym)))}</p>
          <details><summary>미완료 할 일</summary>{all.filter(e=>e.kind==="todo"&&!e.done&&e.date.startsWith(ym)).map(e=><button key={e.id} className="block py-1 text-sm" onClick={()=>onOpenDay(e.date)}>{e.date.slice(8)}일 · {e.title}</button>)}</details>
          <section aria-label="이달의 목표">
            <SectionTitle>MONTHLY GOALS</SectionTitle>
            <ul>
              {goals.map((g) => (
                <li key={g.id} className="flex items-center gap-2 border-b border-dashed border-[var(--line)] py-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={g.done}
                    onChange={(e) => actions.updateEntry(g.id, { done: e.target.checked })}
                    className="h-4 w-4 accent-[var(--accent)]"
                    aria-label={g.title}
                  />
                  <span className={g.done ? "text-[var(--muted)] line-through" : ""}>{g.title.replace(/^이달의 목표:\s*/, "")}</span>
                </li>
              ))}
            </ul>
            <AddLine
              placeholder="+ 목표 추가"
              onAdd={(title) => actions.addEntry({ title, kind: "goal", period: "month", date: monthStart(month) })}
            />
          </section>
          <section aria-label="이달의 메모">
            <SectionTitle>NOTES</SectionTitle>
            <textarea
              key={monthMemo?.id ?? `new-${month}`}
              className="lined min-h-40 w-full resize-y bg-transparent px-1 text-sm leading-8 outline-none"
              placeholder="이달에 기억할 것"
              defaultValue={monthMemo?.body ?? ""}
              onBlur={(e) => {
                const body = e.target.value;
                if (monthMemo) actions.updateEntry(monthMemo.id, { body });
                else if (body.trim()) actions.addEntry({ title: "이달의 메모", kind: "memo", period: "month", date: month, body });
              }}
            />
          </section>
          <section aria-label="카테고리">
            <SectionTitle>CATEGORY</SectionTitle>
            <ul className="flex flex-wrap gap-2 text-xs">
              {Object.values(CATEGORIES).map((c) => (
                <li key={c.name} className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                  {c.name}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <StickerLayer stickers={data.stickers.filter((s) => s.view === "monthly" && s.date === month)} />
    </div>
  );
}
