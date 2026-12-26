/* 画面の状態と、端末（localStorage）への保存 */
import { PARTS, STYLES } from "./data/clothes";
import { type LookKey, LOOKS } from "./data/looks";
import { type WorkKey, WORKS } from "./data/work";
import type { DayForecast, Part, RainInfo, Slot, Style, Where } from "./types";

export const SLOTS: [Slot, string][] = [["morning", "朝"], ["noon", "昼"], ["night", "夜"]];

export const WHERE: [Where, string][] = [
  ["out", "外"],
  ["cool", "室内・冷房"],
  ["warm", "室内・暖房"],
  ["none", "室内・空調なし"],
];

/** 手で入れられる気温の範囲（℃） */
export const TEMP_MIN = -15;
export const TEMP_MAX = 40;

/** 天気の分け方や、朝の気温の決め方を変えたら1つ増やす。違う番号で保存された予報は使わない */
const SLOT_RULE = 3;
const STORAGE_KEY = "fukuerabi";

// 項目の名前は、前に保存した設定を読むためにも使う。変えると、使っている人の設定が消える
export interface State {
  /** 入れ方：気温か、服装指数か */
  mode: "temp" | "index";
  /** 朝・昼・夜の服装指数・気温（℃）・湿度（%）・風速（m/s） */
  idx: Record<Slot, number>;
  t: Record<Slot, number>;
  h: Record<Slot, number>;
  v: Record<Slot, number>;
  pref: string;
  city: string;
  /** 現在地の予報を使うか */
  useHere?: boolean;
  styles: Record<Part, Style>;
  /** コーデの型。usual＝いつもの（styles で選んだ特徴のまま） */
  look: LookKey | "usual";
  /** 仕事の服と、今日は仕事の日か（ホームのボタン）、火を使う職場か */
  work: WorkKey;
  workday: boolean;
  fire: boolean;
  /** 設定に書いた手持ちの服（1行に1着） */
  owned: string;
  /** 感じ方（体感に足す℃） */
  adj: number;
  where: Record<Slot, Where>;
  /** 最後に選んだ室内の種類 */
  room: Where;
  /** 薄着に＝1、そのまま＝0、厚着に＝-1。保存しない */
  shift: number;
  edited: boolean;
  slotRule: number;
  /** 今の地点・今日の予報がまだない（服を出さない） */
  noFc: boolean;
  /** 予報を自動で取った時刻。貼った予報のときは null */
  fetchedAt: number | null;
  days?: DayForecast[] | null;
  /** 見ている日（days の何番目か） */
  dayIdx: number;
  rain?: RainInfo | null;
  /** 天気の見かた */
  wx?: string;
}

export const state: State = {
  mode: "temp",
  idx: { morning: 50, noon: 70, night: 50 },
  t: { morning: 14, noon: 25, night: 18 },
  h: { morning: 60, noon: 60, night: 60 },
  v: { morning: 2, noon: 2, night: 2 },
  pref: "兵庫県",
  city: "神戸市",
  styles: { outer: "plain", middle: "plain", tops: "plain", inner: "plain", bottoms: "plain" },
  look: "usual",
  work: "none",
  workday: true,
  fire: false,
  owned: "",
  adj: 0,
  where: { morning: "out", noon: "out", night: "out" },
  room: "warm",
  shift: 0,
  edited: false,
  slotRule: SLOT_RULE,
  noFc: true,
  fetchedAt: null,
  dayIdx: 0,
};

/** 予報の取得の状態（保存しない） */
export const fetching = {
  /** 取得の番号。新しく取り始める・貼り付けるたびに増やし、番号が古い返事は使わない */
  seq: 0,
  /** 最後の取得に失敗したか */
  failed: false,
};

export const currentDay = () => state.days?.[state.dayIdx] ?? null;

/** 保存してある設定を読む。前の版の保存も、今の形に直して使う */
export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved) return;
    const { t, idx, h, v, styles, where } = state;
    Object.assign(state, saved, {
      t: { ...t, ...saved.t },
      idx: { ...idx, ...saved.idx },
      h: { ...h, ...saved.h },
      v: { ...v, ...saved.v },
      styles: { ...styles, ...saved.styles },
      where: { ...where, ...saved.where },
    });
    // 前の版だけにあった項目
    for (const key of ["wind", "hum", "brand", "brands"]) delete (state as unknown as Record<string, unknown>)[key];

    if (saved.days && saved.slotRule !== SLOT_RULE) {
      state.days = null;
      state.rain = null;
      state.noFc = true;
    }
    state.slotRule = SLOT_RULE;
    if (!saved.room || !WHERE.some(([w]) => w !== "out" && w === state.room)) {
      state.room = Object.values(state.where).find((w) => w && w !== "out") || "warm";
    }
    // 中間着がない前の版の保存は、トップスと同じ特徴にする
    if (saved.styles && !saved.styles.middle) state.styles.middle = state.styles.tops;
    if (!Object.hasOwn(LOOKS, state.look)) state.look = "usual";
    if (!Object.hasOwn(WORKS, state.work)) state.work = "none";
    if (typeof state.owned !== "string") state.owned = "";
    state.shift = 0;
    if (saved.noFc === undefined) state.noFc = !state.edited;
    for (const [part] of PARTS) {
      if (!Object.hasOwn(STYLES, state.styles[part])) state.styles[part] = "plain";
    }
  } catch {
    // 読めない保存は使わない
  }
}

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, shift: undefined }));
  } catch {
    // 保存できない端末では、覚えておかないだけ
  }
}
