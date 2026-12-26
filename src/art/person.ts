/* 朝・昼・夜の人物の絵（自分で描いた絵）。服を部品にして、ボトムス → 体 → トップス → 中間着 → 上着 の順に重ねる。
   形と色は、服の一覧の絵の種類（art/clothes.ts の PICS）に合わせる */
import type { Cloth, ClothPic } from "../types";
import { escapeHtml } from "../ui/dom";
import { PICS } from "./clothes";

const LINE = 'stroke="var(--color-ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const INNER_LINE = 'fill="none" stroke="#22384d" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';
const SKIN = "#efc9a8";
const BODY = "M66 59L80 66L94 59Q108 62 113 74L124 142L111 146L104 104L106 146H54L56 104L49 146L36 142L47 74Q52 62 66 59Z";
const JACKET = "M66 55Q50 59 44 74L29 148L46 153L53 112L51 160H73L71 72Z";

const SUIT = "#6b7f9e";
const UNIFORM = "#6d8799";

type Draw = (color: string) => string;

/** 左半分を描いて、右に写す */
const mirror = (half: string) => `${half}<g transform="matrix(-1 0 0 1 160 0)">${half}</g>`;

/** 前を閉じて着る服 */
const CLOSED: Partial<Record<ClothPic, Draw>> & Record<"long" | "knit", Draw> = {
  knit: (c) => `<path d="${BODY}" fill="${c}" ${LINE}/><path d="M67 60Q80 80 93 60M56 138H104" ${INNER_LINE}/>`,
  long: (c) => `<path d="${BODY}" fill="${c}" ${LINE}/><path d="M67 60Q80 78 93 60" ${INNER_LINE}/>`,
  short: (c) => `<path d="M66 59L80 66L94 59Q108 62 113 74L118 102L105 106L104 98L106 146H54L56 98L55 106L42 102L47 74Q52 62 66 59Z" fill="${c}" ${LINE}/><path d="M67 60Q80 78 93 60" ${INNER_LINE}/>`,
  shirt: (c) => `<path d="${BODY}" fill="${c}" ${LINE}/><path d="M80 70V146" ${INNER_LINE}/>`,
  zip: (c) => `<path d="${BODY}" fill="${c}" ${LINE}/><path d="M67 59Q80 72 93 59M80 67V146M56 138H104" ${INNER_LINE}/>`,
  cardigan: (c) => `<path d="${BODY}" fill="${c}" ${LINE}/><path d="M80 100V146M85 112V112.1M85 124V124.1M85 136V136.1" ${INNER_LINE}/>`,
};

/** 前を開けて着る服。中の服が見える */
const OPEN: Partial<Record<ClothPic, Draw>> & Record<"cardigan" | "jacket", Draw> = {
  cardigan: (c) => mirror(`<path d="M66 58Q52 62 47 74L36 142L49 146L56 104L54 148H72L70 72Z" fill="${c}" ${LINE}/>`),
  jacket: (c) => mirror(`<path d="${JACKET}" fill="${c}" ${LINE}/><path d="M56 132H66" ${INNER_LINE}/>`),
  puffer: (c) => mirror(`<path d="${JACKET}" fill="${c}" ${LINE}/><path d="M54 92H72M52 114H72M52 136H73M41 92L53 96M36 118L48 122" ${INNER_LINE}/>`),
  coat: (c) => mirror(`<path d="M66 55Q50 59 44 74L29 148L46 153L53 112L47 206H73L71 72Z" fill="${c}" ${LINE}/><path d="M66 56L62 74L71 90M54 142H65" ${INNER_LINE}/>`),
  vest: (c) => mirror(`<path d="M66 55Q56 57 53 66L57 92L51 160H73L71 72Z" fill="${c}" ${LINE}/><path d="M56 102H72M54 130H72" ${INNER_LINE}/>`),
};

/** その時間に着ている服。着ないものは null */
export interface Worn {
  bottoms: Cloth;
  tops: Cloth;
  middle: Cloth | null;
  layer: Cloth | null;
  /** 決まっている仕事の服。jacket＝スーツのジャケットを着ている */
  work?: "suit" | "jacket" | "uniform" | null;
}

/** opened＝中間着の前を開けるか、label＝読み上げの文 */
/** スーツのジャケット。えりの間に、シャツと中に足した服が見える */
const suitJacket = (shirt: string, inside: string | null) =>
  `<path d="${BODY}" fill="${SUIT}" ${LINE}/><path d="M67 58H93L80 104Z" fill="${inside ?? shirt}" ${LINE}/>${inside ? `<path d="M70 58H90L80 82Z" fill="${shirt}" ${INNER_LINE}/>` : ""}<path d="M80 104V146M85 114V114.1M85 126V126.1M58 126H69M91 126H102" ${INNER_LINE}/>`;

/** 作業服・制服のえりもとに見える服。フリースは立ちえりとファスナー、ベストはVの形、ニットは二重の丸首、足さない日は白いインナー */
const underUniform = (c: Cloth | null) => {
  const front = (color: string) => `<path d="M64 57H96L80 102Z" fill="${color}" ${LINE}/>`;
  const neck = (d: string) => `<path d="${d}" ${INNER_LINE}/>`;
  if (!c) return front("#ffffff") + neck("M69 58Q80 70 91 58");
  const color = PICS[c.pic].color;
  if (c.pic === "zip") return `${front(color)}<path d="M69 48Q80 54 91 48L93 61Q80 69 67 61Z" fill="${color}" ${LINE}/>${neck("M80 52V98")}`;
  if (c.pic === "vest") return `${front(color)}<path d="M69 57H91L80 78Z" fill="#ffffff" ${INNER_LINE}/>${neck("M80 78V98M74 86H86")}`;
  return `${front(color)}<path d="M70 57Q80 69 90 57Z" fill="#ffffff" ${INNER_LINE}/>${neck("M69 61Q80 75 91 61")}`;
};

/** 作業服・制服。前は閉じ、開いたえりの間から中の服を見せる。ふた付きの胸ポケットと、すそのベルトを付ける */
const uniform = (inside: Cloth | null) => {
  const half = `<path d="M66 53L80 102L66 87L69 80L58 76L60 61Z" fill="${UNIFORM}" ${LINE}/><path d="M59 97H73V111H59ZM59 101L66 105L73 101M60 126H71" ${INNER_LINE}/>`;
  return `<path d="${BODY}" fill="${UNIFORM}" ${LINE}/>${underUniform(inside)}${mirror(half)}<path d="M80 102V146M55 137H105" ${INNER_LINE}/>${[110, 124].map((y) => `<circle cx="84" cy="${y}" r="1.6" fill="#22384d"/>`).join("")}`;
};

export function personSvg({ bottoms, tops, middle, layer, work }: Worn, opened: boolean, label: string) {
  const colorOf = (c: Cloth) => PICS[c.pic].color;
  const isShirt = tops.pic === "shirt";
  const legs = work === "uniform" ? UNIFORM : work ? SUIT : colorOf(bottoms);
  const parts: string[] = [];

  // ボトムス
  parts.push(
    bottoms.pic === "shorts"
      ? `<path d="M58 190H76V266H60ZM102 190H84V266H100Z" fill="${SKIN}" ${LINE}/><path d="M54 144H106L108 204H84L80 174L76 204H52Z" fill="${legs}" ${LINE}/>`
      : `<path d="M54 144H106L104 266H85L80 174L75 266H56Z" fill="${legs}" ${LINE}/>`,
  );
  // くつ・腕・首
  parts.push(
    `<path d="M55 265H76V278H48Q46 268 55 265ZM105 265H84V278H112Q114 268 105 265Z" fill="#22384d" ${LINE}/>`,
    mirror(`<path d="M46 90L36 150Q35 160 41 160Q46 160 48 152L57 104Z" fill="${SKIN}" ${LINE}/>`),
    `<path d="M73 44H87V64H73Z" fill="${SKIN}" ${LINE}/>`,
  );
  // トップスと中間着
  if (work === "uniform") parts.push(uniform(middle));
  else if (work === "jacket") parts.push(suitJacket(colorOf(tops), middle && colorOf(middle)));
  else if (middle && !opened) {
    if (isShirt) parts.push(`<path d="M55 142H105V153H55Z" fill="${colorOf(tops)}" ${LINE}/>`); // すそが少し見える
    parts.push((CLOSED[middle.pic] ?? CLOSED.knit)(colorOf(middle)));
    if (middle.pic === "cardigan") parts.push(`<path d="M68 58H92L80 100Z" fill="${colorOf(tops)}" ${LINE}/>`);
  } else {
    parts.push((CLOSED[tops.pic] ?? CLOSED.long)(colorOf(tops)));
    if (middle) parts.push(OPEN.cardigan(colorOf(middle)));
  }
  // えり
  if (isShirt) parts.push(mirror(`<path d="M71 53L80 65L74 73L67 60Z" fill="#ffffff" ${LINE}/>`));
  // 上着
  if (layer) parts.push((OPEN[layer.pic] ?? OPEN.jacket)(colorOf(layer)));
  // 顔
  parts.push(`<ellipse cx="80" cy="33" rx="15" ry="17" fill="${SKIN}" ${LINE}/><path d="M64 35Q60 12 80 12Q101 12 96 35Q93 25 86 22Q74 28 67 25Q65 29 64 35Z" fill="#22384d" ${LINE}/><path d="M74 34V35.5M86 34V35.5M76 42Q80 45 84 42" ${INNER_LINE}/>`);

  return `<svg class="person" role="img" aria-label="${escapeHtml(label)}" viewBox="24 8 112 274" width="84" height="206">${parts.join("")}</svg>`;
}
