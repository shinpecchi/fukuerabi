/* 1時間ごとの予報を、日ごとの朝・昼・夜にまとめる。

   朝＝6〜9時でいちばん低い気温（出かける時間帯の寒さに備える独自の決まり）。
   昼＝10〜15時でいちばん高い気温、夜＝18〜23時でいちばん低い気温（tenki.jp に合わせている。10/27〜29の予報で確認）。
   決め方を変えたら、state.ts の SLOT_RULE と forecast/cache.ts の CACHE_KEY の番号も変える */
import { RULES } from "../data/rules";
import type { DayForecast, HourData, HourRow, RainInfo, SkyKey, SlotForecast } from "../types";
import { isFrozen, isWet, skyOf, WET_ORDER } from "./sky";

/** 天気の種類を付けた1時間分 */
type Hour = HourData & { sky: SkyKey | null };

const round1 = (x: number) => Math.round(x * 10) / 10;
const numbers = (list: (number | null)[]) => list.filter((x) => x != null);
const maxOrNull = (list: number[]) => (list.length ? Math.max(...list) : null);

const coldest = (list: Hour[]): Hour | undefined => (list.length ? list.reduce((a, b) => (b.t < a.t ? b : a)) : undefined);
const warmest = (list: Hour[]): Hour | undefined => (list.length ? list.reduce((a, b) => (b.t > a.t ? b : a)) : undefined);

/** その時間帯の空。range＝時間帯の1時間ごとの予報 */
function skyOfRange(range: Hour[]): SkyKey | null {
  const known = range.flatMap((h) => (h.sky ? [h.sky] : []));
  if (!known.length) return null;
  // 合わせて0.5mm以上降るときと、雪や雷などがあるときは、いちばん注意がいる降り方
  const worst = Math.max(...known.map((sky) => WET_ORDER.indexOf(sky)));
  const total = numbers(range.map((h) => h.mm)).reduce((a, b) => a + b, 0);
  if (worst >= 2 || (worst >= 0 && total >= 0.45)) return WET_ORDER[worst];
  // それ以外は、いちばん長い空
  const dry = known.filter((sky) => !isWet(sky));
  const count = new Map<SkyKey, number>();
  for (const sky of dry.length ? dry : known) count.set(sky, (count.get(sky) ?? 0) + 1);
  return [...count].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

/** base＝気温に使う時刻、range＝時間帯の1時間ごとの予報。雨は1時間でいちばん多い量、確率はいちばん高い値 */
function toSlot(base: Hour, range: Hour[]): SlotForecast {
  const humidity = base.h != null && base.h > 0 && base.h <= 1 ? base.h * 100 : base.h; // 0.94 → 94%
  const mm = maxOrNull(numbers(range.map((h) => h.mm)));
  const p = maxOrNull(numbers(range.map((h) => h.p)));
  return {
    t: Math.round(base.t),
    h: humidity == null ? null : Math.round(humidity),
    v: base.v == null ? null : round1(base.v),
    hr: base.hr,
    dir: base.dir,
    mm: mm == null ? null : round1(mm),
    p: p == null ? null : Math.round(p),
    sky: skyOfRange(range),
  };
}

/** 傘と、注意する天気。outing＝出かけている7〜23時の予報 */
function rainInfo(outing: Hour[]): RainInfo | null {
  const { fold } = RULES.rain;
  const withChance = outing.flatMap((h) => (h.p == null ? [] : [{ ...h, p: h.p }]));
  const top = withChance.length ? withChance.reduce((a, b) => (b.p > a.p ? b : a)) : null;

  // みぞれや雪の札を出す日は、雨の時間だけで傘を決める（雪だけの日に、傘の札を重ねないため）
  const frozen = outing.filter((h) => isFrozen(h.sky) && (h.p == null || h.p >= fold));
  const forUmbrella = frozen.length ? withChance.filter((h) => isWet(h.sky) && !isFrozen(h.sky)) : withChance;
  const chance = maxOrNull(forUmbrella.map((h) => h.p));

  // 傘のほかに知らせる天気と、始まる時刻。早い順。みぞれと雪は先に降るほうだけにし、強い雪になるときはそれも出す
  const first = (sky: SkyKey) => outing.find((h) => h.sky === sky);
  const snowHard = frozen.find((h) => h.sky === "snowHard");
  const alerts = [first("thunder"), first("rainHeavy"), first("ice"), frozen[0] === snowHard ? undefined : frozen[0], snowHard]
    .filter((h) => h !== undefined)
    .sort((a, b) => a.hr - b.hr)
    .map((h) => ({ k: h.sky!, from: h.hr }));

  if (!top && !alerts.length) return null;
  return {
    p: top ? Math.round(top.p) : null,
    hr: top ? top.hr : null,
    up: chance == null ? null : Math.round(chance),
    mm: maxOrNull(numbers(forUmbrella.map((h) => h.mm))),
    from: forUmbrella.find((h) => h.p >= fold)?.hr ?? null,
    alerts,
  };
}

function summarizeDay(date: string, all: HourData[]): DayForecast {
  const day: Hour[] = all.filter((h) => h.d === date).map((h) => ({ ...h, sky: skyOf(h.code, h.hr, h.mm, h.mix) }));
  const between = (from: number, to: number) => day.filter((h) => h.hr >= from && h.hr <= to);
  const morning = between(6, 9);
  const noon = between(10, 15);
  const night = between(18, 23);
  return {
    d: date,
    // その時間帯の予報がないときは、近い時間や、その日全体から選ぶ
    morning: toSlot(coldest(morning) ?? day[0], morning),
    noon: toSlot(warmest(noon) ?? warmest(day)!, noon),
    night: toSlot(coldest(night) ?? coldest(between(16, 23)) ?? coldest(day)!, night),
    rain: rainInfo(between(7, 23)),
    partial: !morning.length || !noon.length || !night.length,
    hours: day.some((h) => h.code != null)
      ? day.map((h): HourRow => [h.hr, Math.round(h.t), h.h, h.v == null ? null : round1(h.v), h.p, h.mm, h.code, h.dir, h.mix ? 1 : 0])
      : null,
  };
}

/** 7時が入っている日を順に。7時がひとつもないときは最初の日だけ */
export function summarizeDays(hours: HourData[]): DayForecast[] {
  let dates = [...new Set(hours.map((h) => h.d))].filter((d) => hours.some((h) => h.d === d && h.hr === 7));
  if (!dates.length && hours.length) dates = [hours[0].d];
  return dates.map((d) => summarizeDay(d, hours));
}
