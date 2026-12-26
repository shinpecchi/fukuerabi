/* 今の状態（state）から、画面全体を描き直す。状態を変えたら、必ず render() を呼ぶ */
import { decideOutfit } from "../logic/outfit";
import { save } from "../state";
import { renderHome } from "./home";
import { renderSettings } from "./settingsView";
import { paintBar } from "./theme";
import { fitHours, renderWeather } from "./weatherTable";

export function render() {
  const outfit = decideOutfit();
  renderSettings(outfit);
  renderHome(outfit);
  renderWeather(outfit.slots);
  paintBar();
  save();
  fitHours();
}
