/* 天気の表。朝・昼・夜と、時間ごと（今日は今の時刻から次の日の朝6時まで、ほかの日は6時から）。
   手で入れた気温や、ショートカットの文には天気がないので、ある行だけ出す */
import { CHEVRON, pinSvg, windArrowSvg } from "../art/icons";
import { SKY, skySvg } from "../art/weather";
import { currentDayName } from "../forecast/day";
import { jstDate, jstHour } from "../logic/date";
import { apparent, windOf } from "../logic/feels";
import type { SlotInfo } from "../logic/outfit";
import { DIRECTIONS, directionNo, isWet, skyOf, wetLevel } from "../logic/sky";
import { currentDay, SLOTS, state } from "../state";
import type { HourRow, SkyKey } from "../types";
import { $, escapeHtml, minus, setPressed } from "./dom";
import { SLOT_TIME } from "./labels";

/** 表の1列（朝・昼・夜のどれか、または1時間） */
interface Column {
  name: string;
  /** 見出しに添える時間 */
  time?: string;
  /** 朝・昼・夜の気温に使った時刻の目印（朝・昼・夜のどれか） */
  mark?: string;
  sky: SkyKey | null;
  temp: number;
  felt: number | null;
  wind: number | null;
  chance: number | null;
  mm: number | null;
  dir: number | null;
}

/** 「時間ごと」の見出しの列の幅と、1時間の列のいちばんせまい幅（px） */
const HOUR_NAME = 76;
const HOUR_MIN = 58;

function hourColumns(): Column[] | null {
  const day = currentDay();
  if (!day?.hours) return null;
  const today = day.d === jstDate(0);
  const now = jstHour();

  const toColumn = ([hr, temp, humidity, wind, chance, mm, code, dir, mix]: HourRow, name: string): Column => ({
    name, temp, wind, chance, mm, dir,
    sky: skyOf(code, hr, mm, mix === 1),
    felt: humidity == null || wind == null ? null : Math.round(apparent(temp, humidity, wind)) + Number(state.adj),
  });
  // 手で気温を変えたときと、過ぎた時刻には目印を付けない
  const markOf = (hr: number) =>
    SLOTS.find(([slot]) => day[slot].hr === hr && state.mode === "temp" && day[slot].t === state.t[slot])?.[1];

  const columns = day.hours
    .filter(([hr]) => hr >= (today ? now : 6))
    .map((row) => ({ ...toColumn(row, today && row[0] === now ? "今" : `${row[0]}時`), mark: markOf(row[0]) }));
  const next = today ? state.days?.[state.dayIdx + 1] : null;
  if (next?.hours && next.d === jstDate(1)) {
    columns.push(...next.hours.filter(([hr]) => hr <= 6).map((row) => ({ ...toColumn(row, `翌${row[0]}時`), mark: undefined })));
  }
  return columns.length ? columns : null;
}

function slotColumns(slots: SlotInfo[]): Column[] {
  const day = currentDay();
  return slots.map((s) => {
    const x = day?.[s.slot];
    return {
      name: s.label,
      time: SLOT_TIME[s.slot],
      sky: x?.sky ?? null,
      temp: s.temp,
      felt: s.outside,
      wind: x ? x.v : windOf(s.slot),
      chance: x?.p ?? null,
      mm: x?.mm ?? null,
      dir: x?.dir ?? null,
    };
  });
}

const withUnit = (x: number | null, unit: string) => (x == null ? "－" : x + unit);

function headCell(c: Column, hasMark: boolean) {
  const pin = hasMark ? `<div class="pin">${c.mark ? pinSvg(c.mark) : ""}</div>` : "";
  const time = c.time ? `<small>${c.time}</small>` : "";
  const skyName = c.sky && (isWet(c.sky) ? `<strong>${SKY[c.sky].name}</strong>` : SKY[c.sky].name);
  const sky = c.sky ? skySvg(c.sky) + skyName : "";
  return `<th scope="col"${c.mark ? ' class="mark"' : ""}>${pin}<b>${c.name}</b>${time}${sky}</th>`;
}

function tableHtml(columns: Column[], hourly: boolean, hasMark: boolean) {
  const has = (key: keyof Column) => columns.some((c) => c[key] != null);
  const row = (title: string, sub: string, cell: (c: Column) => string) =>
    `<tr><th scope="row"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</th>${columns
      .map((c) => `<td${c.mark ? ' class="mark"' : ""}>${cell(c)}</td>`)
      .join("")}</tr>`;

  const about = state.mode === "index" ? "約" : "";
  const rows = [
    row("気温", "体感", (c) => `<b class="deg">${about}${minus(c.temp)}℃</b><small>${c.felt == null ? "－" : minus(c.felt) + "℃"}</small>`),
  ];
  if (has("mm")) {
    rows.push(row("降水量", "確率", ({ mm, chance }) => {
      const amount = withUnit(mm != null && mm >= 10 ? Math.round(mm) : mm, "mm");
      return `<div class="wet l${wetLevel(mm)}"><b>${amount}</b><small>${withUnit(chance, "%")}</small></div>`;
    }));
  } else if (has("chance")) {
    rows.push(row("降水確率", "", (c) => `<b>${withUnit(c.chance, "%")}</b>`));
  }
  if (has("dir")) {
    rows.push(row("風の方角", "速さ", ({ dir, wind }) => {
      const direction = dir == null ? "<b>－</b>" : `<b class="dir">${windArrowSvg(dir)}${DIRECTIONS[directionNo(dir)]}</b>`;
      return `${direction}<small>${withUnit(wind, "m/s")}</small>`;
    }));
  } else if (has("wind")) {
    rows.push(row("風の速さ", "", (c) => `<b>${withUnit(c.wind, "m/s")}</b>`));
  }

  // 左上の空いた所に、表の見かたを書く
  const tip = hourly ? `横に動く${CHEVRON}` : "";
  return `<caption class="vh">${escapeHtml(currentDayName())}の天気（${hourly ? "時間ごと" : "朝・昼・夜"}）</caption>
    <colgroup><col class="name">${columns.map(() => '<col class="slot">').join("")}</colgroup>
    <thead><tr${has("sky") ? "" : ' style="height:auto"'}><td class="tip">${tip}</td>${columns.map((c) => headCell(c, hasMark)).join("")}</tr></thead>
    <tbody>${rows.join("")}</tbody>`;
}

export function renderWeather(slots: SlotInfo[]) {
  const hours = hourColumns();
  const hourly = state.wx === "hour" && hours !== null;
  const columns = hourly ? hours : slotColumns(slots);
  const hasMark = columns.some((c) => c.mark);

  $("wx").className = hourly ? "wx-t hour" : "wx-t";
  $("wx").innerHTML = tableHtml(columns, hourly, hasMark);

  const box = $("wx-box");
  if (hourly) {
    box.tabIndex = 0;
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "時間ごとの天気。横に動かせます");
  } else {
    for (const name of ["tabindex", "role", "aria-label"]) box.removeAttribute(name);
    box.scrollLeft = 0;
  }

  let note = "";
  if (!hourly) note = "気温は、朝と夜が最低、昼が最高。" + (columns.some((c) => c.mm != null) ? "降水量は、1時間でいちばん多いときの量。" : "");
  else if (hasMark) note = "印は、朝・昼・夜の服を決めるのに使う気温です。";
  $("wx-note").textContent = note;
  $("wx-note").hidden = !note;

  $("wx-view").hidden = !hours;
  $("wx-src").hidden = !currentDay()?.hours;
  setPressed("button[data-wx]", (b) => (b.dataset.wx === "hour") === hourly);
}

/** 「時間ごと」の列は、見えている幅をちょうど割り切る幅にする（右はしの列が途中で切れて、矢印が隠れないように） */
export function fitHours() {
  if ($("home").hidden) return;
  const wide = $("wx-box").clientWidth - HOUR_NAME;
  if (wide <= 0) return;
  const count = Math.max(1, Math.floor(wide / HOUR_MIN));
  $("home").style.setProperty("--hour", `${Math.floor((wide / count) * 100) / 100}px`);
}
