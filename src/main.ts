/* 起動と、ボタンを押したときの動き */
import { removeOldCache } from "./forecast/cache";
import { clearForecast } from "./forecast/day";
import { autoFetch, fetchHere, fetchSelected, watchReturn } from "./forecast/fetch";
import { applyPaste, readFromUrl } from "./forecast/paste";
import { showDay, syncDay } from "./forecast/show";
import { fetching, load, type State, state } from "./state";
import type { Slot } from "./types";
import { $, closest, onClick } from "./ui/dom";
import { buildLooks } from "./ui/home";
import { render } from "./ui/render";
import { buildFeel, buildOwned, buildPlaces, buildStyles, buildTemps, buildTrend, buildWhere, buildWorks, selectPlace } from "./ui/settingsForm";
import { setupTheme } from "./ui/theme";
import { restoreView, setupView } from "./ui/view";
import { fitHours } from "./ui/weatherTable";

/* ホーム */

// 今日・明日の切りかえ。ボタンは描き直されるので、押したボタンに選択を戻す
$("day-tabs").addEventListener("click", (e) => {
  const day = closest(e, "button[data-day]")?.dataset.day;
  if (day === undefined) return;
  showDay(Number(day));
  document.querySelector<HTMLElement>(`button[data-day="${day}"]`)?.focus();
});

// 絵の下のボタン：屋外と室内を切りかえる。室内の種類（冷房・暖房・空調なし）は、最後に選んだものを使う
$("slots").addEventListener("click", (e) => {
  const slot = closest(e, "button[data-place]")?.dataset.place as Slot | undefined;
  if (!slot) return;
  const where = state.where[slot] || "out";
  if (where !== "out") state.room = where;
  state.where[slot] = where === "out" ? state.room : "out";
  render();
  document.querySelector<HTMLElement>(`#slots button[data-place="${slot}"]`)?.focus({ preventScroll: true });
});

onClick("button[data-shift]", (b) => {
  const top = b.getBoundingClientRect().top;
  state.shift = Number(b.dataset.shift);
  render();
  scrollBy(0, b.getBoundingClientRect().top - top); // 念のため、押したボタンを同じ位置に保つ
});

$("looks").addEventListener("click", (e) => {
  const look = closest(e, "button[data-look]")?.dataset.look;
  if (!look) return;
  state.look = look as State["look"];
  render();
});

onClick("button[data-workday]", (b) => {
  state.workday = b.dataset.workday === "1";
  render();
});

onClick("button[data-wx]", (b) => {
  state.wx = b.dataset.wx;
  $("wx-box").scrollLeft = 0;
  render();
});

onClick("[data-refetch]", () => autoFetch({ force: true }));

/* 設定 */

function changePlace(pref: string, city: string) {
  selectPlace(pref, city);
  state.useHere = false;
  clearForecast();
  fetching.failed = false;
  render();
  fetchSelected();
}
const pref = $<HTMLSelectElement>("pref");
const city = $<HTMLSelectElement>("city");
pref.addEventListener("change", () => changePlace(pref.value, state.city));
city.addEventListener("change", () => changePlace(state.pref, city.value));
$("here-btn").addEventListener("click", () => fetchHere());

onClick("button[data-mode]", (b) => {
  state.mode = b.dataset.mode === "index" ? "index" : "temp";
  buildTemps();
  render();
});

$("paste").addEventListener("input", applyPaste);

// 予報URLのコピー（できない端末では、URLを長押しで選んでもらう）
$("om-copy").addEventListener("click", async () => {
  const message = $("om-copy-msg");
  try {
    await navigator.clipboard.writeText($("om-url").textContent ?? "");
    message.textContent = `${state.city}の予報URLをコピーしました。ショートカットの「URL」に貼ってください。`;
  } catch {
    message.textContent = "この画面ではボタンでコピーできませんでした。上のURLをタップすると全部選ばれるので、そのままコピーしてください。";
  }
});

/* 起動。順番に意味がある：設定を読む → 入力欄を作る → 描く → 予報を取る */

load();
removeOldCache();
buildPlaces();
buildTemps();
buildFeel();
buildWhere();
buildStyles();
buildLooks();
buildWorks();
buildOwned();
buildTrend();
setupTheme();
setupView();
render();
syncDay();
restoreView();

addEventListener("resize", fitHours);
document.fonts?.ready.then(fitHours);
window.addEventListener("hashchange", readFromUrl);
watchReturn();
// ショートカットからURLで受け取ったときは、取りにいかない
if (!readFromUrl()) autoFetch();
