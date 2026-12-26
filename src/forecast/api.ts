/* Open-Meteo から予報を取る（無料・登録なし）。API を呼ぶのはこのファイルだけ */
import { type SavedForecast, writeCache } from "./cache";
import { parseOpenMeteo } from "./parse";

const HOURLY = [
  "temperature_2m", "relative_humidity_2m", "wind_speed_10m", "precipitation_probability",
  "precipitation", "rain", "snowfall", "weather_code", "wind_direction_10m",
];

/** 予報のURL（今日・明日の0〜23時、風速は m/s、日本時間）。ショートカットに貼るURLにも使う */
export const forecastUrl = (lat: number, lon: number) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=${HOURLY.join(",")}&wind_speed_unit=ms&timezone=Asia%2FTokyo&forecast_days=2`;

/** 予報を取れなかった理由。what＝起きたこと、next＝次にすること。
    daily・busy は回数の上限（HTTP 429）。同じ回線を使う人の合計で数えられるので、自分が少ししか使っていなくても起きる */
const ERRORS = {
  offline: { what: "通信できませんでした。", next: "通信を確かめて、取り直してください。" },
  daily: { what: "この回線では、今日取れる予報の回数が上限になりました。", next: "別の回線に変えて取り直すか、気温を手で入れてください。" },
  busy: { what: "予報サービスが混み合っています。", next: "少し時間をおいて取り直すか、気温を手で入れてください。" },
  down: { what: "予報サービスが止まっているようです。", next: "時間をおいて取り直すか、気温を手で入れてください。" },
  broken: { what: "予報をうまく読めませんでした。", next: "時間をおいて取り直すか、気温を手で入れてください。" },
};

class ForecastError extends Error {
  readonly why: keyof typeof ERRORS;
  constructor(why: keyof typeof ERRORS) {
    super(why);
    this.why = why;
  }
}

export const errorText = (e: unknown) => ERRORS[e instanceof ForecastError ? e.why : "broken"];

async function load(lat: number, lon: number): Promise<SavedForecast> {
  let res: Response;
  try {
    res = await fetch(forecastUrl(lat, lon));
  } catch {
    throw new ForecastError("offline");
  }
  if (res.status === 429) {
    const body = await res.json().catch(() => null);
    throw new ForecastError(/daily|monthly/i.test(body?.reason ?? "") ? "daily" : "busy");
  }
  if (!res.ok) throw new ForecastError("down");
  const forecast = parseOpenMeteo(await res.text());
  if (!forecast) throw new ForecastError("broken");
  const saved = { lat, lon, at: Date.now(), days: forecast.days };
  writeCache(saved);
  return saved;
}

const pending = new Map<string, Promise<SavedForecast>>();

/** 予報を取って、端末に保存する。同じ場所を取っている途中なら、その返事を一緒に使う */
export function requestForecast(lat: number, lon: number): Promise<SavedForecast> {
  const key = `${lat},${lon}`;
  let request = pending.get(key);
  if (!request) {
    request = load(lat, lon).finally(() => pending.delete(key));
    pending.set(key, request);
  }
  return request;
}
