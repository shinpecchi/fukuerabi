/* 設定画面の入力欄を作る（最初に1回と、中身が変わるとき） */
import { findCloth, PARTS, STYLES } from "../data/clothes";
import { PLACES } from "../data/places";
import { RULES } from "../data/rules";
import { seasonOf } from "../data/seasons";
import { type WorkKey, WORKS } from "../data/work";
import { forecastUrl } from "../forecast/api";
import { markEdited } from "../forecast/day";
import { humidityOf, windOf } from "../logic/feels";
import { SLOTS, state, TEMP_MAX, TEMP_MIN, WHERE } from "../state";
import type { Part, Slot, Style, Where } from "../types";
import { $, closest, escapeHtml, optionsHtml, setPressed } from "./dom";
import { SLOT_HINT } from "./labels";
import { render } from "./render";

const namesToOptions = (names: string[]) => names.map((n) => `<option>${n}</option>`).join("");

/* 天気の場所 */

export function buildPlaces() {
  $("pref").innerHTML = namesToOptions(Object.keys(PLACES));
  // 最初に開いたとき・前の地点が一覧にないときは神戸市
  if (PLACES[state.pref]) selectPlace(state.pref, state.city);
  else selectPlace("兵庫県", "神戸市");
}

/** 地点を選び、市区町村の一覧・リンク・予報URLも合わせる。city が一覧になければ先頭の市区町村にする */
export function selectPlace(pref: string, city: string) {
  const list = PLACES[pref];
  const [name, tenkiPath, coord] = list.find(([n]) => n === city) ?? list[0];
  state.pref = pref;
  state.city = name;
  $<HTMLSelectElement>("pref").value = pref;
  $("city").innerHTML = namesToOptions(list.map(([n]) => n));
  $<HTMLSelectElement>("city").value = name;

  const forecastLink = $<HTMLAnchorElement>("lnk-fc");
  const dressLink = $<HTMLAnchorElement>("lnk-dress");
  forecastLink.href = `https://tenki.jp/forecast/${tenkiPath}/`;
  dressLink.href = `https://tenki.jp/indexes/dress/${tenkiPath}/`;
  forecastLink.hidden = dressLink.hidden = !tenkiPath; // tenki.jpの場所がわからない地点はリンクを出さない

  $("om-url").textContent = coord ? forecastUrl(coord[0], coord[1]) : "この地点は緯度・経度がありません";
  $<HTMLButtonElement>("om-copy").disabled = !coord;
}

/* 自分に合わせる */

export function buildFeel() {
  $("adj").innerHTML = optionsHtml(RULES.feel.map(({ value, label }) => {
    const effect = value ? `（${Math.abs(value)}℃${value < 0 ? "寒く" : "暑く"}見る）` : "";
    return [String(value), label + effect];
  }));
  $<HTMLSelectElement>("adj").value = String(state.adj);
  $("adj").addEventListener("change", () => {
    state.adj = Number($<HTMLSelectElement>("adj").value);
    render();
  });
}

/** 選択欄を並べて、選ばれたら onChange を呼ぶ。items＝[id, data-key の値, 見出し] */
function buildSelects(boxId: string, items: [string, string, string][], options: [string, string][], onChange: (key: string, value: string) => void) {
  $(boxId).innerHTML = items
    .map(([id, key, label]) => `<div class="field"><label class="label" for="${id}">${label}</label><select id="${id}" data-key="${key}">${optionsHtml(options)}</select></div>`)
    .join("");
  $(boxId).addEventListener("change", (e) => {
    const select = closest<HTMLSelectElement>(e, "select[data-key]");
    if (!select) return;
    onChange(select.dataset.key!, select.value);
    render();
  });
}

/** 朝・昼・夜をすごす場所：3つの選択欄を横に並べる（ボタン12個より短く収まる） */
export function buildWhere() {
  buildSelects("places", SLOTS.map(([slot, label]) => [`w-${slot}`, slot, label]), WHERE, (slot, value) => {
    state.where[slot as Slot] = value as Where;
    if (value !== "out") state.room = value as Where;
  });
}

/** 服の特徴：まとめて選ぶ4つのボタンと、種類ごとの選択欄。選んだらホームに出るように、コーデの型は「いつもの」に戻す */
export function buildStyles() {
  const styles = Object.entries(STYLES) as [Style, string][];
  // 例として、真冬のインナー・20〜23℃のトップス・12〜16℃の羽織りを見せる
  const examples: [Part, number][] = [["inner", 1], ["tops", 5], ["outer", 3]];
  $("styles").innerHTML = styles.map(([style, name]) => {
    const names = examples.map(([part, band]) => findCloth(part, style, band)?.name).join("、");
    return `<button type="button" class="button chip style" id="all-${style}" data-style="${style}"><b>${name}</b><small>${names}</small></button>`;
  }).join("");
  $("styles").addEventListener("click", (e) => {
    const button = closest(e, "button[data-style]");
    if (!button) return;
    for (const [part] of PARTS) state.styles[part] = button.dataset.style as Style;
    state.look = "usual";
    render();
  });
  buildSelects("parts", PARTS.map(([part, label]) => [`st-${part}`, part, label]), styles, (part, value) => {
    state.styles[part as Part] = value as Style;
    state.look = "usual";
  });
}

/* 仕事の服 */

/** 選んだらすぐホームに出るように、「仕事」の日にする */
export function buildWorks() {
  $("works").innerHTML = Object.entries(WORKS)
    .map(([key, { name, hint }]) => `<button type="button" class="button chip style" id="work-${key}" data-work="${key}"><b>${name}</b><small>${hint}</small></button>`)
    .join("");
  $("works").addEventListener("click", (e) => {
    const button = closest(e, "button[data-work]");
    if (!button) return;
    state.work = button.dataset.work as WorkKey;
    state.workday = true;
    render();
  });
  const fire = $<HTMLInputElement>("fire");
  fire.addEventListener("change", () => {
    state.fire = fire.checked;
    render();
  });
}

/* 手持ちの服 */

export function buildOwned() {
  const box = $<HTMLTextAreaElement>("owned");
  box.value = state.owned;
  box.addEventListener("input", () => {
    state.owned = box.value;
    render();
  });
}

/* 今の着こなし */

/** 今の季節に調べた内容（data/seasons/）。まだ調べていない季節は、項目ごと出さない */
export function buildTrend() {
  const season = seasonOf(new Date().getMonth() + 1);
  $("d-trend").hidden = !season;
  if (!season) return;
  const link = ({ title, url }: { title: string; url: string }) => `<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(title)}</a></li>`;
  $("trend").innerHTML = `<dl class="trend">${season.points.map((p) => `<dt>${escapeHtml(p.title)}</dt><dd>${escapeHtml(p.text)}</dd>`).join("")}</dl>
    <p class="note">${season.season}の着こなし。${season.checked.replaceAll("-", "/")}に、次のページを読んでまとめました。</p>
    <ul class="sources">${season.sources.map(link).join("")}</ul>`;
}

/* 気温・服装指数を手で入れる */

export function buildTemps() {
  const isIndex = state.mode === "index";
  const { min, max, step, unit } = isIndex
    ? { min: 0, max: 100, step: 10, unit: "" }
    : { min: TEMP_MIN, max: TEMP_MAX, step: 1, unit: "℃" };
  const values = isIndex ? state.idx : state.t;

  setPressed("button[data-mode]", (b) => b.dataset.mode === state.mode);
  $("mode-note").textContent = isIndex
    ? "服装指数（0〜100）を入れると、目安の気温に置きかえて判定します。指数50は12〜20℃と幅が広いので、細かく出すなら気温で入れてください。"
    : "朝は6〜9時の最低、昼は10〜15時の最高、夜は18〜24時の最低の気温です。";
  $("temps").innerHTML = SLOTS.map(([slot, label]) => {
    const range = `min="${min}" max="${max}" step="${step}" value="${values[slot]}"`;
    return `<div class="temp">
      <label class="label" for="n-${slot}">${label}${isIndex ? "の指数" : ""}<span class="slot-hint">${SLOT_HINT[slot]}</span></label>
      <div class="num"><input type="number" id="n-${slot}" ${range}><span class="unit">${unit}</span></div>
      <input type="range" id="r-${slot}" ${range} aria-label="${label}の${isIndex ? "服装指数" : "気温"}">
      <div class="hv">
        <label for="h-${slot}">湿度（%）<input type="number" id="h-${slot}" min="0" max="100" step="5" value="${humidityOf(slot)}"></label>
        <label for="v-${slot}">風速（m/s）<input type="number" id="v-${slot}" min="0" max="30" step="0.5" value="${windOf(slot)}"></label>
      </div>
      <div class="cap" id="c-${slot}"></div>
    </div>`;
  }).join("");

  for (const [slot] of SLOTS) {
    const number = $<HTMLInputElement>(`n-${slot}`);
    const slider = $<HTMLInputElement>(`r-${slot}`);
    const set = (text: string) => {
      const x = Number(text);
      if (Number.isNaN(x)) return;
      values[slot] = Math.max(min, Math.min(max, Math.round(x / step) * step));
      slider.value = String(values[slot]);
      markEdited();
      render();
    };
    number.addEventListener("change", () => {
      set(number.value);
      number.value = String(values[slot]);
    });
    number.addEventListener("input", () => {
      if (number.value !== "" && !isIndex) set(number.value);
    });
    slider.addEventListener("input", () => {
      set(slider.value);
      number.value = slider.value;
    });
    onNumberChange($(`h-${slot}`), 0, 100, () => humidityOf(slot), (x) => (state.h[slot] = x));
    onNumberChange($(`v-${slot}`), 0, 30, () => windOf(slot), (x) => (state.v[slot] = x));
  }
}

/** 湿度・風速の欄。空や数字でないときは、前の値に戻す */
function onNumberChange(input: HTMLElement, min: number, max: number, current: () => number, set: (x: number) => void) {
  const field = input as HTMLInputElement;
  field.addEventListener("change", () => {
    const typed = field.value === "" || Number.isNaN(Number(field.value)) ? current() : Number(field.value);
    const x = Math.max(min, Math.min(max, typed));
    set(x);
    field.value = String(x);
    markEdited();
    render();
  });
}
