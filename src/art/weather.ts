/* 天気の絵（自分で描いた線画）と名前。
   傘をさす雨は傘の絵、傘では足りない天気は暗い雲の絵にする */
import type { SkyKey } from "../types";

/** 線。fill・color は色の名前（styles/tokens.css の --color-*） */
const stroke = (d: string, width: number, fill = "", color = "ink") =>
  `<path d="${d}" fill="${fill ? `var(--color-${fill})` : "none"}" stroke="var(--color-${color})" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** 雲。dy＝上下の位置 */
const cloud = (dy: number, fill = "cloud") =>
  `<g transform="translate(0 ${dy})">${stroke("M11 27Q5 27 5 21.5Q5 16.5 10.5 16Q12 9 19 9Q25.5 9 27.5 15Q35 15 35 21.5Q35 27 29 27Z", 1.8, fill)}</g>`;

/** 雪の結晶。r＝大きさ */
function flake(x: number, y: number, r: number, width: number) {
  const a = Math.round(r * 8.66) / 10;
  const b = r / 2;
  return stroke(`M${x} ${y - r}V${y + r}M${x - a} ${y - b}L${x + a} ${y + b}M${x - a} ${y + b}L${x + a} ${y - b}`, width, "", "rain");
}

const umbrella = stroke("M4 20Q6 6 20 5Q34 6 36 20Q31 16 28 20Q24 16 20 20Q16 16 12 20Q9 16 4 20Z", 1.8, "umbrella") + stroke("M20 20V31Q20 35 24 35Q27 35 27 32", 2);

const foldingUmbrella = '<g transform="rotate(-26 20 20)">' + stroke("M24 5C29.5 8 31.5 14 30.8 18.5C30 21.5 27.4 20.5 27 17.5C26.6 13 26 9 24 7.5", 1.5) + stroke("M18.4 8V12H21.6V8M18.4 36.5V38.8H21.6V36.5", 1.5, "cloud")
  + stroke("M16.2 1.5H23.8V8.4H16.2Z", 1.7, "grip") + stroke("M15.6 11.5L17.4 13L20 11.5L22.6 13L24.4 11.5L25.6 18L24.2 34.5Q22.8 37 20 37Q17.2 37 15.8 34.5L14.4 18Z", 1.7, "umbrella")
  + stroke("M23 22L18 36.2M18.4 22L16 29.5", 1.2) + stroke("M14.4 17.6Q20 19.8 25.6 17.6L25.3 21.6Q20 23.8 14.7 21.6Z", 1.5, "sky-soft") + "</g>";

export const SKY: Record<SkyKey, { name: string; art: string }> = {
  sun: {
    name: "晴れ",
    art: '<circle cx="20" cy="20" r="8" fill="var(--color-sun)"/>' + stroke("M20 4V7M20 33V36M4 20H7M33 20H36M8.7 8.7L10.8 10.8M29.2 29.2L31.3 31.3M31.3 8.7L29.2 10.8M10.8 29.2L8.7 31.3", 3, "", "sun"),
  },
  moon: {
    name: "晴れ",
    art: '<path d="M24 7A14 14 0 1 0 33 26A11.5 11.5 0 0 1 24 7Z" fill="var(--color-sun)"/>',
  },
  part: {
    name: "晴れ間",
    art: '<circle cx="27" cy="13" r="7" fill="var(--color-sun)"/>' + stroke("M27 1.5V3M38.5 13H37M35.6 4.4L34 6M18.4 4.4L20 6", 2.6, "", "sun") + '<g transform="translate(-1 0)">' + cloud(6) + "</g>",
  },
  partNight: {
    name: "晴れ間",
    art: '<path d="M27 2.5A9.5 9.5 0 1 0 36.5 15.5A8 8 0 0 1 27 2.5Z" fill="var(--color-sun)"/><g transform="translate(-1 0)">' + cloud(6) + "</g>",
  },
  cloud: {
    name: "くもり",
    art: cloud(0),
  },
  fog: {
    name: "霧",
    art: stroke("M8 25.5H32M5 31H29M11 36.5H35", 3, "", "control") + cloud(-6),
  },
  drizzle: {
    name: "小雨",
    art: foldingUmbrella,
  },
  rain: {
    name: "雨",
    art: umbrella,
  },
  rainHard: {
    name: "強い雨",
    art: stroke("M7 2L5.5 7M15 1L14 4.4M25 1L24 4.4M33.5 2L32 7M4 27L2 34M12 27L10 34M31 27L29 34M38 27L36 34", 2.8, "", "rain") + '<g transform="translate(3.6 5.8) scale(.82)">' + umbrella + "</g>",
  },
  rainHeavy: {
    name: "激しい雨",
    art: stroke("M9 25L5.4 38M16.4 25L12.8 38M23.8 25L20.2 38M31.2 25L27.6 38", 3.4, "", "rain") + cloud(-7, "storm"),
  },
  thunder: {
    name: "雷雨",
    art: stroke("M9.5 23.5L7 32M32.5 23.5L30 32", 2.8, "", "rain") + cloud(-8, "storm") + stroke("M19 21.8H25.5L22.6 27.2H27L16.6 39L19.2 31H14.8Z", 1.5, "sun"),
  },
  ice: {
    name: "凍る雨",
    art: cloud(-7, "storm") + stroke("M12 24.5L10.4 30M20 24.5L18.4 30M28 24.5L26.4 30", 2.8, "", "rain") + stroke("M4 35H36", 3.4, "", "umbrella"),
  },
  sleet: {
    name: "みぞれ",
    art: cloud(-7) + stroke("M9.5 25L6.5 35M33.5 25L30.5 35", 2.8, "", "rain") + flake(20, 30.5, 5.4, 2.1),
  },
  snow: {
    name: "雪",
    art: cloud(-7) + flake(12.5, 30.5, 5.2, 2.1) + flake(27.5, 30.5, 5.2, 2.1),
  },
  snowHard: {
    name: "強い雪",
    art: cloud(-8, "storm") + flake(8, 25.5, 4, 2) + flake(20, 25.5, 4, 2) + flake(32, 25.5, 4, 2) + flake(14, 34.5, 4, 2) + flake(26, 34.5, 4, 2),
  },
};

export const skySvg = (sky: SkyKey, size = 32) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 40 40">${SKY[sky].art}</svg>`;
