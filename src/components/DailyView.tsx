"use client";

import {Editor} from "./Editor";
import { useState } from "react";
import { addDays, fromKey, MONTHS_EN, pad, WEEKDAYS } from "@/lib/date";
import { actions, liveEntries } from "@/lib/store";
import { byTime, occursOn, spanOf, timeLabel } from "@/lib/events";
import { CATEGORIES } from "@/lib/theme";
import type { CategoryId, Entry, PlannerData } from "@/lib/types";
import { StickerLayer, StickerTray } from "./StickerLayer";

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06 ~ 23시
const MOODS = ["😊", "😌", "😐", "😢", "😠", "🥱"];

export function DailyView({ data, date, onDate }: { data: PlannerData; date: string; onDate: (d: string) => void }) {
  const entries = liveEntries(data).filter((e) => e.period==="day" && occursOn(e, date));
  const events = entries.filter((e) => e.kind === "event" || e.track === "plan");
  const todos = entries.filter((e) => e.kind === "todo");
  const memo = entries.find((e) => e.kind === "memo");
  const [early,setEarly]=useState(false);
  const log = data.dayLogs[date];
  const d = fromKey(date);
  // 시간이 없는 일정과, 앞날부터 이어지는 일정은 위쪽에 모읍니다.
  const timed = (e: Entry) => !!e.startTime && e.date === date;
  const allDay = events.filter((e) => !timed(e)).sort(byTime);

  return (
    <div className="paper relative mx-auto w-full max-w-5xl p-5 md:p-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-end gap-4">
          <div>
            <p className="hand text-lg text-[var(--muted)]">{MONTHS_EN[d.getMonth()]}</p>
            <h1 className="hand text-5xl leading-none">
              {d.getDate()}
              <span className="ml-2 align-middle text-2xl">{WEEKDAYS[d.getDay()]}요일</span>
            </h1>
          </div>
          <div className="mb-1 flex gap-1">
            <NavBtn label="이전 날" onClick={() => onDate(addDays(date, -1))}>‹</NavBtn>
            <NavBtn label="다음 날" onClick={() => onDate(addDays(date, 1))}>›</NavBtn>
          </div>
        </div>
        <StickerTray date={date} view="daily" />
      </header>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* 왼쪽 단: 시간별 일정 */}
        <section aria-label="시간별 일정">
          <SectionTitle>SCHEDULE</SectionTitle>
          {allDay.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {allDay.map((e) => (
                <EventChip key={e.id} entry={e} day={date} />
              ))}
            </div>
          )}
          <button className="text-xs py-2" onClick={()=>setEarly(!early)}>{early?"새벽 접기":"새벽 0–5시 펼치기"}</button>
          <ol className="border-t border-[var(--line)]">
            {(early?[0,1,2,3,4,5,...HOURS]:HOURS).map((h) => (
              <HourRow key={h} hour={h} date={date} events={events.filter((e) => timed(e) && Number(e.startTime!.slice(0, 2)) === h)} />
            ))}
          </ol>
        </section>

        {/* 오른쪽 단: 할 일, 메모, 오늘의 점수 */}
        <div className="flex flex-col gap-6">
          <section aria-label="할 일">
            <SectionTitle>TO DO LIST</SectionTitle>
            <ul className="flex flex-col">
              {todos.map((t) => (
                <TodoRow key={t.id} entry={t} />
              ))}
            </ul>
            <AddLine
              placeholder="+ 할 일 추가"
              onAdd={(title) => actions.addEntry({ title, kind: "todo", date, category: "personal" })}
            />
          </section>

          <section aria-label="메모">
            <SectionTitle>MEMO</SectionTitle>
            {entries.filter(e=>e.kind==="memo"&&e!==memo).map(e=><div className="record" key={e.id}>{e.body}<Editor entry={e} date={date}/></div>)}
            <textarea
              key={memo?.id ?? `new-${date}`}
              className="lined min-h-36 w-full resize-y bg-transparent px-1 leading-8 outline-none"
              placeholder="오늘 떠오른 생각을 적어 보세요"
              defaultValue={memo?.body ?? ""}
              onBlur={(e) => {
                const body = e.target.value;
                if (memo) actions.updateEntry(memo.id, { body });
                else if (body.trim()) actions.addEntry({ title: "오늘의 메모", kind: "memo", date, body });
              }}
            />
          </section>

          <section aria-label="오늘의 기분과 점수">
            <SectionTitle>RATE MY DAY</SectionTitle>
            <div className="mb-3 flex gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m}
                  aria-label={`기분 ${m}`}
                  aria-pressed={log?.mood === m}
                  onClick={() => actions.setDayLog(date, { mood: m })}
                  className={`h-9 w-9 rounded-full text-xl ${log?.mood === m ? "bg-[var(--soft)] ring-2 ring-[var(--accent)]" : "opacity-60 hover:opacity-100"}`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  aria-label={`${n}점`}
                  onClick={() => actions.setDayLog(date, { score: n })}
                  className={`h-7 w-7 rounded-full border text-xs ${
                    (log?.score ?? 0) >= n ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--line)] text-[var(--muted)]"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      <StickerLayer stickers={data.stickers.filter((s) => s.view === "daily" && s.date === date)} />
    </div>
  );
}

function HourRow({ hour, date, events }: { hour: number; date: string; events: Entry[] }) {
  const [adding, setAdding] = useState(false);
  return (
    <li className="group flex min-h-10 items-start gap-3 border-b border-[var(--line)] py-1.5">
      <span className="w-12 shrink-0 pt-0.5 text-xs tabular-nums text-[var(--muted)]">{pad(hour)}:00</span>
      <div className="flex flex-1 flex-wrap items-center gap-1.5">
        {events.map((e) => (
          <EventChip key={e.id} entry={e} day={date} />
        ))}
        {adding ? (
          <AddLine
            autoFocus
            placeholder="일정 이름"
            onAdd={(title, category) => {
              actions.addEntry({ title, kind: "event", date, startTime: `${pad(hour)}:00`, endTime: `${pad(hour + 1)}:00`, category });
              setAdding(false);
            }}
            onCancel={() => setAdding(false)}
            withCategory
          />
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="rounded px-1 text-sm text-[var(--muted)] opacity-0 transition group-hover:opacity-100 focus:opacity-100"
            aria-label={`${hour}시에 일정 추가`}
          >
            + 추가
          </button>
        )}
      </div>
    </li>
  );
}

function EventChip({ entry, day }: { entry: Entry; day: string }) {
  const color = entry.category ? CATEGORIES[entry.category].color : "var(--accent)";
  return (
    <span
      className="group/chip inline-flex max-w-full flex-wrap items-center gap-x-1.5 break-keep rounded-md px-2 py-0.5 text-sm"
      style={{ background: `${color}55`, borderLeft: `3px solid ${color}` }}
    >
      {(spanOf(entry) > 0 || entry.startTime) && <span className="text-xs tabular-nums text-[var(--muted)]">{spanOf(entry) ? timeLabel(entry, day) : entry.startTime}</span>}
      {entry.title} {!spanOf(entry) && entry.endTime && "–" + entry.endTime}
      {spanOf(entry) > 0 && <small>{entry.date.slice(5)}~{entry.endDate!.slice(5)}</small>}
      {entry.seriesId && <small aria-label="반복 일정">↻</small>}
      {entry.track?<small>계획</small>:<><Editor date={entry.date} entry={entry}/><button
        onClick={() => actions.deleteEntry(entry.id)}
        className="text-xs text-[var(--muted)] opacity-0 group-hover/chip:opacity-100"
        aria-label={entry.seriesId ? `${entry.title} 이 일정만 삭제` : `${entry.title} 삭제`}
      >
        ✕
      </button></>}
    </span>
  );
}

function TodoRow({ entry }: { entry: Entry }) {
  const color = entry.category ? CATEGORIES[entry.category].color : "var(--accent)";
  return (
    <li className="group flex items-center gap-2 border-b border-dashed border-[var(--line)] py-1.5">
      <input
        type="checkbox"
        checked={entry.done}
        onChange={(e) => actions.updateEntry(entry.id, { done: e.target.checked })}
        className="h-4 w-4 accent-[var(--accent)]"
        aria-label={entry.title}
      />
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
      <span className={`flex-1 ${entry.done ? "text-[var(--muted)] line-through" : ""}`}>{entry.title}
        {entry.startTime && <small className="ml-1.5 tabular-nums text-[var(--muted)]">{entry.startTime}{entry.endTime && "–" + entry.endTime}</small>}
      </span>
      <Editor date={entry.date} entry={entry}/>
      {entry.priority === "high" && <span className="rounded bg-rose-100 px-1.5 text-xs text-rose-500">중요</span>}
      <button onClick={() => actions.deleteEntry(entry.id)} className="text-xs text-[var(--muted)] opacity-0 group-hover:opacity-100" aria-label={`${entry.title} 삭제`}>
        ✕
      </button>
    </li>
  );
}

export function AddLine({
  placeholder,
  onAdd,
  onCancel,
  autoFocus,
  withCategory,
}: {
  placeholder: string;
  onAdd: (title: string, category: CategoryId) => void;
  onCancel?: () => void;
  autoFocus?: boolean;
  withCategory?: boolean;
}) {
  const [value, setValue] = useState("");
  const [category, setCategory] = useState<CategoryId>("personal");
  const submit = () => {
    if (value.trim()) onAdd(value.trim(), category);
    setValue("");
  };
  return (
    <form
      className="flex flex-1 items-center gap-1.5 py-1"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <input
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onCancel?.()}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent py-0.5 text-sm outline-none placeholder:text-[var(--muted)]"
      />
      {withCategory && (
        <select
          aria-label="카테고리"
          value={category}
          onChange={(e) => setCategory(e.target.value as CategoryId)}
          className="rounded border border-[var(--line)] bg-white px-1 text-xs"
        >
          {Object.entries(CATEGORIES).map(([id, c]) => (
            <option key={id} value={id}>
              {c.name}
            </option>
          ))}
        </select>
      )}
    </form>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 inline-block rounded-sm bg-[var(--soft)] px-2 py-0.5 text-xs font-semibold tracking-[0.15em] text-[var(--ink)]">
      {children}
    </h2>
  );
}

export function NavBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="h-8 w-8 rounded-full border border-[var(--line)] bg-white text-lg leading-none hover:bg-[var(--soft)]"
    >
      {children}
    </button>
  );
}
