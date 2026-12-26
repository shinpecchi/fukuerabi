/* ホームと設定画面の切りかえ。履歴を1つ足して、スマホの「戻る」でもホームに戻れるようにする */
import { $ } from "./dom";
import { fitHours } from "./weatherTable";

/** ホームに戻ったときの、上下の位置 */
let homeScroll = 0;

const isSettingsOpen = () => !$("settings").hidden;

function showView(settings: boolean) {
  if (settings === isSettingsOpen()) return;
  if (settings) homeScroll = scrollY;
  $("settings").hidden = !settings;
  $("home").hidden = settings;
  if (!settings) fitHours();
  scrollTo(0, settings ? 0 : homeScroll);
  $(settings ? "settings-title" : "open-settings").focus({ preventScroll: true });
}

function openSettings() {
  if (isSettingsOpen()) return;
  history.pushState({ view: "settings" }, "");
  showView(true);
}

export function closeSettings() {
  if (isSettingsOpen()) history.back();
}

/** 設定を開いたまま読み直したときは、設定を出す */
export const restoreView = () => showView(history.state?.view === "settings");

export function setupView() {
  window.addEventListener("popstate", (e) => showView(e.state?.view === "settings"));
  $("open-settings").addEventListener("click", openSettings);
  $("open-place").addEventListener("click", () => {
    openSettings();
    $("place-box").scrollIntoView();
    $("pref").focus({ preventScroll: true });
  });
  $("open-input").addEventListener("click", () => {
    openSettings();
    const box = $<HTMLDetailsElement>("d-input");
    box.open = true;
    box.scrollIntoView();
    box.querySelector("summary")!.focus({ preventScroll: true });
  });
  $("close-settings").addEventListener("click", closeSettings);
  $("see-home").addEventListener("click", () => {
    homeScroll = 0;
    closeSettings();
  });
}
