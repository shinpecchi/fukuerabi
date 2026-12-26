/* 地点の一覧（src/data/places.json）を作る。

   tenki_cities.txt（tenki.jpの都道府県ページに出る主要都市）に、国土地理院の住所検索で緯度・経度を付ける。
   tenki_cities.txt は人がブラウザで見て書き写したもの。スクリプトで tenki.jp を読みに行かないこと（NOTICE.md の3章）。

   使い方：
     npm run places                        全部作り直す（602地点で2分以上かかる）
     npm run places -- 元データ 出力先     別のファイルで試す */
import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

type Coord = [lat: number, lon: number];
type Place = [city: string, tenkiPath: string, coord: Coord | null];

/** 住所検索では正しい位置が出ない地点 */
const MANUAL: Record<string, Coord> = {
  東京都八丈町: [33.1092, 139.7915],
};

const TRIES = 3;
const TIMEOUT_MS = 20_000;
/** 続けて問い合わせるときの間隔 */
const WAIT_MS = 150;

const round4 = (x: number) => Number(x.toFixed(4));

/** 国土地理院の住所検索。見つからなければ null */
async function findCoord(pref: string, city: string): Promise<Coord | null> {
  const address = pref + city;
  if (MANUAL[address]) return MANUAL[address];
  const url = `https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(address)}`;
  for (let i = 0; i < TRIES; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "fukuerabi-builder" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const found = (await res.json()) as { geometry: { coordinates: [number, number] }; properties: { title: string } }[];
      // 市区町村名で終わる候補（役所の場所）を優先し、なければ最初の候補
      const best = found.find((f) => f.properties.title.endsWith(city)) ?? found[0];
      if (!best) return null;
      const [lon, lat] = best.geometry.coordinates;
      return [round4(lat), round4(lon)];
    } catch (e) {
      console.warn(`${address}：${e}（${i + 1}回目）`);
      await sleep(1000);
    }
  }
  return null;
}

/** 1地点を1行にする（変わった地点が、差分でわかるように） */
function toJson(places: Record<string, Place[]>) {
  const groups = Object.entries(places).map(([label, list]) => {
    const rows = list.map(([city, path, coord]) => {
      const position = coord ? `[${coord.join(", ")}]` : "null";
      return `    [${JSON.stringify(city)}, ${JSON.stringify(path)}, ${position}]`;
    });
    return `  ${JSON.stringify(label)}: [\n${rows.join(",\n")}\n  ]`;
  });
  return `{\n${groups.join(",\n")}\n}\n`;
}

const [source = "tools/tenki_cities.txt", output = "src/data/places.json"] = process.argv.slice(2);
const places: Record<string, Place[]> = {};
const missing: string[] = [];

// 1行＝画面に出す名前|都道府県|市区町村|tenki.jpの場所,市区町村|tenki.jpの場所,…
const lines = (await readFile(source, "utf8")).split(/\r?\n/).filter((line) => line.trim());
for (const line of lines) {
  const [label, pref, ...rest] = line.trim().split("|");
  places[label] = [];
  for (const item of rest.join("|").split(",")) {
    const [city, path] = item.split("|");
    const coord = await findCoord(pref, city);
    if (!coord) missing.push(pref + city);
    places[label].push([city, path, coord]);
    await sleep(WAIT_MS);
  }
  console.log(`${label}：${places[label].length}地点`);
}

await writeFile(output, toJson(places));
console.log(`合計 ${Object.values(places).flat().length}地点。位置が見つからない地点：${missing.join("、") || "なし"}`);
