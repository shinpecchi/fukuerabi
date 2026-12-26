/* 服の一覧。服を足す・名前を変えるときは、このファイルだけを直す。

   名前は広く使われている一般的な呼び方にする。店名・ブランド名・商品名は入れない（NOTICE.md の6章）。
   「今どきの形」（trend）の名前は、季節のファイル（seasons/）に同じ気温帯の名前があれば、そちらを出す */
import type { Cloth, ClothPic, Part, Style } from "../types";
import { trendName } from "./seasons";

/** 服の特徴 */
export const STYLES = { func: "機能で選ぶ", trend: "今どきの形", plain: "無地・素材", daily: "毎日着" };

/** 服の種類 */
export const PARTS: [Part, string][] = [
  ["outer", "上着・羽織り"],
  ["middle", "中間着"],
  ["tops", "トップス"],
  ["inner", "インナー"],
  ["bottoms", "ボトムス"],
];

/** 16〜20℃の羽織り。どの特徴でも同じ */
export const CARDIGAN: Cloth = { part: "outer", name: "カーディガン", season: "春秋", pic: "cardigan" };

type Row = [part: Part, style: Style, from: number, to: number, name: string, season: string, pic: ClothPic];

// [種類, 特徴, いちばん寒い気温帯, いちばん暖かい気温帯, 名前, 季節, 絵]
// 気温帯は rules.ts の bands の番号（0＝3℃未満 … 7＝30℃以上）。
// middle は前が開く中間着。かぶる中間着は、tops の 0〜3（ニット・スウェット）を使う
const ROWS: Row[] = [
  ["outer", "func", 0, 0, "中わたジャケット", "冬", "puffer"],
  ["outer", "func", 1, 1, "防風の中わたコート", "冬", "coat"],
  ["outer", "func", 2, 2, "防水コート", "秋冬春", "coat"],
  ["outer", "func", 3, 3, "軽い中わたベスト", "秋春", "vest"],
  ["outer", "func", 7, 7, "冷感カーディガン", "夏", "cardigan"],

  ["outer", "trend", 0, 0, "短め丈のダウン", "冬", "puffer"],
  ["outer", "trend", 1, 1, "ゆったりコート", "冬", "coat"],
  ["outer", "trend", 2, 2, "厚手の短め丈ブルゾン", "秋冬春", "jacket"],
  ["outer", "trend", 3, 3, "短め丈のブルゾン", "秋春", "jacket"],
  ["outer", "trend", 7, 7, "薄手の羽織りシャツ", "夏", "cardigan"],

  ["outer", "plain", 0, 0, "撥水ダウン", "冬", "puffer"],
  ["outer", "plain", 1, 1, "ウールのコート", "冬", "coat"],
  ["outer", "plain", 2, 2, "撥水の薄手コート", "秋冬春", "coat"],
  ["outer", "plain", 3, 3, "薄手のダウンベスト", "秋春", "vest"],
  ["outer", "plain", 7, 7, "綿の薄手カーディガン", "夏", "cardigan"],

  ["outer", "daily", 0, 0, "中わたコート", "冬", "puffer"],
  ["outer", "daily", 1, 1, "フード付きコート", "冬", "coat"],
  ["outer", "daily", 2, 2, "裏地付きブルゾン", "秋冬春", "jacket"],
  ["outer", "daily", 3, 3, "薄手のブルゾン", "秋春", "jacket"],
  ["outer", "daily", 7, 7, "薄手カーディガン", "夏", "cardigan"],

  ["middle", "func", 0, 1, "ジップのフリース", "冬", "zip"],
  ["middle", "func", 2, 3, "洗えるカーディガン", "秋冬春", "cardigan"],

  ["middle", "trend", 0, 1, "ゆったりジップニット", "冬", "zip"],
  ["middle", "trend", 2, 3, "ゆったりカーディガン", "秋冬春", "cardigan"],

  ["middle", "plain", 0, 1, "ウールのカーディガン", "冬", "cardigan"],
  ["middle", "plain", 2, 3, "綿のカーディガン", "秋冬春", "cardigan"],

  ["middle", "daily", 0, 1, "厚手のカーディガン", "冬", "cardigan"],
  ["middle", "daily", 2, 3, "薄手のジップスウェット", "秋冬春", "zip"],

  ["tops", "func", 0, 1, "防風ニット", "冬", "knit"],
  ["tops", "func", 2, 2, "フリース", "秋冬春", "knit"],
  ["tops", "func", 3, 3, "洗えるセーター", "秋春", "knit"],
  ["tops", "func", 4, 4, "さらっとした長袖T", "春秋", "long"],
  ["tops", "func", 5, 5, "しわ防止シャツ", "春秋", "shirt"],
  ["tops", "func", 6, 7, "冷感T", "夏", "short"],

  ["tops", "trend", 0, 1, "ざっくりニット", "冬", "knit"],
  ["tops", "trend", 2, 2, "ゆったりスウェット", "秋冬春", "knit"],
  ["tops", "trend", 3, 3, "短め丈のニット", "秋春", "knit"],
  ["tops", "trend", 4, 4, "ゆったり長袖T", "春秋", "long"],
  ["tops", "trend", 5, 5, "ゆったりシャツ", "春秋", "shirt"],
  ["tops", "trend", 6, 7, "ゆったり半袖T", "夏", "short"],

  ["tops", "plain", 0, 1, "ウールのセーター", "冬", "knit"],
  ["tops", "plain", 2, 2, "綿のスウェット", "秋冬春", "knit"],
  ["tops", "plain", 3, 3, "綿のセーター", "秋春", "knit"],
  ["tops", "plain", 4, 4, "綿の長袖T", "春秋", "long"],
  ["tops", "plain", 5, 5, "洗いざらしの綿シャツ", "春秋", "shirt"],
  ["tops", "plain", 6, 7, "天竺の半袖T", "夏", "short"],

  ["tops", "daily", 0, 1, "厚手ニット", "冬", "knit"],
  ["tops", "daily", 2, 2, "裏起毛スウェット", "秋冬春", "knit"],
  ["tops", "daily", 3, 3, "薄手ニット", "秋春", "knit"],
  ["tops", "daily", 4, 4, "長袖T", "春秋", "long"],
  ["tops", "daily", 5, 5, "形態安定シャツ", "春秋", "shirt"],
  ["tops", "daily", 6, 6, "半袖シャツ", "夏", "short"],
  ["tops", "daily", 7, 7, "半袖T", "夏", "short"],

  ["inner", "func", 0, 0, "極厚の発熱インナー", "冬", "long"],
  ["inner", "func", 1, 1, "厚手の発熱インナー", "冬", "long"],
  ["inner", "func", 2, 3, "発熱インナー", "秋冬春", "long"],
  ["inner", "func", 4, 4, "ふつうの肌着", "春秋", "short"],
  ["inner", "func", 5, 5, "さらっとしたインナー", "春秋", "short"],
  ["inner", "func", 6, 7, "冷感インナー", "夏", "short"],

  ["inner", "trend", 0, 0, "厚手のあったかインナー", "冬", "long"],
  ["inner", "trend", 1, 2, "あったかインナー", "冬", "long"],
  ["inner", "trend", 3, 3, "長袖インナー", "秋春", "long"],
  ["inner", "trend", 4, 4, "ふつうの肌着", "春秋", "short"],
  ["inner", "trend", 5, 7, "汗を吸うインナー", "春夏秋", "short"],

  ["inner", "plain", 0, 0, "ウールのインナー", "冬", "long"],
  ["inner", "plain", 1, 1, "厚手の綿インナー", "冬", "long"],
  ["inner", "plain", 2, 3, "綿の保温インナー", "秋冬春", "long"],
  ["inner", "plain", 4, 7, "綿の肌着", "春夏秋", "short"],

  ["inner", "daily", 0, 0, "極厚の保温インナー", "冬", "long"],
  ["inner", "daily", 1, 1, "厚手の保温インナー", "冬", "long"],
  ["inner", "daily", 2, 3, "保温インナー", "秋冬春", "long"],
  ["inner", "daily", 4, 4, "ふつうの肌着", "春秋", "short"],
  ["inner", "daily", 5, 7, "冷感インナー", "春夏秋", "short"],

  ["bottoms", "func", 0, 0, "防風の暖かいパンツ", "冬", "pants"],
  ["bottoms", "func", 1, 1, "裏起毛パンツ", "冬", "pants"],
  ["bottoms", "func", 2, 2, "伸びるデニム", "秋冬春", "denim"],
  ["bottoms", "func", 3, 5, "伸びるチノ", "春秋", "pants"],
  ["bottoms", "func", 6, 6, "涼しいスラックス", "夏", "pants"],
  ["bottoms", "func", 7, 7, "速乾ショーツ", "夏", "shorts"],

  ["bottoms", "trend", 0, 1, "裏起毛ストレートパンツ", "冬", "pants"],
  ["bottoms", "trend", 2, 2, "ストレートデニム", "秋冬春", "denim"],
  ["bottoms", "trend", 3, 5, "ストレートパンツ", "春秋", "pants"],
  ["bottoms", "trend", 6, 6, "薄手のワイドパンツ", "夏", "pants"],
  ["bottoms", "trend", 7, 7, "ワイドショーツ", "夏", "shorts"],

  ["bottoms", "plain", 0, 1, "裏起毛の綿パンツ", "冬", "pants"],
  ["bottoms", "plain", 2, 5, "チノパン", "春秋冬", "pants"],
  ["bottoms", "plain", 6, 6, "麻混のパンツ", "夏", "pants"],
  ["bottoms", "plain", 7, 7, "綿のショーツ", "夏", "shorts"],

  ["bottoms", "daily", 0, 1, "裏地付きチノ", "冬", "pants"],
  ["bottoms", "daily", 2, 5, "テーパードパンツ", "春秋冬", "pants"],
  ["bottoms", "daily", 6, 6, "薄手のパンツ", "夏", "pants"],
  ["bottoms", "daily", 7, 7, "ショーツ", "夏", "shorts"],
];

/** その種類・特徴で、気温帯 band に着る服（なければ null。羽織りは16〜30℃の帯にない） */
export function findCloth(part: Part, style: Style, band: number): Cloth | null {
  const row = ROWS.find((r) => r[0] === part && r[1] === style && r[2] <= band && band <= r[3]);
  if (!row) return null;
  const name = (style === "trend" && trendName(part, band)) || row[4];
  return { part, name, season: row[5], pic: row[6], row: ROWS.indexOf(row) };
}
