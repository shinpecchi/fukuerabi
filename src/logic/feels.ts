/* 体感温度・気温帯・服装指数の計算。境目の数字は data/rules.ts */
import { RULES } from "../data/rules";
import { state } from "../state";
import type { Slot } from "../types";

/** 体感温度（ステッドマンの式）。気温（℃）・湿度（%）・風速（m/s）から計算 */
export function apparent(temp: number, humidity: number, wind: number) {
  const vapor = (humidity / 100) * 6.105 * Math.exp((17.27 * temp) / (237.7 + temp));
  return temp + 0.33 * vapor - 0.7 * wind - 4.0;
}

export const humidityOf = (slot: Slot) => Number(state.h[slot] ?? RULES.defaultHumidity);
export const windOf = (slot: Slot) => Number(state.v[slot] ?? RULES.defaultWind);

/** 指数の行。0〜100 の10きざみにない値は、50 とみなす */
export const indexRow = (index: number) => RULES.index.find((x) => x.index === Number(index)) ?? RULES.index[5];

/** その時間帯の気温（服装指数で入れたときは、目安の気温） */
export const tempOf = (slot: Slot) => (state.mode === "index" ? indexRow(state.idx[slot]).temp : state.t[slot]);

/** 外の体感 */
export const feltOutside = (slot: Slot, temp: number) =>
  Math.round(apparent(temp, humidityOf(slot), windOf(slot))) + Number(state.adj);

/** いる場所の体感。冷房の室内＝24℃まで下がる、暖房の室内＝22℃まで上がる、空調なしの室内＝風なしで計算 */
export function feltInPlace(slot: Slot, temp: number) {
  const where = state.where[slot] || "out";
  const { cool, warm, none } = RULES.place;
  if (where === "cool") return Math.round(Math.min(temp, cool)) + Number(state.adj);
  if (where === "warm") return Math.round(Math.max(temp, warm)) + Number(state.adj);
  if (where === "none") return Math.round(apparent(temp, humidityOf(slot), 0) + none) + Number(state.adj);
  return feltOutside(slot, temp);
}

/** 体感温度の気温帯（RULES.bands の番号） */
export function bandOf(felt: number) {
  const i = RULES.bands.findIndex((b) => felt < b.below);
  return i < 0 ? RULES.bands.length - 1 : i;
}

export const clampBand = (band: number) => Math.max(0, Math.min(RULES.bands.length - 1, band));

/** 気温から服装指数 */
export const indexOfTemp = (temp: number) =>
  (RULES.index.find((x) => temp < x.below) ?? RULES.index[RULES.index.length - 1]).index;
