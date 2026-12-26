/* 画面の明るさ（端末に合わせる／明るい／暗い）。選んだものはこの端末に覚えておく */
import { onClick, setPressed } from "./dom";

const THEME_KEY = "fukuerabi-theme";

/** 端末の上の帯も、背景と同じ色にする */
export function paintBar() {
  const color = getComputedStyle(document.body).backgroundColor;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", color));
}

function applyTheme(theme: string) {
  const root = document.documentElement;
  if (theme === "light" || theme === "dark") root.setAttribute("data-theme", theme);
  else root.removeAttribute("data-theme");
  setPressed("button[data-theme-set]", (b) => b.dataset.themeSet === theme);
  paintBar();
}

export function setupTheme() {
  let theme = "system";
  try {
    theme = localStorage.getItem(THEME_KEY) || "system";
  } catch {
    // 読めない端末では、端末の明るさに合わせる
  }
  applyTheme(theme);
  onClick("button[data-theme-set]", (b) => {
    const next = b.dataset.themeSet!;
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // 保存できない端末では、今だけ変える
    }
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paintBar);
}
