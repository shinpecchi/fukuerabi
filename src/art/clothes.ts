/* 服の一覧に出す、小さな服の絵（自分で描いた線画） */
import type { ClothPic } from "../types";

const BODY = "M14 6L6 9L3 29L8 30L10 17L10 35L30 35L30 17L32 30L37 29L34 9L26 6";

/** shape＝形、lines＝中の線、color＝布の色（人物の絵も同じ色を使う） */
export const PICS: Record<ClothPic, { shape: string; lines: string; color: string }> = {
  puffer: {
    shape: BODY + "L20 9Z",
    lines: "M20 9V35M10 17H30M10 23H30M10 29H30",
    color: "#8fa77a",
  },
  coat: {
    shape: "M14 4L7 7L4 26L9 27L10 16L9 38L31 38L30 16L31 27L36 26L33 7L26 4L20 9Z",
    lines: "M20 9V38M14 4L20 15L26 4M13 27H16M24 27H27",
    color: "#b8a58c",
  },
  jacket: {
    shape: BODY + "L20 9Z",
    lines: "M20 9V35M10 31H30M13 25H16M24 25H27",
    color: "#8fa77a",
  },
  vest: {
    shape: "M14 6L10 9L12 17L10 20V35H30V20L28 17L30 9L26 6L20 9Z",
    lines: "M20 9V35M11 21H29M10 28H30",
    color: "#8fa77a",
  },
  cardigan: {
    shape: BODY + "L20 18Z",
    lines: "M20 18V35M17 23H17.1M17 29H17.1",
    color: "#c9c4bf",
  },
  zip: {
    shape: BODY + "Q20 11 14 6Z",
    lines: "M14 6Q20 13 26 6M20 11V35M21.5 14V17M10 32H30",
    color: "#c9c4bf",
  },
  knit: {
    shape: BODY + "Q20 11 14 6Z",
    lines: "M14 6Q20 14 26 6M10 32H30",
    color: "#c9c4bf",
  },
  long: {
    shape: BODY + "Q20 11 14 6Z",
    lines: "M14 6Q20 13 26 6",
    color: "#ffffff",
  },
  shirt: {
    shape: BODY + "L20 10Z",
    lines: "M14 6L17 13L20 10L23 13L26 6M20 10V35",
    color: "#dfeaf5",
  },
  short: {
    shape: "M14 6L5 10L7 19L11 18V35H29V18L33 19L35 10L26 6Q20 11 14 6Z",
    lines: "M14 6Q20 13 26 6",
    color: "#ffffff",
  },
  pants: {
    shape: "M11 4H29L32 36H23L20 14L17 36H8Z",
    lines: "M11 8H29",
    color: "#d9b98a",
  },
  denim: {
    shape: "M11 4H29L32 36H23L20 14L17 36H8Z",
    lines: "M11 8H29",
    color: "#8aa5c4",
  },
  shorts: {
    shape: "M10 8H30L33 27H22L20 19L18 27H7Z",
    lines: "M10 12H30",
    color: "#d9b98a",
  },
};

export function clothSvg(pic: ClothPic) {
  const { shape, lines, color } = PICS[pic];
  return `<svg aria-hidden="true" width="30" height="30" viewBox="0 0 40 40"><path d="${shape}" fill="${color}" stroke="var(--color-ink)" stroke-width="1.8" stroke-linejoin="round"/><path d="${lines}" fill="none" stroke="#22384d" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
