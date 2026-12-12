// 앱에 내장한 스티커 그림. 모두 직접 그린 단순한 SVG 입니다.
import type { ReactElement } from "react";

const S = { stroke: "#5B5550", strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export const STICKER_ART: Record<string, { label: string; svg: ReactElement }> = {
  sun: {
    label: "해",
    svg: (
      <g {...S}>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <line key={i} x1={32 + Math.cos(a) * 20} y1={32 + Math.sin(a) * 20} x2={32 + Math.cos(a) * 28} y2={32 + Math.sin(a) * 28} />;
        })}
        <circle cx="32" cy="32" r="14" fill="#FFD98A" />
        <circle cx="27" cy="30" r="1.5" fill="#5B5550" stroke="none" />
        <circle cx="37" cy="30" r="1.5" fill="#5B5550" stroke="none" />
        <path d="M27 36q5 4 10 0" fill="none" />
      </g>
    ),
  },
  heart: {
    label: "하트",
    svg: <path {...S} fill="#FFB5C5" d="M32 54C14 41 8 31 12 22c4-8 15-9 20 0 5-9 16-8 20 0 4 9-2 19-20 32z" />,
  },
  star: {
    label: "별",
    svg: <path {...S} fill="#FFE08A" d="M32 8l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 25l16-2z" />,
  },
  cloud: {
    label: "구름",
    svg: <path {...S} fill="#DDEEFF" d="M18 46h30a10 10 0 0 0 0-20 14 14 0 0 0-26-4A12 12 0 0 0 18 46z" />,
  },
  flower: {
    label: "꽃",
    svg: (
      <g {...S}>
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse key={r} cx="32" cy="18" rx="8" ry="11" fill="#F8C8DC" transform={`rotate(${r} 32 32)`} />
        ))}
        <circle cx="32" cy="32" r="7" fill="#FFE08A" />
      </g>
    ),
  },
  coffee: {
    label: "커피",
    svg: (
      <g {...S}>
        <path d="M14 26h30v14a12 12 0 0 1-12 12h-6a12 12 0 0 1-12-12z" fill="#E8D5C0" />
        <path d="M44 30h4a6 6 0 0 1 0 12h-5" fill="none" />
        <path d="M24 12q-3 4 0 8M32 10q-3 4 0 8" fill="none" />
      </g>
    ),
  },
  moon: {
    label: "달",
    svg: <path {...S} fill="#FFF0B3" d="M40 10a22 22 0 1 0 14 30A18 18 0 0 1 40 10z" />,
  },
  leaf: {
    label: "잎",
    svg: (
      <g {...S}>
        <path d="M12 52C12 26 30 12 54 12c0 24-14 40-42 40z" fill="#C5E8D5" />
        <path d="M14 50L42 22" fill="none" />
      </g>
    ),
  },
  check: {
    label: "체크",
    svg: (
      <g {...S}>
        <circle cx="32" cy="32" r="22" fill="#CFEFE3" />
        <path d="M21 33l8 8 15-17" fill="none" strokeWidth="4" />
      </g>
    ),
  },
  sparkle: {
    label: "반짝",
    svg: (
      <g {...S} fill="#E3D7FF">
        <path d="M30 8q3 17 20 22-17 3-20 22-3-19-20-22 17-5 20-22z" />
        <path d="M50 42q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7z" />
      </g>
    ),
  },
  book: {
    label: "책",
    svg: (
      <g {...S}>
        <path d="M32 18c-6-4-14-5-22-4v34c8-1 16 0 22 4 6-4 14-5 22-4V14c-8-1-16 0-22 4z" fill="#D4ECFF" />
        <path d="M32 18v34" fill="none" />
      </g>
    ),
  },
  rainbow: {
    label: "무지개",
    svg: (
      <g fill="none" strokeLinecap="round" strokeWidth="5">
        <path d="M10 46a22 22 0 0 1 44 0" stroke="#F6B5B5" />
        <path d="M17 46a15 15 0 0 1 30 0" stroke="#FFE08A" />
        <path d="M24 46a8 8 0 0 1 16 0" stroke="#A8DCCB" />
      </g>
    ),
  },
};

export function StickerSvg({ art, size = 56 }: { art: string; size?: number }) {
  const item = STICKER_ART[art];
  if (!item) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label={item.label} role="img">
      {item.svg}
    </svg>
  );
}
