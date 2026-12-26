/* 服の呼び方の辞書（src/data/names.ts）が、思った種類に読めるかを確かめる。
   使い方：npm run names

   言葉を足したら、下の表にも例を足す。店名・商品名は書かない（NOTICE.md の6章） */
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error" });
const { kindOf, ownedClothes, pickOwned } = await vite.ssrLoadModule("/src/logic/owned.ts") as typeof import("../src/logic/owned");
const { NAMES } = await vite.ssrLoadModule("/src/data/names.ts") as typeof import("../src/data/names");
const { state } = await vite.ssrLoadModule("/src/state.ts") as typeof import("../src/state");
const { decideOutfit } = await vite.ssrLoadModule("/src/logic/outfit.ts") as typeof import("../src/logic/outfit");
await vite.close();

const EXAMPLES: Record<string, string[]> = {
  puffer: ["ダウンジャケット（黒）", "中綿ジャケット", "ダウンコート", "中わたコート"],
  coat: ["チェスターコート", "ステンカラーコート", "ダッフルコート", "モッズコート", "ベルト付きコート", "トレンチコート"],
  jacket: ["マウンテンパーカー", "MA-1", "ｍａ－１", "デニムジャケット", "Gジャン", "テーラードジャケット", "コーチジャケット", "ナイロンブルゾン"],
  vest: ["ダウンベスト", "ニットベスト", "キルティングベスト"],
  cardigan: ["ニットカーディガン（ネイビー）", "Vネックカーディガン"],
  zip: ["フリースジャケット", "ジップパーカー", "インナーダウン", "フルジップスウェット", "ボアフリース"],
  knit: ["ハーフジップスウェットシャツ（グレー）", "ケーブル編みセーター", "タートルネックニット", "プルオーバーパーカー", "トレーナー", "スウェットシャツ"],
  long: ["クルーネック長袖Tシャツ（黒ボーダー）", "ロンT", "ワッフルカットソー", "長袖 Tシャツ"],
  shirt: ["オックスフォードボタンダウンシャツ", "ネルシャツ", "デニムシャツ", "スタンドカラー長袖シャツ", "ワイシャツ", "ブラウス"],
  short: ["半袖Tシャツ", "ニット 半袖ポロ（ブルー）", "Tシャツ", "半袖シャツ", "ポロシャツ"],
  inner: ["発熱インナー", "綿の肌着", "タンクトップ"],
  pants: ["チノパン", "イージーパンツ（黒）", "スウェットパンツ", "スラックス", "コーデュロイパンツ"],
  denim: ["デニムパンツ（インディゴ）", "ブーツカットジーンズ", "ストレートデニム"],
  shorts: ["ハーフパンツ", "デニムショートパンツ", "ショーツ"],
  skip: ["靴下 3足組", "スニーカー（白）", "ニット帽", "プリーツスカート", "ボクサーパンツ"],
};

const errors: string[] = [];
let count = 0;
for (const [want, names] of Object.entries(EXAMPLES)) {
  for (const name of names) {
    count++;
    const got = kindOf(name);
    if (got !== want) errors.push(`「${name}」は ${want} のはずが、${got ?? "分からない"}`);
  }
}
for (const [kind] of NAMES) if (!EXAMPLES[kind]) errors.push(`${kind} の例がない`);
if (kindOf("お気に入りの一着") !== null) errors.push("種類の言葉がない名前は、分からないと答える");
if (kindOf("お気に入りの一着", ["アウター"]) !== "jacket") errors.push("種類の言葉がない名前は、分類から決める");
if (kindOf("ブロード長袖シャツ", ["中間着"]) !== "shirt") errors.push("分類より名前を先に見る");

/** 一日中その気温のとき、種類ごとに最初にすすめる手持ちの服 */
function firstPicks(temp: number, clothes: string[]) {
  state.owned = clothes.join("\n");
  state.t = { morning: temp, noon: temp, night: temp };
  return Object.fromEntries(pickOwned(decideOutfit(), ownedClothes()).map(({ part, picks }) => [part, picks[0]?.name]));
}
const closet = ["ダウンジャケット", "カーディガン", "長袖シャツ", "半袖Tシャツ", "発熱インナー", "綿の肌着", "チノパン"];
const winter = firstPicks(2, closet);
if (winter.outer !== "ダウンジャケット" || winter.middle !== "カーディガン" || winter.tops !== "長袖シャツ") errors.push(`2℃の日の服がおかしい：${JSON.stringify(winter)}`);
if (firstPicks(28, ["発熱インナー", "長袖シャツ"]).inner) errors.push("28℃の日に、発熱インナーが出る");
const summer = firstPicks(28, closet);
if (summer.tops !== "半袖Tシャツ" || summer.inner !== "綿の肌着" || summer.outer || summer.bottoms !== "チノパン") errors.push(`28℃の日の服がおかしい：${JSON.stringify(summer)}`);
if (firstPicks(2, ["お気に入りの服 / 冬"]).tops) errors.push("種類の分からない服が出る");

for (const e of errors) console.error(`× ${e}`);
if (errors.length) process.exit(1);
console.log(`○ ${count}個の名前を、思った種類に読めました`);
