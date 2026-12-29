#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 GTA6 攻略数据 src/data.js  (window.GTA_DATA = {...};)
坐标系 viewBox 0 0 1000 1250 示意地图。precision=exact 为已核实精确地点，
area 为区域/城镇级近似点位，不代表游戏内精确坐标。
第3章口径: KeenGamer 26个含独立短场景 Tyrone；本数据按91口径将 Tyrone
并入 Here Kitty Kitty，另计入 PowerPyx 口径的主线 Yasmani's Jewelry Jobs，
保持第3章26个、总计91个。
"""
import json, os

ANCHORS = {
 "ViceCity":(820,740),"OceanBeach":(905,720),"VCIA":(690,700),"Hamlet":(640,830),
 "Grassrivers":(430,790),"WatsonBay":(300,810),"KeyLento":(610,1010),
 "Southwind":(320,1090),"PortGellhorn":(185,520),"Ambrosia":(465,440),
 "LakeLeonida":(575,430),"MountKalaga":(480,155),"Belville":(620,500),
 "Keys":(470,1050),"Capri":(760,640),
}
_counter = {}
def xy(anchor):
    n = _counter.get(anchor, 0); _counter[anchor] = n + 1
    x, y = ANCHORS[anchor]
    # deterministic small spiral offset so same-place pins don't fully overlap
    dx = ((n * 37) % 41) - 20
    dy = ((n * 53) % 41) - 20
    return x + dx, y + dy

# missions tuple: ch,en,zh,role,note,loc,region,grid,precision,anchor,tags,reward,unlock,tip
M = [
# ---- Chapter 1 (22) Leonida Keys ----
(1,"Prologue","序章","Lucia","Lucia 在监狱的开场，交代入狱背景","Hamlet Correctional Institution","Vice City","I5-I6","exact","Hamlet",[],"—","解锁第1章","熟悉操作与视角"),
(1,"Gone Fishing","去钓鱼","Jason","Jason 与 Brian 出海，顺带惹上麻烦","Sunrise RV Park","Leonida Keys","K6","exact","KeyLento",[],"—","—","近似流程以游戏内提示为准"),
(1,"Gear Up","整装待发","Jason","准备装备，为后续行动做铺垫","Key Lento","Leonida Keys","K6","area","KeyLento",[],"—","—","区域级近似点位"),
(1,"Just a Scratch","小擦伤","Jason","一场小冲突后处理善后","Key Lento","Leonida Keys","K6","area","KeyLento",[],"—","—","区域级近似点位"),
(1,"Lab Fees","实验室费用","Jason","为制毒/实验室相关开销跑腿筹钱","Leonida Keys","Leonida Keys","K6","area","Keys",["需存钱"],"—","—","第一章目标存满 Family Savings $5,000"),
(1,"Unwanted Attention","不想要的关注","Jason","引来执法注意，低调脱身","Leonida Keys","Leonida Keys","K6","area","Keys",[],"—","—","区域级近似点位"),
(1,"Pipework","管道活","Jason","修船/管道类杂活，认识 Keys 的日常","Key Lento","Leonida Keys","K6","area","KeyLento",[],"—","—","区域级近似点位"),
(1,"Hey Arnold!","嘿，阿诺德！","Jason","与 Arnold 打交道的一段小插曲","Leonida Keys","Leonida Keys","K6","area","Keys",[],"—","—","区域级近似点位"),
(1,"Island Dreams","海岛梦","Jason","谈起离开 Keys、过上好日子的梦想","Key Lento","Leonida Keys","K6","area","KeyLento",[],"—","—","区域级近似点位"),
(1,"Feng Shui","风水","Jason","整理 Jason 在 Key Lento 的住处","Jason's House, Key Lento","Leonida Keys","K6","exact","KeyLento",[],"—","住所相关功能","—"),
(1,"Coming Home","回家","Jason与Lucia","去 Hamlet 监狱接 Lucia 出狱重逢","Hamlet Correctional Institution","Vice City","I5-I6","exact","Hamlet",["不归点"],"—","Lucia 加入","出狱后剧情加速，先存档"),
(1,"Buck Me","BuckMe 转账","Jason与Lucia","用 BuckMe 处理一笔钱款往来","Key Lento","Leonida Keys","K6","area","KeyLento",["需存钱"],"—","BuckMe 转账","注意 Family Savings 存入不可取出"),
(1,"Clean Up After Donnie","给唐尼收尾","Jason与Lucia","替 Donnie 收拾他惹下的烂摊子","Leonida Keys","Leonida Keys","K6","area","Keys",[],"—","—","区域级近似点位"),
(1,"Down to Earth","脚踏实地","Jason与Lucia","在 Brian 的船厂帮忙干活","Brian's Boat Works & Marina","Leonida Keys","K6","exact","KeyLento",[],"—","—","—"),
(1,"Clear Skies","晴空万里","Jason与Lucia","出海办事，天气与局势一并变化","Brian's Boat Works & Marina","Leonida Keys","K6","exact","KeyLento",[],"—","—","—"),
(1,"Day Release","日间假释","Jason与Lucia","在 The Rusty Anchor 碰头谈事","The Rusty Anchor","Leonida Keys","K6","exact","KeyLento",[],"—","—","—"),
(1,"Swamped","陷入沼泽","Jason与Lucia","深入 Grassrivers 沼泽地带行动","Grassrivers","Grassrivers","F7","area","Grassrivers",[],"—","—","区域级近似点位，注意鳄鱼"),
(1,"Don Gone","唐尼没了","Jason与Lucia","Donnie 出事，局势急转直下","Leonida Keys","Leonida Keys","K6","area","Keys",[],"—","—","区域级近似点位"),
(1,"Recalibration","重新校准","Jason与Lucia","回到 Jason 住处重新谋划","Jason's House, Key Lento","Leonida Keys","K6","exact","KeyLento",["需存钱"],"—","—","离开 Keys 前确认存满 $5,000"),
(1,"Tourist Trap","游客陷阱","Jason与Lucia","在 Grassrivers 游客中心一带行动","Grassrivers Visitor Center","Grassrivers","F7","exact","Grassrivers",[],"—","—","—"),
(1,"Home Sweet Home","甜蜜的家","Jason与Lucia","回到住处，Keys 篇章收束","Key Lento","Leonida Keys","K6","area","KeyLento",[],"—","—","区域级近似点位"),
(1,"Discharge Time","出院/放行时刻","Jason与Lucia","离开 Leonida Keys，前往 Port Gellhorn","Leonida Keys","Leonida Keys","L3","area","Southwind",["不归点"],"—","解锁第2章","Southwind/Mile Zero 一带，区域级近似"),
# ---- Chapter 2 (11) Port Gellhorn ----
(2,"What's in the Bag?","包里有什么？","Jason与Lucia","抵达 Port Gellhorn，包里的东西引来麻烦","Port Gellhorn","Port Gellhorn","E3","area","PortGellhorn",[],"—","—","区域级近似点位"),
(2,"Ambulance Chaser","追救护车的人","Jason与Lucia","追踪救护车相关的线索与冲突","Port Gellhorn","Port Gellhorn","E3","area","PortGellhorn",[],"—","—","区域级近似点位"),
(2,"Just Moved In","刚搬进来","Jason与Lucia","在 Port Gellhorn 安顿下来","Port Gellhorn","Port Gellhorn","E3","area","PortGellhorn",[],"—","临时住所","区域级近似点位"),
(2,"Girls' Trap","女孩们的陷阱","Lucia","在 Delights 一带设局/脱局","Delights","Port Gellhorn","E3","exact","PortGellhorn",[],"—","—","—"),
(2,"Moses","摩西","Jason","结识 Moses，开启偷车赚钱线","Watkins Auto Parts","Port Gellhorn","E3","exact","PortGellhorn",["需存钱"],"—","Moses 偷车线","第二章靠偷车攒 $15,000"),
(2,"Daily Driver","日常座驾","Jason","为 Moses 搞一辆日常用车","Watkins Auto Parts","Port Gellhorn","E3","exact","PortGellhorn",[],"—","—","—"),
(2,"Slam Dunk","灌篮","Jason与Lucia","一场街头冲突/追逐收尾","Port Gellhorn","Port Gellhorn","E3","area","PortGellhorn",[],"—","—","区域级近似点位"),
(2,"Breakfast Run","早餐跑腿","Jason与Lucia","在 Hank's Waffles 吃早餐谈事","Hank's Waffles","Port Gellhorn","E3","exact","PortGellhorn",[],"—","—","—"),
(2,"Coffee Break","咖啡休息","Jason与Lucia","在 Starlet Motel 休整谋划","Starlet Motel","Port Gellhorn","E3","exact","PortGellhorn",[],"—","—","—"),
(2,"Afternoon Delight","午后时光","Jason与Lucia","Port Gellhorn 的一段插曲与冲突","Port Gellhorn","Port Gellhorn","E3","area","PortGellhorn",[],"—","—","区域级近似点位"),
(2,"Checking Out","退房离开","Jason与Lucia","离开 Starlet Motel，启程 Vice City","Starlet Motel","Port Gellhorn","E3","exact","PortGellhorn",["不归点"],"—","解锁第3章","离开前处理会错过支线"),
# ---- Chapter 3 (26) Vice City ----
(3,"Welcome to Vice City","欢迎来到罪恶都市","Jason与Lucia","抵达 Vice City，在 Jack of Hearts 见 Dre'Quan 与 Boobie","Jack of Hearts","Vice City","G7","exact","ViceCity",[],"Bayside 公寓","Pay 'n' Spray 注册车辆","—"),
(3,"Dealer's Choice","庄家的选择","Jason","替 Boobie 从 Tyrone 处取货并出手，可选掺假或纯货","Jack of Hearts","Vice City","G7","exact","ViceCity",[],"约 $1,500（纯货）","Tyrone 联系人","纯货更利于 Professional 评价"),
(3,"Meet the Heders","见见 Heder 一家","Jason与Lucia","与 Brian、Lori 聚餐后办一单码头活","Vice City","Vice City","G7","area","ViceCity",[],"角磨机、约 $600","切割黄色 SCOOP 集装箱","区域级近似点位"),
(3,"Dubious Provenance","来历可疑","Jason与Lucia","把雕像拿去 Capri 古董店估价出手","Capri","Vice City","G6","area","Capri",["会错过"],"约 $2,500 战利品、'32 Hustler","—","后续环节别拖到第3章结束"),
(3,"Mami Knows Best","妈妈最懂","Lucia","在 Peacock Bay 见母亲 Mia","Peacock Bay, Vice City","Vice City","G7","area","ViceCity",[],"—","Lorena 汇款线","区域级近似点位"),
(3,"South Leonida Real Estate","南 Leonida 房地产","Lucia","帮 Mia 处理房地产相关的活","Hamlet","Vice City","I5-I6","area","Hamlet",[],"约 $2,000（后付）","—","区域级近似点位"),
(3,"Here Kitty Kitty","小猫咪过来","Jason","含 Tyrone 短场景（92口径单列）：替 Tyrone 追查 Kitty Litter 线索 Charles","7071 Warren Thacker Manor","Vice City","G7","exact","ViceCity",[],"—","Tyrone 收赃、Kitty Litter 实验室线","本数据将 Tyrone 并入本任务计91口径"),
(3,"Car Service","汽车服务","Lucia","替 Raul 从 Salton 偷一辆 Schafter V12 交给 Randy","Salton / Balsero, Vice City","Vice City","G7","area","ViceCity",[],"$3,000","Randy 收车","区域级近似点位"),
(3,"Top Billing","头牌","Jason与Lucia","围绕 Real Dimez 的演出/宣传办事","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(3,"Boobie Time","Boobie 时间","Jason","替 Boobie 办事并结识 Yasmani","Vice City","Vice City","G7","area","ViceCity",[],"—","Yasmani 收赃/珠宝线","区域级近似点位"),
(3,"Yasmani's Jewelry Jobs","亚斯曼尼的珠宝活","Jason与Lucia","替 Yasmani 抢三家珠宝店，学保险箱密码与 Snap Gun","Vice City 珠宝店","Vice City","G7","area","ViceCity",["劫案","需存钱"],"单店最高约 $25k","珠宝店抢劫","PowerPyx口径计主线；区域级近似点位"),
(3,"First Impressions","第一印象","Jason与Lucia","正式见 Raul，一场警匪追逐收尾","Vice City","Vice City","G7","area","ViceCity",[],"约 $3,000","Raul 团队线","区域级近似点位"),
(3,"Caught Slipping","被抓个正着","Jason与Lucia","公寓遭贼，追回被偷的东西","Bayside, Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(3,"Crosstown Traffic","穿城交通","Jason与Lucia","Jason 与 Lucia 分头穿城追逐","Crosstown, Vice City","Vice City","G7","area","ViceCity",[],"约 $3,000","—","区域级近似点位"),
(3,"Credit Check","信用核查","Jason与Lucia","踩点/抢三家 Fleeca 小银行","Vice City","Vice City","G7","area","ViceCity",["劫案"],"约 $6,000、Dye Pack Jammer","小银行抢劫","区域级近似点位"),
(3,"Steal the Zorrusso for Randy","替兰迪偷 Zorrusso","Jason与Lucia","克隆钥匙偷 Randy 要的红色 Granforma Zorrusso（又名 Clonin' Keys, Makin' Gs）","Ocean Beach","Vice City","G7","area","OceanBeach",["需存钱"],"$21,250 + 最高 $10,000 车况奖金","Randy 愿望清单、钥匙克隆器","保持车况完好拿满奖金"),
(3,"Sinfrontera National Bank","Sinfrontera 国家银行","Jason与Lucia","Raul 揭晓抢劫 Sinfrontera 银行的计划并踩点","Sinfrontera National Bank","Vice City","G7","exact","ViceCity",["劫案"],"—","Cartel Heist 筹备","—"),
(3,"Security Expert","安保专家","Jason与Lucia","为银行劫案处理安保环节","Vice City","Vice City","G7","area","ViceCity",["劫案"],"—","Cartel Heist 筹备","区域级近似点位"),
(3,"Ride or Die","生死与共","Jason","与 Dre'Quan 一起偷 DWNPLY 的车","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(3,"Company Property","公司财产","Jason与Lucia","帮 Brian 搞飞机货物，决定劫案炸药量","Vice City","Vice City","G7","area","VCIA",["劫案"],"最高 3 份炸药","Hidden Charges","区域级近似点位"),
(3,"The Missing Link","缺失的一环","Lucia","见 Andrea/Monty，劫案筹备一环","Vice City","Vice City","G7","area","ViceCity",["劫案","会错过"],"Monty's 1922","—","Monty 的枪任务结束后会错过"),
(3,"Safe Word","安全词","Jason与Lucia","偷一个练习用保险箱练手","Vice City","Vice City","G7","area","ViceCity",["劫案"],"—","Cartel Heist 筹备","区域级近似点位"),
(3,"Cooties","虱子","Lucia","拍音乐视频，Real Dimez 相关","Vice City","Vice City","G7","area","ViceCity",[],"Bae-Luxe 的球棒","—","区域级近似点位"),
(3,"Bricked Up","砌墙封死","Jason与Lucia","替 Boobie 做最后一单，遭警方突袭","Vice City","Vice City","G7","area","ViceCity",[],"约 $3,500（红包）","—","区域级近似点位"),
(3,"Hidden Charges","隐藏炸药","Jason与Lucia","在三座市中心信号塔安放炸药","Downtown, Vice City","Vice City","G7","area","ViceCity",["劫案"],"延长劫案时间","Cartel Heist","区域级近似点位"),
(3,"The Cartel Heist","贩毒集团大劫案","Jason与Lucia","Raul 团队抢 Sinfrontera 国家银行，第3章终局","Sinfrontera National Bank","Vice City","G7","area","ViceCity",["劫案","不归点","需存钱"],"$100,000–$150,000","解锁第4章","完美劫案 $150k；先存档并存钱"),
# ---- Chapter 4 (25) Vice City ----
(4,"Ocean Beach","海洋海滩","Jason与Lucia","劫案后在 Ocean Beach 的 Y Hotel 落脚","Y Hotel, Ocean Beach","Vice City","G7","exact","OceanBeach",[],"—","—","—"),
(4,"Another Life","另一种人生","Jason与Lucia","尝试过上劫案后的新生活","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Company Cars","公司车辆","Jason与Lucia","处理一批公司车辆相关事务","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Lawyer Up","请律师","Jason与Lucia","找律师处理法律麻烦","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Party Hard","狂欢派对","Jason与Lucia","派对场合谈事并惹上冲突","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Heavy Lifting","重活","Jason与Lucia","搬运/转移一批重货","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Photo/Shoot","拍照/拍摄","Jason与Lucia","一场拍摄任务，镜头内外都有事","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Making Gainz","增肌","Jason与Lucia","健身房一带的故事推进","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Watch It","小心点","Jason与Lucia","被盯上后反侦察/脱身","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Cash Injections","注资","Jason与Lucia","为生意注入现金，钱的来路成问题","Vice City","Vice City","G7","area","ViceCity",["需存钱"],"—","—","大银行金库 $65k–$205k 在此阶段开放"),
(4,"Amateur Hour","业余时间","Jason与Lucia","一帮业余对手把事情搞砸","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Dirty Work","脏活","Jason与Lucia","替人干见不得光的活","Vice City","Vice City","G7","area","ViceCity",[],"—","Yasmani 线人 $10k","区域级近似点位"),
(4,"Too Much Baggage","行李太多","Jason与Lucia","旧账与行李一起压上门","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Adventures in Babysitting","保姆历险记","Jason与Lucia","照看某人/某物的一段插曲","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Fresh Evidence","新鲜证据","Jason与Lucia","处理一批可能定罪的证据","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Power Play","权力博弈","Jason与Lucia","各方势力摊牌博弈","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Child's Play","小孩子把戏","Jason与Lucia","看似简单的活暗藏陷阱","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Headliners","头条人物","Jason与Lucia","登上新闻头条，热度反噬","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Close Surveillance","严密监视","Jason与Lucia","在严密监视下行动","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Delivery Method","交付方式","Jason与Lucia","安排一次高风险交付","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Team Building","团队建设","Jason与Lucia","团队集结，为大行动做准备","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"Fully Catered","全套餐饮","Jason与Lucia","以餐饮为掩护的行动","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(4,"VCIA Takedown","VCIA 突袭","Jason与Lucia","在 VCIA 机场一带的大行动","VCIA Airport","Vice City","H5-H6","exact","VCIA",["劫案","需存钱"],"$250,000","—","第4章大额收入，先存档"),
(4,"Sunset","日落","Jason与Lucia","在 Y Hotel 前台迎来转折","Y Hotel 前台, Ocean Beach","Vice City","G7","exact","OceanBeach",["不归点"],"—","—","—"),
(4,"Starting from Zero","从零开始","Jason与Lucia","一切归零，准备终局","Vice City","Vice City","G7","area","ViceCity",["不归点"],"—","解锁第5章","进终局前存满 Family Savings 并另备 $150,000 checking"),
# ---- Chapter 5 (7) ----
(5,"Bird in the Hand","手中之鸟","Jason与Lucia","终局筹码到手，各方逼近","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(5,"Taking Liberties","放肆妄为","Jason与Lucia","越界行动，代价逼近","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(5,"VC Baby","罪恶都市宝贝","Jason与Lucia","Vice City 终局前夜","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(5,"Doggie Bag","打包袋","Jason与Lucia","带走最后能带走的东西","Vice City","Vice City","G7","area","ViceCity",[],"—","—","区域级近似点位"),
(5,"Operation Savage Glory","野蛮荣耀行动","Jason与Lucia","官方行动收网，正面冲突","Leonida","Vice City","G7","area","Belville",[],"—","—","区域级近似点位"),
(5,"Protective Custody","保护性拘留","Jason与Lucia","保护性拘留中的关键抉择，是否开枪影响结局","Vice City","Vice City","G7","area","ViceCity",["不归点"],"—","结局分支","开枪与否是结局条件之一，先存档"),
(5,"The End of the Road","路的尽头","Jason与Lucia","Fleming Key 大桥终局，Swim for It + Exit 抉择","Fleming Key Bridge","Leonida Keys","L3","exact","Southwind",["不归点"],"—","结局","桥上选择影响结局，务必多存档"),
]

CHAPTERS = [
 dict(n=1,titleEn="Just Like Paradise",titleZh="宛若天堂",region="Leonida Keys",
  summaryNoSpoiler="Jason 在 Leonida Keys 过着靠海吃海的日子，Lucia 出狱后两人重逢。Keys 的平静生活被一连串小麻烦打破，两人决定离开群岛寻找出路。本章以熟悉双主角与基础系统为主。",
  summarySpoiler="Lucia 从 Hamlet 监狱出狱，与 Jason 在 Key Lento 重逢。Donnie 出事、Brian 的船厂生意牵连两人，Keys 已无容身之处。两人存下第一笔 Family Savings 后启程前往 Port Gellhorn。"),
 dict(n=2,titleEn="Paradise Lost",titleZh="失乐园",region="Port Gellhorn",
  summaryNoSpoiler="两人在 Port Gellhorn 落脚，结识 Moses 并靠偷车等灰色活计攒钱。这座衰败的海滨小城机会与危险并存。攒够本钱后，他们把目光投向 Vice City。",
  summarySpoiler="包里的东西引来追兵，两人在 Starlet Motel 藏身。Moses 的偷车线让他们攒到约 $15,000。退房离开 Port Gellhorn 后，两人正式进军 Vice City。"),
 dict(n=3,titleEn="Tits Ass Drug Money",titleZh="毒资滚滚",region="Vice City",
  summaryNoSpoiler="抵达 Vice City 后，两人投靠 Boobie Ike 与 Dre'Quan，在毒品、珠宝与汽车的灰色生意里站稳脚跟。结识 Raul 后，一场针对贩毒集团银行的大劫案开始筹备。本章任务最多、开放度最高。",
  summarySpoiler="两人替 Boobie、Tyrone、Yasmani、Randy 等人办事积累资本与人脉，雕像与加密硬盘的来历逐渐浮现。Raul 带队抢劫 Sinfrontera National Bank——那是 La Polilla Negra 集团洗钱的银行。劫案成功但后患无穷，直接引爆第4章。"),
 dict(n=4,titleEn="Vice City, Baby",titleZh="罪恶都市宝贝",region="Vice City",
  summaryNoSpoiler="劫案之后两人试图过上好日子，却被各方势力、执法部门与旧账层层包围。Vice City 的繁华与危险同时达到顶点。一场机场大行动后，一切被打回原点。",
  summarySpoiler="集团、警方与合作伙伴多方施压，证据与背叛接连出现。VCIA 机场行动带来 $250,000 却也暴露行踪。Sunset 的转折后两人几乎失去一切，只能从零开始准备终局。"),
 dict(n=5,titleEn="Top of the World, Ma",titleZh="世界之巅，妈妈",region="Vice City与Leonida",
  summaryNoSpoiler="终局在 Vice City 与 Leonida 全境展开，两人为自由与家人做最后抉择。结局取决于关系、犯罪评价与家庭储蓄等多项长期积累。建议进本章前多存档。",
  summarySpoiler="官方收网行动与集团追杀同时到来，Protective Custody 中是否开枪、Fleming Key 大桥上是否 Swim for It 都决定命运。Family Savings 达到 $2,000,000 且关系与评价达标时，可达成最佳结局 Two Years Later。"),
]

# side: en,zh,ch,giver,note,loc,region,grid,anchor,missable
SIDE = [
 ("Pick Up Groceries","买菜",1,"Lucia","日常买菜小事，增进关系","Key Lento","Leonida Keys","K6","KeyLento",False),
 ("Buy Flowers","买花",1,"Lucia","给 Lucia 买花","Key Lento","Leonida Keys","K6","KeyLento",False),
 ("Buy Lucia a Necklace","给Lucia买项链",2,"Lucia","给 Lucia 买一条项链","Port Gellhorn","Port Gellhorn","E3","PortGellhorn",False),
 ("Get The Chop","理发",2,"Jason","去理发换造型","Port Gellhorn","Port Gellhorn","E3","PortGellhorn",False),
 ("Get Lucia's Clothes","衣服合身",2,"Lucia","给 Lucia 置办合身衣服","Port Gellhorn","Port Gellhorn","E3","PortGellhorn",False),
 ("Meditate with Lucia","与Lucia冥想",2,"Lucia","与 Lucia 一起冥想，会错过","Port Gellhorn","Port Gellhorn","E3","PortGellhorn",True),
 ("Find the Lost Drugs","找回丢失的毒品",2,"Moses","找回一批丢失的毒品","Port Gellhorn","Port Gellhorn","E3","PortGellhorn",False),
 ("Clock Out","下班",2,"—","下班打卡小插曲，会错过","Port Gellhorn","Port Gellhorn","E3","PortGellhorn",True),
 ("Ring the Bell!","按门铃",2,"—","按门铃的恶作剧，会错过","Port Gellhorn","Port Gellhorn","E3","PortGellhorn",True),
 ("Donnie's Lost Drugs","唐尼丢失的毒品",1,"Donnie Carter","帮 Donnie 找他弄丢的毒品","Leonida Keys","Leonida Keys","K6","Keys",False),
 ("Get a Gun","拿把枪",1,"Brian Heder","搞到一把枪防身","Key Lento","Leonida Keys","K6","KeyLento",False),
 ("Rob Avery's Pawn Shop","抢Avery当铺",3,"Yasmani","抢 Avery 的当铺","Vice City","Vice City","G7","ViceCity",False),
 ("Rob Kingpin Bowling","抢Kingpin保龄球馆",3,"Yasmani","抢 Kingpin 保龄球馆","Vice City","Vice City","G7","ViceCity",False),
 ("Impounded Vehicle","被扣车辆",3,"—","从扣车场取回被扣车辆","Vice City","Vice City","G7","ViceCity",False),
 ("Wyman's Classic Car Collection","怀曼经典车收藏",3,"Wyman","终极版内容：收集经典车","Vice City","Vice City","G7","ViceCity",False),
 ("Get Your Car Back","搞到你的车",3,"—","搞回属于自己的车（Get Your Wheels）","Vice City","Vice City","G7","ViceCity",False),
 ("Date Night!","约会",3,"Lucia","与 Lucia 的约会夜","Vice City","Vice City","G7","ViceCity",False),
 ("Bad Driver!","糟糕的司机",3,"—","糟糕司机的插曲，会错过","Vice City","Vice City","G7","ViceCity",True),
 ("Collect Felipe's Gift","领取Felipe的礼物",3,"Felipe","领取 Felipe 的礼物","Vice City","Vice City","G7","ViceCity",False),
 ("Dre'Quan's Gift","德雷宽的礼物",3,"Dre'Quan Priest","领取 Dre'Quan 的礼物","Jack of Hearts, Vice City","Vice City","G7","ViceCity",False),
 ("This Is a Free Call From...","这是免费电话",4,"—","一通免费电话，会错过","Vice City","Vice City","G7","ViceCity",True),
 ("That's Where the Money Is...","钱就在那儿",4,"—","钱藏匿地点的线索","Vice City","Vice City","G7","ViceCity",False),
]

# strangers: name,zh,ch,loc,region,grid,anchor,missions,note
STRANGERS = [
 ("Shirley","雪莉",1,"Leonida Keys","Leonida Keys","K6","Keys",["Get Shirley's Rum","Steal the Scooter"],"Steal the Scooter 会错过"),
 ("Cal Hampton","卡尔·汉普顿",1,"Key Lento","Leonida Keys","K6","KeyLento",["Cal's Conspiracy"],"任务名待核实"),
 ("Kenton Reese","肯顿·里斯",3,"Vice City","Vice City","G7","ViceCity",["Kenton's Requests"],"收集类，目标见 checklist"),
 ("Kirk","柯克",2,"Grassrivers","Grassrivers","F7","Grassrivers",["Skunk Apeology 101","Advanced Skunk Apeonomics"],"猿人传说线"),
 ("Dr. Merle","默尔医生",3,"Vice City","Vice City","G7","ViceCity",["Dr. Merle's Patients"],"任务名待核实"),
 ("Freddie","弗雷迪",3,"Vice City","Vice City","G7","ViceCity",["Freddie's Favors"],"任务名待核实"),
 ("Kyle","凯尔",3,"Ambrosia","Ambrosia","E5-E6","Ambrosia",["Aerial Application","Hazardous Materials","Buddy...?"],"农用飞机线"),
 ("Bret Vogel","布雷特·沃格尔",3,"Vice City","Vice City","G7","ViceCity",["Bret's Audition"],"任务名待核实"),
 ("Moses","摩西",2,"Watkins Auto Parts","Port Gellhorn","E3","PortGellhorn",["Daily Driver","Moses' Car Orders"],"偷车赚钱线"),
 ("Billy","比利",3,"Vice City","Vice City","G7","ViceCity",["Thrillbillies","Twist Wrist Smash Grab","Mall Rats","The Impaler","Hometown Heroes"],"极限运动线"),
 ("Missing Tourists","失踪游客",2,"Grassrivers","Grassrivers","F7","Grassrivers",["Missing Tourists"],"寻找失踪游客"),
 ("Scarlet","猩红",3,"Vice City","Vice City","G7","ViceCity",["Scarlet's Requests"],"任务名待核实"),
 ("Yago","亚戈",3,"Vice City","Vice City","G7","ViceCity",["Join a Street Race","Bumper to Bumper","Race Against Yago","Brother to Brother"],"Race Against Yago 会错过（限时）"),
 ("Andy","安迪",3,"Vice City","Vice City","G7","ViceCity",["Climbing the Cellerichain","Peach!","Read the Label","Puff Puff Pass"],"Cellerica 酒线"),
 ("Yasmani","亚斯曼尼",3,"Vice City","Vice City","G7","ViceCity",["Yasmani's Jewelry Jobs","Rob Avery's Pawn Shop","Rob Kingpin Bowling"],"珠宝/抢劫线人"),
 ("Randy","兰迪",3,"Balsero, Vice City","Vice City","G7","ViceCity",["Randy's Wish List","¡Dale Mamba!","Mansion Thrax","Delivery Day","Collect the Tempesta"],"愿望清单车线"),
 ("Tyrone","泰隆",3,"La Perle, Vice City","Vice City","G7","ViceCity",["Take Out Kitty Litter","Spin On This","Collect Tyrone's Gift"],"Kitty Litter 实验室线"),
 ("Dunk","邓克",3,"Vice City","Vice City","G7","ViceCity",["Dunk's Requests"],"任务名待核实"),
 ("Papa Audacity","帕帕·奥达西蒂",3,"Vice City","Vice City","G7","ViceCity",["The Unknown Stuntman","Trial by Tire","Quit Your Job Sell Your House","AudaCity Stunts","Catching a Whale","The Audacity"],"特技线"),
 ("Dodos Rising","渡渡鸟崛起",3,"Vice City","Vice City","G7","ViceCity",["Bring Out the Chimp","Sisters of the Sea","Twin Flames","Dodo Rise!"],"渡渡鸟线"),
 ("Eddie Acosta","埃迪·阿科斯塔",4,"Vice City","Vice City","G7","ViceCity",["Eddie's Requests"],"任务名待核实"),
 ("Pilot Pete","飞行员皮特",3,"VCIA","Vice City","H5-H6","VCIA",["The Last Mile I","The Last Mile II","The Last Mile III","The Last Mile IV","The Last Mile V"],"The Last Mile 五部曲"),
 ("Capri Police","卡普里警察",3,"Capri","Vice City","G6","Capri",["Capri Police Requests"],"任务名待核实"),
]

CHARACTERS = [
 ("Jason Duval","杰森·杜瓦","男主角","第1章","退伍后在 Leonida Keys 靠走私与杂活过活，与 Lucia 是恋人兼搭档。","终局命运取决于储蓄、关系与桥上抉择；最佳结局与 Lucia 两年后团聚。"),
 ("Lucia Caminos","露西亚·卡米诺斯","女主角","序章","刚出狱的 Lucia 头脑冷静、目标明确，一心为家人攒钱翻身。","Family Savings 的核心驱动者；结局分支中可能顶罪、逃亡或与 Jason 团聚。"),
 ("Tomás","托马斯","家人","第1章","Lucia 的家人，是她攒钱的动力之一。","其安危与 Family Savings 目标绑定。"),
 ("Brian Heder","布莱恩·赫德","船厂老板/老江湖","第1章","Key Lento 船厂老板，Jason 的雇主与半个长辈。","飞机货物决定 Cartel Heist 炸药量，后续立场成谜。"),
 ("Lori Heder","洛里·赫德","Brian 之妻","第3章","Brian 的妻子，与两人有聚餐交情。","Heder 一家的真实底细在后期揭晓。"),
 ("Cal Hampton","卡尔·汉普顿","朋友/阴谋论者","第1章","Jason 的朋友，沉迷阴谋论与监听。","破解不了加密硬盘，但指出 Brian 有门路。"),
 ("Donnie Carter","唐尼·卡特","Keys 混混","第1章","在 Keys 惹事不断的熟人。","其出事成为两人离开 Keys 的导火索之一。"),
 ("Mattia Tauro","马蒂亚·陶罗","势力人物","第4章","Vice City 地下势力的一员。","与终局势力博弈有关。"),
 ("Kat Rosselli","卡特·罗塞利","势力人物","第4章","Vice City 势力人物。","立场在后期反转。"),
 ("Aldo Méndez","阿尔多·门德斯","集团人物","第4章","与 La Polilla Negra 集团相关的人物。","Méndez's Deal 结局与他直接相关。"),
 ("Moses","摩西","偷车线人","第2章","Port Gellhorn 的汽车零件店老板，经营偷车生意。","第二章攒 $15,000 的主要渠道。"),
 ("Dre'Quan Priest","德雷宽·普里斯特","唱片厂牌主理人","第3章","在 Jack of Hearts 经营厂牌，Boobie 的手下。","引荐两人进入 Vice City 灰色圈子。"),
 ("Boobie Ike","Boobie Ike","夜店/地产大亨","第3章","Jack of Hearts 老板，Vice City 灰色生意大佬。","给两人公寓与活计，也把他们拖入深水。"),
 ("Real Dimez","Real Dimez","说唱组合","第3章","Dre'Quan 旗下女子说唱组合。","Top Billing / Cooties 与其演出相关。"),
 ("Mia Caminos","米娅·卡米诺斯","Lucia 之母","第3章","Lucia 的母亲，在 Vice City 做房地产。","South Leonida Real Estate 与 Lorena 汇款线源于她。"),
 ("Tyrone","泰隆","毒贩/收赃人","第3章","Boobie 的供货商，盯上新型毒品 Kitty Litter。","Here Kitty Kitty 后成为收赃人并经营实验室线。"),
 ("Yasmani","亚斯曼尼","珠宝抢劫线人","第3章","经营珠宝抢劫与收赃的线人。","珠宝店单店最高约 $25k，后期线人报酬 $10k。"),
 ("Raul Bautista","劳尔·包蒂斯塔","劫案策划者","第3章","老练的劫匪，策划 Sinfrontera 银行劫案。","Cartel Heist 的组织者，劫案后患的源头之一。"),
 ("Abe Gonzalez","阿贝·冈萨雷斯","执法/势力人物","第4章","与官方行动相关的人物。","Operation Savage Glory 与其有关。"),
 ("Giorgio Gallo","乔治·加洛","势力人物","第4章","Vice City 势力人物。","终局博弈的一方。"),
]

ENDINGS = [
 ("Two Years Later","两年后","Relationship 达到 Hot Together；双人 Criminal Profile 为 Professional/Hardened；Family Savings 存满 $2,000,000；另备 $150,000 checking；Protective Custody 不开枪；桥上 Swim for It 后选 Exit","两年后两人与家人团聚，过上安稳生活，为最佳结局","best"),
 ("Jason Takes the Fall","杰森顶罪","储蓄或关系未达最佳标准，但关键抉择中选择让 Jason 承担罪名","Jason 顶罪入狱，Lucia 与家人得以保全","good"),
 ("Jason Escapes with Rocco","杰森带Rocco逃走","逃亡路线成立但储蓄/关系不足以达成最佳结局","Jason 带 Rocco 逃离 Leonida，与 Lucia 分开","good"),
 ("Failed Escape","逃亡失败","桥上逃亡条件不足（储蓄/评价/关系未达标）仍强行 Swim for It","逃亡失败，两人被捕或付出惨重代价","bad"),
 ("No Surrender","绝不投降","Protective Custody 中开枪并拒绝投降","与执法正面冲突，走向惨烈结局","bad"),
 ("Méndez's Deal","门德斯的交易","接受 Aldo Méndez 的交易条件","保命但被集团控制，自由尽失","bad"),
 ("Defend Jason","掩护杰森","终局选择掩护 Jason 而非共同逃亡","Lucia 掩护 Jason，自己陷入绝境","bad"),
 ("Stay Down","按兵不动","桥上选择 Stay Down 不逃亡且储蓄不足","被捕收场，Family Savings 计划破产","bad"),
]

MONEY = [
 ("第1章","Keys 杂活 + 搜刮，优先存入 Family Savings","存满 $5,000","存入不可取出，是结局阶梯第一级"),
 ("第2章","Moses 偷车线（Watkins Auto Parts）","攒 $15,000","第二章主要收入，别乱花"),
 ("第3章","Yasmani 珠宝店抢劫","单店最高约 $25k","三家珠宝店，练保险箱与 Snap Gun"),
 ("第3章","Randy 愿望清单车辆","每辆数千至上万","Steal the Zorrusso 后开启，保持车况"),
 ("第3章","Tyrone Kitty Litter 实验室","每处约 $2,000–$2,500","Take Out Kitty Litter 共多处"),
 ("第3章","The Cartel Heist 完美劫案","$150,000（普通 $100,000）","先存档，Hidden Charges 炸药拉满"),
 ("第4章","大银行金库抢劫","$65k–$205k","第4章后开放，单次大额"),
 ("第4章","Yasmani 线人报酬","$10k","Dirty Work 前后"),
 ("第4章","VCIA Takedown","$250,000","第4章最大单笔，先存档"),
 ("目标阶梯","Family Savings 阶梯存入","5k / 15k / 100k / 500k / 1m / 2m","存入不可取出，2m 为最佳结局门槛"),
 ("终局准备","另备 checking 账户现金","$150,000","最佳结局除 2m 外还需此款"),
 ("通用","小银行/当铺/保龄球馆抢劫与销赃","数千/次","Credit Check 后解锁小银行，赃物找 Tyrone/Yasmani"),
]

REGIONS = [
 ("Vice City","罪恶都市","G7","Leonida 最大城市，Ocean Beach、Downtown、Crosstown、VCIA 机场所在，第3–5章主舞台。","第3/4/5章"),
 ("Leonida Keys","Leonida 群岛","K6 / L3","南部群岛，Key Lento、Southwind/Mile Zero、Fleming Key 大桥所在。","第1/5章"),
 ("Port Gellhorn","盖尔霍恩港","E3","西岸衰败海滨小城，Starlet Motel、Watkins Auto Parts 所在。","第2章"),
 ("Grassrivers","草河沼泽","F7","中南部沼泽湿地，游客中心与鳄鱼栖息地。","第1/2章"),
 ("Ambrosia","安布罗西亚","E5-E6","中部农业小镇，Lake Leonida 西侧。","第3章起探索"),
 ("Mount Kalaga","卡拉加山","C5","北部山地，Watson Bay 与 Belville 方向的内陆高地。","探索/收集"),
]

CHECKLIST = [
 ("主线任务",91,"5章 22/11/26/25/7"),
 ("可选任务",100,"支线+陌生人等可选内容"),
 ("帮派据点",39,"清理帮派据点"),
 ("银行抢劫",22,"小银行+大银行"),
 ("Smash 破坏",34,"Smash 类收集/破坏"),
 ("Stick-ups 持械抢劫",50,"便利店等 Stick-ups"),
 ("销赃额度",100000,"累计销赃金额目标（美元）"),
 ("Kenton 请求",5,"Kenton Reese 线（共7，目标5）"),
 ("水下收集",33,"水下沉船/宝藏"),
 ("卡牌收集",15,"卡牌（共18，目标15）"),
 ("WAiNK 拍照",100,"WAiNK 景点（共108，目标100）"),
 ("杂志收集",30,"杂志（共34，目标30）"),
 ("风格/造型",70,"风格项目（共79，目标70）"),
 ("火烈鸟",100,"火烈鸟收集（共125，目标100）"),
 ("竞速",30,"竞速赛事（共40，目标30）"),
 ("射击挑战",42,"射击场挑战"),
 ("特技跳跃",300,"特技（共397，目标300）"),
 ("支线任务",22,"本数据 side 列表"),
 ("陌生人组",23,"Strangers & Freaks 组数"),
 ("Family Savings",2000000,"最佳结局储蓄门槛（美元）"),
 ("Checking 储备",150000,"终局另备现金（美元）"),
 ("珠宝店抢劫",3,"Yasmani 三家珠宝店"),
 ("Kitty Litter 实验室",20,"Tyrone 实验室清理"),
 ("Randy 愿望清单车",10,"愿望清单车辆（数量待核实）"),
 ("信号塔炸药",3,"Hidden Charges 三座塔"),
 ("结局解锁",8,"8个结局全解锁"),
 ("人物图鉴",20,"主要人物"),
 ("区域探索",6,"六大区域"),
 ("经典车收藏",1,"Wyman 收藏（终极版）"),
 ("完美劫案",1,"Cartel Heist 完美达成 $150k"),
]

MISSABLES = [
 ("Meditate with Lucia","与Lucia冥想",2,"离开 Port Gellhorn 前"),
 ("Clock Out","下班",2,"第2章结束前"),
 ("Ring the Bell!","按门铃",2,"第2章结束前"),
 ("Bad Driver!","糟糕的司机",3,"第3章推进后消失"),
 ("This Is a Free Call From...","这是免费电话",4,"第4章窗口期内"),
 ("Steal the Scooter (Shirley)","偷踏板车（雪莉）",1,"离开 Leonida Keys 前"),
 ("Race Against Yago","与亚戈竞速",3,"沙漏标记出现后限时"),
 ("Dubious Provenance 后续 / Monty's 1922","雕像后续/蒙蒂的枪",3,"第3章结束前 / The Missing Link 结束前"),
]

SOURCES = [
 ("VAAGAME","https://vaagame.com"),
 ("grandtheft.fyi","https://grandtheft.fyi"),
 ("KeenGamer","https://www.keengamer.com"),
 ("PowerPyx","https://www.powerpyx.com"),
 ("openleonida","https://openleonida.com"),
 ("playnesta","https://playnesta.com"),
 ("gtaviceguides","https://gtaviceguides.com"),
 ("gtanswers","https://gtanswers.com"),
]

def build():
    missions = []
    per_ch = {}
    for (ch,en,zh,role,note,loc,region,grid,prec,anchor,tags,reward,unlock,tip) in M:
        per_ch[ch] = per_ch.get(ch, 0) + 1
        idx = per_ch[ch]
        x, y = xy(anchor)
        missions.append(dict(id=f"m{ch}-{idx}",ch=ch,idx=idx,en=en,zh=zh,role=role,
            note=note,loc=loc,region=region,grid=grid,precision=prec,x=x,y=y,
            tags=tags,reward=reward,unlock=unlock,tip=tip))
    side = []
    for i,(en,zh,ch,giver,note,loc,region,grid,anchor,miss) in enumerate(SIDE,1):
        x,y = xy(anchor)
        side.append(dict(id=f"s{i}",en=en,zh=zh,ch=ch,giver=giver,note=note,loc=loc,
            region=region,grid=grid,x=x,y=y,missable=miss))
    strangers = []
    for i,(name,zh,ch,loc,region,grid,anchor,ms,note) in enumerate(STRANGERS,1):
        x,y = xy(anchor)
        strangers.append(dict(id=f"g{i}",name=name,zh=zh,ch=ch,loc=loc,region=region,
            grid=grid,x=x,y=y,missions=ms,note=note))
    return dict(
        chapters=CHAPTERS, missions=missions, side=side, strangers=strangers,
        characters=[dict(name=a,zh=b,role=c,first=d,desc=e,spoiler=f) for a,b,c,d,e,f in CHARACTERS],
        endings=[dict(name=a,zh=b,cond=c,result=d,tier=e) for a,b,c,d,e in ENDINGS],
        money=[dict(stage=a,method=b,pay=c,note=d) for a,b,c,d in MONEY],
        regions=[dict(name=a,zh=b,grid=c,desc=d,acts=e) for a,b,c,d,e in REGIONS],
        checklist=[dict(id=f"c{i}",name=a,target=b,note=c) for i,(a,b,c) in enumerate(CHECKLIST,1)],
        missables=[dict(name=a,zh=b,ch=c,deadline=d) for a,b,c,d in MISSABLES],
        sources=[dict(name=a,url=b) for a,b in SOURCES],
    )

if __name__ == "__main__":
    data = build()
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data.js")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write("window.GTA_DATA = ")
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write(";\n")
    from collections import Counter
    print("missions", len(data["missions"]), Counter(m["ch"] for m in data["missions"]))
    print("precision", Counter(m["precision"] for m in data["missions"]))
    print("side", len(data["side"]), "strangers", len(data["strangers"]),
          "characters", len(data["characters"]), "endings", len(data["endings"]),
          "checklist", len(data["checklist"]))
    print("wrote", os.path.normpath(out), os.path.getsize(out), "bytes")
