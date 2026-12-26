/* 地点の一覧。中身は places.json（tools/build_places.ts が作る。手では直さない）。

   地点＝tenki.jpの都道府県ページ（服装指数）の地図に出る主要都市（2026-12-01に確認）。北海道は4地域に分けている。
   兵庫県は、本人が決めた5都市（姫路・神戸・明石・加古川・豊岡）を先頭に並べている */
import json from "./places.json";

/** [市区町村, tenki.jpのページの場所, [緯度, 経度]]。緯度・経度は国土地理院の住所検索で引いた役所の位置 */
export type Place = [city: string, tenkiPath: string, coord: [lat: number, lon: number] | null];

export const PLACES = json as unknown as Record<string, Place[]>;

/** 2点の間の距離（km）。lat は東西の距離を直すのに使う緯度 */
export const distanceKm = (dLat: number, dLon: number, lat: number) =>
  Math.hypot(dLat * 111, dLon * 111 * Math.cos((lat * Math.PI) / 180));

/** 緯度・経度から、一覧のいちばん近い地点 */
export function nearestPlace(lat: number, lon: number) {
  let best: { pref: string; city: string; km: number } | null = null;
  for (const [pref, list] of Object.entries(PLACES)) {
    for (const [city, , coord] of list) {
      if (!coord) continue;
      const km = distanceKm(coord[0] - lat, coord[1] - lon, lat);
      if (!best || km < best.km) best = { pref, city, km };
    }
  }
  return best;
}
