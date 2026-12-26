/* 仕事の服。仕事の日にすすめる服を変えるときは、このファイルだけを直す。

   職業の名前ではなく、「どこが決まっていて、どこを選ぶか」で分ける。
   数字は気温帯の番号（rules.ts の bands。0＝3℃未満 … 7＝30℃以上）。店名・商品名は入れない（NOTICE.md） */
import type { Cloth, ClothPic, Part } from "../types";

/** 仕事の服の種類。並びは、設定画面に出す順 */
export const WORKS = {
  none: { name: "選ばない", hint: "毎日同じ選び方にする" },
  casual: { name: "私服", hint: "えり付きの服と、デニムではないパンツ" },
  suit: { name: "スーツ", hint: "コートと、中に足す服" },
  uniform: { name: "作業服・制服", hint: "中に着る服だけ" },
};
export type WorkKey = keyof typeof WORKS;

type Row = [from: number, to: number, name: string, pic: ClothPic];

const cloth = (part: Part, [, , name, pic]: Row): Cloth => ({ part, name, season: "", pic });
const find = (part: Part, rows: Row[], band: number): Cloth | null => {
  const row = rows.find(([from, to]) => from <= band && band <= to);
  return row ? cloth(part, row) : null;
};

/* スーツ：ジャケット・シャツ・パンツは決まっている */

const SUIT_SHIRT: Row[] = [[0, 5, "ワイシャツ", "shirt"], [6, 7, "半袖ワイシャツ", "shirt"]];
/** コートは、ジャケットのすそが出ず、ひざにかからない長さにする */
const SUIT_COAT: Row[] = [[0, 0, "ひざ上丈の中わたコート", "coat"], [1, 1, "ウールのコート", "coat"], [2, 2, "撥水の薄手コート", "coat"]];
const SUIT_MIDDLE: Row[] = [[0, 1, "Vネックニット", "knit"], [2, 2, "ニットベスト", "vest"]];
const SUIT_PANTS: Row = [0, 7, "スラックス", "pants"];

export const suitShirt = (band: number) => find("tops", SUIT_SHIRT, band)!;
export const suitCoat = (band: number) => find("outer", SUIT_COAT, band);
export const suitMiddle = (band: number) => find("middle", SUIT_MIDDLE, band);
export const suitPants = cloth("bottoms", SUIT_PANTS);
/** 体感がこれ（℃）以上の時間は、ジャケットをぬぐ（冷房の室内では着る） */
export const JACKET_OFF = 23;

/* 作業服・制服：いちばん外側は決まっている。動いて汗をかくので、乾きやすさも見て選ぶ */

const UNIFORM_INNER: Row[] = [
  [0, 0, "厚手の速乾長袖インナー", "long"],
  [1, 2, "速乾の長袖インナー", "long"],
  [3, 4, "薄手の速乾長袖インナー", "long"],
  [5, 7, "速乾の半袖インナー", "short"],
];
const UNIFORM_MIDDLE: Row[] = [[0, 0, "薄手のフリース", "zip"], [1, 2, "薄手の中わたベスト", "vest"]];

/** 火を使う職場：溶けやすい化学繊維をすすめない。綿も火花でくすぶることがあるので、難燃性の服が先（index.html に注意を書く） */
const FIRE_INNER: Row[] = [
  [0, 0, "厚手の綿の長袖インナー", "long"],
  [1, 2, "綿の長袖インナー", "long"],
  [3, 4, "薄手の綿の長袖インナー", "long"],
  [5, 7, "綿の半袖インナー", "short"],
];
const FIRE_MIDDLE: Row[] = [[0, 0, "ウールのセーター", "knit"], [1, 2, "ウールのベスト", "vest"]];

export const uniformInner = (band: number, fire: boolean) => find("inner", fire ? FIRE_INNER : UNIFORM_INNER, band)!;
export const uniformMiddle = (band: number, fire: boolean) => find("middle", fire ? FIRE_MIDDLE : UNIFORM_MIDDLE, band);
export const uniformTop: Cloth = cloth("tops", [0, 7, "仕事着の上", "jacket"]);
export const uniformPants: Cloth = cloth("bottoms", [0, 7, "仕事着の下", "pants"]);
