/* コーデの型。コーデを足す・組み合わせを変えるときは、このファイルだけを直す。

   服の名前は書かず、「どの特徴の服を使うか」を種類ごとに選ぶ（名前は clothes.ts にある）。
   何枚着るか・どれくらい暖かい服にするかは気温で決まるので、どの型を選んでも寒くなりすぎない。
   季節ごとに見直す。手順と記録は SEASONS.md（前回：2026-12-26、冬） */
import type { Part, Style } from "../types";

/** 型の名前。並びは、画面に出す順 */
export const LOOKS = { neat: "きれいめ", easy: "らく", warm: "あたたかめ" };
export type LookKey = keyof typeof LOOKS;

type Styles = Record<Part, Style>;

/** 気温帯ごとのコーデ。band＝外の体感がいちばん寒い時間の気温帯（rules.ts の bands の番号）。
    書いていない気温帯では、型を選ぶボタンを出さない */
const TABLE: { band: number; looks: Record<LookKey, Styles> }[] = [
  {
    band: 0, // 3℃未満
    looks: {
      neat: { outer: "plain", middle: "plain", tops: "daily", inner: "plain", bottoms: "daily" },
      easy: { outer: "trend", middle: "trend", tops: "trend", inner: "trend", bottoms: "trend" },
      warm: { outer: "func", middle: "func", tops: "plain", inner: "func", bottoms: "func" },
    },
  },
  {
    band: 1, // 3〜7℃
    looks: {
      neat: { outer: "plain", middle: "plain", tops: "daily", inner: "plain", bottoms: "daily" },
      easy: { outer: "trend", middle: "trend", tops: "trend", inner: "trend", bottoms: "trend" },
      warm: { outer: "func", middle: "func", tops: "plain", inner: "func", bottoms: "func" },
    },
  },
  {
    band: 2, // 7〜12℃
    looks: {
      neat: { outer: "plain", middle: "plain", tops: "daily", inner: "plain", bottoms: "daily" },
      easy: { outer: "trend", middle: "daily", tops: "trend", inner: "trend", bottoms: "trend" },
      warm: { outer: "func", middle: "func", tops: "plain", inner: "func", bottoms: "func" },
    },
  },
];

/** 中間着を、いつも前が開く服（カーディガンなど）にする型。かぶる服だと、スウェットになる気温があるため */
export const ALWAYS_OPEN_MIDDLE: LookKey[] = ["neat"];

/** その気温帯で選べる型と、使う服の特徴（なければ null） */
export const looksAt = (band: number) => TABLE.find((row) => row.band === band)?.looks ?? null;
