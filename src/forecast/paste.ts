/* 予報を貼り付ける・ショートカットから受け取る */
import { dayName } from "../logic/date";
import { fetching, SLOTS, state } from "../state";
import type { Slot, SlotValue } from "../types";
import { $ } from "../ui/dom";
import { showMessage } from "../ui/message";
import { render } from "../ui/render";
import { buildTemps } from "../ui/settingsForm";
import { closeSettings } from "../ui/view";
import { firstDay, setSlots } from "./day";
import { parseOpenMeteo, parseText } from "./parse";
import { selectNearest, showDay } from "./show";

const slotText = (values: Record<Slot, SlotValue>) =>
  SLOTS.map(([slot, label]) => {
    const { t, h, v } = values[slot];
    return `${label}${t}℃${h != null ? `・${h}%` : ""}${v != null ? `・${v}m/s` : ""}`;
  }).join("／");

/** 貼り付け欄の予報を読む */
export function applyPaste() {
  const box = $<HTMLTextAreaElement>("paste");
  const raw = box.value;
  if (!raw.trim()) return;
  const openMeteo = parseOpenMeteo(raw);
  const pasted = openMeteo ?? parseText(raw);
  if (!pasted) {
    showMessage("朝・昼・夜の数字が見つかりませんでした。ショートカットの1時間ごとの文（12/4 7時=7°C/0.94/1.5 m/s）か、Open-Meteo の結果をそのまま貼り付けてください。");
    return;
  }
  fetching.seq++; // 取っている途中の予報があっても、あとから上書きさせない
  fetching.failed = false;
  state.fetchedAt = null;

  // お知らせは短く：どこの・いつの分を入れたかだけ。くわしい値は天気の表に出る
  let source = "";
  let placeNote = "";
  if (openMeteo) {
    source = "Open-Meteo：";
    if (openMeteo.lat != null && openMeteo.lon != null) {
      const city = selectNearest(openMeteo.lat, openMeteo.lon);
      if (city) source = `Open-Meteo・${city}：`;
      else placeNote = "一覧の地点から離れているので、場所はそのままにしています。";
    }
  }
  let result: string;
  if ("days" in pasted) {
    state.days = pasted.days;
    showDay(Math.max(0, firstDay(pasted.days)));
    result = pasted.days.map((d) => `${dayName(d.d)}（${d.d}${d.partial ? "・一部" : ""}）`).join("と") + "の分を入れました。";
  } else {
    state.days = null;
    state.dayIdx = 0;
    setSlots(pasted.slots);
    buildTemps();
    render();
    result = `入れました：${slotText(pasted.slots)}`;
  }
  showMessage(source + result + placeNote);
  box.value = ""; // 貼った生のデータは残さない
  box.blur();
  closeSettings();
}

/** ショートカットの「URLを開く」から受け取る：…/#w=（URLエンコードした1時間ごとのテキスト）。受け取ったら true。
    「#」より後ろはサーバーに送られないので、天気の値がアクセス記録に残らない。
    読んだら「#w=…」を消しておき、再読み込みで古い値が入り直さないようにする */
export function readFromUrl(): boolean {
  const m = location.hash.match(/^#w=(.*)$/s);
  if (!m) return false;
  let text: string;
  try {
    text = decodeURIComponent(m[1].replace(/\+/g, " "));
  } catch {
    return false;
  }
  history.replaceState(null, "", location.pathname + location.search);
  $<HTMLTextAreaElement>("paste").value = text;
  applyPaste();
  return true;
}
