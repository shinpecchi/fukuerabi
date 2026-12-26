/* 気温帯と、選んだ特徴から、服を1つ選ぶ */
import { CARDIGAN, findCloth } from "../data/clothes";
import { RULES } from "../data/rules";
import type { Cloth, Part, Style } from "../types";
import { clampBand } from "./feels";

/** 種類ごとに、どの特徴の服を使うか */
export type Styles = Record<Part, Style>;

/** その気温帯に着る服（なければ null） */
export const pick = (styles: Styles, part: Part, band: number): Cloth | null => findCloth(part, styles[part], clampBand(band));

/** 必ずある種類の服。data/clothes.ts の気温帯に抜けがあると、ここで気づける */
export function pickSure(styles: Styles, part: "middle" | "tops" | "inner" | "bottoms", band: number): Cloth {
  return sure(pick(styles, part, band), styles, part, band);
}

function sure(cloth: Cloth | null, styles: Styles, part: Part, band: number): Cloth {
  if (!cloth) throw new Error(`data/clothes.ts に、${part}（${styles[part]}）の気温帯 ${band} の服がありません`);
  return cloth;
}

/** 中間着の上に着る上着の気温帯。2＝軽い上着、1＝暖かい上着、0＝ダウン */
export const outerBand = (felt: number) => (felt >= RULES.middle.warm ? 2 : felt >= RULES.middle.down ? 1 : 0);

/** 中間着の上に着る上着。felt＝いちばん寒い時間の、外の体感 */
export function outerOverMiddle(styles: Styles, felt: number): Cloth | null {
  if (felt >= RULES.middle.light) return null;
  return pick(styles, "outer", outerBand(felt));
}

/** 中間着の下に着る土台。長袖シャツか、それより暑い時間があれば半袖 */
export const topsUnderMiddle = (styles: Styles, warmBand: number) => pickSure(styles, "tops", Math.max(warmBand, 5));

/** 私服の仕事の日：えり付きの服にする。寒い帯のニットなどは、そのまま */
export function workTops(styles: Styles, band: number): Cloth {
  if (band >= 6) return pickSure({ ...styles, tops: "daily" }, "tops", 6); // 半袖シャツ
  return pickSure(styles, "tops", band === 4 ? 5 : band);
}

/** 私服の仕事の日：デニムとショーツを避ける（SEASONS.md の「ボトムス（仕事）」） */
export const workBottoms = (band: number): Cloth => sure(findCloth("bottoms", "daily", Math.min(band, 6)), { bottoms: "daily" } as Styles, "bottoms", band);

/** 中間着。opens＝前が開く服にするか。かぶる服は、トップスのニット・スウェットから選ぶ */
export function pickMiddle(styles: Styles, opens: boolean, band: number): Cloth {
  const b = Math.min(band, 3);
  return opens ? pickSure(styles, "middle", b) : sure(findCloth("tops", styles.middle, b), styles, "middle", b);
}

/** 基準表の1マス：一日中その気温帯だったときの服の名前 */
export function clothNameInTable(styles: Styles, part: Part, band: number): string {
  const name = (c: Cloth | null) => (c ? c.name : "なし");
  if (band > 3) return name(part === "outer" && band === 4 ? CARDIGAN : pick(styles, part, band));
  if (part === "middle") return `${name(pickMiddle(styles, false, band))}か${name(pickMiddle(styles, true, band))}`;
  if (part === "tops") return name(topsUnderMiddle(styles, band));
  if (part === "outer") {
    if (band === 0) return `${name(outerOverMiddle(styles, 0))}（0℃未満は${name(outerOverMiddle(styles, -1))}）`;
    // その気温帯のいちばん低い気温で決める（7〜12℃の帯は9℃）
    return name(outerOverMiddle(styles, RULES.bands[band - 1].below + (band === 2 ? 2 : 0)));
  }
  return name(pick(styles, part, band));
}
