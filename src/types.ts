import type { STYLES } from "./data/clothes";

/** 時間帯：朝・昼・夜 */
export type Slot = "morning" | "noon" | "night";
/** 服の種類：上着・中間着・トップス・インナー・ボトムス */
export type Part = "outer" | "middle" | "tops" | "inner" | "bottoms";
/** 服の特徴（data/clothes.ts の STYLES） */
export type Style = keyof typeof STYLES;
/** いる場所：外・冷房の室内・暖房の室内・空調なしの室内 */
export type Where = "out" | "cool" | "warm" | "none";

/** 服の絵の種類（art/clothes.ts） */
export type ClothPic =
  | "puffer" | "coat" | "jacket" | "vest" | "cardigan" | "zip"
  | "knit" | "long" | "shirt" | "short" | "pants" | "denim" | "shorts";

export interface Cloth {
  part: Part;
  name: string;
  season: string;
  pic: ClothPic;
  /** clothes.ts の何行目の服か（季節のファイルの確認に使う） */
  row?: number;
}

/** 天気の種類（絵と名前は art/weather.ts） */
export type SkyKey =
  | "sun" | "moon" | "part" | "partNight" | "cloud" | "fog"
  | "drizzle" | "rain" | "rainHard" | "rainHeavy" | "thunder"
  | "ice" | "sleet" | "snow" | "snowHard";

/** 予報の1時間分。値がないものは null */
export interface HourData {
  /** 日付（例：12/4） */
  d: string;
  /** 時刻（0〜23） */
  hr: number;
  /** 気温（℃） */
  t: number;
  /** 湿度（%。ショートカットの文では 0〜1 のこともある） */
  h: number | null;
  /** 風速（m/s） */
  v: number | null;
  /** 降水確率（%） */
  p: number | null;
  /** 1時間の降水量（mm） */
  mm: number | null;
  /** 雨と雪が両方降るか（みぞれ） */
  mix: boolean;
  /** 天気番号（WMO） */
  code: number | null;
  /** 風が吹いてくる方角（度） */
  dir: number | null;
}

/** 朝・昼・夜の気温・湿度・風速（貼り付けた文から読んだもの） */
export interface SlotValue {
  t: number;
  h: number | null;
  v: number | null;
}

/** 朝・昼・夜にまとめた予報 */
export interface SlotForecast extends SlotValue {
  /** 気温に使った時刻 */
  hr: number;
  dir: number | null;
  mm: number | null;
  p: number | null;
  sky: SkyKey | null;
}

/** 傘と、注意する天気 */
export interface RainInfo {
  /** 7〜23時の最大の降水確率と、その時刻 */
  p: number | null;
  hr: number | null;
  /** 傘を決める確率 */
  up: number | null;
  /** 1時間でいちばん多い雨の量（mm） */
  mm: number | null;
  /** 傘がいる確率に最初になる時刻 */
  from: number | null;
  alerts: { k: SkyKey; from: number }[];
}

/** 「時間ごと」の表に使う1時間分。端末に保存する量を減らすため、名前のない並びで持つ */
export type HourRow = [
  hr: number, t: number, h: number | null, v: number | null, p: number | null,
  mm: number | null, code: number | null, dir: number | null, mix: 0 | 1,
];

/** 1日分の予報 */
export interface DayForecast extends Record<Slot, SlotForecast> {
  /** 日付（例：12/4） */
  d: string;
  rain: RainInfo | null;
  /** 一部の時間しかない日か */
  partial: boolean;
  /** 天気番号がない予報（ショートカットの文）では null */
  hours: HourRow[] | null;
}
