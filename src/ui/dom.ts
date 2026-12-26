/* 画面を作るときの小さな道具 */

/** id から要素を取る。型は $<HTMLInputElement>("...") のように書く */
export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`index.html に id="${id}" がありません`);
  return el as T;
}

/** 当てはまるボタンの押された印（aria-pressed）を付け直す */
export function setPressed(selector: string, isOn: (button: HTMLElement) => boolean) {
  document.querySelectorAll<HTMLElement>(selector).forEach((b) => b.setAttribute("aria-pressed", String(isOn(b))));
}

/** 当てはまるボタンを押したときの動き */
export function onClick(selector: string, handler: (button: HTMLElement) => void) {
  document.querySelectorAll<HTMLElement>(selector).forEach((b) => b.addEventListener("click", () => handler(b)));
}

/** event が起きた場所を含む、selector の要素（なければ null） */
export const closest = <T extends HTMLElement = HTMLElement>(event: Event, selector: string) =>
  (event.target as Element).closest<T>(selector);

/** 選択欄の選択肢。list＝[値, 表示する名前] */
export const optionsHtml = (list: [string, string][]) => list.map(([value, name]) => `<option value="${value}">${name}</option>`).join("");

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** 画面に出す負の数は、見やすい記号にする */
export const minus = (n: number) => String(n).replace("-", "−");

/** 服の名前は、言葉の切れ目でだけ折り返す（「の」の後ろと、服の種類の前） */
export const nameHtml = (name: string) =>
  escapeHtml(name)
    .replace(/の(?=.)/g, "の<wbr>")
    .replace(/(?<=[^>])(パンツ|コート|カーディガン|インナー|ショーツ|デニム|シャツ|ブルゾン|ジャケット|ベスト|ニット|スウェット|セーター|スラックス)/g, "<wbr>$1");
