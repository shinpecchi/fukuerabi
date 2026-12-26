/* 朝・昼・夜の時間の書き方。決め方は logic/daily.ts */
import type { Slot } from "../types";

export const SLOT_TIME: Record<Slot, string> = { morning: "6〜9時", noon: "10〜15時", night: "18〜24時" };
export const SLOT_HINT: Record<Slot, string> = { morning: "6〜9時の最低", noon: "10〜15時の最高", night: "18〜24時の最低" };
