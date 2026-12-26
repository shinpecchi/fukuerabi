/* ホーム：今日の服の答え、朝・昼・夜の絵、服の一覧、天気の札 */
import { clothSvg } from "../art/clothes";
import { SWAP, WIND } from "../art/icons";
import { personSvg } from "../art/person";
import { SKY, skySvg } from "../art/weather";
import { LOOKS } from "../data/looks";
import { RULES } from "../data/rules";
import { currentDayName } from "../forecast/day";
import { dayName, jstDate } from "../logic/date";
import type { DayOutfit } from "../logic/outfit";
import { ownedClothes, pickOwned } from "../logic/owned";
import { fetching, state, WHERE } from "../state";
import type { Cloth, Part } from "../types";
import { $, escapeHtml, minus, nameHtml, setPressed } from "./dom";
import { SLOT_TIME } from "./labels";

const present = (list: (Cloth | null)[]) => list.filter((c) => c !== null);

/** 上着を着るか。下の「薄着に・厚着に」が動かないように、上着がいらない日も行は消さない */
function outerText({ layer, layerUse, layerActs, work }: DayOutfit, i: number) {
  if (work === "uniform") return "上は仕事着";
  if (work === "suit") return { on: "コート着用", out: "外だけ着る", off: "コートなし" }[layerActs[i]];
  if (!layer) return "上着なし";
  if (layerUse === "carry") return "上着を持つ";
  return { on: "上着を着る", out: "外だけ着る", off: "上着はぬぐ" }[layerActs[i]];
}

/** 朝・昼・夜の絵 */
function slotsHtml(outfit: DayOutfit) {
  const { slots, tops, bottoms, middle, middleActs, layer, layerActs } = outfit;
  return slots.map((s, i) => {
    const middleAct = middleActs?.[i] ?? "off";
    const worn = {
      bottoms,
      tops,
      middle: middleAct === "off" ? null : middle,
      layer: layerActs[i] === "on" ? layer : null,
      work: outfit.work === "suit" ? (outfit.jacketOn[i] ? "jacket" as const : "suit" as const) : outfit.work === "uniform" ? "uniform" as const : null,
    };
    const room = s.where === "out" ? "屋外" : "室内";
    const whereName = s.where === "out" ? "屋外" : WHERE.find(([w]) => w === s.where)?.[1];
    const names = present([worn.layer, worn.middle, tops, bottoms]).map((c) => c.name).concat(worn.work === "jacket" ? ["スーツのジャケット"] : []).join("、");
    return `<div class="part">
      <div class="when"><h2>${s.label} ${state.mode === "index" ? "約" : ""}${minus(s.temp)}℃</h2><span>${SLOT_TIME[s.slot]}</span><span>体感${minus(s.outside)}℃</span></div>
      ${personSvg(worn, middleAct === "open", `${s.label}、${room}の服：${names}`)}
      <button type="button" data-place="${s.slot}" aria-label="${s.label}にいる場所：${whereName}。押すと変わります">${room}${SWAP}</button>
      <div class="act ${layerActs[i]}">${outerText(outfit, i)}</div>
    </div>`;
  }).join("");
}

const clothHtml = (c: Cloth) => `<span class="cloth">${clothSvg(c.pic)}<span class="kp">${nameHtml(c.name)}</span></span>`;

/** 服の一覧。時間で変わる服（上着・中間着）と、ずっと着る服に分ける */
function wearingHtml({ slots, tops, inner, bottoms, middle, middleActs, layer, layerUse, advice, work }: DayOutfit) {
  const blocks: string[] = [];
  const paragraph = (text: string) => (text ? `<p>${text}</p>` : "");

  if (layer) {
    const note = layerUse === "carry" ? "室内の冷房が寒いときに着る。" : "";
    blocks.push(`<div class="wearing"><div class="one"><h3>${work === "suit" ? "コート" : "上着"}</h3>${clothHtml(layer)}</div>${paragraph(note)}</div>`);
  }

  // スーツ・作業服・制服：決まっている服は言葉だけにし、選ぶ服を絵で出す
  if (work === "suit" || work === "uniform") {
    const off = middle && middleActs ? slots.filter((_, i) => middleActs[i] === "off").map((s) => s.label).join("・") : "";
    const given = work === "suit" ? `スーツと${tops.name}は、いつものものを。` : `上下は、職場で決められたものを。${slots.some((s) => s.outside < RULES.middle.outer) ? "行き帰りの上着は、「休み」で見られます。" : ""}`;
    blocks.push(`<div class="wearing"><h3>中に着る服</h3><ul>${present([middle, inner]).map((c) => `<li>${clothHtml(c)}</li>`).join("")}</ul>${paragraph(off && `${off}は、<b>${middle!.name}をぬぐ</b>。`)}${paragraph(given)}${paragraph(advice)}</div>`);
    return blocks.join("");
  }

  const middleAllDay = middleActs?.every((act) => act === "on") ?? false;
  if (middle && middleActs && !middleAllDay) {
    const same = middleActs.every((act) => act === middleActs[0]);
    const actText = { on: "着る", open: "前を開ける", off: "ぬぐ" };
    let text = slots.map((s, i) => `${s.label}は${actText[middleActs[i]]}`).join("、") + "。";
    if (same) text = middleActs[0] === "open" ? "前を開けて着る。" : "";
    blocks.push(`<div class="wearing"><div class="one"><h3>中間着</h3>${clothHtml(middle)}</div><p>${text}</p></div>`);
  }

  const always = present([middleAllDay ? middle : null, tops, inner, bottoms]);
  let whenHot = "";
  if (middle && middleAllDay) {
    const opens = middle.pic === "zip" || middle.pic === "cardigan";
    whenHot = `暑くなったら、<b>${opens ? "前を開ける" : "中を1枚ぬぐ"}</b>。`;
  }
  blocks.push(`<div class="wearing"><h3>ずっと着る服</h3><ul>${always.map((c) => `<li>${clothHtml(c)}</li>`).join("")}</ul>${paragraph(whenHot)}${paragraph(advice)}</div>`);
  return blocks.join("");
}

/** 手持ちの服から、すすめる服に近いものを出す。1着も登録していない人には、何も出さない */
function ownedHtml(outfit: DayOutfit) {
  const owned = ownedClothes().filter((o) => o.kind && o.kind !== "skip");
  if (!owned.length) return "";
  const names: Record<Part, string> = { outer: outfit.work === "suit" ? "コート" : "上着", middle: "中間着", tops: "トップス", inner: "インナー", bottoms: "ボトムス" };
  // インナーを1着も登録していない人には、毎日「ありません」と出さない
  const rows = pickOwned(outfit, owned).filter((r) => r.part !== "inner" || owned.some((o) => o.kind === "inner"));
  const found = rows.filter((r) => r.picks.length);
  const missing = rows.filter((r) => !r.picks.length).map((r) => names[r.part]).join("・");
  const list = found.map(({ part, picks: [first, ...rest] }) => {
    const notes = [first.stored ? "しまってある" : "", rest.length ? `ほか${rest.length}着` : ""].filter(Boolean).join("・");
    return `<div><dt>${names[part]}</dt><dd>${escapeHtml(first.name)}${notes && `<small>${notes}</small>`}</dd></div>`;
  }).join("");
  return `<div class="wearing"><h3>手持ちの服なら</h3>${list && `<dl class="owned">${list}</dl>`}${missing && `<p>${missing}は、今日に合う服が見つかりません。</p>`}</div>`;
}

/** 札は天気だけで決める（場所や「薄着に・厚着に」で増えたり減ったりすると、下のボタンが動くため） */
function tagsHtml({ umbrella, windy }: DayOutfit) {
  const tag = (svg: string, text: string) => `<span class="tag">${svg}${text}</span>`;
  const since = (hour: number | null) => {
    if (hour == null) return ` ${state.rain?.up}%`;
    return hour <= 7 ? " 朝から" : ` ${hour}時から`;
  };
  const tags = (state.rain?.alerts ?? []).map((a) => tag(skySvg(a.k, 24), SKY[a.k].name + since(a.from)));
  if (umbrella) tags.push(tag(skySvg(umbrella === "傘" ? "rain" : "drizzle", 24), umbrella + since(state.rain?.from ?? null)));
  if (windy) tags.push(tag(WIND, "風が強い"));
  return tags.join("");
}

const dayTabsHtml = () =>
  (state.days ?? [])
    .map((day, i) => `<button type="button" data-day="${i}" aria-pressed="${i === state.dayIdx}">${escapeHtml(dayName(day.d))}</button>`)
    .join("");

/** コーデの型を選ぶボタン（起動したときに1回だけ作る） */
export function buildLooks() {
  $("looks").innerHTML = Object.entries({ usual: "いつもの", ...LOOKS })
    .map(([key, name]) => `<button type="button" class="button chip" data-look="${key}">${name}</button>`)
    .join("");
}

export function renderHome(outfit: DayOutfit) {
  $("slots").innerHTML = slotsHtml(outfit);
  $("wearing").innerHTML = wearingHtml(outfit) + ownedHtml(outfit);
  $("tags").innerHTML = tagsHtml(outfit);
  $("work-day").hidden = state.work === "none";
  setPressed("button[data-workday]", (b) => (b.dataset.workday === "1") === state.workday);
  $("looks").hidden = !outfit.hasLooks;
  setPressed("button[data-look]", (b) => b.dataset.look === state.look);
  $("home-city").textContent = state.city;
  $("day-tabs").innerHTML = dayTabsHtml();

  // 予報がないときは、前の地点や例の気温で決めた服を見せない
  const empty = state.noFc;
  let headline = outfit.headline;
  if (empty) headline = fetching.failed ? ["予報がないので、", "服を決められません。"] : ["予報を待っています…"];
  $("today-main").innerHTML = headline.map((line) => `<span class="kp">${nameHtml(line)}</span>`).join("");

  const isOld = state.days?.length && !state.days.some((d) => d.d === jstDate(0) || d.d === jstDate(1));
  $("feel").innerHTML = empty
    ? ""
    : `${escapeHtml(currentDayName())}は<b>${outfit.day.label}</b>（体感の平均${minus(outfit.average)}℃）${isOld ? "※古い予報です" : ""}`;

  for (const id of ["feel", "outfit", "tags", "wx-card", "shift-box"]) $(id).hidden = empty;

  // 背景色（styles/tokens.css）
  if (empty) document.documentElement.removeAttribute("data-temp");
  else document.documentElement.setAttribute("data-temp", outfit.day.key);
}
