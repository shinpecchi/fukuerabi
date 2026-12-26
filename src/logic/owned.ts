/* 手持ちの服：名前から種類を推測し、すすめる服に近いものを選ぶ。

   服のもとは2つ。どちらもこの端末の中だけで読み、外には送らない。
   1. 設定の「手持ちの服」に書いた名前（1行に1着。Notion がなくても使える）
   2. closet-note を同じブラウザで Notion とつないだときの控え（localStorage の closet-note.clothes） */
import { BY_CATEGORY, type NameKind, NAMES, NOT_KIND, SEASON_KIND, SEASON_WORDS } from "../data/names";
import { state } from "../state";
import type { Cloth, ClothPic, Part } from "../types";
import type { DayOutfit } from "./outfit";

export interface OwnedCloth {
  name: string;
  /** 推測した種類。分からないときは null */
  kind: NameKind | null;
  /** 春夏秋冬のうち、着る季節 */
  season: string;
  /** えりが付いた服か（私服の仕事の日に使う） */
  collar: boolean;
  /** 今は着られない（洗濯中）、しまってある */
  washing: boolean;
  stored: boolean;
  /** 最後に着た日（YYYY-MM-DD）。分からないときは空 */
  lastWorn: string;
}

/** closet-note が置く控えの、1着分。形を変えるときは closet-note の src/handoff.ts も直す */
interface Note { name: string; category: string[]; season: string[]; place: string | null; lastWorn: string | null }
const NOTE_KEY = "closet-note.clothes";

const ALL = "春夏秋冬";
const seasonsIn = (text: string) => (/オールシーズン|通年/.test(text) ? ALL : [...ALL].filter((s) => text.includes(s)).join(""));

/** 名前を比べやすくする：全角の英数字を直し、最後の（色）と空白を取る */
const plain = (name: string) => name.normalize("NFKC").toUpperCase().replace(/\([^()]*\)\s*$/, "").replace(/\s/g, "");

export function kindOf(name: string, category: string[] = []): NameKind | null {
  const text = NOT_KIND.reduce((t, word) => t.replaceAll(word, ""), plain(name));
  const found = NAMES.find(([, words]) => words.some((w) => text.includes(w)));
  return found?.[0] ?? category.map((c) => BY_CATEGORY[c]).find(Boolean) ?? null;
}

function guessSeason(name: string, kind: NameKind | null): string {
  if (!kind || kind === "skip") return ALL;
  const text = plain(name);
  return SEASON_WORDS.find(([, words]) => words.some((w) => text.includes(w)))?.[0] ?? SEASON_KIND[kind];
}

function toOwned({ name, category, season, place, lastWorn }: Note): OwnedCloth {
  const kind = kindOf(name, category);
  const text = plain(name);
  return {
    name, kind,
    season: seasonsIn(season.join("")) || guessSeason(name, kind),
    collar: kind === "shirt" || (kind === "short" && (/ポロ/.test(text) || /(?<!T)シャツ/.test(text))),
    washing: place === "洗濯中",
    stored: place?.includes("しまった") ?? false,
    lastWorn: lastWorn ?? "",
  };
}

/** 書いた1行を読む。「名前 / 秋・冬」のように、最後に季節を付けてもよい */
function readLine(line: string): Note | null {
  const [, body, season] = line.match(/^(.*?)\s*[/／]\s*([春夏秋冬・、,\s]+|オールシーズン|通年)$/) ?? [null, line, ""];
  const name = body!.replace(/^[\s・\-*]+/, "").trim();
  return name ? { name, category: [], season: [season!], place: null, lastWorn: null } : null;
}

const strings = (x: unknown) => (Array.isArray(x) ? x.filter((v) => typeof v === "string") : []);
const text = (x: unknown) => (typeof x === "string" ? x : null);

/** closet-note の控え。つないでいない・形が違うときは空 */
export function readNote(): Note[] {
  try {
    const { clothes } = JSON.parse(localStorage.getItem(NOTE_KEY) || "{}");
    if (!Array.isArray(clothes)) return [];
    return clothes
      .filter((c) => typeof c?.name === "string" && c.name.trim())
      .map((c) => ({ name: c.name.trim(), category: strings(c.category), season: strings(c.season), place: text(c.place), lastWorn: text(c.lastWorn) }));
  } catch {
    return [];
  }
}

/** 手持ちの服の全部。同じ名前は1着にまとめ、場所が分かる closet-note のほうを使う */
export function ownedClothes(): OwnedCloth[] {
  const written = state.owned.split("\n").map(readLine).filter((n) => n !== null);
  const byName = new Map<string, Note>();
  for (const note of [...readNote(), ...written]) if (!byName.has(note.name)) byName.set(note.name, note);
  return [...byName.values()].map(toOwned);
}

/** 同じ種類がないときに、代わりにすすめてよい種類 */
const NEAR: Partial<Record<ClothPic, NameKind[]>> = {
  puffer: ["coat"], coat: ["puffer"], jacket: ["vest"], vest: ["jacket"],
  cardigan: ["zip"], zip: ["cardigan", "knit"], knit: ["zip", "cardigan"],
  long: ["shirt"], shirt: ["long"], pants: ["denim"], denim: ["pants"], shorts: ["pants"],
};

export interface OwnedPick { part: Part; picks: OwnedCloth[] }

/** すすめる服の1つずつに、手持ちの近い服を選ぶ。決まっている仕事の服（スーツ・作業服の上下）は選ばない */
export function pickOwned(outfit: DayOutfit, owned: OwnedCloth[]): OwnedPick[] {
  const { layer, middle, tops, inner, bottoms, work, average } = outfit;
  const isFixed = work === "suit" || work === "uniform";
  // すすめる服の季節には「春夏秋」のように幅があるので、暑い日は夏に着る服だけにする
  const isHot = average > 22;
  const daySeason = average <= 12 ? "秋冬春" : isHot ? "夏" : "春秋";
  const list: [Part, Cloth | null][] = [["outer", layer], ["middle", middle], ["tops", isFixed ? null : tops], ["inner", inner], ["bottoms", isFixed ? null : bottoms]];

  const used = new Set<OwnedCloth>();
  return list.filter((row): row is [Part, Cloth] => row[1] !== null).map(([part, cloth]) => {
    // 中間着の下に着る服は、名前の季節が「春秋」でも冬に着る
    const season = (cloth.season || daySeason) + (part === "tops" && middle ? "冬" : "");
    const score = (o: OwnedCloth) => {
      if (used.has(o) || o.washing || ![...o.season].some((s) => season.includes(s))) return 0;
      if (isHot && !o.season.includes("夏")) return 0;
      if (part === "tops" && (o.kind === "zip" || o.kind === "cardigan")) return 0; // 1枚では着ない
      if (part === "inner") return o.kind === "inner" ? 2 : 0;
      if (work === "casual" && part === "tops" && cloth.pic !== "knit" && !o.collar) return 0;
      if (work === "casual" && part === "bottoms" && o.kind === "denim") return 0;
      return o.kind === cloth.pic ? 2 : NEAR[cloth.pic]?.includes(o.kind!) ? 1 : 0;
    };
    // 同じ種類 → すぐ着られる → しばらく着ていない、の順
    const picks = owned.filter((o) => score(o) > 0).sort((a, b) =>
      score(b) - score(a) || Number(a.stored) - Number(b.stored) || a.lastWorn.localeCompare(b.lastWorn));
    if (picks[0]) used.add(picks[0]);
    return { part, picks };
  });
}
