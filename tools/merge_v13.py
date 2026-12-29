#!/usr/bin/env python3
"""把 research-v13 调研数据合并进 src/data.js，并生成 data.json 数据包。"""
import json, pathlib, hashlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
R = ROOT / "tools/research-v13"
data_js = ROOT / "src/data.js"
s = data_js.read_text()
d = json.loads(s[s.index("{"):s.rindex("}")+1])
cat = json.loads((R/"catalog.json").read_text())
sr = json.loads((R/"stunts-races.json").read_text())
mods = json.loads((R/"mods.json").read_text())

d["vehicles"] = cat["vehicles"]
d["weapons"] = cat["weapons"]
d["trophies"] = cat["trophies"]
d["properties"] = cat["properties"]
d["catalogMeta"] = cat.get("meta", {})
d["modsSection"] = {k: mods.get(k) for k in
    ["statusNote","officialWays","ports","mods","domesticTools","eliminated","watchlist","rumors"]}

def points(items, prefix):
    out=[]
    for i,it in enumerate(items,1):
        if it.get("gx") is None: continue
        out.append({"id": it.get("id") or f"{prefix}-{i}",
                    "name": it.get("name") or it.get("nameEn") or f"{prefix} #{i}",
                    "gx": it["gx"], "gy": it["gy"],
                    "note": it.get("note") or it.get("obtain") or it.get("loc") or ""})
    return out

new_cats = [
  {"key":"stunts","name":"特技跳跃","icon":"🛹","total":397,"target":300,
   "checklistId":"c17","spawnOnly":False,
   "source": sr.get("meta",{}).get("sources",[""])[0] if sr.get("meta",{}).get("sources") else "",
   "points": points(sr["stunts"],"stunt")},
  {"key":"races","name":"竞速","icon":"🏁","total":40,"target":30,
   "checklistId":"c15","spawnOnly":False,
   "source": sr.get("meta",{}).get("sources",[""])[0] if sr.get("meta",{}).get("sources") else "",
   "points": points(sr["races"],"race")},
]
for key,name,icon,items in [("vehicles","车辆刷出点","🚗",cat["vehicles"]),
                            ("weapons","武器位置","🔫",cat["weapons"]),
                            ("properties","房产 · 生意","🏠",cat["properties"])]:
    pts=points(items,key)
    if pts:
        new_cats.append({"key":key,"name":name,"icon":icon,"total":len(pts),
                         "target":len(pts),"checklistId":"","spawnOnly":True,
                         "source":"图鉴条目坐标（见图鉴页来源）","points":pts})
by_key={c["key"]:c for c in d["collectibles"]}
for c in new_cats: by_key[c["key"]]=c
d["collectibles"]=list(by_key.values())

data_js.write_text("window.GTA_DATA = "+json.dumps(d,ensure_ascii=False,indent=1)+";\n")

payload={k:d[k] for k in ["vehicles","weapons","trophies","properties","catalogMeta","modsSection","collectibles"]}
pack={"dataVersion":"1.3.0-1","appVersion":"1.3.0","payload":payload}
pack_text=json.dumps(pack,ensure_ascii=False)
out=ROOT/"tools/data-pack.json"
out.write_text(pack_text)
print("vehicles",len(d["vehicles"]),"weapons",len(d["weapons"]),
      "trophies",len(d["trophies"]),"properties",len(d["properties"]))
print("collect cats",[(c["key"],len(c["points"])) for c in d["collectibles"]])
print("ports",len(d["modsSection"]["ports"] or []),"mods",len(d["modsSection"]["mods"] or []),
      "officialWays",len(d["modsSection"]["officialWays"] or []))
print("data-pack bytes",len(pack_text),"sha256",hashlib.sha256(pack_text.encode()).hexdigest())
