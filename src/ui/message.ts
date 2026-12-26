/* 予報のお知らせ。ホームと設定の両方に出す */
import { $ } from "./dom";
import { fitHours } from "./weatherTable";

/** normal＝ふつうの知らせ、
    quiet＝ふだんの知らせ（取得時刻など。ホームでは読み上げだけにして、場所をとらない）、
    fail＝予報を取れなかったとき（ホームの上に、やり直すボタンと一緒に出す） */
export function showMessage(text: string, kind: "normal" | "quiet" | "fail" = "normal") {
  const fail = kind === "fail";
  document.querySelectorAll<HTMLElement>("[data-fc-msg]").forEach((p) => {
    const onHome = p.closest("#home") !== null;
    p.textContent = fail && onHome ? "" : text;
    if (onHome) {
      p.classList.toggle("vh", kind === "quiet");
      p.hidden = fail;
    }
  });
  $("fc-alert").hidden = !fail;
  $("fc-alert-msg").textContent = fail ? text : "";
  fitHours();
}
