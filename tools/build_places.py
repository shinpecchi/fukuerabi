# tenki_cities.txt（tenki.jpの都道府県ページに出る主要都市）に、国土地理院の住所検索で緯度・経度を付けて
# ふくえらびの PLACES（JavaScript）を作る
import json, sys, time, urllib.parse, urllib.request

src, out = sys.argv[1], sys.argv[2]
UA = {"User-Agent": "fukuerabi-builder"}
lines = [l.strip() for l in open(src, encoding="utf-8") if l.strip()]
places, missing, log = {}, [], []
for line in lines:
    label, pref, rest = line.split("|", 2)
    items = []
    for part in rest.split(","):
        name, path = part.split("|")
        q = pref + name
        url = "https://msearch.gsi.go.jp/address-search/AddressSearch?q=" + urllib.parse.quote(q)
        coord, title = None, ""
        for _ in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
                    res = json.loads(r.read().decode("utf-8"))
                # 市区町村名で終わる候補（役所の場所）を優先し、なければ最初の候補
                pick = next((f for f in res if f["properties"]["title"].endswith(name)), res[0] if res else None)
                if pick:
                    lon, lat = pick["geometry"]["coordinates"]
                    coord, title = [round(lat, 4), round(lon, 4)], pick["properties"]["title"]
                break
            except Exception as e:
                time.sleep(1)
        if not coord:
            missing.append(q)
        log.append(f"{q}\t{title}\t{coord}")
        items.append([name, path, coord])
        time.sleep(0.15)
    places[label] = items

with open(out, "w", encoding="utf-8") as f:
    f.write("const PLACES={\n")
    rows = []
    for label, items in places.items():
        rows.append("  " + json.dumps(label, ensure_ascii=False) + ":" + json.dumps(items, ensure_ascii=False, separators=(",", ":")))
    f.write(",\n".join(rows) + "\n};\n")
with open(out + ".log", "w", encoding="utf-8") as f:
    f.write("\n".join(log))
print("points:", sum(len(v) for v in places.values()), "missing:", missing)
