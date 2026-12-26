/* 天気の種類の決め方。Open-Meteo の weather_code（WMOの天気番号）と、1時間の雨の量から決める */
import { RULES } from "../data/rules";
import type { SkyKey } from "../types";

/** 雨や雪を、注意がいる順に並べたもの（右ほど注意）。朝・昼・夜の絵は、その中でいちばん右のものにする */
export const WET_ORDER: SkyKey[] = ["drizzle", "rain", "snow", "sleet", "rainHard", "snowHard", "ice", "rainHeavy", "thunder"];

export const isWet = (sky: SkyKey | null) => sky != null && WET_ORDER.includes(sky);
export const isFrozen = (sky: SkyKey | null) => sky === "sleet" || sky === "snow" || sky === "snowHard";

/** 1時間の雨の量（mm）の強さ。0＝なし、1＝小雨、2＝雨、3＝強い雨、4＝激しい雨 */
export const wetLevel = (mm: number | null) =>
  mm != null && mm > 0 ? 1 + RULES.rain.levels.filter((limit) => mm >= limit).length : 0;

/** code＝天気番号、hour＝時刻、mm＝1時間の量、mix＝雨と雪が両方降るか */
export function skyOf(code: number | null, hour: number, mm: number | null, mix: boolean): SkyKey | null {
  if (code == null) return null;
  if (code >= 95) return "thunder";
  if ([56, 57, 66, 67].includes(code)) return "ice";
  if (code >= 51 && mix) return "sleet";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return code === 75 || code === 86 ? "snowHard" : "snow";
  if (code >= 51 && mm == null) {
    // 量がわからないときは番号だけで決める
    if (code <= 55) return "drizzle";
    return code === 65 || code === 82 ? "rainHard" : "rain";
  }
  if (code >= 51 || (mm != null && mm >= RULES.rain.levels[0])) {
    return (["drizzle", "rain", "rainHard", "rainHeavy"] as const)[Math.max(1, wetLevel(mm)) - 1];
  }
  const night = hour >= 18 || hour < 5;
  if (code >= 45) return "fog";
  if (code === 3) return "cloud";
  if (code === 2) return night ? "partNight" : "part";
  return night ? "moon" : "sun";
}

/** 風の方角。データは「吹いてくる方角」 */
export const DIRECTIONS = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"];
export const directionNo = (deg: number) => Math.round(deg / 45) % 8;
