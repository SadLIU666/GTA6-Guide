# GTA6 攻略 · Leonida 指南（Windows 版 v1.2.0）

Tauri 2 + Rust 后端的 Windows 桌面软件，「Leonida 黄昏」液态玻璃界面：
暖橙/蜜桃柔焦背景，玻璃只用于侧栏、顶栏、地图控件与详情检查器（深暖棕半透明玻璃 + 白字，
backdrop blur + 边缘高光 + SVG 位移折射近似；玻璃折射为近似效果，非真光学折射）。

## 安装与运行

- 安装版：`GTA6-Guide_1.2.0_x64-setup.exe`（NSIS，当前用户安装，简体中文界面，约 41 MiB）
- 便携版：`GTA6-Guide_1.2.0_portable.zip`（解压后双击 `GTA6攻略.exe`，内含 WebView2Loader.dll，
  两文件放同一目录；需系统带 WebView2 运行时，Win11 自带）。
  若提示缺 WebView2Loader.dll 请确认 zip 已完整解压、两文件在同一目录
- 安装包未做代码签名，Windows SmartScreen 可能提示「已保护你的电脑」，
  点「更多信息 → 仍要运行」即可。介意的话先用便携版。
- 进度兼容 v1.1 的 `state.json`，升级不丢进度。

## v1.2.0 十项优化

1. **精确坐标**：原 68 个区域近似主线标记全部升级——49 个精确坐标 + 19 个地点级定位
   （其中 2 个无可靠参考点、只有地点描述），区域近似清零。主线整体 72 精确 + 19 地点级。
   坐标来自 GTA6Help 开放地图数据（gtavimap/game_files，CC BY 4.0），与游戏内坐标系一致，
   每关检查器里有坐标说明与来源。
2. **收集品图层**：6 类共 853 个点位——可卡因火烈鸟 125/125、WAiNK 108/108、水下发现 33/33、
   Kenton 宝藏 7/7、收集卡牌 481 个刷出点（480 张/18 套）、杂志书籍 99 个刷出点（34 个计数单位）。
   地图上按类开关、点开勾选；火烈鸟/WAiNK/水下/Kenton 勾选数联动 100% 清单计数
   （取手动与勾选较大值）；卡牌/杂志是刷出点计数，不冒充套数/标题数，清单仍手动记。
3. **每关详细打法**：91 关全部分步流程（3–6 步）+ 失败/注意条件，57 关有推荐武器/车辆，
   奖励金额分歧已标注（如 Cartel Heist 完美 $150k/紧急 $100k vs 固定 $120k 两说）。
   主源 AllAboutGTA 逐关页，另 KeenGamer、grandtheft.fyi 等交叉核对，每关附来源链接。
4. **小窗陪玩模式**：顶栏「🪟 小窗陪玩」或全局快捷键 `Ctrl+Alt+G` 呼出置顶小窗（380×520），
   显示下一个未完成任务、小地图定位、标记完成，遵守防剧透；快捷键被占用时按钮仍可用。
5. **拼音搜索**：Ctrl+K 与任务/支线筛选支持全拼与首字母（如 `zuie`/`zeds` → 罪恶都市），
   拼音表覆盖数据内全部 1343 个汉字。
6. **夜间地图**：地图筛选栏「🌙 夜色（滤镜）」——是滤镜夜色效果，**非游戏夜图瓦片**，界面已标注。
7. **路线规划**：地图开「🧭 路线规划」后点标记加入路线，自动按直线距离最近邻排序连线编号，
   可清除；是直线排序，**非道路导航**。
8. **包体积瘦身**：1685 张地图瓦片 + 海报图转 WebP（q80–85），素材 71.3 MiB → 38.6 MiB；
   安装包 71.9 MiB → 41.2 MiB，便携 zip 69.7 MiB → 39.2 MiB。街道级放大清晰度截图见 screenshots-v12/。
9. **自动更新**：默认更新源为本仓库最新 Release 的 `update.json`
   （https://github.com/SadLIU666/GTA6-Guide/releases/latest/download/update.json），
   「设置 · 更新」里可改成自建清单地址（格式 `{"version","url","sha256","notes"}`）；
   检查后下载并校验 SHA256 才提示安装，不自动运行。
10. **进度互通**：导出同时写入空间版 ID（m-章-序 / s-序 / g-序 / c-序）与本软件 ID；
    导入自动识别两套口径，策略可选「合并取并集」（默认）或「覆盖」。

## 功能（沿用并增强）

- 总览/剧情双模式/20 人物/91 主线全表/22 支线/23 陌生人组/8 结局自查/赚钱差额/100% 计数
- 地图：游戏内 Day 瓦片（WebP 本地打包，离线可用）+ 中文标注层，可切换官方海报
  （5775×7900 分级加载）；136 任务标记 + 853 收集品点位；防剧透覆盖新图层与小窗
- 全局搜索 Ctrl+K（中英/地点/拼音）；进度 Rust 持久化 `state.json`（原子写）

## 数据口径与来源

- 主线 91 口径（22/11/26/25/7），Tyrone 单列则 92；结局 8 为攻略站展开口径、名称非官方；
  中文任务名为译名
- 地图瓦片 gtadb.org（CC BY 4.0）经 gta6lore.com 打包，画作 © Rockstar Games；
  坐标/收集品 GTA6Help 开放数据（CC BY 4.0，gtavimap/game_files）；
  打法 AllAboutGTA、KeenGamer、grandtheft.fyi、PowerPyx 等，每关附源
- 本软件为非官方攻略工具，GTA 商标归 Rockstar Games / Take-Two Interactive

## 验证状态

- 前端截图验收（screenshots-v12/）：总览/收集品图层/路线规划/夜间模式/小窗（前端渲染）/
  设置/任务详情，无控制台报错；拼音、收集勾选联动、路线排序、导入 ID 映射已脚本实测
- Rust `cargo check --target x86_64-pc-windows-gnu` 与 NSIS 打包成功
- 未在 Win11 虚拟机/真机实装验证（Linux 交叉编译）；全局快捷键与小窗置顶待真机确认


## 从源码构建

仓库内是文本源码（前端、Rust、数据、工具脚本）。地图瓦片（`src/tiles/`，1685 张 WebP）
与海报图、图标、截图等二进制素材体积大，未逐个提交进仓库，完整素材在 Release 的
`GTA6-Guide-source.zip` 源码包里：解压后把 `src/tiles/`、`src/*.webp`、
`src-tauri/icons/` 放回对应位置即可构建。

构建环境：Node.js + Rust（stable）+ Tauri CLI 2。

```bash
npm install
npx tauri build --bundles nsis   # Windows 本机
# Linux 交叉编译 Windows（需 mingw-w64 与 x86_64-pc-windows-gnu target）：
npx tauri build --target x86_64-pc-windows-gnu --bundles nsis
```

## 声明

非官方粉丝攻略工具，与 Rockstar Games / Take-Two Interactive 无关；
Grand Theft Auto 及相关商标、地图画作 © Rockstar Games。
中文地名标注为自绘矢量覆盖层，中文任务名为译名；
任务/结局计数存在攻略站口径分歧，软件内已标注。
