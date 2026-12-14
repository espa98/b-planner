"use client";

import { useRef, useState } from "react";
import { actions } from "@/lib/store";
import { NOTE_COLORS } from "@/lib/theme";
import type { Sticker, StickerView } from "@/lib/types";
import { STICKER_ART, StickerSvg } from "./StickerArt";

/** 페이지 위에 스티커와 포스트잇을 띄우고 끌어서 옮길 수 있게 합니다. */
export function StickerLayer({ stickers }: { stickers: Sticker[] }) {
  const [editing,setEditing]=useState(false);
  const layerRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <>{stickers.length>0&&<button className="pill relative z-30 mt-3" onClick={()=>{setSelected(null);setEditing(!editing)}}>{editing?"꾸미기 완료":"위치 · 꾸미기"}</button>}
    {!editing&&<div className="flex flex-wrap gap-2 md:hidden">{stickers.map(s=>s.type==="note"?<p className="p-3" key={s.id} style={{background:NOTE_COLORS[s.color||"yellow"]}}>{s.text}</p>:<StickerSvg key={s.id} art={s.art||"star"}/>)}</div>}
    <div ref={layerRef} className={"pointer-events-none absolute inset-0 z-20 "+(editing?"":"hidden md:block [&>*]:pointer-events-none!")} onPointerDown={() => setSelected(null)}>
      {stickers.map((s) => (
        <DraggableSticker
          key={s.id}
          sticker={s}
          layerRef={layerRef}
          selected={selected === s.id}
          onSelect={() => setSelected(s.id)}
        />
      ))}
    </div></>
  );
}

function DraggableSticker({
  sticker,
  layerRef,
  selected,
  onSelect,
}: {
  sticker: Sticker;
  layerRef: React.RefObject<HTMLDivElement | null>;
  selected: boolean;
  onSelect: () => void;
}) {
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  const pos = drag ?? { x: sticker.x, y: sticker.y };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("textarea,button")) return;
    e.stopPropagation();
    onSelect();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    start.current = { px: e.clientX, py: e.clientY, x: sticker.x, y: sticker.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    const layer = layerRef.current;
    if (!s || !layer) return;
    const r = layer.getBoundingClientRect();
    const clamp = (v: number) => Math.min(0.97, Math.max(0, v));
    setDrag({ x: clamp(s.x + (e.clientX - s.px) / r.width), y: clamp(s.y + (e.clientY - s.py) / r.height) });
  };
  const onPointerUp = () => {
    if (drag) actions.updateSticker(sticker.id, drag);
    start.current = null;
    setDrag(null);
  };

  return (
    <div
      className="pointer-events-auto absolute cursor-grab touch-none select-none active:cursor-grabbing"
      style={{
        left: `${pos.x * 100}%`,
        top: `${pos.y * 100}%`,
        transform: `rotate(${sticker.rotate}deg) scale(${sticker.scale})`,
        transformOrigin: "top left",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {sticker.type === "sticker" ? (
        <div className={`rounded-full p-1 ${selected ? "ring-2 ring-[var(--accent)]" : ""}`}>
          <StickerSvg art={sticker.art ?? "star"} />
        </div>
      ) : (
        <div
          className={`w-36 p-3 pt-4 shadow-[2px_3px_0_rgba(0,0,0,0.06)] ${selected ? "ring-2 ring-[var(--accent)]" : ""}`}
          style={{ background: NOTE_COLORS[sticker.color ?? "yellow"] }}
        >
          <div className="absolute -top-2 left-1/2 h-4 w-12 -translate-x-1/2 rotate-[-3deg] bg-white/60" />
          {selected&&<button className="text-xs" onClick={()=>actions.updateSticker(sticker.id,{pinned:!sticker.pinned})}>{sticker.pinned?"고정 해제":"홈 고정"}</button>}
          <textarea
            aria-label="포스트잇 내용"
            className="hand h-20 w-full resize-none bg-transparent text-lg leading-6 outline-none"
            defaultValue={sticker.text}
            onBlur={(e) => actions.updateSticker(sticker.id, { text: e.target.value })}
          />
        </div>
      )}
      {selected && (
        <div className="absolute -top-9 left-0 flex gap-1 rounded-full bg-white px-1.5 py-1 text-xs shadow">
          <button className="rounded-full px-2 hover:bg-[var(--soft)]" onClick={() => actions.updateSticker(sticker.id, { rotate: sticker.rotate - 10 })} aria-label="왼쪽으로 돌리기">↺</button>
          <button className="rounded-full px-2 hover:bg-[var(--soft)]" onClick={() => actions.updateSticker(sticker.id, { rotate: sticker.rotate + 10 })} aria-label="오른쪽으로 돌리기">↻</button>
          <button className="rounded-full px-2 hover:bg-[var(--soft)]" onClick={() => actions.updateSticker(sticker.id, { scale: Math.min(2, sticker.scale + 0.2) })} aria-label="크게">＋</button>
          <button className="rounded-full px-2 hover:bg-[var(--soft)]" onClick={() => actions.updateSticker(sticker.id, { scale: Math.max(0.6, sticker.scale - 0.2) })} aria-label="작게">－</button>
          <button className="rounded-full px-2 text-rose-500 hover:bg-rose-50" onClick={() => actions.removeSticker(sticker.id)} aria-label="떼기">떼기</button>
        </div>
      )}
    </div>
  );
}

// 새 스티커는 페이지 가운데쯤 살짝 기울여 붙입니다.
const place = () => ({ x: 0.3 + Math.random() * 0.4, y: 0.15 + Math.random() * 0.3, scale: 1, rotate: Math.round(Math.random() * 16 - 8) });

/** 스티커 서랍: 눌러서 지금 보는 페이지에 붙입니다. */
export function StickerTray({ date, view }: { date: string; view: StickerView }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-sm hover:bg-[var(--soft)]"
      >
        스티커 · 포스트잇
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 rounded-xl border border-[var(--line)] bg-white p-3 shadow-lg">
          <p className="mb-2 text-xs text-[var(--muted)]">스티커</p>
          <div className="grid grid-cols-6 gap-1">
            {Object.keys(STICKER_ART).map((art) => (
              <button
                key={art}
                className="rounded-lg p-1 hover:bg-[var(--soft)]"
                aria-label={STICKER_ART[art].label}
                onClick={() => {
                  actions.addSticker({ type: "sticker", art, date, view, ...place() });
                  setOpen(false);
                }}
              >
                <StickerSvg art={art} size={36} />
              </button>
            ))}
          </div>
          <p className="mt-3 mb-2 text-xs text-[var(--muted)]">포스트잇</p>
          <div className="flex gap-2">
            {Object.entries(NOTE_COLORS).map(([key, bg]) => (
              <button
                key={key}
                aria-label={`${key} 포스트잇`}
                className="h-9 w-9 rotate-[-4deg] shadow-sm"
                style={{ background: bg }}
                onClick={() => {
                  actions.addSticker({ type: "note", text: "", color: key, date, view, ...place() });
                  setOpen(false);
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
