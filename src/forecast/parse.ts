/* 予報の読み取り。受け取れる形
   ・ショートカットの文：12/4 7時=7°C/0.94/1.5 m/s/30%（1時間ごとに1行。最後の降水確率はなくてもよい）
   ・Open-Meteo の結果（JSON）をそのまま：ショートカットの「URLの内容を取得」の結果をコピーしたもの
   ・古い形：ふくえらび 朝=14/70/2 昼=25/55/3 夜=18/75/1 */
import { summarizeDays } from "../logic/daily";
import type { DayForecast, HourData, Slot, SlotValue } from "../types";

export interface OpenMeteoForecast {
  days: DayForecast[];
  lat: number | null;
  lon: number | null;
}

const numberOrNull = (x: unknown) => (typeof x === "number" ? x : null);

/** Open-Meteo の JSON（hourly に time・temperature_2m など）。読めなければ null */
export function parseOpenMeteo(text: string): OpenMeteoForecast | null {
  if (!text.trim().startsWith("{")) return null;
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const hourly = json?.hourly;
  if (!Array.isArray(hourly?.time) || !Array.isArray(hourly.temperature_2m)) return null;

  const at = (key: string, i: number) => (Array.isArray(hourly[key]) ? numberOrNull(hourly[key][i]) : null);
  // wind_speed_unit=ms を付け忘れたときは km/h なので直す
  const isKmh = /km/.test(json.hourly_units?.wind_speed_10m || "km/h");
  const hours = hourly.time.flatMap((time: string, i: number): HourData[] => {
    const t = at("temperature_2m", i);
    if (t == null) return [];
    const wind = at("wind_speed_10m", i);
    return [{
      d: `${Number(time.slice(5, 7))}/${Number(time.slice(8, 10))}`,
      hr: Number(time.slice(11, 13)),
      t,
      h: at("relative_humidity_2m", i),
      v: wind == null ? null : wind / (isKmh ? 3.6 : 1),
      p: at("precipitation_probability", i),
      mm: at("precipitation", i),
      // みぞれ＝雨と雪が両方ある時間。showers（にわか雨）は、雪の時間にも値が入るので使わない
      mix: (at("rain", i) ?? 0) > 0 && (at("snowfall", i) ?? 0) > 0,
      code: at("weather_code", i),
      dir: at("wind_direction_10m", i),
    }];
  });
  const days = summarizeDays(hours);
  return days.length ? { days, lat: numberOrNull(json.latitude), lon: numberOrNull(json.longitude) } : null;
}

/** ショートカットの文（1時間ごと）。4時間分より少なければ null */
function parseHourly(text: string): DayForecast[] | null {
  // [日付] 時刻 = 気温 / 湿度 / 風速 [/ 降水確率%]
  const re = /(?:(\d{1,2})\/(\d{1,2})\s*)?(\d{1,2})時\s*=\s*(-?\d+(?:\.\d+)?)[^\d\n\-]*?(\d+(?:\.\d+)?)[^\d\n]*?(\d+(?:\.\d+)?)(?:[^\d\n]*?(\d+(?:\.\d+)?)\s*[%％])?/g;
  let date = "";
  const hours: HourData[] = [];
  for (const [, month, day, hour, temp, humidity, wind, chance] of text.matchAll(re)) {
    if (month) date = `${Number(month)}/${Number(day)}`; // 日付がない行は、前の行と同じ日
    hours.push({
      d: date, hr: Number(hour), t: Number(temp), h: Number(humidity), v: Number(wind),
      p: chance === undefined ? null : Number(chance),
      mm: null, mix: false, code: null, dir: null,
    });
  }
  return hours.length < 4 ? null : summarizeDays(hours);
}

/** 古い形（朝=14/70/2 …）。「朝=気温/湿度/風速」で、湿度と風速はなくてもよい */
function parseSlots(text: string): Record<Slot, SlotValue> | null {
  const n = "(-?\\d+(?:\\.\\d+)?)";
  const sep = "\\s*[/,、]\\s*";
  const value = (t: string, h?: string, v?: string): SlotValue => ({
    t: Math.round(Number(t)),
    h: h === undefined ? null : Number(h),
    v: v === undefined ? null : Number(v),
  });
  const find = (label: string) => {
    const m = text.match(new RegExp(`${label}[^\\d\\n\\-朝昼夜]*?${n}(?:${sep}${n})?(?:${sep}${n})?`));
    return m && value(m[1], m[2], m[3]);
  };
  const morning = find("朝");
  const noon = find("昼");
  const night = find("夜");
  if (morning && noon && night) return { morning, noon, night };

  // 名前がなくても、数字が9つ（気温・湿度・風速が3組）か3つ（気温だけ）あれば読む
  const all: string[] = text.match(/-?\d+(?:\.\d+)?/g) ?? [];
  if (all.length >= 9) return { morning: value(all[0], all[1], all[2]), noon: value(all[3], all[4], all[5]), night: value(all[6], all[7], all[8]) };
  if (all.length >= 3) return { morning: value(all[0]), noon: value(all[1]), night: value(all[2]) };
  return null;
}

/** 貼り付けた文を読む。1時間ごとの文なら days、朝・昼・夜だけなら slots */
export function parseText(raw: string): { days: DayForecast[] } | { slots: Record<Slot, SlotValue> } | null {
  const text = raw
    .replace(/[０-９．－／]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)) // 全角の数字を半角に
    .replace(/[−ー]/g, "-");
  const days = parseHourly(text);
  if (days?.length) return { days };
  const slots = parseSlots(text);
  return slots && { slots };
}
