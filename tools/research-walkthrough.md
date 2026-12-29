# GTA6 主线打法调研说明（v1.2.0 数据补全）

产出：`tools/research-walkthrough.json`（对象，key 为 `src/data.js` 的任务 id，value 为
`{steps, fail, gear, reward, source}`）。中文撰写、任务英文原名保留；步骤为概括改写，未整段复制攻略站原文。
本次只做调研与文件产出，未改 app 代码。

## 覆盖统计

| 章 | 任务数 | 有真实来源步骤 | 仅 note 拆解 |
|---|---|---|---|
| 第1章 Just Like Paradise | 22 | 22 | 0 |
| 第2章 Paradise Lost | 11 | 11 | 0 |
| 第3章 Tits Ass Drug Money | 26 | 26 | 0 |
| 第4章 Vice City, Baby | 25 | 25 | 0 |
| 第5章 Top of the World, Ma | 7 | 7 | 0 |
| **合计** | **91** | **91** | **0** |

- 每关 steps 3–6 步（长关把后段合并为一步，未删关键节点）。
- `gear` 有 57 关填写（均为来源提到的任务武器/车辆/道具），34 关留空：多为对话/剧情关，
  来源未提推荐装备，按「查不到留空」不编造通用配装建议。
- `fail` 无特殊条件时写「未查到特殊失败条件；无任务重玩，关键选择前建议手动存档」，
  不把推测的失败条件写成事实。
- `reward` 无现金核实与「无现金」分开表述；单源金额标注「单源说法」，分歧金额给区间/并列说法。

## 主要来源

逐关步骤主源（每关 `source` 字段即该关实际依据的 URL）：

- AllAboutGTA 五章逐关页（步骤骨架，含 missable/奖励核实标注）：
  - https://allaboutgta.com/walkthroughs/chapter-1 （22 关）
  - https://allaboutgta.com/walkthroughs/chapter-2 （11 关）
  - https://allaboutgta.com/walkthroughs/chapter-3 （23 关）
  - https://allaboutgta.com/walkthroughs/chapter-4 （23 关；其第25关隐名，故 Starting From Zero 另源）
  - https://allaboutgta.com/walkthroughs/chapter-5 （7 关）
- KeenGamer《Yasmani's Jewelry Jobs》：三店密码 1680/6815/0104、Snap Gun、共 $20,000
  https://www.keengamer.com/articles/guides/gta-6-yasmanis-jewelry-jobs-all-3-safe-codes-and-snap-gun-walkthrough/
- grandtheft.fyi《Credit Check》：三家 Fleeca、第二家保险箱密码 1257、Dye Pack Jammer
  https://grandtheft.fyi/gta-6-credit-check-dye-pack-jammer/
- HeistAtlas《The Cartel Heist》：10 堆钞票、完美/紧急逃亡两结局与报酬
  https://heistatlas.com/en/database/missions/the-cartel-heist/
- Leonidata《VCIA Takedown》：五分钟终端、红酒问题、Omar、LMG-6、$250,000
  https://leonidata.com/blog/story-missions/gta-6-vcia-takedown-walkthrough/
- GTA Scoop《Starting From Zero》：Aqua Stadium 取硬盘、储物间雕像、Giorgio 试探
  https://gtascoop.com/walkthrough/starting-from-zero/

交叉核对（未逐关挂 `source`，用于报酬与口径校验）：PowerPyx 全流程页、Goleonida 第4/5章、
grandtheft.fyi 任务列表、VAAGAME/KeenGamer/openleonida/playnesta 等站的同名任务页检索结果，
以及多家报酬汇总页（Power Play $40,000 / Child's Play $30,000 / Amateur Hour $1,000 多源一致）。

## 报酬分歧清单

| 任务 | 分歧 | 本文件写法 |
|---|---|---|
| The Cartel Heist (m3-26) | 完美 $150,000 / 紧急逃亡 $100,000（VGC、GTABase）vs PowerPyx 系固定 $120,000；「完美 $10M」实为金库 10 堆×$1,000,000 的总赃款计数，非到手款 | 并列两说并注明 $10M 为计数 |
| Dealer's Choice (m3-2) | Pure $1,500 仅 PowerPyx 页眉，其步骤称两路都不得钱 | 无现金核实，$1,500 标分歧 |
| Meet the Heders (m3-3) | data.js 现有「约 $600」未在来源核实到 | 只写 Cut-off Tool 并注明 $600 未核实 |
| Dubious Provenance (m3-4) | 约 $2,500 + '32 Hustler 为单源说法 | 标单源 |
| South Leonida Real Estate (m3-6) | $2,000 后付为单源说法 | 标单源 |
| Yasmani's Jewelry Jobs (m3-11) | data.js 现有「单店最高约 $25k」与多源「三件共 $20,000」不符 | 按多源写 $20,000（6,300+9,000+4,700） |
| Credit Check (m3-15) | 约 $6,000 为单源/未确认 | 标单源，主体奖励写 Dye Pack Jammer |
| Steal the Zorrusso for Randy (m3-16) | 基础款 $21,250 单源；无损奖金 $10,000 多源一致 | 分开标注 |
| Cooties (m3-23) | Bae-Luxe 球棒单源 | 标单源 |
| Hey Arnold! (m1-8) | 即时报酬来源分歧；放过后第4章 $10,000 一致 | 即时款不给数 |
| Slam Dunk (m2-7) | $1,700 到账时机分歧（数小时后/次日） | 注明时机分歧 |
| Amateur Hour (m4-11) | $1,000 多源 vs 个别来源称无报酬 | 写 $1,000 并注个别来源称无 |
| Power Play (m4-16) / Child's Play (m4-17) | $40,000 / $30,000 多源 vs 主源称无现金核实 | 按多源写并注明 |
| Headliners (m4-18) | 最高约 $50,000，视 VIP 桌选择浮动 | 写区间上限与条件 |
| VCIA Takedown (m4-23) | 约 $250,000 多源 vs 主源未给数 | 写约 $250,000（多源） |
| Abe 费用 | 第4章 Lawyer Up 后 $75,000（新身份）与第5章 Protective Custody 前 $150,000 是两笔，别混 | 分别写在 m4-4 / m5-6 的 fail 里 |

其他已核口径（与任务背景一致）：Tourist Trap 不归点、开打前 Family Savings 存 $5,000；
Checking Out 需 BuckMe $15,000；最佳结局 Two Years Later 需关系 Hot Together、双人
Criminal Profile 均为 Professional、Family Savings $2,000,000，Protective Custody 射
Méndez、桥上 Swim for It 并 Exit。

## 与 data.js 现有口径的差异（仅记录，未改代码）

- 名称：m2-4 现作 Girls' Trap，来源作 Girls' Trip；m3-8 现作 Car Service，来源作
  Car Services；m3-16 拼写 Zorrusso/Zorruso 各站不一。
- 顺序：m3-24 Bricked Up 与 m3-25 Hidden Charges，主源顺序为 Hidden Charges 在前
  （Bricked Up 文案亦称「Hidden Charges 之后」）；本文件按 id 对应任务名填写，不受顺序影响。
- 计数：91 口径靠把 Tyrone 并入 m3-7、Yasmani's Jewelry Jobs 单列 m3-11 达成；
  第4章 Pool Day、Blood Sweat and Gear 等在 27 关口径单列、25 关口径不计，
  本文件只覆盖 data.js 的 91 个 id。
- 个别细节来源互斥已在对应关 `fail` 注明，如 VCIA Takedown 网络终端位置
  （屋顶围栏 vs 塔台基座柜）、Delivery Method 潜入细节、Cash Injections 前置顺序。

## 校验

- JSON 可解析；key 集合与 `src/data.js` 的 91 个 mission id 完全一致（脚本断言）。
- 每关 steps 3–6 步；`source` 全部为真实 URL，无 `note拆解` 条目。
