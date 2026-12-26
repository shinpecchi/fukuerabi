/* 季節のファイル（src/data/seasons/*.json）の書きまちがいを探し、画面に出るコーデを表で見せる。
   使い方：npm run seasons

   店名・商品名が入っていないかは、ここでは調べられない。人が読んで確かめる（NOTICE.md の6章） */
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error" });
const load = <T>(path: string) => vite.ssrLoadModule(path) as Promise<T>;
const { SEASONS } = await load<typeof import("../src/data/seasons")>("/src/data/seasons.ts");
const { findCloth, PARTS, STYLES } = await load<typeof import("../src/data/clothes")>("/src/data/clothes.ts");
const { LOOKS } = await load<typeof import("../src/data/looks")>("/src/data/looks.ts");
const { RULES } = await load<typeof import("../src/data/rules")>("/src/data/rules.ts");
await vite.close();

const errors: string[] = [];
const isBand = (x: unknown) => Number.isInteger(x) && Number(x) >= 0 && Number(x) < RULES.bands.length;
const isPart = (x: string) => PARTS.some(([part]) => part === x);

for (const s of SEASONS) {
  const bad = (text: string) => errors.push(`${s.season}：${text}`);
  if (!["春", "夏", "秋", "冬"].includes(s.season)) bad("season は、春・夏・秋・冬のどれか");
  if (!s.months?.length || !s.months.every((m) => Number.isInteger(m) && m >= 1 && m <= 12)) bad("months は、1〜12の数字");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.checked) || Number.isNaN(Date.parse(s.checked))) bad("checked は、2026-12-26 の形の日付");

  for (const source of s.sources) if (!source.title || !/^https:\/\//.test(source.url)) bad(`参考ページ「${source.title}」に、題名と https のURLが要る`);
  for (const p of s.points) {
    if (!p.title || !p.text) bad("points に、title と text が要る");
    if (!p.sources.every((i) => s.sources[i])) bad(`「${p.title}」の sources に、ない番号がある`);
    const sites = new Set(p.sources.map((i) => s.sources[i]).filter(Boolean).map((x) => new URL(x.url).hostname));
    if (sites.size < 2) bad(`「${p.title}」は、2つ以上のサイトで確かめてから書く`);
  }
  for (const n of s.names) {
    if (!isPart(n.part) || !isBand(n.from) || !isBand(n.to) || n.from > n.to || !n.name) bad(`服の名前「${n.name}」の part・from・to がちがう`);
    // clothes.ts の1行と、ちょうど同じ範囲にする（ずれると、途中の気温で名前が変わる）
    else if (findCloth(n.part, "trend", n.from) === null || !sameRow(n.part, n.from, n.to)) bad(`服の名前「${n.name}」の気温帯が、clothes.ts の行と合わない`);
  }
  for (const l of s.looks) {
    if (!isBand(l.band)) bad(`コーデの band ${l.band} がちがう`);
    for (const [key, name] of Object.entries(LOOKS) as [keyof typeof LOOKS, string][]) {
      for (const [part] of PARTS) if (!Object.hasOwn(STYLES, l[key]?.[part])) bad(`気温帯${l.band}の「${name}」の ${part} がちがう`);
    }
    const kinds = new Set(Object.keys(LOOKS).map((key) => JSON.stringify(l[key as keyof typeof LOOKS])));
    if (kinds.size < Object.keys(LOOKS).length) bad(`気温帯${l.band}に、同じ組み合わせの型がある`);
  }
  if (new Set(s.looks.map((l) => l.band)).size < s.looks.length) bad("looks に、同じ band が2つある");
}

/** from〜to が、「今どきの形」の1つの服の範囲とちょうど同じか */
function sameRow(part: (typeof PARTS)[number][0], from: number, to: number) {
  const rowAt = (band: number) => (isBand(band) ? findCloth(part, "trend", band)?.row : undefined);
  const row = rowAt(from);
  return row !== undefined && rowAt(to) === row && rowAt(from - 1) !== row && rowAt(to + 1) !== row;
}

if (errors.length) {
  console.error(errors.map((e) => `✕ ${e}`).join("\n"));
  process.exit(1);
}
for (const s of SEASONS) {
  console.log(`\n${s.season}（${s.checked} 調べ）　着こなし${s.points.length}件、名前${s.names.length}件、参考${s.sources.length}ページ`);
  for (const l of s.looks) {
    console.log(`  ${RULES.bands[l.band].label}`);
    for (const [key, name] of Object.entries(LOOKS) as [keyof typeof LOOKS, string][]) {
      console.log(`    ${name}：${PARTS.map(([part]) => findCloth(part, l[key][part], l.band)?.name ?? "なし").join(" / ")}`);
    }
  }
}
console.log("\n（並び：上着 / 前が開く中間着 / かぶる中間着 / インナー / ボトムス）\n○ 書きまちがいはありません");
