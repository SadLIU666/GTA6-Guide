# GTA6 100% 收集品点位调研

产出文件：`research-collectibles.json`，结构
`{类别key: {name, total, target, source, points:[{name, gx, gy, note}]}}`。
六类全部查到完整点位，无一类为空。未修改任何 app 代码。

## 汇总

| key | 类别 | total | target | 实际收录点位 | 说明 |
|---|---|---|---|---|---|
| flamingos | 可卡因火烈鸟 Cocaine Flamingos | 125 | 100 | **125** | 全部 |
| cards | 收集卡牌（18 套） | 18 套 | 15 套 | **481 个刷出点** | = 480 张不重复卡牌 + 1 个重复刷出点（见下） |
| waink | WAiNK 拍照扫描 | 108 | 100 | **108** | 全部，名称不重复 |
| underwater | 水下发现 | 33 | 33 | **33** | 全部 |
| kenton | Kenton 宝藏潜水点 | 7 | 5 | **7** | 全部（不含 kenton-relics 39 个遗物点，见下） |
| magazines | 杂志/书籍/漫画 + 换书点 | 34 | 30 | **99 个刷出点** | = 27 个不重复标题 + 7 个换书点 = 34 个计数单位（见下） |

## 坐标系（无需换算）

与任务坐标同一数据源、同一坐标系：游戏米，x 东 / y 北，与 gtadb.org 地图及任务给定锚点一致
（锚点验证见 `research-coords.md`）。源数据不是经纬度/像素/百分比，`x/y` 直接作为 `gx/gy`，
因此不存在换算误差。全部点位 gx/gy 均为整数游戏单位。

## 来源与授权

- 数据源：GTA6Help 开放地图数据 https://gta6help.com/map/data/
  （静态 JSON，CORS 全开、无需 key，文档鼓励程序化使用；数据集 updated 2026-12-14，
  共 10,777 个地点）。各类别 JSON 地址写在 JSON 的 `source` 字段
  （如 `https://gta6help.com/map/data/cocaine-flamingos.json`；cards/magazines 跨多个分类文件，
  source 指向数据文档页，分类 slug 见下）。
- 六类收集品在数据集中全部为 `source=gtavimap`、`verification=game_files`
  （坐标源自游戏文件，经 GTAVIMap by jeanropke https://jeanropke.github.io/GTAVIMap/ 采集），
  是该数据集里可信度最高的一档；但 GTA6Help 声明未与最终游戏文件逐一复核。
- 授权：GTA6Help 自有字段 CC BY 4.0；gtavimap 行条款为
  “You may reuse the data collected by GTAVIMap, subject to the rights of the game's owners.”
  数据集截图（photoUrl）为 Rockstar 游戏画面，不在 CC BY 范围内，本调研未使用图片。
  建议署名见 `research-coords.md`。

## 各类细节

### flamingos（125/125）
分类 slug `cocaine-flamingos`。源数据名称均为泛称 “Cocaine Flamingo”，
产出中编号为 `Cocaine Flamingo #n` 并在有数据时附所在区域；note 含区域、原始 key、mapUrl。

### cards（481 点 / 480 张 / 18 套）
分类 slug 为 18 个 `cards-*`。各套点数：Jack of Hearts 舞者 36、NINE1NINE 舞者 36、
Delights 舞者 18、America's Next Top Hooker 24、Legends of Ratface 36、Ed Comics Universe 36、
Right Wing America's Hero 37 点/36 张、Backyard Wrestling 12、Vice City Club de Futbol 30、
Vice City Flamingos/Manatees/Narcos 各 24、Liberty City Penetrators/Swingers/Wrath 各 24、
Los Santos Corkers/Panic/Pounders 各 24。
注意：**481 是刷出点数，不是卡牌数**——“Right Wing - Red” 有两个刷出点，
不重复卡牌为 480 张。点位名格式为 `套装名: 卡名`。

### waink（108/108）
分类 slug `waink-scans`，108 个名称不重复。构成：Curiosities 35、Landmarks 31、
Sculptures 23、No Flusher Tags 15、Peewees Billboards 4。

### underwater（33/33）
分类 slug `underwater`。含 Burg Facility 1–5、多艘 Urca/Nuestra Señora 沉船、
Sunken Fighter Plane、Sunken Yacht、Wrecked Submarine、Coral Farm 等。

### kenton（7/7）
分类 slug `kenton-treasures`，7 个潜水宝藏点：Belpoint Strait、Bobcat Dive Site、
Urca de Cinco Torres、Nuestra Señora Lujuriosa、Urca de Santa Sierra、
Nuestra Señora de la Noche、Nuestra Señora de la Ética Laxa。
部分名称与 underwater 类重叠（同一沉船既是水下发现也是 Kenton 宝藏点），属源数据原样。
另有 `kenton-relics` 分类 39 个遗物点，与任务要求的 7 个宝藏套装不是一回事，未收录。

### magazines（99 点 / 34 个计数单位）
分类 slug `reading`（92 点）+ `book-swaps`（7 点）。
reading 的 92 个刷出点按标题归并（去掉名称后的地点括号、Drive Shaft/DriveShaft 视为同一标题）
为 **27 个不重复标题**；27 + 7 个换书点 = **34**，与任务 total 一致。
注意：同一标题的重复副本不增加收集进度，接入 app 时应按标题去重计数，
99 个点是“哪里能捡到”的全部刷出位置。
另有 `style-magazines`（28）与 `tattoo-magazines`（17）属于 Styles 系统，不是本类，未收录。

## 未查到/注意事项

- 六类全部查到完整点位，没有空类别，也没有编造坐标。
- 坐标精度为游戏文件级（game_files），但上游声明未与最终版游戏逐一复核；
  若游戏后续更新调整刷出点，需重新拉取数据集（updated 字段可判版本）。
- 卡牌与杂志的“点数 > 计数单位”是源数据真实结构（重复刷出/重复副本），已在 note 中逐点标注。
