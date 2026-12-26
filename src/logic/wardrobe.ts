/* 気温帯と、選んだ特徴から、服を1つ選ぶ */
import { CARDIGAN, findCloth } from "../data/clothes";
import { RULES } from "../data/rules";
import { state } from "../state";
import type { Cloth, Part } from "../types";
import { clampBand } from "./feels";

/** その気温帯に着る服（なければ null） */
export const pick = (part: Part, band: number): Cloth | null => findCloth(part, state.styles[part], clampBand(band));

/** 必ずある種類の服。data/clothes.ts の気温帯に抜けがあると、ここで気づける */
export function pickSure(part: "middle" | "tops" | "inner" | "bottoms", band: number): Cloth {
  return sure(pick(part, band), part, band);
}

function sure(cloth: Cloth | null, part: Part, band: number): Cloth {
  if (!cloth) throw new Error(`data/clothes.ts に、${part}（${state.styles[part]}）の気温帯 ${band} の服がありません`);
  return cloth;
}

/** 中間着の上に着る上着。felt＝いちばん寒い時間の、外の体感 */
export function outerOverMiddle(felt: number): Cloth | null {
  const { light, warm, down } = RULES.middle;
  if (felt >= light) return null;
  return pick("outer", felt >= warm ? 2 : felt >= down ? 1 : 0);
}

/** 中間着の下に着る土台。長袖シャツか、それより暑い時間があれば半袖 */
export const topsUnderMiddle = (warmBand: number) => pickSure("tops", Math.max(warmBand, 5));

/** 中間着。opens＝前が開く服にするか。かぶる服は、トップスのニット・スウェットから選ぶ */
export function pickMiddle(opens: boolean, band: number): Cloth {
  const b = Math.min(band, 3);
  return opens ? pickSure("middle", b) : sure(findCloth("tops", state.styles.middle, b), "middle", b);
}

/** 基準表の1マス：一日中その気温帯だったときの服の名前 */
export function clothNameInTable(part: Part, band: number): string {
  const name = (c: Cloth | null) => (c ? c.name : "なし");
  if (band > 3) return name(part === "outer" && band === 4 ? CARDIGAN : pick(part, band));
  if (part === "middle") return `${name(pickMiddle(false, band))}か${name(pickMiddle(true, band))}`;
  if (part === "tops") return name(topsUnderMiddle(band));
  if (part === "outer") {
    if (band === 0) return `${name(outerOverMiddle(0))}（0℃未満は${name(outerOverMiddle(-1))}）`;
    // その気温帯のいちばん低い気温で決める（7〜12℃の帯は9℃）
    return name(outerOverMiddle(RULES.bands[band - 1].below + (band === 2 ? 2 : 0)));
  }
  return name(pick(part, band));
}
