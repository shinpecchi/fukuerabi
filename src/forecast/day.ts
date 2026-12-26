/* 予報の「見ている日」を選んで、朝・昼・夜の値を入れる */
import { dayName, jstDate, jstHour } from "../logic/date";
import { currentDay, SLOTS, state, TEMP_MAX, TEMP_MIN } from "../state";
import type { DayForecast, RainInfo, Slot, SlotValue } from "../types";

const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

export function currentDayName() {
  const day = currentDay();
  return day ? dayName(day.d) : "きょう";
}

/** 予報を消して、服を出さない状態にする */
export function clearForecast() {
  state.days = null;
  state.dayIdx = 0;
  state.rain = null;
  state.fetchedAt = null;
  state.noFc = true;
}

/** 朝・昼・夜の値を入れる。降水確率がない形のときは傘の判定をしない */
export function setSlots(values: Record<Slot, SlotValue> & { rain?: RainInfo | null }) {
  for (const [slot] of SLOTS) {
    const { t, h, v } = values[slot];
    state.t[slot] = clamp(t, TEMP_MIN, TEMP_MAX);
    if (h != null) state.h[slot] = clamp(Math.round(h > 0 && h <= 1 ? h * 100 : h), 0, 100); // 0.94 → 94%
    if (v != null) state.v[slot] = clamp(v, 0, 30);
  }
  state.rain = values.rain ?? null;
  state.mode = "temp";
  markEdited();
}

/** 気温などを入れたときの共通の後始末 */
export function markEdited() {
  state.edited = true;
  state.noFc = false;
  state.shift = 0;
}

/** days の i 番目の日にする。なければ何もせず false */
export function selectDay(i: number): boolean {
  const day = state.days?.[i];
  if (!day) return false;
  state.dayIdx = i;
  setSlots(day);
  return true;
}

/** 最初に見せる日（何番目か）。夜19時からは明日の服を考えることが多いので、明日を先に出す。今日も明日もなければ -1 */
export function firstDay(days: DayForecast[]) {
  const find = (offset: number) => days.findIndex((d) => d.d === jstDate(offset));
  const [a, b] = jstHour() >= 19 ? [find(1), find(0)] : [find(0), find(1)];
  return a >= 0 ? a : b;
}
