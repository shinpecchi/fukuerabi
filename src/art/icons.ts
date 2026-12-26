/* 画面で使う小さな印 */
import { directionNo } from "../logic/sky";

/** 切りかえの上下の矢印 */
export const SWAP =
  '<svg aria-hidden="true" width="14" height="16" viewBox="0 0 14 16"><path d="M3 6L7 2L11 6M3 10L7 14L11 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** 風 */
export const WIND =
  '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 40 40"><path d="M5 15H25Q31 15 31 10Q31 6 27 6Q24 6 23 9M5 21H32Q36 21 36 25Q36 29 32 29Q29 29 28 26M5 27H19Q23 27 23 31Q23 34 20 34" fill="none" stroke="var(--color-ink)" stroke-width="2.6" stroke-linecap="round"/></svg>';

/** 右向きの矢印 */
export const CHEVRON =
  '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M5 2L10 7L5 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** 朝・昼・夜の気温に使った時刻の目印 */
export const pinSvg = (label: string) =>
  `<svg role="img" aria-label="${label}の気温に使う時刻" viewBox="0 0 30 36"><path d="M15 34L8.5 26A13 13 0 1 1 21.5 26Z" fill="var(--color-ink)"/><text x="15" y="19.5" text-anchor="middle" font-size="15" font-weight="700" fill="var(--color-surface)">${label}</text></svg>`;

/** 風の矢印。データは「吹いてくる方角」なので、吹いていく向きに回す */
export const windArrowSvg = (deg: number) =>
  `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" style="transform:rotate(${directionNo(deg) * 45 + 180}deg)"><path d="M12 21V4M6 10L12 3L18 10" fill="none" stroke="var(--color-ink)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
