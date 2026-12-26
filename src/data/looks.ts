/* コーデの型。気温ごとの組み合わせは、季節のファイル（seasons/）の looks にある。

   服の名前は書かず、「どの特徴の服を使うか」を種類ごとに選ぶ（名前は clothes.ts にある）。
   何枚着るか・どれくらい暖かい服にするかは気温で決まるので、どの型を選んでも寒くなりすぎない */
import { SEASONS } from "./seasons";

/** 型の名前。並びは、画面に出す順 */
export const LOOKS = { neat: "きれいめ", easy: "らく", warm: "あたたかめ" };
export type LookKey = keyof typeof LOOKS;

/** 中間着を、いつも前が開く服（カーディガンなど）にする型。かぶる服だと、スウェットになる気温があるため */
export const ALWAYS_OPEN_MIDDLE: LookKey[] = ["neat"];

/** その気温帯で選べる型と、使う服の特徴（なければ null）。band＝外の体感がいちばん寒い時間の気温帯（rules.ts の bands の番号） */
export const looksAt = (band: number) => SEASONS.flatMap((s) => s.looks).find((l) => l.band === band) ?? null;
