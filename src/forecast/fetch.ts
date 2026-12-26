/* 予報を自動で取って、画面に出す。まず端末に保存した予報を使い、使えないときだけ取りにいく */
import { PLACES } from "../data/places";
import { clockText, hourNo, jstDate } from "../logic/date";
import { currentDay, fetching, save, SLOTS, state } from "../state";
import { showMessage } from "../ui/message";
import { render } from "../ui/render";
import { errorText, requestForecast } from "./api";
import { findCache, isFresh, type SavedForecast } from "./cache";
import { firstDay } from "./day";
import { selectNearest, showDay, syncDay } from "./show";

interface Options {
  /** 使える保存があっても取りにいく */
  force?: boolean;
  /** お知らせの頭につける文 */
  note?: string;
}

function showForecast(forecast: SavedForecast, isHere: boolean, note = "") {
  fetching.failed = false;
  if (state.noFc || state.fetchedAt !== forecast.at) {
    // 同じ地点を取り直しただけなら、選んでいる日と「薄着に・厚着に」を残す（地点を変えたときは noFc になっている）
    const day = state.noFc ? null : currentDay();
    const same = day ? forecast.days.findIndex((d) => d.d === day.d) : -1;
    const shift = state.shift;
    state.days = forecast.days;
    state.fetchedAt = forecast.at;
    showDay(same >= 0 ? same : Math.max(0, firstDay(forecast.days)));
    if (same >= 0 && shift) {
      state.shift = shift;
      render();
    }
  } else {
    render(); // もう出している予報
  }
  const place = isHere ? `現在地（${state.city}の近く）` : state.city;
  showMessage(`${note}${place}の予報（${clockText(forecast.at)}に取得）`, note ? "normal" : "quiet");
}

async function fetchForecast(lat: number, lon: number, isHere: boolean, { force, note }: Options) {
  const seq = ++fetching.seq;
  const saved = findCache(lat, lon, isHere);
  const show = (forecast: SavedForecast, text?: string) => {
    if (isHere) selectNearest(lat, lon);
    showForecast(forecast, isHere, text);
  };

  if (!force && saved && isFresh(saved)) {
    show(saved, note);
    return;
  }
  showMessage("予報を取っています…", state.noFc ? "normal" : "quiet");
  try {
    const forecast = await requestForecast(lat, lon);
    if (seq !== fetching.seq) return; // 待っている間に、別の地点を選んだ・予報を貼った
    show(forecast, note);
  } catch (e) {
    if (seq !== fetching.seq) return;
    // 取れないときは、時間のたった保存でも、今日の分があれば使う
    if (state.noFc && saved) show(saved);
    fetching.failed = true;
    render();
    const { what, next } = errorText(e);
    let rest = next;
    if (!state.noFc) rest = state.fetchedAt ? `${clockText(state.fetchedAt)}に取った予報で服を出しています。` : "前に入れた気温で服を出しています。";
    showMessage(what + rest, "fail");
  }
}

/** 選んでいる地点の予報 */
export function fetchSelected(options: Options = {}) {
  const coord = PLACES[state.pref]?.find(([city]) => city === state.city)?.[2];
  if (coord) fetchForecast(coord[0], coord[1], false, options);
}

/** 現在地の予報 */
export function fetchHere(options: Options = {}) {
  const seq = ++fetching.seq;
  if (!navigator.geolocation) {
    showMessage("この端末では現在地を使えません。設定で地点を選んでください。");
    return;
  }
  showMessage("現在地を調べています…");
  const useHere = (on: boolean) => {
    state.useHere = on;
    save();
  };
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (seq !== fetching.seq) return;
      useHere(true);
      fetchForecast(Number(coords.latitude.toFixed(2)), Number(coords.longitude.toFixed(2)), true, options);
    },
    () => {
      if (seq !== fetching.seq) return;
      useHere(false);
      fetchSelected({ ...options, note: "現在地を使えませんでした。位置情報を許可するか、設定で地点を選んでください。" });
    },
    { timeout: 10000, maximumAge: 30 * 60 * 1000 },
  );
}

export const autoFetch = (options?: Options) => (state.useHere ? fetchHere(options) : fetchSelected(options));

/** 気温を手で直しているか。直しているときは、自動では取り直さない（入れた気温が消えるため） */
function isHandEdited() {
  const day = currentDay();
  return state.mode === "index" || (day !== null && SLOTS.some(([slot]) => state.t[slot] !== day[slot].t));
}

/** 開いたまま日付をまたいだとき・「◯時台」が変わってから戻ってきたときに見直す（保存が使えれば取りにいかない） */
export function watchReturn() {
  let lastFetch = Date.now();
  let lastDate = jstDate(0);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    const isNewDay = jstDate(0) !== lastDate;
    if (isNewDay) {
      lastDate = jstDate(0);
      syncDay();
    }
    if (isNewDay || (hourNo(Date.now()) !== hourNo(lastFetch) && !isHandEdited())) {
      lastFetch = Date.now();
      autoFetch();
    }
  });
}
