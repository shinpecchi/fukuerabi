/* 取った予報を端末に保存して、使い回す（予報を取りに行く回数を減らすため）。
   使える＝その地点のもので、取った時刻が今と同じ日の同じ「◯時台」で、今日と明日の分がある。
   例：9:05に取った予報は、9:59まで使い、10:00からは取り直す */
import { distanceKm } from "../data/places";
import { hourNo, jstDate } from "../logic/date";
import type { DayForecast } from "../types";

export interface SavedForecast {
  lat: number;
  lon: number;
  /** 取った時刻 */
  at: number;
  days: DayForecast[];
}

/** 朝の気温の決め方や天気の分け方を変えたら、番号を変える（前の番号は OLD_KEYS に足す） */
const CACHE_KEY = "fukuerabi-forecast-3";
const OLD_KEYS = ["fukuerabi-forecast", "fukuerabi-forecast-2"];
const MAX_PLACES = 10;
const MAX_AGE_MS = 48 * 60 * 60 * 1000;

/** 同じ場所とみなす距離（km）。現在地は少し動くので広めにする */
const SAME_PLACE_KM = 0.1;
const SAME_HERE_KM = 5;

export function removeOldCache() {
  try {
    OLD_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // 消せない端末では、そのままにする
  }
}

/** 今日の分がないものは捨てる */
function readCache(): SavedForecast[] {
  try {
    const list = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
    const today = jstDate(0);
    const isUsable = (c: SavedForecast | null) =>
      c && c.at <= Date.now() && Date.now() - c.at < MAX_AGE_MS && Array.isArray(c.days) && c.days.some((d) => d.d === today);
    return Array.isArray(list) ? list.filter(isUsable) : [];
  } catch {
    return [];
  }
}

const kmFrom = (c: SavedForecast, lat: number, lon: number) => distanceKm(c.lat - lat, c.lon - lon, lat);

/** その場所の、いちばん新しい保存 */
export function findCache(lat: number, lon: number, isHere: boolean): SavedForecast | null {
  const limit = isHere ? SAME_HERE_KM : SAME_PLACE_KM;
  return readCache().filter((c) => kmFrom(c, lat, lon) <= limit).sort((a, b) => b.at - a.at)[0] ?? null;
}

/** 取り直さずに使えるか。hours がないのは、天気を取る前の版の保存 */
export const isFresh = (c: SavedForecast) =>
  hourNo(c.at) === hourNo(Date.now()) && c.days.some((d) => d.d === jstDate(1)) && c.days.every((d) => d.hours);

/** 新しい順に MAX_PLACES 地点まで残す */
export function writeCache(c: SavedForecast) {
  const others = readCache().filter((x) => kmFrom(x, c.lat, c.lon) > SAME_PLACE_KM);
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify([c, ...others].slice(0, MAX_PLACES)));
  } catch {
    // 保存できない端末では、毎回取るだけ
  }
}
