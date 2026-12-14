import type { CategoryId, ThemeId } from "./types";

export const THEMES: { id: ThemeId; name: string; accent: string; soft: string }[] = [
  { id: "mint", name: "민트", accent: "#8CC7BE", soft: "#E6F4F1" },
  { id: "lavender", name: "라벤더", accent: "#B8A9DE", soft: "#EFEAF8" },
  { id: "peach", name: "피치", accent: "#F2B8A0", soft: "#FCEDE6" },
  { id: "sky", name: "하늘색", accent: "#9EC5E6", soft: "#E8F2FA" },
  { id: "beige", name: "베이지", accent: "#CDB79E", soft: "#F5EFE7" },
];

/** 월 탭 12개는 다섯 테마 색을 돌아가며 칠합니다. */
export const tabColor = (monthIndex: number) => THEMES[monthIndex % THEMES.length];

export const CATEGORIES: Record<CategoryId, { name: string; color: string }> = {
  work: { name: "일", color: "#8CC7BE" },
  study: { name: "공부", color: "#B8A9DE" },
  health: { name: "운동", color: "#F2B8A0" },
  personal: { name: "개인", color: "#9EC5E6" },
  meet: { name: "약속", color: "#E9C46A" },
};

export const NOTE_COLORS: Record<string, string> = {
  yellow: "#FFF1A8",
  pink: "#FFD6E0",
  sky: "#D4ECFF",
  mint: "#D3F2E6",
};
