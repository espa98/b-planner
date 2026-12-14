"use client";
import { actions } from "@/lib/store";
import { slot } from "@/lib/times";
import type { Entry } from "@/lib/types";

const byStart = (a: Entry, b: Entry) => a.startTime!.localeCompare(b.startTime!);
const span = (e: Entry) => e.startTime + "–" + e.endTime;

/** 칠한 구간마다 계획에는 목적을, 실천에는 점수와 한 줄 평가를 적습니다. */
export function BlockNotes({ blocks }: { blocks: Entry[] }) {
  const plans = blocks.filter((e) => e.track === "plan").sort(byStart);
  const done = blocks.filter((e) => e.track === "actual").sort(byStart);
  /** 실천 구간과 시간이 겹치는 계획의 목적 */
  const purposeOf = (a: Entry) =>
    Array.from(
      new Set(
        plans
          .filter((p) => slot(p.startTime!) < slot(a.endTime!) && slot(p.endTime!) > slot(a.startTime!))
          .map((p) => p.purpose)
          .filter(Boolean),
      ),
    ).join(", ");

  return (
    <div className="tiles">
      <section className="blockBox">
        <h3>계획과 목적</h3>
        {plans.map((e) => (
          <label className="block border-b border-dashed border-stone-200 py-2 text-sm" key={e.id}>
            <b className="tabular-nums">{span(e)}</b> {e.title}
            <input
              className="mt-1 w-full border-b border-stone-200"
              aria-label={span(e) + " 계획의 목적"}
              placeholder="이 시간의 목적"
              defaultValue={e.purpose}
              onBlur={(ev) => {
                const purpose = ev.target.value.trim();
                if (purpose !== (e.purpose || "")) actions.updateEntry(e.id, { purpose });
              }}
            />
          </label>
        ))}
        {!plans.length && <p className="text-sm text-stone-500">위 표의 계획 줄을 칠하면 여기에 나타납니다.</p>}
      </section>

      <section className="blockBox">
        <h3>실천과 평가</h3>
        {done.map((e) => (
          <div className="border-b border-dashed border-stone-200 py-2 text-sm" key={e.id}>
            <b className="tabular-nums">{span(e)}</b> {e.title}
            {purposeOf(e) && <p className="text-xs text-stone-500">목적: {purposeOf(e)}</p>}
            <div className="my-1 flex flex-wrap items-center gap-1" role="group" aria-label={span(e) + " 실천 점수"}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  aria-label={span(e) + " " + n + "점"}
                  aria-pressed={e.score === n}
                  className={"h-7 w-7 rounded-full border text-xs " + ((e.score ?? 0) >= n ? "border-[var(--accent)] bg-[var(--accent)]" : "border-[var(--line)]")}
                  // 같은 점수를 다시 누르면 지웁니다.
                  onClick={() => actions.updateEntry(e.id, { score: e.score === n ? undefined : n })}
                >
                  {n}
                </button>
              ))}
            </div>
            <input
              className="w-full border-b border-stone-200"
              aria-label={span(e) + " 실천 평가"}
              placeholder="한 줄 평가"
              defaultValue={e.review}
              onBlur={(ev) => {
                const review = ev.target.value.trim();
                if (review !== (e.review || "")) actions.updateEntry(e.id, { review });
              }}
            />
          </div>
        ))}
        {!done.length && <p className="text-sm text-stone-500">실천 줄을 칠하거나 &lsquo;계획대로 기록&rsquo;을 누르면 여기에 나타납니다.</p>}
      </section>
    </div>
  );
}
