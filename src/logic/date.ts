/* 日付と時刻。日本時間で考える */
const DAY_MS = 24 * 60 * 60 * 1000;

/** 今日から offset 日あとの日付（例：12/4） */
export const jstDate = (offset: number) =>
  new Date(Date.now() + offset * DAY_MS).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric" });

/** 今の時刻（0〜23） */
export const jstHour = () =>
  Number(new Date().toLocaleString("en-US", { timeZone: "Asia/Tokyo", hour: "numeric", hourCycle: "h23" }));

export function dayName(date: string) {
  if (date === jstDate(0)) return "今日";
  if (date === jstDate(1)) return "明日";
  if (date === jstDate(-1)) return "昨日";
  return date;
}

/** 取った時刻の書き方（例：9:05。今日でなければ日付も付ける） */
export function clockText(ms: number) {
  const n = new Date(ms);
  const date = `${n.getMonth() + 1}/${n.getDate()}`;
  return `${date === jstDate(0) ? "" : date + " "}${n.getHours()}:${String(n.getMinutes()).padStart(2, "0")}`;
}

/** その時刻が、何番目の「◯時台」か。日付が違えば番号も違う（日本時間は世界標準時とちょうど9時間差なので、時の区切りは同じ） */
export const hourNo = (ms: number) => Math.floor(ms / 36e5);
