/* 設定画面のうち、状態が変わるたびに描き直すところ（選ばれている印・入力欄の下の名前・基準表） */
import { PARTS } from "../data/clothes";
import { RULES } from "../data/rules";
import { indexRow } from "../logic/feels";
import type { DayOutfit, SlotInfo } from "../logic/outfit";
import { clothNameInTable } from "../logic/wardrobe";
import { SLOTS, state } from "../state";
import { $, setPressed } from "./dom";

/** 気温帯の目印の色（styles/tokens.css の --t1〜--t8） */
const toneOf = (band: number) => `var(--t${band + 1})`;

/** 入力欄の下に出す、服の目安 */
function renderCaption(s: SlotInfo) {
  const caption = $(`c-${s.slot}`);
  const { fine } = RULES.bands[s.band];
  caption.style.setProperty("--c", toneOf(s.band));
  caption.innerHTML = state.mode === "index"
    ? `<b>${indexRow(state.idx[s.slot]).label}</b><span>${fine}・約${s.temp}℃</span>`
    : `<b>${fine}</b><span>服装指数 ${s.index}・体感 ${s.felt}℃</span>`;
}

/** 基準表（一日中その気温だったときの服）。今日の気温帯の行を目立たせる */
function baseTableHtml(slots: SlotInfo[]) {
  const today = new Set(slots.map((s) => s.band));
  const heads = ["気温", "細かい目安", "ざっくり目安", "指数（推定）", ...PARTS.map(([, name]) => name)];
  const rows = RULES.bands.map((band, i) => {
    const clothes = PARTS.map(([part]) => `<td>${clothNameInTable(state.styles, part, i)}</td>`).join("");
    return `<tr class="${today.has(i) ? "on" : ""}"><td class="deg"><span class="sw" style="background:${toneOf(i)}"></span>${band.label}</td><td>${band.fine}</td><td>${band.rough}</td><td>${band.idx}</td>${clothes}</tr>`;
  });
  return `<thead><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody>`;
}

export function renderSettings(outfit: DayOutfit) {
  setPressed("button[data-shift]", (b) => Number(b.dataset.shift) === state.shift);
  setPressed("button[data-style]", (b) => PARTS.every(([part]) => state.styles[part] === b.dataset.style));
  setPressed("button[data-work]", (b) => b.dataset.work === state.work);
  $("fire-box").hidden = state.work !== "uniform";
  $<HTMLInputElement>("fire").checked = state.fire;
  for (const [part] of PARTS) $<HTMLSelectElement>(`st-${part}`).value = state.styles[part];
  for (const [slot] of SLOTS) $<HTMLSelectElement>(`w-${slot}`).value = state.where[slot] || "out";

  outfit.slots.forEach(renderCaption);
  $("table").innerHTML = baseTableHtml(outfit.slots);
  $("input-result").textContent = state.noFc ? "気温を入れると、服が決まります。" : outfit.headline.join("");
  $<HTMLButtonElement>("see-home").disabled = state.noFc;
}
