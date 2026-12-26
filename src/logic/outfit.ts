/* 朝・昼・夜の体感から、1日の服を決める。画面は作らない（表示は ui/home.ts）。

   1日1セット。寒い日は「中間着」と「上着」の2枚、それより暖かい日は「羽織り」1枚で、朝・昼・夜を調整する。
   「そのまま」が基準。薄着に＝全体を1段うすい服に、厚着に＝1段あつい服に */
import { CARDIGAN } from "../data/clothes";
import { ALWAYS_OPEN_MIDDLE, looksAt } from "../data/looks";
import { RULES } from "../data/rules";
import { JACKET_OFF, suitCoat, suitMiddle, suitPants, suitShirt, uniformInner, uniformMiddle, uniformPants, uniformTop, type WorkKey } from "../data/work";
import { SLOTS, state } from "../state";
import type { Cloth, Slot, Where } from "../types";
import { bandOf, clampBand, feltInPlace, feltOutside, humidityOf, indexOfTemp, tempOf, windOf } from "./feels";
import { wetLevel } from "./sky";
import { outerBand, outerOverMiddle, pick, pickMiddle, pickSure, topsUnderMiddle, workBottoms, workTops } from "./wardrobe";

export interface SlotInfo {
  slot: Slot;
  label: string;
  where: Where;
  /** 気温と、服装指数 */
  temp: number;
  index: number;
  /** 外の体感 */
  outside: number;
  /** いる場所の体感と、その気温帯 */
  felt: number;
  band: number;
  /** 上着を決める体感と、その気温帯。室内にいても行き帰りは外に出るので、室内と外の寒いほうに合わせる */
  feltOuter: number;
  bandOuter: number;
}

/** 上着：着る・外に出るときだけ着る・ぬぐ */
export type OuterAct = "on" | "out" | "off";
/** 中間着：着る・前を開ける・ぬぐ */
export type MiddleAct = "on" | "open" | "off";

export interface DayOutfit {
  slots: SlotInfo[];
  /** コーデの型を選べる気温か */
  hasLooks: boolean;
  /** 今日の仕事の服。休みの日と、選んでいないときは null */
  work: Exclude<WorkKey, "none"> | null;
  /** スーツのジャケットを着る時間か */
  jacketOn: boolean[];
  tops: Cloth;
  inner: Cloth;
  bottoms: Cloth;
  /** 中間着の日だけ */
  middle: Cloth | null;
  middleActs: MiddleAct[] | null;
  /** 上着・羽織り */
  layer: Cloth | null;
  /** normal＝ふつうの上着、cooler＝冷房の室内で着る、carry＝冷房にそなえて持つだけ（真夏） */
  layerUse: "normal" | "cooler" | "carry";
  layerActs: OuterAct[];
  umbrella: "傘" | "折りたたみ傘" | null;
  windy: boolean;
  /** 外の体感の平均と、どんな日か */
  average: number;
  day: (typeof RULES.days)[number];
  /** 答えの文（1行ずつ） */
  headline: string[];
  /** ひとこと。なければ空 */
  advice: string;
}

function slotInfo([slot, label]: [Slot, string]): SlotInfo {
  const temp = tempOf(slot);
  const felt = feltInPlace(slot, temp);
  const outside = feltOutside(slot, temp);
  const feltOuter = Math.min(felt, outside);
  return {
    slot, label, temp, felt, outside, feltOuter,
    where: state.where[slot] || "out",
    index: state.mode === "index" ? Number(state.idx[slot]) : indexOfTemp(temp),
    band: bandOf(felt),
    bandOuter: bandOf(feltOuter),
  };
}

/** 傘：確率が fold 以上で札を出す。小雨だけなら折りたたみ傘、1mm以上降るなら傘。量がわからないときは確率で決める */
function pickUmbrella(): DayOutfit["umbrella"] {
  const chance = state.rain?.up ?? null;
  const mm = state.rain?.mm ?? null;
  if (chance === null || chance < RULES.rain.fold) return null;
  const heavy = mm === null ? chance >= RULES.rain.umbrella : wetLevel(mm) >= 2;
  return heavy ? "傘" : "折りたたみ傘";
}

type Base = Omit<DayOutfit, "headline" | "advice">;

function makeHeadline({ tops, inner, middle, layer, layerUse, layerActs, work, jacketOn }: Base): string[] {
  const wornSomewhere = layerActs.includes("on");
  if (work === "uniform") return ["仕事着の中に、", `${(middle ?? inner).name}。`];
  if (work === "suit") {
    if (layer) return [`スーツに${middle ? middle.name : ""}、`, `${wornSomewhere ? "" : "外では"}${layer.name}。`];
    return middle ? ["スーツの中に、", `${middle.name}。`] : jacketOn.includes(true) ? ["スーツだけで", "過ごせます。"] : ["ジャケットをぬいで、", `${tops.name}で過ごす。`];
  }
  if (middle) {
    if (!layer) return [`${tops.name}に、`, `${middle.name}。`];
    return [`${middle.name}に、`, `${wornSomewhere ? "" : "外では"}${layer.name}。`];
  }
  if (!layer) return [`${tops.name}で`, "過ごせます。"];
  if (layerUse === "carry") return [`${tops.name}に、`, `${layer.name}も持つ。`];
  if (layerUse === "cooler") return [`${tops.name}に、`, `室内では${layer.name}。`];
  return [`${tops.name}に、`, `${wornSomewhere ? "" : "外では"}${layer.name}。`];
}

/** 絵を見てもわからないことを1つだけ（上にあるものほど大事） */
function makeAdvice({ slots, middle, layer, layerUse, layerActs, windy, work, jacketOn }: Base, stayWarmInside: boolean, gap: number): string {
  if (work === "uniform") return "職場の決まりがあるときは、そちらを優先してください。";
  const outdoors = slots.filter((s) => s.where === "out");
  const windyOutside = outdoors.some((s) => windOf(s.slot) >= 5) || (windy && layerActs.includes("out"));
  if (layer && layerUse === "normal" && windyOutside) return work === "suit" ? "風が強いので、コートの前を閉めて。" : "風が強いので、羽織りは風を通しにくいものを。";
  if (outdoors.some((s) => s.temp >= 22 && humidityOf(s.slot) >= 75)) return "蒸し暑い日です。汗を吸うインナーを。";
  if (work === "suit") {
    if (jacketOn.includes(true) && jacketOn.includes(false)) return "暑い時間は、ジャケットをぬいで。";
    return middle || layer ? "室内で暑いときは、ジャケットをぬいで。" : "";
  }
  if (middle && stayWarmInside) return "少し外に出るときは、前を閉めて。";
  if (gap >= 10 && layer && !middle) return "寒暖差が大きい日。前開きの羽織りが便利です。";
  return "";
}

export function decideOutfit(): DayOutfit {
  const M = RULES.middle;
  const slots = SLOTS.map(slotInfo);
  const coldest = slots.reduce((a, b) => (b.felt < a.felt ? b : a));
  const warmest = slots.reduce((a, b) => (b.felt > a.felt ? b : a));

  // コーデの型：外の体感だけで決める（「屋外・室内」や「薄着に・厚着に」を押しても、選ぶボタンが消えないように）
  const looks = looksAt(bandOf(Math.min(...slots.map((s) => s.outside))));
  const look = looks && state.look !== "usual" ? state.look : null;
  const styles = looks && look ? looks[look] : state.styles;

  // 仕事の日だけ、仕事の服に合わせる。スーツと作業服・制服は、型では変わらない
  const work = state.workday && state.work !== "none" ? state.work : null;
  const isFixed = work === "suit" || work === "uniform";

  // 「薄着に・厚着に」を足した気温帯。warmBand＝いちばん暖かい時間（いる場所）、coldBand＝いちばん寒い時間（外も入れる）
  const shift = state.shift;
  const bandAt = (s: SlotInfo) => clampBand(s.band + shift);
  const outerBandAt = (s: SlotInfo) => clampBand(s.bandOuter + shift);
  const warmBand = bandAt(warmest);
  const coldBand = Math.min(...slots.map(outerBandAt));
  // インナーとボトムスは脱げないので、寒い時間と暖かい時間の間をとる
  const betweenBand = Math.floor((coldBand + warmBand) / 2);

  // 中間着を決めるときの体感（℃）
  const feltAt = (s: SlotInfo) => s.felt + shift * M.step;
  const outerFeltAt = (s: SlotInfo) => s.feltOuter + shift * M.step;
  const coldFelt = Math.min(...slots.map(outerFeltAt));

  const hasMiddle = coldFelt < M.below;
  // 暖房の室内：外が寒ければ、ぬがずに前を開けておく（少し外に出るときに、前を閉められるように）
  const warmInside = (s: SlotInfo) => s.where === "warm" && outerFeltAt(s) < M.below;
  const opens = (look && ALWAYS_OPEN_MIDDLE.includes(look)) || slots.some((s) => warmInside(s) || feltAt(s) >= M.open);
  const middle = hasMiddle ? pickMiddle(styles, opens, opens ? coldBand : warmBand) : null;
  const middleAct = (s: SlotInfo): MiddleAct => {
    if (warmInside(s)) return "open";
    return feltAt(s) < M.open ? "on" : feltAt(s) < M.off ? "open" : "off";
  };

  // 上着・羽織り：いちばん寒い時間に合わせる
  let layer: Cloth | null = null;
  let layerUse: DayOutfit["layerUse"] = "normal";
  if (hasMiddle) {
    layer = outerOverMiddle(styles, coldFelt);
  } else {
    const outer = pick(styles, "outer", coldBand);
    const hasCooler = slots.some((s) => s.where === "cool");
    if (outer && (coldBand < warmBand || coldBand <= 3 || coldBand === 7)) layer = outer;
    else if (coldBand === 4) layer = CARDIGAN; // 上着がない帯（16〜20℃）
    if (coldBand === 7 && warmBand === 7) {
      layerUse = hasCooler ? "cooler" : "carry"; // 真夏
    } else if (!layer && hasCooler && warmBand >= 6) {
      layer = pick(styles, "outer", 7);
      layerUse = "cooler";
    }
  }

  const layerAct = (s: SlotInfo): OuterAct => {
    if (!layer || layerUse === "carry") return "off";
    if (layerUse === "cooler") return s.where === "cool" ? "on" : "off";
    const needs = (band: number, felt: number) => (hasMiddle ? felt < M.outer : band < warmBand || band <= 3);
    if (needs(bandAt(s), feltAt(s)) || (!hasMiddle && coldBand === 4 && warmBand === 4)) return "on";
    // いる場所（暖房の室内など）では脱ぐが、外に出るときは着る
    return s.where !== "out" && needs(outerBandAt(s), outerFeltAt(s)) ? "out" : "off";
  };

  // どんな日か：平均は、四捨五入して整数にしてから決める
  const average = Math.round(slots.reduce((sum, s) => sum + s.outside, 0) / slots.length);
  const base: Base = {
    slots,
    hasLooks: looks !== null && !isFixed,
    work,
    jacketOn: slots.map((s) => work === "suit" && (s.where === "cool" || feltAt(s) < JACKET_OFF)),
    // トップス：いちばん暖かい時間に1枚で過ごせるもの
    tops: work === "casual" ? workTops(styles, hasMiddle ? Math.max(warmBand, 5) : warmBand)
      : hasMiddle ? topsUnderMiddle(styles, warmBand) : pickSure(styles, "tops", warmBand),
    inner: pickSure(styles, "inner", betweenBand),
    bottoms: work === "casual" ? workBottoms(betweenBand) : pickSure(styles, "bottoms", betweenBand),
    middle,
    middleActs: hasMiddle ? slots.map(middleAct) : null,
    layer,
    layerUse,
    layerActs: slots.map(layerAct),
    umbrella: pickUmbrella(),
    windy: slots.some((s) => windOf(s.slot) >= 5),
    average,
    day: RULES.days.find((d) => average <= d.upTo) ?? RULES.days[RULES.days.length - 1],
  };

  if (isFixed) {
    // 決まっている服の中と外だけを選ぶ。中に足す服は、前を開けられないので「着る」か「ぬぐ」
    const isSuit = work === "suit";
    const inHeat = slots.some(warmInside);
    // スーツで暖房の室内にいる日は、ニットだと暑いのでベストにする
    base.middle = isSuit ? suitMiddle(inHeat && coldBand < 2 ? 2 : coldBand) : uniformMiddle(coldBand, state.fire);
    base.middleActs = base.middle && slots.map((s) => (feltAt(s) >= (isSuit ? M.off : M.open) && !(isSuit && warmInside(s)) ? "off" : "on"));
    base.tops = isSuit ? suitShirt(warmBand) : uniformTop;
    base.bottoms = isSuit ? suitPants : uniformPants;
    if (!isSuit) base.inner = uniformInner(betweenBand, state.fire);
    const coat = isSuit && coldFelt < M.light ? suitCoat(outerBand(coldFelt)) : null;
    base.layer = coat;
    base.layerUse = "normal";
    base.layerActs = slots.map((s) => {
      if (!coat) return "off";
      if (feltAt(s) < M.outer) return "on";
      return s.where !== "out" && outerFeltAt(s) < M.outer ? "out" : "off";
    });
  }
  return {
    ...base,
    headline: makeHeadline(base),
    advice: makeAdvice(base, slots.some(warmInside), warmest.temp - coldest.temp),
  };
}
