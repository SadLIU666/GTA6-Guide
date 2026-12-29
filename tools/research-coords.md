# GTA6 主线任务坐标调研（68 个原 area 任务）

产出文件：`research-coords.json`（数组，68 项，覆盖 `src/data.js` 中全部 `precision=area` 的主线任务）。
每项字段：`{id, en, loc, gx, gy, precision: exact|place|area, source, note}`。
`en` 直接取自 `data.js`；未修改任何 app 代码。

## 统计

| precision | 数量 | 说明 |
|---|---|---|
| exact | 49 | 触发/首个目标是具名地点，且在开放坐标数据集中找到同名条目，gx/gy 为该地点坐标 |
| place | 19 | 已定位到具体建筑/街道/场所，但数据集无同名条目；gx/gy 为 note 中明确标注的邻近参考点（2 项为 null） |
| area | 0 | 68 个任务全部至少定位到具体场所，无一停留在纯区域级 |
| 合计 | 68 | 与 data.js 中 area 任务数一致（脚本断言校验） |

按章：Ch1 13 个（exact 10 / place 3）、Ch2 5 个（exact 5）、Ch3 22 个（exact 16 / place 6）、
Ch4 22 个（exact 13 / place 9）、Ch5 6 个（exact 5 / place 1）。

## 坐标系与换算方法（无需换算）

主数据源 GTA6Help 开放地图数据（https://gta6help.com/map/data/）文档明确：
坐标为游戏米（game metres），与 `map.gtadb.org` 同一系统，x 向东、y 向北，
(0,0) 为 32768×32768 m 世界网格中心。因此数据集 `x/y` 直接作为 `gx/gy`，不做任何换算。

用任务给定的锚点验证一致性：

| 锚点（给定） | 数据集同名/邻近条目 | 偏差 |
|---|---|---|
| Mount Kalaga (-3429,6371) | (-3430,6371) | 1 m |
| Jason's House (-2354,-5533) | safehouse (-2352,-5530) | ~3.6 m |
| Starlet Motel (-5354,3462) | safehouse (-5366,3476) | ~18 m |
| Brian 船厂 (-2559,-5861) | Brian's Boat Works & Marina (-2539,-5858) | ~20 m |
| Jack of Hearts (-673,1210) | bars-clubs (-677,1232) 与 landmark (-686,1195) 之间 | 同一建筑范围 |
| Y Hotel (1970,1590) | Y Hotel Indoor Bar (1990,1584) 等邻近条目 | 同一建筑范围 |
| VCIA 机场 (-2151,-730) | 停机坪约 (-2212,-749)、塔台 (-2383,-775) | 机场范围内 |

结论：同一坐标系，偏差为同一建筑不同取点（入口/中心/招牌），可直接混用。

## precision 定义（重要，接入 app 时请按此理解）

- **exact**：任务触发点/首个目标是具名地点（商店、住所、联系人、建筑），且数据集中有同名条目。
  gx/gy 是**该地点的坐标**，不保证精确到游戏内互动标记的那一米。
  自动开始/电话触发的任务（如 m3-18、m4-2、m4-25）pin 在自动开始地点或首个目标，note 中已注明。
- **place**：已查到具体建筑名/街道/可定位描述，但数据集无同名条目，无法给出该地点本身的坐标。
  此时 gx/gy 是 **note 中明确标注的邻近参考点坐标**（如 Raul 规划室用其背后的 Vice Vinyl 改装店），
  不是任务地点本身的坐标；m3-8（Salton 拆车厂/Leonida Auto World）与 m4-9（Caliber 表店）
  连可靠参考点都没有，gx/gy 为 **null**，只有 loc 描述。绝不编造坐标。
- **area**：只有区域信息。本次 68 个中为 0 个。

pin 选取原则：优先触发/首个标记地点；触发为电话/自动开始时 pin 在开始场所或首个目标，
并在 note 中说明 pin 是触发还是目标（如 m4-14 的 pin 是目标 The Vault，不是触发的 Starfish Island 门岗）。

## 来源

1. **坐标数据集**：GTA6Help 开放地图数据 https://gta6help.com/map/data/
   （静态 JSON/CSV，CORS `Access-Control-Allow-Origin: *`，无需 key/注册，文档给出 curl 示例；
   本次仅按其文档意图下载 `places.json`/`categories.json` 两个开放数据文件）。
   数据集版本：updated 2026-12-14，共 10,777 个地点、109 个分类。
   每条含 source 与 verification 字段，本调研在 note 中逐条标注：
   - `gtavimap / game_files`：坐标源自游戏文件（经 GTAVIMap by jeanropke），可信度最高；
   - `gtadb / external_dataset`：源自 gtadb.org Landmarks Data，未经 GTA6Help 游戏内核实；
   - `gta6help / screenshot_derived|description_derived`：截图/描述推导，街区级精度。
   GTA6Help 明确声明：没有任何坐标经他们与最终游戏文件逐一确认。
2. **任务起始地点**：gta6karte.de 各章攻略页（结构化 Start/Location，
   https://gta6karte.de/en/walkthrough/chapter-1/ 至 chapter-5/，数据截至 2026-12-13，
   其内容为对 PowerPyx、Dexerto、KeenGamer、VGC、IGN 等的自述式汇总）；
   个别任务用了更具体的公开攻略页，URL 逐条写在 JSON 的 `source` 字段。
   只取地点事实，未复制攻略正文。

## 授权

- GTA6Help 自有行/附加字段：**CC BY 4.0**。
- `gtadb` 行：GTA VI Landmarks Data（https://map.gtadb.org），**CC BY 4.0**。
- `openmap` 行：Open GTA 6 Map by fbritoferreira（https://github.com/fbritoferreira/gta6），**CC BY 4.0**。
- `gtavimap` 行：GTAVIMap by jeanropke（https://jeanropke.github.io/GTAVIMap/），
  条款为 “You may reuse the data collected by GTAVIMap, subject to the rights of the game's owners.”
- 数据集 `photoUrl` 背后的截图为 Rockstar 游戏画面，**不在** CC BY 4.0 范围内，本调研未使用任何图片。

建议署名（数据集原文）：
> Map data: GTA6Help (https://gta6help.com/map/data/), CC BY 4.0. Open GTA 6 Map by fbritoferreira,
> https://github.com/fbritoferreira/gta6 (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/).
> Selected, renamed, grouped and converted to whole game metres by GTA6Help.
> Location data: GTAVIMap by jeanropke (https://jeanropke.github.io/GTAVIMap/).
> GTA VI Landmarks Data (CC BY 4.0), https://map.gtadb.org.

## 仍未精确查到的地点（如实清单）

以下地点查到了具体场所/街道描述，但开放数据集中无同名条目，未编造坐标（均为 place）：

- Moonstone Boutique（m1-5）：Wonder Whale 背后野餐桌旁，参考点为野餐区坐标。
- Cal 钓鱼点 / Hamlet 扣车场 Penny Bun Street（m1-6）：参考点为 Corsair Key 地标。
- Hamlet 西南沼泽钓鱼码头（m1-13）：参考点为 Boone Speedway。
- Salton 拆车厂与 Leonida Auto World（m3-8）：gx/gy 为 null；Randy 联系人点 (-2638,855) 未证实为车行建筑，未采用。
- Raul 规划室（m3-15/22/25/26、m4-8/12/20）：Vice Vinyl 背后围墙院落，参考点为 Vice Vinyl 本身。
- Cooties 拍摄停车场（m3-23）：Crosstown 地铁站旁 NE 2nd Ave，参考点为 Crosstown 车站。
- Lucretia Law Group / Abe 办公室（m4-4、m5-6）：Downtown NE 3rd St 与 NE 1st Ave 转角，
  参考点为西侧一个街区的 Quickscope 枪店。
- Caliber Watches & Jewelry（m4-9）：Washington Beach Vineyard Drive、Void Gallery 旁，gx/gy 为 null。
- Andrés/Navarro 豪宅与 Starfish Island 门岗（m4-14）：pin 改用目标 The Vault 的精确坐标并已注明。
- Vice-Dale County Water and Sewage（m4-16）：Salton Westbrook Drive，参考点为同街 description_derived 条目。
- Close Surveillance 停车楼（m4-19）：Ocean Beach Shore Drive、Seashell Hotel 附近、Y Hotel 以南；
  参考点 Shore Court Garage 仅为候选，未证实为同一栋楼。
- Plane & Simple 配餐场（m4-22）：VCIA 货运区西北部，参考点为 VCIA 锚点；
  交付点 Vanaro Shipping Terminal 地标坐标 (-1420,590) 写在 loc 中。

另注意构成差异：data.js 第 3 章把 Yasmani's Jewelry Jobs 列为主线 m3-11，
部分攻略将其视为可选系列、另计 Tyrone 任务；本调研按 data.js 现有任务映射，未擅自替换。
