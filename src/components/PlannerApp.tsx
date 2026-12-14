"use client";

import { useState } from "react";
import {Home,Week,Year} from "./Overview";
import {Sheet} from "./Sheet";
import {Editor,Library} from "./Editor";
import {monthStart, toKey } from "@/lib/date";
import { actions, usePlanner } from "@/lib/store";
import { tabColor, THEMES } from "@/lib/theme";
import { DailyView } from "./DailyView";
import { MonthlyView } from "./MonthlyView";

type View = "library"|"sheet"| "dashboard" | "yearly" | "monthly" | "weekly" | "daily";

const NAV: { id: View; label: string;  }[] = [
  { id: "dashboard", label: "홈" },
  { id: "yearly", label: "연간" },
  { id: "monthly", label: "월간" },
  { id: "weekly", label: "주간" },
  { id: "daily", label: "일간" },
{id:"sheet",label:"10분"},{id:"library",label:"메모"}];

export function PlannerApp() {
  const data = usePlanner();
  const [view, setView] = useState<View>("dashboard");
  const [picked, setPicked] = useState<string | null>(null);

  if (!data) {
    return <div className="flex min-h-dvh items-center justify-center text-[var(--muted)]">플래너를 펼치는 중…</div>;
  }

  // 브라우저에서만 실행되는 부분이라 현재 시각을 써도 됩니다.
  const today = toKey(new Date());
  const date = picked ?? today;
  const theme = THEMES.find((t) => t.id === data.settings.theme) ?? THEMES[0];
  const year = date.slice(0, 4);
  const activeMonth = Number(date.slice(5, 7)) - 1;

  const openDay = (d: string) => {
    setPicked(d);
    setView("daily");
  };
  const openMonth = (m: string) => {
    setPicked(m);
    setView("monthly");
  };

  const props={data,date,today,onDate:setPicked,openDay,openMonth};
  return (
    <div
      className="flex min-h-dvh flex-col md:flex-row"
      style={{ ["--accent" as string]: theme.accent, ["--soft" as string]: theme.soft }}
    >
      {/* 화면 메뉴: 데스크톱은 왼쪽, 모바일은 아래 */}
      <nav
        aria-label="화면 메뉴"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[var(--line)] bg-[var(--paper)] md:static md:w-40 md:shrink-0 md:flex-col md:border-t-0 md:border-r md:p-4"
      >
        <p className="hand mb-6 hidden text-3xl md:block">B-Planner</p>
        {NAV.map((n) => (
          <button
            key={n.id}
            aria-current={view===n.id?"page":undefined}
            onClick={()=>{if(n.id==="dashboard")setPicked(null);setView(n.id)}}
            className={`flex-1 py-3 text-sm md:mb-1 md:flex-none md:rounded-lg md:px-3 md:py-2 md:text-left ${
              view === n.id ? "bg-[var(--soft)] font-semibold" : "text-[var(--ink)] hover:bg-[var(--soft)]"
            } disabled:cursor-not-allowed disabled:opacity-40`}
            
          >
            {n.label}
          </button>
        ))}
        <div className="mt-auto hidden md:block">
          <p className="mb-2 text-xs text-[var(--muted)]">테마</p>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                aria-label={`${t.name} 테마`}
                aria-pressed={t.id === theme.id}
                onClick={() => actions.setSettings({ theme: t.id })}
                className={`h-6 w-6 rounded-full ${t.id === theme.id ? "ring-2 ring-[var(--ink)] ring-offset-2" : ""}`}
                style={{ background: t.accent }}
              />
            ))}
          </div>
          <button onClick={() => actions.reset()} className="mt-4 text-xs text-[var(--muted)] underline">
            예시 데이터로 되돌리기
          </button>
        </div>
      </nav>

      {/* 모바일 테마 선택 */}
      <div className="flex items-center justify-between px-4 pt-3 md:hidden">
        <p className="hand text-2xl">B-Planner</p>
        <div className="flex gap-1.5">
          {THEMES.map((t) => (
            <button
              key={t.id}
              aria-label={`${t.name} 테마`}
              onClick={() => actions.setSettings({ theme: t.id })}
              className={`h-5 w-5 rounded-full ${t.id === theme.id ? "ring-2 ring-[var(--ink)] ring-offset-1" : ""}`}
              style={{ background: t.accent }}
            />
          ))}
        </div>
      </div>

      <main className="flex flex-1 flex-col px-3 pb-24 pt-2 md:flex-row md:items-start md:justify-center md:px-6 md:py-8">
        {/* 월 탭: 데스크톱은 오른쪽 가장자리, 모바일은 위쪽 가로 줄 */}
        <div className="flex gap-1 overflow-x-auto px-1 py-2 md:order-last md:-ml-px md:flex-col md:overflow-visible md:px-0 md:py-10">
          {Array.from({ length: 12 }, (_, i) => {
            const c = tabColor(i);
            const active = view === "monthly" && i === activeMonth;
            return (
              <button
                key={i}
                onClick={() => openMonth(`${year}-${String(i + 1).padStart(2, "0")}-${String(Math.min(+date.slice(8),new Date(+year,i+1,0).getDate())).padStart(2,"0")}`)}
                className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition md:rounded-l-none md:rounded-r-lg md:px-2 md:py-2.5 ${
                  active ? "md:translate-x-1 md:pl-3" : "opacity-80 hover:opacity-100"
                } ${i === activeMonth ? "ring-1 ring-[var(--ink)]/30" : ""}`}
                style={{ background: active ? c.accent : c.soft, color: "var(--ink)" }}
                aria-label={`${i + 1}월 보기`}
              >
                {i + 1}월
              </button>
            );
          })}
        </div>

        <div className={`min-w-0 w-full ${view === "monthly" ? "max-w-6xl" : "max-w-5xl"}`}>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <input type="date" className="min-w-0 rounded-lg bg-white p-2" aria-label="선택일" value={date} onChange={e=>{if(e.target.value)openDay(e.target.value)}}/>
          <button className="pill" onClick={()=>openDay(today)}>오늘</button>
          <Editor date={date}/>
          <span className="ml-auto hidden text-xs text-stone-600 sm:block">이 브라우저에 저장</span></div>
          {view==="dashboard"&&<Home {...props}/>}
          {view==="weekly"&&<Week {...props}/>}
          {view==="yearly"&&<Year {...props}/>}
          {view==="sheet"&&<Sheet key={date} data={data} date={date}/>}
          {view==="library"&&<Library data={data}/>}
          {view === "daily" && <DailyView data={data} date={date} onDate={setPicked} />}
          {view === "monthly" && (
            <MonthlyView data={data} month={monthStart(date)} today={today} onMonth={setPicked} onOpenDay={openDay} />
          )}
        </div>
      </main>
    </div>
  );
}
