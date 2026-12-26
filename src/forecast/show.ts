/* 予報の日を選んで、画面に出す */
import { state } from "../state";
import { render } from "../ui/render";
import { buildTemps, selectPlace } from "../ui/settingsForm";
import { nearestPlace } from "../data/places";
import { clearForecast, firstDay, selectDay } from "./day";

/** 一覧の地点がこれより遠いときは、場所を変えない（km） */
const NEAR_KM = 25;

/** 今日・明日の切りかえ。i＝state.days の何番目か */
export function showDay(i: number) {
  if (!selectDay(i)) return;
  buildTemps();
  render();
}

/** 保存してある予報を、今日の日付に合わせ直す（開いたとき・日付が変わったとき） */
export function syncDay() {
  if (!state.days?.length) return;
  const i = firstDay(state.days);
  if (i >= 0) {
    showDay(i);
  } else {
    clearForecast();
    render();
  }
}

/** 緯度・経度に近い地点を選ぶ。選べたらその名前、近くになければ null */
export function selectNearest(lat: number, lon: number): string | null {
  const near = nearestPlace(lat, lon);
  if (!near || near.km > NEAR_KM) return null;
  selectPlace(near.pref, near.city);
  return near.city;
}
