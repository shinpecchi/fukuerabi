/* 季節ごとに調べた内容（着こなし・服の名前・コーデ）を、seasons/ のファイルから取り込む。

   直すのは seasons/ の JSON だけ。ファイルを足せば、自動で読みこむ。書き方と手順は SEASONS.md。
   直したら npm run seasons で確かめる（公開のときも同じ確認をして、まちがいがあれば公開しない） */
import type { Part, Style } from "../types";

export interface Season {
  /** 春・夏・秋・冬と、その月 */
  season: string;
  months: number[];
  /** 調べた日（YYYY-MM-DD） */
  checked: string;
  /** 今の着こなし。sources は、下の sources の何番目か（0から数える）。2つ以上のページで読めたことだけを書く */
  points: { title: string; text: string; sources: number[] }[];
  /** 「今どきの形」の服の名前。part・from・to は clothes.ts の行と同じにする */
  names: { part: Part; from: number; to: number; name: string }[];
  /** 気温帯ごとの3つのコーデ。種類ごとに、どの特徴の服を使うか */
  looks: ({ band: number } & Record<"neat" | "easy" | "warm", Record<Part, Style>>)[];
  sources: { title: string; url: string }[];
}

/** 調べた日が新しい順。同じ気温帯の内容が2つあれば、新しいほうを使う */
export const SEASONS = Object.values(import.meta.glob<Season>("./seasons/*.json", { eager: true, import: "default" }))
  .sort((a, b) => b.checked.localeCompare(a.checked));

/** 「今どきの形」の今の名前（なければ null） */
export function trendName(part: Part, band: number): string | null {
  for (const { names } of SEASONS) {
    const found = names.find((n) => n.part === part && n.from <= band && band <= n.to);
    if (found) return found.name;
  }
  return null;
}

export const seasonOf = (month: number) => SEASONS.find((s) => s.months.includes(month)) ?? null;
