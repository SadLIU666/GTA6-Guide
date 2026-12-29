/* GTA6 攻略 · Leonida 指南 — 前端逻辑
   持久化走 Rust Tauri commands（load_state/save_state/export_progress/import_progress），
   数据落在应用数据目录 state.json；仅在浏览器预览（无 Tauri）时回退 localStorage。 */
"use strict";
const D = window.GTA_DATA;
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt$ = n => "$" + Number(n||0).toLocaleString("en-US");
const invoke = window.__TAURI__?.core?.invoke;
const DEFAULT_UPDATE_URL = "https://github.com/SadLIU666/GTA6-Guide/releases/latest/download/update.json";

let S = { done:{}, fav:{}, spoiler:false, savings:0, checking:0, counts:{}, endingCheck:{}, view:"overview",
  collectDone:{}, collectCats:[], route:[], mapNight:false, updateUrl:DEFAULT_UPDATE_URL, importMode:"union",
  fontScale:1, mirrors:null, mirrorMode:"auto", trophyDone:{}, dataVersion:"内置" };
let saveTimer = null;
async function loadState(){
  try{
    if(invoke){ const v = await invoke("load_state"); if(v && typeof v==="object") S = {...S, ...v}; if(!S.updateUrl) S.updateUrl=DEFAULT_UPDATE_URL; }
    else { const v = JSON.parse(localStorage.getItem("gta6-guide-state")||"{}"); S = {...S, ...v}; if(!S.updateUrl) S.updateUrl=DEFAULT_UPDATE_URL; }
  }catch(e){ toast("读取进度失败：" + e); }
}
function saveState(){
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try{
      if(invoke) await invoke("save_state", { state: S });
      else localStorage.setItem("gta6-guide-state", JSON.stringify(S));
    }catch(e){ toast("保存失败：" + e); }
  }, 250);
}
let toastTimer=null;
function toast(msg){
  const t=$("#toast"); t.textContent=msg; t.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.add("hidden"),2600);
}

/* ---------- 派生数据 ---------- */
const missionsById = Object.fromEntries(D.missions.map(m=>[m.id,m]));
const sideById = Object.fromEntries(D.side.map(m=>[m.id,m]));
const strangerById = Object.fromEntries(D.strangers.map(m=>[m.id,m]));
const chapterOf = n => D.chapters.find(c=>c.n===n);
const isHidden = m => !S.spoiler && m.ch>=4;
const progress = () => {
  const main = D.missions.filter(m=>S.done[m.id]).length;
  const side = D.side.filter(m=>S.done[m.id]).length;
  const strg = D.strangers.filter(m=>S.done[m.id]).length;
  const hund = D.checklist.filter(c=>effectiveCount(c)>=c.target).length;
  return { main, side, strg, hund,
    mainTotal:D.missions.length, sideTotal:D.side.length,
    strgTotal:D.strangers.length, hundTotal:D.checklist.length };
};
const nextMission = () => D.missions.find(m=>!S.done[m.id]);
/* ---------- 收集品 ---------- */
let COLLECT = D.collectibles || [];
const collectById = {};
COLLECT.forEach(c=>c.points.forEach(pt=>collectById[pt.id]={...pt,cat:c}));
const collectedCount = cat => cat.points.filter(pt=>S.collectDone[pt.id]).length;
const effectiveCount = c => {
  const cat = COLLECT.find(x=>x.checklistId===c.id);
  return Math.max(S.counts[c.id]||0, cat&&!cat.spawnOnly?collectedCount(cat):0);
};
/* ---------- 拼音搜索（全拼+首字母） ---------- */
const PY = window.PINYIN || {};
function pyForms(text){
  let full="", init="";
  for(const ch of String(text||"")){
    const p = PY[ch];
    if(p){ full+=p; init+=p[0]; }
    else if(/[a-z0-9]/i.test(ch)){ full+=ch.toLowerCase(); init+=ch.toLowerCase(); }
  }
  return [full,init];
}
function textMatch(hay, q){
  if(!q) return true;
  q = q.trim().toLowerCase().replace(/\s+/g,"");
  if(String(hay).toLowerCase().replace(/\s+/g,"").includes(q)) return true;
  if(!/^[a-z0-9]+$/.test(q)) return false;
  const [full,init] = pyForms(hay);
  return full.includes(q) || init.includes(q);
}

/* ---------- 导航 ---------- */
const NAV = [
  ["overview","🏠","总览"],["story","🎬","剧情"],["missions","🩷","主线任务"],["map","🗺️","地图标记"],
  ["side","⭐","支线 · 陌生人"],["catalog","🚗","图鉴 · 房产"],["trophies","🏆","奖杯成就"],["pcmods","🖥️","PC 游玩与 MOD"],["endings","🏁","结局"],["money","💰","赚钱储蓄"],["hundred","💯","100% 清单"],["settings","⚙️","设置 · 更新"],
];
function renderNav(){
  const p = progress();
  const counts = { missions:`${p.main}/${p.mainTotal}`,
    side:`${p.side+p.strg}/${p.sideTotal+p.strgTotal}`, hundred:`${p.hund}/${p.hundTotal}`,
    map:`${D.missions.length+D.side.length+D.strangers.length+COLLECT.reduce((a,c)=>a+c.points.length,0)}` };
  $("#nav").innerHTML = NAV.map(([v,ico,label]) =>
    `<button class="nav-item ${S.view===v?"active":""}" data-view="${v}">
       <span class="n-ico">${ico}</span><span class="n-label">${label}</span>
       ${counts[v]?`<span class="n-count">${counts[v]}</span>`:""}</button>`).join("");
  $$("#nav .nav-item").forEach(b=>b.onclick=()=>go(b.dataset.view));
  $("#sideProgress").innerHTML =
    `主线 ${p.main}/${p.mainTotal} · 支线 ${p.side}/${p.sideTotal}<br>陌生人 ${p.strg}/${p.strgTotal} · 100% ${p.hund}/${p.hundTotal}`;
  const pct = Math.round(p.main/p.mainTotal*100);
  $("#ringText").textContent = pct + "%";
  $("#ringFg").style.strokeDashoffset = 113 - 113*p.main/p.mainTotal;
  const sw = $("#spoilerSwitch"); sw.setAttribute("aria-checked", S.spoiler ? "true":"false");
}
function go(view){ S.view = view; saveState(); render(); $("#content").scrollTop = 0; }

/* ---------- 通用片段 ---------- */
const head = (title, sub) => `<div class="view-head"><div class="view-title">${title}</div><div class="view-sub">${sub}</div></div>`;
const sourcesHtml = () => `<footer class="sources">数据来源与口径：主线采用 91 个必做任务口径（22/11/26/25/7），把 Tyrone 短场景单列则为 92；结局名称为攻略站展开口径、非官方命名；中文任务名为译名；地图默认游戏内暂停菜单 Day 瓦片（gtadb.org 瓦片合集 CC BY 4.0，经 gta6lore.com 打包，画作 © Rockstar Games），可切换 Rockstar 官方海报；区域标记为近似位置，不代表精确点位；收集品点位与精确坐标构成见地图图层与 README；夜色模式为滤镜效果，非游戏夜图瓦片。<br>` +
  D.sources.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noreferrer">${esc(s.name)}</a>`).join(" · ") +
  `<br>GTA / Grand Theft Auto 为 Rockstar Games 商标，本软件为非官方攻略工具。</footer>`;
function missionRow(m, kind="main"){
  const hidden = isHidden(m);
  const done = !!S.done[m.id], fav = !!S.fav[m.id];
  const tags = (m.tags||[]).map(t=>`<span class="chip ${/不归点|警告|限时/.test(t)?"warn":/劫案/.test(t)?"pink":""}">${esc(t)}</span>`).join("");
  return `<div class="mission ${done?"done":""} ${selId===m.id?"selected":""}" data-id="${m.id}">
    <button class="check ${done?"on":""}" data-act="check" aria-label="标记完成">${done?"✓":""}</button>
    <div class="m-main" data-act="open">
      <div class="m-title"><span class="m-idx">${kind==="main"?`第${m.ch}章 · ${m.idx}`:kind==="side"?`支线 · 第${m.ch}章`:`陌生人 · 第${m.ch}章`}</span>
      ${hidden?`<span class="m-en hidden-name">第${m.ch}章任务</span><span class="chip warn">防剧透已隐藏</span>`
              :`<span class="m-en">${esc(m.en||m.name)}</span><span class="m-zh">${esc(m.zh)}</span>`}</div>
      ${hidden?"":`<div class="m-note">${esc(m.note||"")}</div>
      <div class="m-meta">
        ${m.role?`<span class="chip teal">${esc(m.role)}</span>`:""}
        ${m.giver?`<span class="chip teal">委托：${esc(m.giver)}</span>`:""}
        <span class="chip">📍 ${esc(m.loc)} · ${esc(m.region)} · 网格 ${esc(m.grid)}</span>
        ${m.precision==="area"?`<span class="chip warn">区域位置 · 近似</span>`:""}
        ${m.missable?`<span class="chip warn">⏳ 会错过</span>`:""}${tags}
      </div>`}
    </div>
    <div class="m-actions">
      <button class="mini-btn" data-act="map">📍 在地图看</button>
      <button class="mini-btn ${fav?"fav-on":""}" data-act="fav">${fav?"★ 已收藏":"☆ 收藏"}</button>
    </div></div>`;
}
function bindRows(root, kindOf){
  $$(".mission", root).forEach(row=>{
    const id = row.dataset.id;
    row.addEventListener("click", e=>{
      const act = e.target.closest("[data-act]")?.dataset.act;
      if(act==="check"){ S.done[id]=!S.done[id]; if(!S.done[id]) delete S.done[id]; saveState(); render(false); if(selId===id) openInspector(id); }
      else if(act==="fav"){ S.fav[id]=!S.fav[id]; if(!S.fav[id]) delete S.fav[id]; saveState(); render(false); }
      else if(act==="map"){ showOnMap(id); }
      else openInspector(id);
    });
  });
}

/* ---------- 总览 ---------- */
function viewOverview(){
  const p = progress(), nx = nextMission();
  const chCards = D.chapters.map(c=>{
    const list = D.missions.filter(m=>m.ch===c.n), done = list.filter(m=>S.done[m.id]).length;
    const hide = !S.spoiler && c.n>=4;
    return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline">
      <b>第${c.n}章</b><span class="chip">${esc(c.region)}</span></div>
      <div style="font-size:18px;font-weight:900;margin-top:8px">${hide?`<span class="hidden-name">${esc(c.titleEn)}</span>`:esc(c.titleEn)} <span style="color:var(--ink2);font-size:14px">${hide?"":esc(c.titleZh)}</span></div>
      <div class="bar"><i style="width:${done/list.length*100}%"></i></div>
      <div class="stat-label">${done}/${list.length} 个主线任务</div></div>`;
  }).join("");
  return head("Leonida 黄昏 · 攻略总览","Jason 与 Lucia 的故事横跨五章、91 个主线任务。先看继续进度，迷路了就点任务的「在地图看」。") + `
  <div class="grid cols4">
    <div class="card"><div class="stat-num">${p.main}<span style="font-size:17px;color:var(--ink2)">/${p.mainTotal}</span></div><div class="stat-label">主线任务</div><div class="bar"><i style="width:${p.main/p.mainTotal*100}%"></i></div></div>
    <div class="card"><div class="stat-num">${p.side}<span style="font-size:17px;color:var(--ink2)">/${p.sideTotal}</span></div><div class="stat-label">支线任务</div><div class="bar teal"><i style="width:${p.side/p.sideTotal*100}%"></i></div></div>
    <div class="card"><div class="stat-num">${p.strg}<span style="font-size:17px;color:var(--ink2)">/${p.strgTotal}</span></div><div class="stat-label">陌生人任务线</div><div class="bar teal"><i style="width:${p.strg/p.strgTotal*100}%"></i></div></div>
    <div class="card"><div class="stat-num">${p.hund}<span style="font-size:17px;color:var(--ink2)">/${p.hundTotal}</span></div><div class="stat-label">100% 清单项目</div><div class="bar"><i style="width:${p.hund/p.hundTotal*100}%"></i></div></div>
  </div>
  <div class="section-title">▶ 继续进度</div>
  ${nx ? `<div class="card" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">
      <div style="flex:1;min-width:260px"><div class="chip pink">下一个未完成主线 · 第${nx.ch}章</div>
      <div style="font-size:23px;font-weight:900;margin-top:9px">${isHidden(nx)?`<span class="hidden-name">${esc(nx.en)}</span>`:esc(nx.en)} <span style="color:var(--ink2);font-size:16px">${isHidden(nx)?"":esc(nx.zh)}</span></div>
      <div style="margin-top:7px;color:#6d4a2f;line-height:1.7">${isHidden(nx)?"开启右上角「显示剧透」后可见详情。":esc(nx.note)}</div>
      <div class="m-meta"><span class="chip">📍 ${esc(nx.loc)} · ${esc(nx.region)} · 网格 ${esc(nx.grid)}</span>${nx.role?`<span class="chip teal">${esc(nx.role)}</span>`:""}</div></div>
      <div style="display:flex;flex-direction:column;gap:9px">
        <button class="btn" id="nextOpen">查看详情</button>
        <button class="btn ghost" id="nextMap">📍 在地图看</button>
      </div></div>`
    : `<div class="card">🎉 主线已全部勾选完成，去 100% 清单收尾吧。</div>`}
  <div class="section-title">五章进度</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">${chCards}</div>
  <div class="section-title">⚠️ 先记住三件事</div>
  <div class="grid cols3">
    <div class="card"><b>没有任务重玩</b><p style="margin-top:8px;line-height:1.8;color:#5d3d24">每章开头和结尾各留一个手动存档，不归点之前尤其要存。</p></div>
    <div class="card"><b>钱要存进家庭储蓄</b><p style="margin-top:8px;line-height:1.8;color:#5d3d24">第一章结束口袋现金清零，先存满 $5,000；最佳结局要存满 $2,000,000。</p></div>
    <div class="card"><b>沙漏任务先做</b><p style="margin-top:8px;line-height:1.8;color:#5d3d24">8 个可选任务会错过，地图上带沙漏的一出现就先清掉。</p></div>
  </div>` + sourcesHtml();
}
function bindOverview(){
  const nx = nextMission(); if(!nx) return;
  $("#nextOpen")?.addEventListener("click",()=>openInspector(nx.id));
  $("#nextMap")?.addEventListener("click",()=>showOnMap(nx.id));
}

/* ---------- 剧情 ---------- */
function viewStory(){
  const chs = D.chapters.map(c=>{
    const hide = !S.spoiler && c.n>=4;
    return `<div class="card story-card"><div style="display:flex;gap:9px;flex-wrap:wrap">
      <span class="chip pink">第${c.n}章</span><span class="chip">${esc(c.region)}</span></div>
      <h3 style="font-size:20px;margin:11px 0 9px">${hide?`<span class="hidden-name">${esc(c.titleEn)}</span>`:esc(c.titleEn)} ${hide?"":esc(c.titleZh)}</h3>
      <p>${esc(S.spoiler?c.summarySpoiler:c.summaryNoSpoiler)}</p></div>`;
  }).join("");
  const people = D.characters.map(p=>`<div class="card person">
    <span class="p-name">${esc(p.name)}</span><span class="p-zh">${esc(p.zh)} · ${esc(p.role)} · 首次登场：${esc(p.first)}</span>
    <p>${esc(p.desc)}</p>
    ${S.spoiler&&p.spoiler?`<div class="spoiler-box">🔓 剧透：${esc(p.spoiler)}</div>`:""}</div>`).join("");
  return head("剧情与人物", S.spoiler?"全剧透模式已开启：章节梗概与人物命运全部展开。":"无剧透模式：只讲 premise 与人物身份，第四、五章标题已隐藏。想看全剧透打开右上角开关。")
    + `<div class="grid cols2">${chs}</div><div class="section-title">主要人物（${D.characters.length}）</div><div class="grid cols2">${people}</div>` + sourcesHtml();
}

/* ---------- 主线任务 ---------- */
let mFilter = { ch:0, role:"", q:"", onlyUndone:false, onlyMiss:false, onlyFav:false };
function viewMissions(){
  const roles = ["", "Jason", "Lucia", "Jason与Lucia"];
  let list = D.missions.filter(m=>{
    if(mFilter.ch && m.ch!==mFilter.ch) return false;
    if(mFilter.role && m.role!==mFilter.role) return false;
    if(mFilter.onlyUndone && S.done[m.id]) return false;
    if(mFilter.onlyFav && !S.fav[m.id]) return false;
    if(mFilter.onlyMiss && !(m.tags||[]).some(t=>/不归点|会错过|限时/.test(t))) return false;
    if(mFilter.q){
      if(isHidden(m)) return false;
      if(!textMatch(`${m.en} ${m.zh} ${m.loc} ${m.region}`, mFilter.q)) return false;
    }
    return true;
  });
  const groups = D.chapters.map(c=>{
    const items = list.filter(m=>m.ch===c.n); if(!items.length) return "";
    const hide = !S.spoiler && c.n>=4;
    return `<div class="section-title">第${c.n}章 · ${hide?`<span class="hidden-name">${esc(c.titleEn)}</span>`:esc(c.titleEn)+" "+esc(c.titleZh)}
      <span class="chip">${esc(c.region)}</span><span class="chip teal">${items.filter(m=>S.done[m.id]).length}/${items.length}</span></div>`
      + items.map(m=>missionRow(m)).join("");
  }).join("");
  return head("主线任务全表","5 章 91 个必做任务（22/11/26/25/7）。粉色标记推进剧情；点任务看详情，点「在地图看」定位地点。") + `
  <div class="toolbar">
    <input class="search-input" id="mq" placeholder="搜任务中英文 / 地点 / 拼音…" value="${esc(mFilter.q)}">
    ${[0,1,2,3,4,5].map(n=>`<button class="chip-btn ${mFilter.ch===n?"active":""}" data-ch="${n}">${n?"第"+n+"章":"全部章节"}</button>`).join("")}
    ${roles.map(r=>`<button class="chip-btn ${mFilter.role===r?"active":""}" data-role="${r}">${r||"全部角色"}</button>`).join("")}
    <button class="chip-btn ${mFilter.onlyUndone?"active":""}" id="fUndone">只看未完成</button>
    <button class="chip-btn ${mFilter.onlyMiss?"active":""}" id="fMiss">不归点/限时</button>
    <button class="chip-btn ${mFilter.onlyFav?"active":""}" id="fFav">★ 收藏</button>
    <span class="spacer"></span><span class="chip">${list.length} 条</span>
  </div>` + (groups || `<div class="card empty">没有符合条件的任务，换个筛选试试。</div>`) + sourcesHtml();
}
function bindMissions(){
  const q=$("#mq"); q.addEventListener("input",()=>{ mFilter.q=q.value.trim();
    const pos=q.selectionStart; render(false); const nq=$("#mq"); nq.focus(); nq.setSelectionRange(pos,pos); });
  $$("[data-ch]").forEach(b=>b.onclick=()=>{mFilter.ch=+b.dataset.ch;render(false)});
  $$("[data-role]").forEach(b=>b.onclick=()=>{mFilter.role=b.dataset.role;render(false)});
  $("#fUndone").onclick=()=>{mFilter.onlyUndone=!mFilter.onlyUndone;render(false)};
  $("#fMiss").onclick=()=>{mFilter.onlyMiss=!mFilter.onlyMiss;render(false)};
  $("#fFav").onclick=()=>{mFilter.onlyFav=!mFilter.onlyFav;render(false)};
  bindRows($("#content"));
}

/* ---------- 地图 ----------
   双底图：默认「游戏内地图」= 暂停菜单 Day 瓦片（gtadb.org 瓦片合集 CC BY 4.0，
   经 gta6lore.com 打包为 1024px 瓦片本地托管，Zoom 0–6 / 最高 2px 每游戏单位，
   地图画作 © Rockstar Games）；可切换「官方海报」= Rockstar 官网可打印海报。
   游戏内坐标为游戏单位 gx/gy（东/北为正），锚点取自社区地标坐标校准
   （VCIA 机场、Key Lento、Port Gellhorn、Vice Beach、Mount Kalaga 等），
   区域标记为近似位置并已标注。 */
const POSTER_ANCHORS = [
  [/ocean beach/i, 79, 60], [/vcia|airport/i, 56, 68], [/vice city|jack of hearts|bayside|crosstown|downtown|stockyard|little cuba|tequesta|balsero|la perle/i, 68, 62],
  [/hamlet/i, 55, 79], [/grassrivers|visitor center|pelican/i, 40, 80], [/watson/i, 37, 83],
  [/key lento|jason's house|rusty anchor|brian/i, 56, 92], [/southwind|mile zero/i, 24, 94],
  [/port gellhorn|starlet|watkins|hank|delights|kingpin|brooks/i, 26, 47], [/ambrosia/i, 47, 48],
  [/lake leonida/i, 52, 43], [/kalaga|grayson|bonanza|millport/i, 46, 25], [/belville/i, 60, 52],
  [/capri/i, 25, 61.8], [/draper/i, 19, 40], [/waning/i, 70, 44], [/leonida keys|keys|corsair/i, 44, 95],
];
const POSTER_REGION = { "Vice City":[68,62], "Leonida Keys":[52,93], "Grassrivers":[40,80],
  "Port Gellhorn":[26,47], "Ambrosia":[47,48], "Mount Kalaga":[46,25], "Hamlet":[55,79] };
function posterPos(p){
  const hay = `${p.loc||""} ${p.region||""}`;
  let a = null;
  for(const [re,x,y] of POSTER_ANCHORS){ if(re.test(hay)){ a=[x,y]; break; } }
  if(!a){ for(const k in POSTER_REGION){ if(hay.includes(k)){ a=POSTER_REGION[k]; break; } } }
  if(!a) a=[p.x/10, p.y/12.5];
  let h=0; for(const c of String(p.id)) h=(h*31+c.charCodeAt(0))%997;
  const ang=h/997*Math.PI*2, rad=0.5+(h%11)*0.34;
  return [a[0]+Math.cos(ang)*rad, a[1]+Math.sin(ang)*rad*0.75];
}
/* 游戏内锚点 [正则, gx, gy, 错开半径(游戏单位)]，坐标经地标校准 */
const GAME_ANCHORS = [
  [/y hotel/i, 1970, 1590, 60], [/jack of hearts/i, -673, 1210, 60],
  [/bayside/i, -473, 1220, 160], [/crosstown/i, -700, 1000, 220],
  [/la perle/i, -700, 1700, 220], [/downtown/i, -700, 0, 300],
  [/little cuba/i, -1100, 250, 220], [/salton|balsero/i, -1750, 650, 320],
  [/peacock/i, -1150, -1850, 220], [/ocean beach/i, 1700, 800, 420],
  [/vcia|airport/i, -2050, -550, 320], [/starlet/i, -5354, 3462, 60],
  [/delights/i, -6375, 3580, 60], [/hank/i, -6186, 4523, 60],
  [/watkins/i, -6050, 3650, 300], [/brian/i, -2559, -5861, 80],
  [/rusty anchor/i, -2254, -5273, 60], [/sunrise/i, -3478, -4490, 80],
  [/jason's house/i, -2354, -5533, 60], [/visitor center/i, -2703, -4723, 120],
  [/hamlet/i, -2850, -3250, 420], [/watson/i, -4900, -3441, 320],
  [/key lento/i, -2400, -5900, 380], [/southwind|mile zero/i, -6450, -6500, 380],
  [/port gellhorn/i, -6300, 3950, 520], [/ambrosia/i, -3000, 4200, 420],
  [/lake leonida/i, -1974, 4732, 320], [/kalaga/i, -3429, 6371, 620],
  [/capri/i, -6950, 150, 420], [/grassrivers/i, -3400, -4100, 720],
  [/leonida keys|keys/i, -3900, -6300, 820], [/vice city/i, -450, 750, 780],
  [/leonida/i, -2300, -600, 1100],
];
const GAME_REGION = { "Vice City":[-450,750,780], "Leonida Keys":[-3900,-6300,820],
  "Grassrivers":[-3400,-4100,720], "Port Gellhorn":[-6300,3950,520],
  "Ambrosia":[-3000,4200,420], "Mount Kalaga":[-3429,6371,620], "Hamlet":[-2850,-3250,420] };
function gamePos(p){
  const hay = `${p.loc||""} ${p.region||""}`;
  let a = null;
  for(const [re,x,y,r] of GAME_ANCHORS){ if(re.test(hay)){ a=[x,y,r]; break; } }
  if(!a){ for(const k in GAME_REGION){ if(hay.includes(k)){ a=GAME_REGION[k]; break; } } }
  if(!a) a=[-2300,-600,1100];
  let h=0; for(const c of String(p.id)) h=(h*31+c.charCodeAt(0))%997;
  const ang=h/997*Math.PI*2;
  const rad=(p.precision==="exact"?0.12:0.35+(h%11)*0.055)*a[2];
  return [a[0]+Math.cos(ang)*rad, a[1]+Math.sin(ang)*rad];
}
/* 中文标注层（自绘矢量文字，缩放保持锐利）
   [中文, 英文, 海报x%, 海报y%, tier, 游戏gx, 游戏gy] */
const MAP_LABELS = [
  ["罪恶都市","Vice City",68,59.2,1,-260,1150],["盖尔霍恩港","Port Gellhorn",26,44.6,1,-6600,4550],
  ["草河湿地","Grassrivers",40,77.6,1,-3300,-3950],["卡拉加山国家公园","Mount Kalaga",46,22.4,1,-3429,6750],
  ["安布罗西亚","Ambrosia",47,45.8,1,-3079,4550],["雷奥奈达群岛","Leonida Keys",44,97.6,1,-4201,-6150],
  ["海洋海滩","Ocean Beach",79,57.8,2,1750,350],["罪恶都市国际机场","VCIA",56,65.6,2,-2151,-1150],
  ["哈姆雷特","Hamlet",55,76.8,2,-2900,-2900],["沃森湾","Watson Bay",37,80.9,2,-4900,-3100],
  ["伦托岛","Key Lento",56,89.8,2,-2400,-5650],["南风岛 · 零英里航空站","Southwind / Mile Zero",24,91.6,2,-6600,-6100],
  ["雷奥奈达湖","Lake Leonida",52,41.2,2,-1974,4732],["贝尔维尔","Belville",60,49.8,2,-900,2950],
  ["卡普里","Capri",25,61.8,2,-7128,520],["大西洋","Atlantic Ocean",86,42,2,3050,1600],
  ["雷奥奈达湾","Gulf of Leonida",13,72,2,-8600,-2600],
  ["卢莫克斯县","Lummox County",46,19.5,3,-3600,7900],["凯利县","Kelly County",35,52,3,-5700,5600],
  ["伦纳德县","Leonard County",63,47,3,-900,5600],["副戴尔县","Vice-Dale County",68,70.5,3,500,3000],
  ["玛丽安娜县","Mariana County",40,86.5,3,-4500,-5200],["格雷森","Grayson",34,27.8,3,-5488,7050],
  ["博南萨","Bonanza",43,13.2,3,-4150,8450],["米尔波特","Millport",62,25.8,3,-1100,6600],
  ["德雷珀岛","Draper Island",19,37.8,3,-7350,5350],["小古巴","Little Cuba",63.5,63.5,3,-1100,520],
  ["市中心","Downtown",70.5,61,3,-700,320],["华盛顿滩","Washington Beach",79,64,3,1500,2050],
  ["罪恶海滩","Vice Beach",80,61.5,3,1490,1150],["星光汽车旅馆","Starlet Motel",27,49.5,3,-5354,3750],
];

let mapState = { base:"game", cx:-3250, cy:550, scale:0, fitted:false,
  posterScale:.62, tx:0, ty:0,
  layer:"all", ch:0, onlyUndone:false, onlyWarn:false, hl:null, labelMode:"zh", routeMode:false };
const TILE_SET = window.TILE_SET || {};
const tileCache = new Map();
function allPins(){
  const pins = [];
  D.missions.forEach(m=>pins.push({...m, kind:"main", label:m.idx}));
  D.side.forEach(m=>pins.push({...m, kind:"side", label:"支"}));
  D.strangers.forEach(m=>pins.push({...m, kind:"stranger", label:"陌", en:m.name}));
  return pins;
}
function viewMap(){
  const game = mapState.base==="game";
  return head("地图标记","默认与游戏内暂停菜单一致的地图（Day 瓦片，放大到街道级清晰），可切换官方海报图层。中文标注覆盖层；收集品图层可开关勾选；路线规划按直线距离最近邻排序，非道路导航。") + `
  <div class="map-wrap ${game?"game":"poster"} ${S.mapNight?"night":""}" id="mapWrap">
    <div id="tileLayer"></div>
    <div class="map-stage" id="mapStage" ${game?'style="display:none"':""}>
      <img id="mapImg" src="map-1200.webp" alt="雷奥奈达官方海报地图" draggable="false">
    </div>
    <svg id="routeLayer"></svg><div id="labelLayer"></div><div id="pinLayer"></div>
    <div class="map-ctrl map-filters glass">
      <div class="row">
        <button class="mchip ${game?"active":""}" data-base="game">🎮 游戏内地图</button>
        <button class="mchip ${!game?"active":""}" data-base="poster">🗺️ 官方海报</button>
        ${[["all","全部"],["main","🩷 主线"],["side","支线"],["stranger","陌生人"],["collect","🧺 收集品"]].map(([v,l])=>
        `<button class="mchip ${mapState.layer===v?"active":""}" data-layer="${v}">${l}</button>`).join("")}
        <button class="mchip ${S.mapNight?"active":""}" id="nightBtn">🌙 夜色（滤镜）</button>
        <button class="mchip ${mapState.routeMode?"active":""}" id="routeModeBtn">🧭 路线规划</button></div>
      <div class="row">${COLLECT.map(c=>`<button class="mchip ${S.collectCats.includes(c.key)?"active":""}" data-cat="${c.key}">${c.icon} ${c.name} ${collectedCount(c)}/${c.points.length}</button>`).join("")}</div>
      <div class="row">${[0,1,2,3,4,5].map(n=>`<button class="mchip ${mapState.ch===n?"active":""}" data-mch="${n}">${n?"第"+n+"章":"全部章节"}</button>`).join("")}
        <button class="mchip ${mapState.onlyUndone?"active":""}" id="mUndone">只看未完成</button>
        <button class="mchip ${mapState.onlyWarn?"active":""}" id="mWarn">⚠️ 不归点/会错过</button>
        <button class="mchip" id="labelModeBtn">${mapState.labelMode==="zh"?"中文标注":"中英对照"}</button></div>
    </div>
    <div class="map-ctrl map-zoom glass">
      <button id="zoomIn" aria-label="放大">＋</button><button id="zoomOut" aria-label="缩小">－</button>
      <button id="zoomReset" aria-label="重置" style="font-size:14px">⌂</button>
    </div>
    <div class="map-ctrl map-legend glass">🩷 主线（粉底黑字） · 支线（黑底粉字） · 🟣 陌生人<br>🧺 收集品（点开勾选） · ⚠️ 不归点/会错过 · 淡色=已完成</div>
    ${routePanelHtml()}
    <div class="map-ctrl map-note glass">拖动平移 · 滚轮缩放<br>${game
      ? "游戏内 Day 瓦片 WebP（最高 Zoom 6 · 2px/单位）· 中文标注为自绘覆盖层 · 区域标记为近似位置"
      : "官方海报底图 5775×7900 · 中文标注为自绘覆盖层 · 区域标记为近似位置"}${S.mapNight?"<br>🌙 夜色为滤镜效果，非游戏夜图瓦片":""}</div>
  </div>
  <div class="section-title">地图六区</div>
  <div class="grid cols3">${D.regions.map(r=>`<div class="card region-card">
    <h3>${esc(r.name)} <span style="color:var(--ink2);font-size:14px">${esc(r.zh)}</span> <span class="chip">网格 ${esc(r.grid)}</span></h3>
    <p>${esc(r.desc)}</p><p><b>主要活动：</b>${esc(r.acts)}</p></div>`).join("")}</div>` + sourcesHtml();
}
function mapSize(){ const w=$("#mapWrap"); return w?[w.clientWidth,w.clientHeight]:[900,600]; }
function fitGameMap(){
  const [W,H]=mapSize();
  mapState.scale=Math.min(W/13400,H/18600)*0.99;
  mapState.cx=-3950; mapState.cy=700; mapState.fitted=true;
}
function gameToScreen(gx,gy){
  const [W,H]=mapSize();
  return [(gx-mapState.cx)*mapState.scale+W/2, (mapState.cy-gy)*mapState.scale+H/2];
}
function tileZoom(){
  const s=mapState.scale;
  return s<=0.14?0:s<=0.28?1:s<=0.56?2:s<=1.12?3:4;
}
function renderTiles(){
  const layer=$("#tileLayer"); if(!layer) return;
  if(mapState.base!=="game"){ layer.innerHTML=""; tileCache.clear(); return; }
  const [W,H]=mapSize(), z=tileZoom(), units=8192/Math.pow(2,z), size=units*mapState.scale;
  const gx0=mapState.cx-W/2/mapState.scale, gx1=mapState.cx+W/2/mapState.scale;
  const gy1=mapState.cy+H/2/mapState.scale, gy0=mapState.cy-H/2/mapState.scale;
  const x0=Math.floor((gx0+16384)/units), x1=Math.floor((gx1+16384)/units);
  const y0=Math.floor((16384-gy1)/units), y1=Math.floor((16384-gy0)/units);
  const have=new Set((TILE_SET[z]||[]).map(t=>t[0]+","+t[1]));
  const want=new Set();
  for(let x=x0;x<=x1;x++) for(let y=y0;y<=y1;y++){
    if(!have.has(x+","+y)) continue;
    const key=`${z}/${x}/${y}`; want.add(key);
    let img=tileCache.get(key);
    if(!img){
      img=document.createElement("img");
      img.src=`tiles/${z}/${x}/${y}.webp`; img.alt=""; img.draggable=false; img.className="map-tile";
      tileCache.set(key,img); layer.appendChild(img);
    }
    const [sx,sy]=gameToScreen(x*units-16384, 16384-y*units);
    img.style.left=sx+"px"; img.style.top=sy+"px";
    img.style.width=(size+1)+"px"; img.style.height=(size+1)+"px";
  }
  for(const [key,img] of [...tileCache]){
    if(!want.has(key)){ img.remove(); tileCache.delete(key); }
  }
}
function renderLabels(){
  const layer=$("#labelLayer"); if(!layer) return;
  const game=mapState.base==="game";
  const maxTier = game ? (mapState.scale>0.22?3:mapState.scale>0.09?2:1)
                       : (mapState.posterScale>1.15?3:mapState.posterScale>0.72?2:1);
  layer.innerHTML = MAP_LABELS.filter(l=>l[4]<=maxTier).map(([zh,en,px,py,tier,gx,gy])=>{
    let style;
    if(game){ const [sx,sy]=gameToScreen(gx,gy); style=`left:${sx}px;top:${sy}px`; }
    else style=`left:${px}%;top:${py}%`;
    return `<div class="map-label tier${tier}" style="${style}"><span class="ml-zh">${zh}</span>${
      mapState.labelMode==="both"?`<span class="ml-en">${en}</span>`:""}</div>`;
  }).join("");
}
function positionPins(){
  const layer=$("#pinLayer"); if(!layer) return;
  const game=mapState.base==="game", [W,H]=mapSize();
  $$(".pin",layer).forEach(b=>{
    if(game){
      const [sx,sy]=gameToScreen(+b.dataset.gx,+b.dataset.gy);
      b.style.left=sx+"px"; b.style.top=sy+"px";
      b.style.display=(sx<-50||sy<-50||sx>W+50||sy>H+50)?"none":"";
    }else{
      b.style.left=b.dataset.px+"%"; b.style.top=b.dataset.py+"%"; b.style.display="";
    }
  });
}
function applyMapTransform(){
  const wrap=$("#mapWrap"); if(!wrap) return;
  const ll=$("#labelLayer"), pl=$("#pinLayer");
  if(mapState.base==="game"){
    if(!mapState.fitted||!mapState.scale) fitGameMap();
    [ll,pl].forEach(el=>{ if(el){ el.style.cssText=""; } });
    renderTiles();
  }else{
    const tf=`translate(calc(-50% + ${mapState.tx}px), calc(-50% + ${mapState.ty}px)) scale(${mapState.posterScale})`;
    [ll,pl].forEach(el=>{ if(el){ el.style.left="50%"; el.style.top="50%";
      el.style.width="700px"; el.style.height="958px"; el.style.right="auto"; el.style.bottom="auto";
      el.style.transform=tf; el.style.setProperty("--inv", Math.min(1.6, Math.max(.42, .62/mapState.posterScale))); } });
    const st=$("#mapStage");
    if(st){
      st.style.transform=`translate(calc(-50% + ${mapState.tx}px), calc(-50% + ${mapState.ty}px)) scale(${mapState.posterScale})`;
      st.style.setProperty("--inv", Math.min(1.6, Math.max(.42, .62/mapState.posterScale)));
      const img=$("#mapImg");
      if(img){
        const want = mapState.posterScale>1.5 ? "map-full.webp" : mapState.posterScale>0.95 ? "map-4200.webp"
                   : mapState.posterScale>0.55 ? "map-2400.webp" : "map-1200.webp";
        if(!img.src.endsWith(want)) img.src=want;
      }
    }
    renderTiles();
  }
  renderLabels(); positionPins(); renderRoute();
}
function renderPins(){
  const layer=$("#pinLayer"); if(!layer) return;
  const pins = allPins().filter(p=>{
    if(mapState.layer==="collect") return false;
    if(mapState.layer!=="all" && p.kind!==mapState.layer) return false;
    if(mapState.ch && p.ch!==mapState.ch) return false;
    if(mapState.onlyUndone && S.done[p.id]) return false;
    if(mapState.onlyWarn && !(p.missable || (p.tags||[]).some(t=>/不归点|会错过|限时/.test(t)))) return false;
    return true;
  });
  const routeOrder = routeOrdered();
  const routeIdx = {}; routeOrder.forEach((r,i)=>routeIdx[r.id]=i+1);
  let html = pins.map(p=>{
    const hide = p.kind==="main" && isHidden(p);
    const warn = p.missable || (p.tags||[]).some(t=>/不归点/.test(t));
    const [gx,gy]=(p.gx!=null?[p.gx,p.gy]:gamePos(p)), [px,py]=posterPos(p);
    return `<button class="pin ${p.kind} ${S.done[p.id]?"done":""} ${mapState.hl===p.id?"hl":""}"
      data-pin="${p.id}" data-gx="${gx.toFixed(0)}" data-gy="${gy.toFixed(0)}"
      data-px="${px.toFixed(2)}" data-py="${py.toFixed(2)}"
      title="${hide?`第${p.ch}章任务（防剧透已隐藏）`:esc(p.en)} · ${esc(p.loc)}${p.precision==="place"?" · 地点级定位":""}">
      <span class="pin-body"><span>${hide?"?":esc(p.label)}</span></span>
      ${warn?`<span class="pin-warn">⚠️</span>`:""}
      ${routeIdx[p.id]?`<span class="route-n">${routeIdx[p.id]}</span>`:""}</button>`;
  }).join("");
  if(mapState.base==="game" && (mapState.layer==="all"||mapState.layer==="collect")){
    COLLECT.filter(c=>S.collectCats.includes(c.key)).forEach(c=>{
      c.points.forEach(pt=>{
        if(mapState.onlyUndone && S.collectDone[pt.id]) return;
        html += `<button class="pin collect ${S.collectDone[pt.id]?"done":""} ${mapState.hl===pt.id?"hl":""}"
          data-collect="${pt.id}" data-gx="${pt.gx}" data-gy="${pt.gy}" data-px="50" data-py="50"
          title="${esc(c.name)} · ${esc(pt.name)}">
          <span class="pin-body"><span>${c.icon}</span></span>
          ${routeIdx[pt.id]?`<span class="route-n">${routeIdx[pt.id]}</span>`:""}</button>`;
      });
    });
  }
  layer.innerHTML = html;
  $$("[data-pin]",layer).forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();
    if(mapState.routeMode) toggleRoute(b.dataset.pin); else openInspector(b.dataset.pin);}));
  $$("[data-collect]",layer).forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();
    if(mapState.routeMode) toggleRoute(b.dataset.collect); else openCollectInspector(b.dataset.collect);}));
}
/* ---------- 路线规划（直线距离最近邻，非道路导航） ---------- */
function routePoint(id){
  const c = collectById[id];
  if(c) return { id, name:`${c.cat.icon} ${c.name}`, gx:c.gx, gy:c.gy };
  const p = missionsById[id]||sideById[id]||strangerById[id];
  if(!p) return null;
  const [gx,gy] = p.gx!=null?[p.gx,p.gy]:gamePos(p);
  const hide = missionsById[id] && isHidden(p);
  return { id, name: hide?`第${p.ch}章任务（防剧透）`:(p.en||p.name), gx, gy };
}
function routeOrdered(){
  const pts = (S.route||[]).map(routePoint).filter(Boolean);
  if(pts.length<2) return pts;
  const rest = pts.slice(1), out=[pts[0]];
  while(rest.length){
    const last = out[out.length-1];
    let bi=0, bd=Infinity;
    rest.forEach((p,i)=>{ const d=(p.gx-last.gx)**2+(p.gy-last.gy)**2; if(d<bd){bd=d;bi=i;} });
    out.push(rest.splice(bi,1)[0]);
  }
  return out;
}
function toggleRoute(id){
  S.route = S.route||[];
  const i = S.route.indexOf(id);
  if(i>=0) S.route.splice(i,1); else S.route.push(id);
  saveState(); render(false);
}
function routePanelHtml(){
  if(!mapState.routeMode && !(S.route||[]).length) return "";
  const ordered = routeOrdered();
  let dist=0;
  for(let i=1;i<ordered.length;i++)
    dist += Math.hypot(ordered[i].gx-ordered[i-1].gx, ordered[i].gy-ordered[i-1].gy);
  return `<div class="map-ctrl map-route glass">
    <div style="display:flex;gap:8px;align-items:center"><b>🧭 路线（${ordered.length} 点）</b>
    <span style="opacity:.8;font-size:12px">直线约 ${Math.round(dist)} 单位 · 非道路导航</span>
    <span style="flex:1"></span>
    ${ordered.length?`<button class="mchip" id="routeClear">清除</button>`:""}</div>
    <div class="route-list">${ordered.length
      ? ordered.map((r,i)=>`<button class="route-item" data-route-item="${r.id}"><b>${i+1}</b> ${esc(r.name)}</button>`).join("")
      : `<span style="opacity:.85;font-size:13px">点地图上的标记加入路线，自动按最近邻排序连线。</span>`}</div>
  </div>`;
}
function renderRoute(){
  const svg=$("#routeLayer"); if(!svg) return;
  const ordered = routeOrdered();
  if(mapState.base!=="game" || ordered.length<2){ svg.innerHTML=""; return; }
  const [W,H]=mapSize();
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
  const pts = ordered.map(r=>gameToScreen(r.gx,r.gy));
  svg.innerHTML = `<polyline points="${pts.map(p=>p.map(v=>v.toFixed(1)).join(",")).join(" ")}"
    fill="none" stroke="#ec407a" stroke-width="3.5" stroke-dasharray="9 7" stroke-linecap="round"
    style="filter:drop-shadow(0 2px 5px rgba(0,0,0,.45))"/>` +
    pts.map((p,i)=>`<g><circle cx="${p[0]}" cy="${p[1]}" r="12" fill="#2b1a10" stroke="#fff8ee" stroke-width="2.5"/>
      <text x="${p[0]}" y="${p[1]+4.5}" text-anchor="middle" font-size="12" font-weight="900" fill="#ff8fb3">${i+1}</text></g>`).join("");
}
function showCollectOnMap(id){
  const c = collectById[id]; if(!c) return;
  if(!S.collectCats.includes(c.cat.key)){ S.collectCats.push(c.cat.key); saveState(); }
  mapState.base="game"; mapState.hl=id; mapState.layer="all";
  mapState.cx=c.gx; mapState.cy=c.gy; mapState.scale=0.9; mapState.fitted=true;
  go("map"); openCollectInspector(id);
}
function openCollectInspector(id){
  const c = collectById[id]; if(!c) return;
  selId = id;
  const done = !!S.collectDone[id];
  const cat = c.cat;
  $("#inspectorBody").innerHTML = `
    <div class="insp-kicker">收集品 · ${esc(cat.name)}</div>
    <div class="insp-title">${cat.icon} ${esc(c.name)}</div>
    <div class="insp-zh">已勾 ${collectedCount(cat)}/${cat.points.length} 点${cat.spawnOnly?"（刷出点计数，不直接计入 100% 套数/标题数，清单请手动记）":`（游戏内共 ${cat.total}，100% 目标 ${cat.target}）`}</div>
    <div class="minimap"><img src="game-overview.webp" alt="雷奥奈达游戏内地图" style="width:100%;display:block">
      <span class="pin main hl" style="left:${((c.gx+9800)/13100*100).toFixed(1)}%;top:${((9600-c.gy)/18100*100).toFixed(1)}%;position:absolute"><span class="pin-body"><span>${cat.icon}</span></span></span></div>
    <div class="insp-sec"><h4>位置</h4>
      <div class="kv"><span>游戏坐标</span><b>${Math.round(c.gx)}, ${Math.round(c.gy)}</b></div>
      ${c.note?`<p style="margin-top:9px">${esc(c.note)}</p>`:""}
      <p style="margin-top:9px;opacity:.8;font-size:13px">来源：${esc(cat.source||"社区数据")}</p>
    </div>
    <div class="insp-actions">
      <button class="btn" id="inspCollectDone">${done?"✓ 已收集（点击取消）":"标记已收集"}</button>
      <button class="btn ghost" id="inspCollectMap">📍 地图定位</button>
      <button class="btn ghost" id="inspCollectRoute">🧭 加入/移出路线</button>
    </div>`;
  $("#inspector").classList.remove("hidden");
  $("#inspCollectDone").onclick=()=>{
    S.collectDone[id]=!S.collectDone[id]; if(!S.collectDone[id]) delete S.collectDone[id];
    saveState(); render(false); openCollectInspector(id);
  };
  $("#inspCollectMap").onclick=()=>showCollectOnMap(id);
  $("#inspCollectRoute").onclick=()=>{ toggleRoute(id); };
}
function zoomMap(factor, anchorPx){
  if(mapState.base==="game"){
    const [W,H]=mapSize();
    const ax=anchorPx?anchorPx[0]:W/2, ay=anchorPx?anchorPx[1]:H/2;
    const gx=mapState.cx+(ax-W/2)/mapState.scale, gy=mapState.cy-(ay-H/2)/mapState.scale;
    mapState.scale=Math.min(3.2,Math.max(0.028,mapState.scale*factor));
    mapState.cx=gx-(ax-W/2)/mapState.scale; mapState.cy=gy+(ay-H/2)/mapState.scale;
  }else{
    mapState.posterScale=Math.min(2.4,Math.max(.34,mapState.posterScale*factor));
  }
  applyMapTransform();
}
function bindMap(){
  tileCache.clear();
  renderPins(); applyMapTransform();
  $$("[data-base]").forEach(b=>b.onclick=()=>{mapState.base=b.dataset.base;render(false)});
  $$("[data-layer]").forEach(b=>b.onclick=()=>{mapState.layer=b.dataset.layer;render(false)});
  $$("[data-mch]").forEach(b=>b.onclick=()=>{mapState.ch=+b.dataset.mch;render(false)});
  $("#mUndone").onclick=()=>{mapState.onlyUndone=!mapState.onlyUndone;render(false)};
  $("#mWarn").onclick=()=>{mapState.onlyWarn=!mapState.onlyWarn;render(false)};
  $("#labelModeBtn").onclick=()=>{mapState.labelMode=mapState.labelMode==="zh"?"both":"zh";render(false)};
  $("#nightBtn").onclick=()=>{S.mapNight=!S.mapNight;saveState();render(false);
    toast(S.mapNight?"🌙 夜色滤镜已开（非游戏夜图瓦片）":"☀️ 已切回日间地图");};
  $("#routeModeBtn").onclick=()=>{mapState.routeMode=!mapState.routeMode;
    if(mapState.routeMode&&mapState.base!=="game"){mapState.base="game";toast("路线规划使用游戏内地图坐标，已切换底图");}
    render(false);};
  $$("[data-cat]").forEach(b=>b.onclick=()=>{const k=b.dataset.cat;
    const i=S.collectCats.indexOf(k);
    if(i>=0)S.collectCats.splice(i,1);else S.collectCats.push(k);
    if(S.collectCats.length&&mapState.base!=="game"){mapState.base="game";}
    saveState();render(false);});
  const rc=$("#routeClear"); if(rc)rc.onclick=()=>{S.route=[];saveState();render(false);};
  $$("[data-route-item]").forEach(b=>b.onclick=()=>toggleRoute(b.dataset.routeItem));
  $("#zoomIn").onclick=()=>zoomMap(1.4);
  $("#zoomOut").onclick=()=>zoomMap(1/1.4);
  $("#zoomReset").onclick=()=>{ mapState.hl=null;
    if(mapState.base==="game") fitGameMap();
    else { mapState.posterScale=.62; mapState.tx=0; mapState.ty=0; }
    renderPins(); applyMapTransform(); };
  const wrap=$("#mapWrap"); let drag=null;
  wrap.addEventListener("pointerdown",e=>{ if(e.target.closest(".map-ctrl,.pin"))return;
    drag={x:e.clientX,y:e.clientY,cx:mapState.cx,cy:mapState.cy,tx:mapState.tx,ty:mapState.ty};
    wrap.setPointerCapture(e.pointerId); });
  wrap.addEventListener("pointermove",e=>{ if(!drag)return;
    if(mapState.base==="game"){
      mapState.cx=drag.cx-(e.clientX-drag.x)/mapState.scale;
      mapState.cy=drag.cy+(e.clientY-drag.y)/mapState.scale;
    }else{
      mapState.tx=drag.tx+(e.clientX-drag.x); mapState.ty=drag.ty+(e.clientY-drag.y);
    }
    applyMapTransform(); });
  wrap.addEventListener("pointerup",()=>drag=null);
  wrap.addEventListener("wheel",e=>{ e.preventDefault();
    const r=wrap.getBoundingClientRect();
    zoomMap(e.deltaY<0?1.16:0.86,[e.clientX-r.left,e.clientY-r.top]);
  },{passive:false});
}
function showOnMap(id){
  const p = missionsById[id]||sideById[id]||strangerById[id]; if(!p) return;
  mapState.hl=id; mapState.layer="all"; mapState.ch=0; mapState.onlyUndone=false; mapState.onlyWarn=false;
  if(mapState.base==="game"){
    const [gx,gy]=p.gx!=null?[p.gx,p.gy]:gamePos(p);
    mapState.cx=gx; mapState.cy=gy; mapState.scale=0.85; mapState.fitted=true;
  }else{
    mapState.posterScale=1.05;
    const [px,py]=posterPos(p);
    mapState.tx = -(px/100-.5)*700*mapState.posterScale;
    mapState.ty = -(py/100-.5)*958*mapState.posterScale;
  }
  go("map"); openInspector(id);
  toast(`📍 ${p.loc} · ${p.region} · 网格 ${p.grid}${p.precision==="area"?"（区域近似）":p.precision==="place"?"（地点级定位）":""}`);
}

/* ---------- 支线 / 陌生人 ---------- */
let sFilter={q:"",onlyUndone:false,onlyMiss:false};
function viewSide(){
  const match=(m)=>{ if(sFilter.onlyUndone&&S.done[m.id])return false;
    if(sFilter.onlyMiss&&!m.missable)return false;
    if(sFilter.q&&!textMatch(`${m.en||m.name} ${m.zh} ${m.loc} ${m.region}`,sFilter.q))return false;
    return true; };
  const side=D.side.filter(match), strg=D.strangers.filter(match);
  return head("支线与陌生人","22 个支线 + 23 组陌生人任务线。带沙漏的会错过，出现先做；其余通关后自由活动还能补。") + `
  <div class="toolbar"><input class="search-input" id="sq" placeholder="搜支线 / 委托人 / 地点…" value="${esc(sFilter.q)}">
    <button class="chip-btn ${sFilter.onlyUndone?"active":""}" id="sUndone">只看未完成</button>
    <button class="chip-btn ${sFilter.onlyMiss?"active":""}" id="sMiss">⏳ 只看会错过</button>
    <span class="spacer"></span><span class="chip">支线 ${side.length} · 陌生人 ${strg.length} 组</span></div>
  <div class="section-title">支线任务</div>
  ${side.map(m=>missionRow(m,"side")).join("")||`<div class="card empty">没有符合条件的支线。</div>`}
  <div class="section-title">陌生人与怪咖（按委托人）</div>
  ${strg.map(g=>missionRow({...g,en:g.name,note:`任务线：${(g.missions||[]).join(" → ")}${g.note?"。"+g.note:""}`},"stranger")).join("")||`<div class="card empty">没有符合条件的陌生人任务线。</div>`}
  <div class="section-title">⏳ 8 个会错过的任务</div>
  <div class="grid cols2">${D.missables.map(m=>`<div class="card"><b>${esc(m.name)}</b> <span style="color:var(--ink2)">${esc(m.zh)} · 第${m.ch}章</span>
    <p style="margin-top:7px;color:#7a4a1e;line-height:1.75">截止：${esc(m.deadline)}（不影响 100% 与奖杯）</p></div>`).join("")}</div>` + sourcesHtml();
}
function bindSide(){
  const q=$("#sq"); q.addEventListener("input",()=>{sFilter.q=q.value.trim();
    const pos=q.selectionStart;render(false);const nq=$("#sq");nq.focus();nq.setSelectionRange(pos,pos);});
  $("#sUndone").onclick=()=>{sFilter.onlyUndone=!sFilter.onlyUndone;render(false)};
  $("#sMiss").onclick=()=>{sFilter.onlyMiss=!sFilter.onlyMiss;render(false)};
  bindRows($("#content"));
}

/* ---------- 结局 ---------- */
const ENDING_CHECKS=[
  ["rel","关系达到 Hot Together（最高级）"],["prof","双人犯罪档案 Professional / Hardened（别乱杀平民警察）"],
  ["save","Family Savings 存满 $2,000,000"],["fee","Checking 另留 $150,000 付 Abe 费用"],
  ["shoot","Protective Custody 结尾立即开枪，不接受交易"],["swim","桥上选 Swim for It 并及时按 Exit"],
];
function viewEndings(){
  if(!S.spoiler) return head("结局","防剧透模式下结局详情已隐藏。")
    + `<div class="card empty" style="padding:56px">🔒 开启右上角「显示剧透」后，这里会展开 8 个结局的条件与结果、最佳结局自查清单。</div>` + sourcesHtml();
  const tierChip=t=>t==="best"?`<span class="chip pink tier">★ 最佳</span>`:t==="good"?`<span class="chip teal tier">好结局</span>`:`<span class="chip warn tier">坏结局</span>`;
  const cards=D.endings.map(e=>`<div class="card ending">${tierChip(e.tier)}
    <h3>${esc(e.name)} <span style="color:var(--ink2);font-size:14px">${esc(e.zh)}</span></h3>
    <p class="cond"><b>达成条件：</b>${esc(e.cond)}</p><p><b>结果：</b>${esc(e.result)}</p></div>`).join("");
  const checks=ENDING_CHECKS.map(([id,label])=>`<label class="check-line" data-echeck="${id}">
    <span class="check ${S.endingCheck[id]?"on":""}">${S.endingCheck[id]?"✓":""}</span><span>${label}</span></label>`).join("");
  const doneN=ENDING_CHECKS.filter(([id])=>S.endingCheck[id]).length;
  return head("全部结局","8 个展开口径结局（名称非官方）。结局由关系、犯罪档案、家庭储蓄与最后两处选择共同决定。")
    + `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center">
       <b style="font-size:17px">★ 最佳结局自查清单</b><span class="chip pink">${doneN}/${ENDING_CHECKS.length}</span></div>
       <div class="bar"><i style="width:${doneN/ENDING_CHECKS.length*100}%"></i></div>${checks}
       <p style="margin-top:10px;color:#7a4a1e;line-height:1.75">在 Abe 办公室选 Proceed 前手动存档；没准备好就选 Postpone 回去赚钱。</p></div>`
    + `<div class="section-title">8 个结局</div><div class="grid cols2">${cards}</div>` + sourcesHtml();
}
function bindEndings(){
  $$("[data-echeck]").forEach(el=>el.onclick=()=>{const id=el.dataset.echeck;
    S.endingCheck[id]=!S.endingCheck[id]; if(!S.endingCheck[id])delete S.endingCheck[id]; saveState(); render(false);});
}

/* ---------- 赚钱 ---------- */
function viewMoney(){
  const target=2000000, fee=150000;
  const pct=Math.min(100,(S.savings||0)/target*100);
  const rows=D.money.map(m=>`<div class="card"><span class="chip pink">${esc(m.stage)}</span>
    <h3 style="margin:10px 0 7px;font-size:17px">${esc(m.method)}</h3>
    <div style="font-weight:900;color:#b3540e">${esc(m.pay)}</div>
    <p style="margin-top:7px;line-height:1.8;color:#5d3d24">${esc(m.note)}</p></div>`).join("");
  return head("赚钱与家庭储蓄","Family Savings 存入不可取出，是最佳结局的硬指标。金额记录保存在本机，自动算差额。") + `
  <div class="grid cols2">
    <div class="card"><b style="font-size:17px">🏦 Family Savings（目标 ${fmt$(target)}）</b>
      <div class="money-input"><span style="font-weight:900">$</span>
      <input id="savingsInput" type="number" min="0" step="1000" value="${S.savings||0}"></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="stat-label">${pct.toFixed(1)}% · 还差 <b>${fmt$(Math.max(0,target-(S.savings||0)))}</b>
      ${(S.savings||0)>=target?"· ✅ 已存满":""}</div>
      <div class="m-meta">${[5000,15000,100000,500000,1000000,2000000].map(g=>
        `<span class="chip ${(S.savings||0)>=g?"teal":""}">${(S.savings||0)>=g?"✓ ":""}${fmt$(g)}</span>`).join("")}</div></div>
    <div class="card"><b style="font-size:17px">💳 Checking（Abe 费用 ${fmt$(fee)}）</b>
      <div class="money-input"><span style="font-weight:900">$</span>
      <input id="checkingInput" type="number" min="0" step="1000" value="${S.checking||0}"></div>
      <div class="bar teal"><i style="width:${Math.min(100,(S.checking||0)/fee*100)}%"></i></div>
      <div class="stat-label">${(S.checking||0)>=fee?"✅ 费用已备齐":`还差 <b>${fmt$(fee-(S.checking||0))}</b>`}
      · 总预算目标 ${fmt$(target+fee)}</div>
      <p style="margin-top:11px;line-height:1.8;color:#5d3d24">存钱路径：ATM 存现金 → 手机 BuckMe → Family Savings → Buck Yourself。口袋现金不能直接存。</p></div>
  </div>
  <div class="section-title">各章节赚钱方法</div><div class="grid cols3">${rows}</div>` + sourcesHtml();
}
function bindMoney(){
  const bind=(id,key)=>{const el=$(id); if(!el)return;
    el.addEventListener("change",()=>{S[key]=Math.max(0,Number(el.value)||0);saveState();render(false);});};
  bind("#savingsInput","savings"); bind("#checkingInput","checking");
}

/* ---------- 100% ---------- */
function viewHundred(){
  const p=progress();
  const rows=D.checklist.map(c=>{
    const v=effectiveCount(c), done=v>=c.target;
    const cat=COLLECT.find(x=>x.checklistId===c.id);
    return `<div class="card count-row"><div class="c-main">
      <b>${done?"✅ ":""}${esc(c.name)}</b>
      <div class="bar ${done?"teal":""}"><i style="width:${Math.min(100,v/c.target*100)}%"></i></div>
      <div class="stat-label">${esc(c.note||"")}${cat?` · 地图收录 ${cat.points.length} 点，已勾 ${collectedCount(cat)}${cat.spawnOnly?"（刷出点，不计入此项）":"（计数取手动与勾选较大值）"}`:""}</div></div>
      <div class="count-ctrl"><button data-dec="${c.id}">−</button>
      <input type="number" min="0" value="${v}" data-count="${c.id}">
      <span style="color:var(--ink2);font-weight:700">/ ${c.target}</span>
      <button data-inc="${c.id}">＋</button></div></div>`;
  }).join("");
  return head("100% 完成清单",`主线占 50%，其余项目通关后在 Progress → Stats → 100% Completion 查看。已完成 ${p.hund}/${p.hundTotal} 项；数字计数自动保存。`)
    + `<div class="grid" style="gap:10px">${rows}</div>` + sourcesHtml();
}
function bindHundred(){
  const set=(id,v)=>{const c=D.checklist.find(x=>x.id===id);
    S.counts[id]=Math.max(0,Math.min(c.target*3,Number(v)||0)); saveState(); render(false);};
  $$("[data-inc]").forEach(b=>b.onclick=()=>set(b.dataset.inc,(S.counts[b.dataset.inc]||0)+1));
  $$("[data-dec]").forEach(b=>b.onclick=()=>set(b.dataset.dec,(S.counts[b.dataset.dec]||0)-1));
  $$("[data-count]").forEach(inp=>inp.addEventListener("change",()=>set(inp.dataset.count,inp.value)));
}

/* ---------- 检查器 ---------- */
let selId=null;
function openInspector(id){
  const m = missionsById[id]||sideById[id]||strangerById[id]; if(!m) return;
  selId=id;
  const kind = missionsById[id]?"主线任务":sideById[id]?"支线任务":"陌生人任务线";
  const hide = missionsById[id] && isHidden(m);
  const prev = missionsById[id] ? D.missions[D.missions.indexOf(m)-1] : null;
  const done=!!S.done[id];
  $("#inspectorBody").innerHTML = `
    <div class="insp-kicker">${kind} · 第${m.ch}章${m.idx?` · 第 ${m.idx} 个`:""}</div>
    <div class="insp-title">${hide?`<span class="hidden-name">${esc(m.en)}</span>`:esc(m.en||m.name)}</div>
    <div class="insp-zh">${hide?"防剧透已隐藏":esc(m.zh)}</div>
    ${hide?`<div class="insp-sec"><p>开启右上角「显示剧透」后可见任务详情与地点。</p></div>`:`
    <div class="minimap"><img src="game-overview.webp" alt="雷奥奈达游戏内地图" style="width:100%;display:block">
      <span class="pin main hl" style="left:${(((m.gx!=null?m.gx:gamePos(m)[0])+9800)/13100*100).toFixed(1)}%;top:${((9600-(m.gy!=null?m.gy:gamePos(m)[1]))/18100*100).toFixed(1)}%;position:absolute"><span class="pin-body"><span>📍</span></span></span></div>
    <div class="insp-sec"><h4>地点</h4>
      <div class="kv"><span>指定地点</span><b>${esc(m.loc)}</b></div>
      <div class="kv"><span>区域</span><b>${esc(m.region)}</b></div>
      <div class="kv"><span>地图网格</span><b>${esc(m.grid)}</b></div>
      <div class="kv"><span>标记精度</span><b>${m.precision==="exact"?"精确坐标":m.precision==="place"?"地点级定位":"区域位置 · 近似"}</b></div>
      ${m.gx!=null?`<div class="kv"><span>游戏坐标</span><b>${Math.round(m.gx)}, ${Math.round(m.gy)}</b></div>`:""}
      ${m.role?`<div class="kv"><span>操作角色</span><b>${esc(m.role)}</b></div>`:""}
      ${m.giver?`<div class="kv"><span>委托人</span><b>${esc(m.giver)}</b></div>`:""}
      ${prev?`<div class="kv"><span>前置任务</span><b>${esc(prev.en)}</b></div>`:""}
    </div>
    <div class="insp-sec"><h4>任务要点</h4><p>${esc(m.note||"—")}</p>
      ${m.missions?`<p style="margin-top:8px">任务线：${m.missions.map(esc).join(" → ")}</p>`:""}</div>
    ${m.reward&&m.reward!=="—"?`<div class="insp-sec"><h4>奖励</h4><p>${esc(m.reward)}</p></div>`:""}
    ${m.unlock&&m.unlock!=="—"?`<div class="insp-sec"><h4>解锁</h4><p>${esc(m.unlock)}</p></div>`:""}
    ${m.steps&&m.steps.length?`<div class="insp-sec"><h4>详细打法（分步）</h4><ol class="steps">${m.steps.map(x=>`<li>${esc(x)}</li>`).join("")}</ol></div>`:""}
    ${m.fail&&m.fail.length?`<div class="insp-sec"><h4>失败 / 注意条件</h4><ul class="steps">${m.fail.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}
    ${m.gear?`<div class="insp-sec"><h4>推荐武器 / 车辆</h4><p>${esc(m.gear)}</p></div>`:""}
    ${m.tip&&m.tip!=="—"?`<div class="insp-sec"><h4>提醒</h4><p>${esc(m.tip)}</p></div>`:""}
    ${m.coordNote?`<div class="insp-sec"><h4>坐标说明</h4><p>${esc(m.coordNote)}</p></div>`:""}
    ${m.walkSource?`<div class="insp-sec"><p style="opacity:.75;font-size:12.5px">打法来源：<a href="${esc(m.walkSource)}" target="_blank" rel="noreferrer" style="color:#ffc98f">${esc(m.walkSource)}</a></p></div>`:""}
    ${(m.tags||[]).length?`<div class="m-meta">${m.tags.map(t=>`<span class="chip warn">${esc(t)}</span>`).join("")}</div>`:""}`}
    <div class="insp-actions">
      <button class="btn" id="inspDone">${done?"✓ 已完成（点击取消）":"标记完成"}</button>
      <button class="btn ghost" id="inspMap">📍 地图定位</button>
    </div>`;
  $("#inspector").classList.remove("hidden");
  $("#inspDone").onclick=()=>{S.done[id]=!S.done[id];if(!S.done[id])delete S.done[id];saveState();render(false);openInspector(id);};
  $("#inspMap").onclick=()=>showOnMap(id);
  $$(".mission").forEach(r=>r.classList.toggle("selected",r.dataset.id===id));
}
$("#inspectorClose").onclick=()=>{selId=null;$("#inspector").classList.add("hidden");
  $$(".mission").forEach(r=>r.classList.remove("selected"));};

/* ---------- 全局搜索面板 ---------- */
let palItems=[], palSel=0;
function openPalette(){ $("#palette").classList.remove("hidden");
  const inp=$("#paletteInput"); inp.value=""; palSearch(""); setTimeout(()=>inp.focus(),30); }
function closePalette(){ $("#palette").classList.add("hidden"); }
function palSearch(q){
  q=q.trim().toLowerCase();
  const pool=[];
  D.missions.forEach(m=>{ if(isHidden(m))return;
    pool.push({kind:"主线",title:`${m.en} ${m.zh}`,sub:`${m.loc} · 第${m.ch}章`,id:m.id,
      hay:`${m.en} ${m.zh} ${m.loc} ${m.region}`.toLowerCase()});});
  D.side.forEach(m=>pool.push({kind:"支线",title:`${m.en} ${m.zh}`,sub:m.loc,id:m.id,
    hay:`${m.en} ${m.zh} ${m.loc} ${m.region}`.toLowerCase()}));
  D.strangers.forEach(m=>pool.push({kind:"陌生人",title:`${m.name} ${m.zh}`,sub:m.loc,id:m.id,
    hay:`${m.name} ${m.zh} ${m.loc} ${m.region}`.toLowerCase()}));
  D.characters.forEach(p=>pool.push({kind:"人物",title:`${p.name} ${p.zh}`,sub:p.role,view:"story",
    hay:`${p.name} ${p.zh} ${p.role}`.toLowerCase()}));
  COLLECT.forEach(c=>c.points.forEach(pt=>pool.push({kind:c.name,title:`${c.icon} ${pt.name}`,
    sub:S.collectDone[pt.id]?"已收集":"收集品",collectId:pt.id,
    hay:`${c.name} ${pt.name} ${pt.note||""}`.toLowerCase()})));
  (D.vehicles||[]).forEach(v=>pool.push({kind:"车辆",title:`🚗 ${v.nameEn} ${v.nameZh||""}`,sub:v.type||"",view:"catalog",hay:`${v.nameEn} ${v.nameZh||""} ${v.type||""} ${v.obtain||""}`.toLowerCase()}));
  (D.weapons||[]).forEach(v=>pool.push({kind:"武器",title:`🔫 ${v.nameEn} ${v.nameZh||""}`,sub:v.type||"",view:"catalog",hay:`${v.nameEn} ${v.nameZh||""} ${v.type||""} ${v.obtain||""}`.toLowerCase()}));
  (D.properties||[]).forEach(v=>pool.push({kind:"房产",title:`🏠 ${v.nameEn} ${v.nameZh||""}`,sub:v.type||"",view:"catalog",hay:`${v.nameEn} ${v.nameZh||""} ${v.loc||""}`.toLowerCase()}));
  (D.trophies||[]).forEach(v=>pool.push({kind:"奖杯",title:`🏆 ${v.nameEn} ${v.nameZh||""}`,sub:v.missable?"⚠️ 易错过":"",view:"trophies",hay:`${v.nameEn} ${v.nameZh||""} ${v.condition||""}`.toLowerCase()}));
  ((D.modsSection||{}).mods||[]).forEach(v=>pool.push({kind:"MOD",title:`🧩 ${v.name}`,sub:v.author||"",view:"pcmods",hay:`${v.name} ${v.author||""} ${v.desc||""}`.toLowerCase()}));
  ((D.modsSection||{}).ports||[]).forEach(v=>pool.push({kind:"移植资讯",title:`⚠️ ${v.name}`,sub:"玩家移植 · 风险说明",view:"pcmods",hay:`${v.name} ${v.author||""} 启动器 移植`.toLowerCase()}));
  if(S.spoiler) D.endings.forEach(e=>pool.push({kind:"结局",title:`${e.name} ${e.zh}`,sub:e.tier,view:"endings",
    hay:`${e.name} ${e.zh}`.toLowerCase()}));
  palItems=(q?pool.filter(p=>textMatch(p.hay,q)):pool.slice(0,9)).slice(0,14); palSel=0;
  $("#paletteResults").innerHTML=palItems.length?palItems.map((p,i)=>
    `<button class="pal-item ${i===palSel?"sel":""}" data-pal="${i}">
     <span class="p-kind">${p.kind}</span><span>${esc(p.title)}</span><span class="p-sub">${esc(p.sub)}</span></button>`).join("")
    :`<div style="padding:22px;text-align:center;opacity:.8">没有找到，换个关键词试试</div>`;
  $$("[data-pal]").forEach(b=>b.onclick=()=>palOpen(+b.dataset.pal));
}
function palOpen(i){ const p=palItems[i]; if(!p)return; closePalette();
  if(p.collectId) showCollectOnMap(p.collectId);
  else if(p.id) openInspector(p.id); else if(p.view) go(p.view); }
$("#searchPill").onclick=openPalette;
$("#palette").addEventListener("click",e=>{if(e.target.id==="palette")closePalette();});
$("#paletteInput").addEventListener("input",e=>palSearch(e.target.value));
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openPalette();}
  if(e.key==="Escape"){closePalette();}
  if(!$("#palette").classList.contains("hidden")){
    if(e.key==="ArrowDown"){e.preventDefault();palSel=Math.min(palItems.length-1,palSel+1);palSearchKeep();}
    if(e.key==="ArrowUp"){e.preventDefault();palSel=Math.max(0,palSel-1);palSearchKeep();}
    if(e.key==="Enter"){e.preventDefault();palOpen(palSel);}
  }
});
function palSearchKeep(){ $$(".pal-item").forEach((el,i)=>el.classList.toggle("sel",i===palSel)); }

/* ---------- 顶栏 / 小窗 ---------- */
$("#spoilerSwitch").onclick=()=>{S.spoiler=!S.spoiler;saveState();render(false);
  toast(S.spoiler?"🔓 剧透已显示":"🔒 防剧透已开启"); if(selId&&!collectById[selId])openInspector(selId);};
async function openMini(){
  if(invoke){ try{ await invoke("open_mini"); toast("🪟 小窗已呼出（Ctrl+Alt+G 显示/隐藏）"); }
    catch(e){ toast("打开小窗失败："+e); } }
  else window.open("mini.html","gta6-mini","width=380,height=520");
}
$("#miniBtn").onclick=openMini;
document.addEventListener("keydown",e=>{
  if(e.ctrlKey&&e.altKey&&e.key.toLowerCase()==="g"){ e.preventDefault(); openMini(); }
});
window.addEventListener("focus",async()=>{ const v=S.view; await loadState(); S.view=v; render(false); });

/* ---------- 进度互通（空间版 ID 口径） ----------
   空间版：主线 m-{章}-{序}、支线 s-{序}、陌生人 g-{序}、100% c-{序}；
   本软件：m{章}-{序}、s{序}、g{序}、c{序}。导出同时带两套，导入自动识别。 */
const toSpaceId = id => id.replace(/^m(\d+)-(\d+)$/,"m-$1-$2").replace(/^([sgc])(\d+)$/,"$1-$2");
const fromSpaceId = id => String(id).replace(/^m-(\d+)-(\d+)$/,"m$1-$2").replace(/^([sgc])-(\d+)$/,"$1$2");
function buildExport(){
  const progress={};
  Object.keys(S.done||{}).forEach(id=>{ if(S.done[id]) progress[toSpaceId(id)]=true; });
  const counts={};
  Object.entries(S.counts||{}).forEach(([id,v])=>counts[toSpaceId(id)]=v);
  return { format:"gta6-guide-progress", version:"1.3.0", exportedAt:new Date().toISOString(),
    progress, done:S.done, fav:S.fav, counts, countsLocal:S.counts,
    collectDone:S.collectDone, savings:S.savings, checking:S.checking,
    endingCheck:S.endingCheck, spoiler:S.spoiler, route:S.route };
}
function normalizeImport(v){
  const out={done:{},fav:{},counts:{},collectDone:{},endingCheck:{}};
  const takeDone=(obj)=>{ if(!obj||typeof obj!=="object")return;
    Object.entries(obj).forEach(([id,val])=>{ if(val) out.done[fromSpaceId(id)]=true; }); };
  takeDone(v.done); takeDone(v.progress);
  if(Array.isArray(v.progress)) v.progress.forEach(r=>{ if(r&&(r.done||r.checked)) out.done[fromSpaceId(r.id)]=true; });
  if(v.fav) Object.entries(v.fav).forEach(([id,val])=>{ if(val) out.fav[fromSpaceId(id)]=true; });
  const takeCounts=(obj)=>{ if(!obj||typeof obj!=="object")return;
    Object.entries(obj).forEach(([id,val])=>{ const n=Number(val)||0;
      const k=fromSpaceId(id); out.counts[k]=Math.max(out.counts[k]||0,n); }); };
  takeCounts(v.counts); takeCounts(v.countsLocal);
  if(v.collectDone) Object.entries(v.collectDone).forEach(([id,val])=>{ if(val) out.collectDone[id]=true; });
  if(v.endingCheck) Object.entries(v.endingCheck).forEach(([id,val])=>{ if(val) out.endingCheck[id]=true; });
  ["savings","checking"].forEach(k=>{ if(typeof v[k]==="number") out[k]=v[k]; });
  if(typeof v.spoiler==="boolean") out.spoiler=v.spoiler;
  if(Array.isArray(v.route)) out.route=v.route;
  return out;
}
function applyImport(v){
  const inc=normalizeImport(v), mode=S.importMode||"union";
  const before=Object.keys(S.done||{}).length;
  if(mode==="overwrite"){
    S.done=inc.done; S.fav=inc.fav; S.counts=inc.counts;
    S.collectDone=inc.collectDone; S.endingCheck=inc.endingCheck;
    if(inc.savings!=null)S.savings=inc.savings;
    if(inc.checking!=null)S.checking=inc.checking;
  }else{
    S.done={...S.done,...inc.done}; S.fav={...S.fav,...inc.fav};
    S.collectDone={...S.collectDone,...inc.collectDone};
    S.endingCheck={...S.endingCheck,...inc.endingCheck};
    Object.entries(inc.counts).forEach(([id,n])=>S.counts[id]=Math.max(S.counts[id]||0,n));
    if(inc.savings!=null)S.savings=Math.max(S.savings||0,inc.savings);
    if(inc.checking!=null)S.checking=Math.max(S.checking||0,inc.checking);
  }
  if(inc.route) S.route=inc.route;
  saveState(); render(false);
  toast(`✅ 导入完成（${mode==="overwrite"?"覆盖":"合并取并集"}）：完成标记 ${before} → ${Object.keys(S.done).length}`);
}
$("#exportBtn").onclick=async()=>{
  if(!invoke){ toast("浏览器预览模式不支持导出，请在 Windows 软件中使用"); return; }
  try{ const p=await invoke("export_progress",{state:buildExport()});
    if(p) toast("✅ 进度已导出：" + p); }catch(e){ toast("导出失败：" + e); }
};
$("#importBtn").onclick=async()=>{
  if(!invoke){ toast("浏览器预览模式不支持导入，请在 Windows 软件中使用"); return; }
  try{ const v=await invoke("import_progress");
    if(v) applyImport(v); }catch(e){ toast("导入失败：" + e); }
};

/* ---------- v1.3 图鉴 / 奖杯 / PC游玩与MOD ---------- */
let catalogTab="vehicles", catalogQ="";
const CATALOG_TABS=[["vehicles","🚗 车辆"],["weapons","🔫 武器"],["properties","🏠 房产 · 生意"]];
function catalogItems(){ return D[catalogTab]||[]; }
function viewCatalog(){
  const meta=D.catalogMeta||{};
  const items=catalogItems().filter(v=>textMatch(`${v.nameEn} ${v.nameZh||""} ${v.type||""} ${v.obtain||""} ${v.loc||""}`,catalogQ));
  const cards=items.map(v=>`<div class="card cat-card">
    <div class="cat-head"><b>${esc(v.nameZh||v.nameEn)}</b><span class="chip">${esc(v.type||"")}</span>
    ${v.precision==="exact"?'<span class="chip teal">精确位置</span>':v.precision==="place"?'<span class="chip">地点级</span>':""}</div>
    <div class="cat-en">${esc(v.nameEn)}</div>
    <p>${esc(v.obtain||v.income||"")}</p>
    ${v.loc?`<p>📍 ${esc(v.loc)}</p>`:""}
    ${v.price?`<p>💲 ${esc(v.price)}</p>`:""}
    ${v.income&&v.obtain?`<p>收益：${esc(v.income)}</p>`:""}
    ${v.gx!=null?`<button class="btn ghost sm" data-catmap="${esc(v.nameEn)}">📍 在地图看</button>`:""}
    ${v.source?`<div class="cat-src"><a href="${esc(v.source)}" target="_blank" rel="noreferrer">来源</a></div>`:""}
  </div>`).join("");
  return head("图鉴 · 房产",`车辆 ${(D.vehicles||[]).length} · 武器 ${(D.weapons||[]).length} · 房产生意 ${(D.properties||[]).length}（收录口径见页脚与 README，未核实的不收）。有坐标的条目可在地图图层里看。`)
  + `<div class="toolbar-row">${CATALOG_TABS.map(([k,l])=>`<button class="mchip dark ${catalogTab===k?"active":""}" data-cattab="${k}">${l} ${(D[k]||[]).length}</button>`).join("")}
     <input class="search-input" id="catalogSearch" placeholder="搜索名称/类型/位置（支持拼音）" value="${esc(catalogQ)}"></div>
     <div class="grid cols3">${cards||'<div class="card">没有匹配条目</div>'}</div>`
  + (meta.countsNote?`<div class="card" style="margin-top:14px"><b>收录口径</b><p style="line-height:1.8">${esc(meta.countsNote)}</p></div>`:"")
  + sourcesHtml();
}
function bindCatalog(){
  $$("[data-cattab]").forEach(b=>b.onclick=()=>{catalogTab=b.dataset.cattab;render(false);});
  const inp=$("#catalogSearch"); if(inp) inp.addEventListener("input",e=>{catalogQ=e.target.value;
    const pos=inp.selectionStart; render(false); const n=$("#catalogSearch"); n.focus(); n.setSelectionRange(pos,pos);});
  $$("[data-catmap]").forEach(b=>b.onclick=()=>{
    const v=catalogItems().find(x=>x.nameEn===b.dataset.catmap); if(!v||v.gx==null)return;
    const catKey=catalogTab; if(!S.collectCats.includes(catKey))S.collectCats.push(catKey);
    saveState(); go("map"); mapState.base="game"; mapState.cx=v.gx; mapState.cy=v.gy;
    mapState.scale=Math.max(mapState.scale,0.6); mapState.fitted=true; render(false);
    toast(`📍 ${v.nameZh||v.nameEn} 已定位`);
  });
}
let trophyQ="";
function viewTrophies(){
  const list=(D.trophies||[]).filter(t=>textMatch(`${t.nameEn} ${t.nameZh||""} ${t.condition||""}`,trophyQ));
  const done=(D.trophies||[]).filter(t=>S.trophyDone[t.nameEn]).length;
  const miss=D.missables||[];
  return head("奖杯 · 成就",`共 ${(D.trophies||[]).length} 个，已达成 ${done}。⚠️ 为易错过/限时相关，与会错过任务联动提醒。`)
  + `<div class="toolbar-row"><input class="search-input" id="trophySearch" placeholder="搜索奖杯（支持拼音）" value="${esc(trophyQ)}" style="flex:1"></div>
  <div class="card" style="margin-bottom:14px"><b>⚠️ 会错过任务联动提醒</b>
    <p style="line-height:1.9">${miss.map(m=>`第${m.ch}章 ${esc(m.zh)}（${esc(m.name)}）— ${esc(m.deadline)}`).join("<br>")}</p></div>
  <div class="grid cols2">${list.map(t=>`<div class="card cat-card ${S.trophyDone[t.nameEn]?"done-card":""}">
    <label class="cat-head" style="cursor:pointer"><input type="checkbox" data-trophy="${esc(t.nameEn)}" ${S.trophyDone[t.nameEn]?"checked":""}>
    <b>${esc(t.nameZh||t.nameEn)}</b>${t.missable?'<span class="chip warn">⚠️ 易错过</span>':""}</label>
    <div class="cat-en">${esc(t.nameEn)}</div><p>${esc(t.condition||"")}</p>
    ${t.note?`<p>${esc(t.note)}</p>`:""}
    ${t.source?`<div class="cat-src"><a href="${esc(t.source)}" target="_blank" rel="noreferrer">来源</a></div>`:""}
  </div>`).join("")||'<div class="card">没有匹配奖杯</div>'}</div>` + sourcesHtml();
}
function bindTrophies(){
  $$("[data-trophy]").forEach(c=>c.onchange=()=>{S.trophyDone[c.dataset.trophy]=c.checked;saveState();render(false);});
  const inp=$("#trophySearch"); if(inp) inp.addEventListener("input",e=>{trophyQ=e.target.value;
    const pos=inp.selectionStart; render(false); const n=$("#trophySearch"); n.focus(); n.setSelectionRange(pos,pos);});
}
function viewPcMods(){
  const M=D.modsSection||{};
  const link=(u,l)=>u?`<a href="${esc(u)}" target="_blank" rel="noreferrer">${l||"官方页"}</a>`:"";
  return head("PC 游玩与 MOD","官方 PC 版尚未公布。这一页分清：正规串流方式、玩家移植启动器的资讯与风险、可核实的单机工具、假修改器避坑。")
  + `<div class="card warn-card"><b>⚠️ 现状先说清</b><p style="line-height:1.9">${esc(M.statusNote||"官方 PC 版未公布，所谓 PC 修改器/解锁工具多为诈骗或病毒，谨防上当。")}</p></div>
  <div class="section-title">✅ 正规方式：在 PC 上玩（串流自有主机）</div>
  <div class="grid cols2">${(M.officialWays||[]).map(w=>`<div class="card cat-card">
    <div class="cat-head"><b>${esc(w.name)}</b></div><p><b>需要：</b>${esc(w.need||"")}</p><p>${esc(w.desc||"")}</p>
    <div class="cat-src">${link(w.url,"官方链接")}</div></div>`).join("")||'<div class="card">暂无</div>'}</div>
  <div class="section-title">⚠️ 玩家移植启动器（仅资讯与风险，不提供下载/教程）</div>
  <div class="grid cols2">${(M.ports||[]).map(w=>`<div class="card cat-card">
    <div class="cat-head"><b>${esc(w.name)}</b><span class="chip warn">非官方移植</span></div>
    ${w.author?`<p><b>作者/团队：</b>${esc(w.author)}</p>`:""}
    ${w.versions?`<p><b>版本演进：</b>${esc(w.versions)}</p>`:""}
    ${w.perf?`<p><b>帧数/画质：</b>${esc(w.perf)}</p>`:""}
    <p><b>当前状态：</b>${esc(w.status||"")}</p>
    ${w.identify?`<p><b>真假识别：</b>${esc(w.identify)}</p>`:""}
    <p><b>风险：</b>${esc(w.risk||"")}</p>
    <div class="cat-src">${link(w.url,"资讯页")}</div></div>`).join("")||'<div class="card">暂无</div>'}</div>
  <div class="section-title">🧩 可核实的单机工具 / MOD</div>
  <div class="grid cols2">${(M.mods||[]).map(w=>`<div class="card cat-card">
    <div class="cat-head"><b>${esc(w.name)}</b><span class="chip">${esc(w.origin||"")}</span><span class="chip">${esc(w.type||"")}</span></div>
    <p><b>作者：</b>${esc(w.author||"")} · <b>平台：</b>${esc(w.platform||"")}</p><p>${esc(w.desc||"")}</p>
    <p><b>风险：</b>${esc(w.risk||"")}</p>
    <div class="cat-src">${link(w.url,"官方发布页")}</div></div>`).join("")||'<div class="card">目前没有可核实的条目——PC 版未出，画面/载具类 mod 还不存在，宁缺毋滥。</div>'}</div>
  ${(M.domesticTools||[]).length?`<div class="section-title">🇨🇳 国内工具（已核实）</div>
  <div class="grid cols2">${M.domesticTools.map(w=>`<div class="card cat-card"><div class="cat-head"><b>${esc(w.name)}</b></div>
    <p><b>作者：</b>${esc(w.author||"")}</p><p>${esc(w.desc||"")}</p><p><b>风险：</b>${esc(w.risk||"")}</p>
    <div class="cat-src">${link(w.url,"发布页")}</div></div>`).join("")}</div>`:""}
  <div class="section-title">🚫 假修改器避坑名单</div>
  <div class="card"><p style="line-height:1.95">${(M.eliminated||[]).map(e=>`<b>${esc(e.name)}</b> — ${esc(e.reason)}`).join("<br>")||"暂无"}</p>
  <p style="line-height:1.95;margin-top:8px"><b>通用识别：</b>收费解锁、要求关闭杀毒、索要账号密码/验证码、无数字签名、仿冒官网域名——见到就关掉。</p></div>
  <div class="section-title">👀 关注清单（等 PC 版）</div>
  <div class="grid cols2">${(M.watchlist||[]).map(w=>`<div class="card cat-card"><div class="cat-head"><b>${esc(w.name)}</b></div>
    <p>${esc(w.why||"")}</p><div class="cat-src">${link(w.url,"站点")}</div></div>`).join("")}</div>
  ${(M.rumors||[]).length?`<div class="section-title">🗞️ PC 版传闻（非官方）</div>
  <div class="card"><p style="line-height:1.95">${M.rumors.map(r=>`${esc(r.text)}（来源：${esc(r.source||"")}；${esc(r.note||"传闻，未经官方证实")}）`).join("<br>")}</p></div>`:""}`
  + sourcesHtml();
}

/* ---------- v1.3 镜像 / 字号 / 手柄 / 分享卡 / 数据热更新 ---------- */
const DEFAULT_MIRRORS=[
  {name:"GitHub 直连",prefix:"",enabled:true},
  {name:"gh-proxy.com",prefix:"https://gh-proxy.com/",enabled:true},
  {name:"ghproxy.net",prefix:"https://ghproxy.net/",enabled:true},
  {name:"ghfast.top",prefix:"https://ghfast.top/",enabled:false},
];
const mirrors=()=> (Array.isArray(S.mirrors)&&S.mirrors.length?S.mirrors:DEFAULT_MIRRORS);
const mirrorUrl=(prefix,url)=> prefix&&/^https:\/\/github\.com\//.test(url)? prefix+url : url;
async function fetchViaMirrors(url){
  const list=mirrors().filter(m=>m.enabled);
  const errs=[];
  if(S.mirrorMode==="auto"&&list.length>1&&invoke){
    const timed=await Promise.all(list.map(async m=>{
      const t0=performance.now();
      try{ const text=await invoke("fetch_text",{url:mirrorUrl(m.prefix,url)});
        return {m,text,ms:Math.round(performance.now()-t0)}; }
      catch(e){ errs.push(`${m.name}: ${e}`); return null; }
    }));
    const ok=timed.filter(Boolean).sort((a,b)=>a.ms-b.ms);
    if(ok.length) return ok[0];
    throw new Error("全部镜像失败："+errs.join("；"));
  }
  for(const m of list.length?list:[{name:"直连",prefix:""}]){
    const t0=performance.now();
    try{ const text=await invoke("fetch_text",{url:mirrorUrl(m.prefix,url)});
      return {m,text,ms:Math.round(performance.now()-t0)}; }
    catch(e){ errs.push(`${m.name}: ${e}`); }
  }
  throw new Error("全部镜像失败："+errs.join("；"));
}
function applyFontScale(){
  const z=Number(S.fontScale)||1;
  document.getElementById("app").style.zoom=z;
}
let gpPrev=[], gpFocusIdx=-1, gpLastMove=0;
function gpFocusables(){
  return $$("#content .mission, #content .cat-card, #nav .nav-item, #content button, #topbar button")
    .filter(el=>el.offsetParent!==null);
}
function gpMove(dir){
  const items=gpFocusables(); if(!items.length)return;
  gpFocusIdx=Math.max(0,Math.min(items.length-1,gpFocusIdx+dir));
  items.forEach((el,i)=>el.classList.toggle("gp-focus",i===gpFocusIdx));
  items[gpFocusIdx].scrollIntoView({block:"nearest",behavior:"smooth"});
}
function gpLoop(){
  const gps=navigator.getGamepads?navigator.getGamepads():[];
  const gp=[...gps].find(Boolean);
  if(gp){
    const b=gp.buttons.map(x=>x.pressed);
    const ax=gp.axes[1]||0, now=performance.now();
    const down=b[13]||ax>0.6, up=b[12]||ax<-0.6;
    if((down||up)&&now-gpLastMove>220){ gpLastMove=now; gpMove(down?1:-1); }
    const pressed=i=>b[i]&&!gpPrev[i];
    if(pressed(0)){ const items=gpFocusables(); const el=items[gpFocusIdx];
      if(el){ const cb=el.querySelector('input[type=checkbox]'); if(cb){cb.checked=!cb.checked;cb.dispatchEvent(new Event("change"));} else el.click(); } }
    if(pressed(1)){ closePalette(); $("#inspector").classList.add("hidden"); }
    if(pressed(4)||pressed(5)){ const idx=NAV.findIndex(n=>n[0]===S.view);
      const n=NAV[(idx+(pressed(5)?1:-1)+NAV.length)%NAV.length]; gpFocusIdx=-1; go(n[0]); }
    gpPrev=b;
  }
  requestAnimationFrame(gpLoop);
}
function drawShareCard(){
  const p=progress();
  const cv=document.createElement("canvas"); cv.width=1200; cv.height=675;
  const x=cv.getContext("2d");
  const g=x.createLinearGradient(0,0,0,675);
  g.addColorStop(0,"#ffb37c"); g.addColorStop(.55,"#ffe9c4"); g.addColorStop(1,"#3d9aa4");
  x.fillStyle=g; x.fillRect(0,0,1200,675);
  x.beginPath(); x.arc(1020,120,90,0,7); x.fillStyle="rgba(255,246,220,.9)"; x.fill();
  const rr=(a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r);};
  rr(60,60,1080,555,36); x.fillStyle="rgba(62,36,22,.78)"; x.fill();
  x.strokeStyle="rgba(255,214,175,.6)"; x.lineWidth=2; x.stroke();
  x.fillStyle="#fff7ec"; x.font="800 54px 'Microsoft YaHei UI',sans-serif";
  x.fillText("GTA6 攻略 · Leonida 指南",110,150);
  x.font="400 28px 'Microsoft YaHei UI',sans-serif"; x.fillStyle="#ffd9ae";
  x.fillText("我的 Leonida 完成度",110,198);
  const pct=Math.round(p.main/p.mainTotal*100);
  x.font="800 120px 'Microsoft YaHei UI',sans-serif"; x.fillStyle="#fff7ec";
  x.fillText(pct+"%",110,340);
  x.font="400 30px 'Microsoft YaHei UI',sans-serif";
  x.fillText(`主线 ${p.main}/${p.mainTotal}`,470,270);
  x.fillText(`支线+陌生人 ${p.side+p.strg}/${p.sideTotal+p.strgTotal}`,470,322);
  x.fillText(`100% 清单 ${p.hund}/${p.hundTotal}`,470,374);
  const coll=COLLECT.reduce((a,c)=>a+collectedCount(c),0);
  const collTotal=COLLECT.reduce((a,c)=>a+c.points.length,0);
  x.fillText(`收集点位 ${coll}/${collTotal}`,470,426);
  D.chapters.forEach((c,i)=>{
    const ms=D.missions.filter(m=>m.ch===c.n), dn=ms.filter(m=>S.done[m.id]).length;
    const y=478+i*26;
    x.font="400 21px 'Microsoft YaHei UI',sans-serif"; x.fillStyle="#ffeedd";
    x.fillText(`第${c.n}章 ${dn}/${ms.length}`,110,y+6);
    rr(300,y-12,620,14,7); x.fillStyle="rgba(255,236,214,.25)"; x.fill();
    rr(300,y-12,620*(ms.length?dn/ms.length:0),14,7); x.fillStyle="#ec407a"; x.fill();
  });
  x.font="400 22px 'Microsoft YaHei UI',sans-serif"; x.fillStyle="rgba(255,247,236,.75)";
  x.fillText("非官方攻略工具 · SadLIU666/GTA6-Guide",110,645);
  return cv;
}
async function saveShareCard(){
  const cv=drawShareCard();
  const dataUrl=cv.toDataURL("image/png");
  if(invoke){
    try{ const path=await invoke("save_png",{base64:dataUrl.split(",")[1],filename:"gta6-progress-card.png"});
      if(path) toast("✅ 分享卡已保存："+path); return; }
    catch(e){ toast("保存失败："+e); return; }
  }
  const a=document.createElement("a"); a.href=dataUrl; a.download="gta6-progress-card.png"; a.click();
}
const DATA_PACK_URL="https://github.com/SadLIU666/GTA6-Guide/releases/latest/download/data.json";
function applyDataPack(pack){
  if(!pack||typeof pack!=="object") return false;
  const payload=pack.payload||pack;
  ["vehicles","weapons","trophies","properties","modsSection","catalogMeta"].forEach(k=>{
    if(payload[k]!=null) D[k]=payload[k];
  });
  if(Array.isArray(payload.collectibles)&&payload.collectibles.length){
    const byKey=Object.fromEntries(COLLECT.map(c=>[c.key,c]));
    payload.collectibles.forEach(c=>{ byKey[c.key]=c; });
    COLLECT=Object.values(byKey);
    Object.keys(collectById).forEach(k=>delete collectById[k]);
    COLLECT.forEach(c=>c.points.forEach(pt=>collectById[pt.id]={...pt,cat:c}));
  }
  if(pack.dataVersion) S.dataVersion=pack.dataVersion;
  return true;
}
async function loadDataPack(){
  if(!invoke) return;
  try{ const text=await invoke("load_data_pack");
    if(text){ const pack=JSON.parse(text); if(applyDataPack(pack)) saveState(); } }
  catch(e){ /* 数据包损坏则用内置数据，不阻塞启动 */ }
}
async function checkDataUpdate(box){
  if(!invoke){ box.innerHTML="浏览器预览模式不支持数据热更新。"; return; }
  box.innerHTML="正在通过镜像拉取数据包清单…";
  try{
    const {m,text,ms}=await fetchViaMirrors(DATA_PACK_URL);
    const pack=JSON.parse(text);
    if(!pack.dataVersion||!pack.payload) throw new Error("数据包格式不正确");
    if(String(pack.dataVersion)===String(S.dataVersion)){
      box.innerHTML=`数据已是最新（${esc(pack.dataVersion)}，经 ${esc(m.name)} ${ms}ms）。`; return;
    }
    await invoke("save_data_pack",{content:text});
    applyDataPack(pack); saveState(); render(false);
    box.innerHTML=`✅ 数据包已更新到 ${esc(pack.dataVersion)}（经 ${esc(m.name)} ${ms}ms），旧包已备份可回滚。`;
  }catch(e){ box.innerHTML="❌ 数据更新失败："+esc(e.message||e); }
}

/* ---------- 设置 / 自动更新 ---------- */
let updateInfo=null, updatePath=null, appInfoCache=null;
function viewSettings(){
  return head("设置 · 更新","小窗陪玩、进度互通与软件更新都在这里。更新源需自行配置，未配置时不会联网。") + `
  <div class="grid cols2">
    <div class="card"><b style="font-size:17px">🪟 小窗陪玩模式</b>
      <p style="margin:10px 0;line-height:1.8;color:#5d3d24">置顶小窗（380×520）显示下一个未完成任务、小地图与勾选按钮，遵守防剧透。全局快捷键 <kbd>Ctrl+Alt+G</kbd> 显示/隐藏（若被其他软件占用则失效，按钮仍可用）。</p>
      <button class="btn" id="setMiniBtn">呼出小窗</button></div>
    <div class="card"><b style="font-size:17px">🔁 进度互通（空间版兼容）</b>
      <p style="margin:10px 0;line-height:1.8;color:#5d3d24">导出同时写入空间版 ID（m-章-序 / s-序 / g-序 / c-序）与本软件 ID；导入自动识别两套口径。</p>
      <div style="display:flex;gap:9px;flex-wrap:wrap;align-items:center">
        <label style="font-size:14px">导入策略
          <select id="importModeSel" style="padding:9px 12px;border-radius:12px;border:1px solid #e6cda9;background:#fffdf8">
            <option value="union" ${S.importMode!=="overwrite"?"selected":""}>合并取并集（推荐）</option>
            <option value="overwrite" ${S.importMode==="overwrite"?"selected":""}>覆盖现有进度</option>
          </select></label>
        <button class="btn ghost" id="setExportBtn">导出进度</button>
        <button class="btn ghost" id="setImportBtn">导入进度</button>
      </div></div>
    <div class="card"><b style="font-size:17px">🔤 字号缩放</b>
      <p style="margin:10px 0;line-height:1.8;color:#5d3d24">副屏离得远时放大全界面。手柄：方向键/左摇杆移动焦点，A 确认/勾选，B 返回，LB/RB 切换分区。</p>
      <div style="display:flex;gap:9px">${[[1,"标准"],[1.15,"大"],[1.3,"特大"]].map(([z,l])=>`<button class="btn ${Number(S.fontScale)===z?"":"ghost"}" data-font="${z}">${l}</button>`).join("")}</div></div>
    <div class="card"><b style="font-size:17px">🖼️ 进度分享卡</b>
      <p style="margin:10px 0;line-height:1.8;color:#5d3d24">生成完成度图片（总进度/各章/收集数），不带个人隐私，可发抖音/朋友圈。</p>
      <button class="btn" id="shareCardBtn">生成分享卡 PNG</button>
      <div id="sharePreview" style="margin-top:12px"></div></div>
    <div class="card" style="grid-column:1/-1"><b style="font-size:17px">🪞 国内镜像源</b>
      <p style="margin:10px 0;line-height:1.8;color:#5d3d24">检查更新/下载/数据包都走镜像：自动模式并发测速选最快，失败自动切换；下载后 SHA256 校验不变。镜像是第三方转发，只提供速度不提供信任。</p>
      <div style="display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
        <label style="font-size:14px">模式 <select id="mirrorModeSel" style="padding:9px 12px;border-radius:12px;border:1px solid #e6cda9;background:#fffdf8">
          <option value="auto" ${S.mirrorMode!=="manual"?"selected":""}>自动测速选最快</option>
          <option value="manual" ${S.mirrorMode==="manual"?"selected":""}>按列表顺序（手动）</option></select></label>
        <button class="btn ghost" id="mirrorTestBtn">测速全部镜像</button>
        <span id="mirrorTestResult" style="font-size:14px"></span></div>
      <div id="mirrorList">${mirrors().map((m,i)=>`<div style="display:flex;gap:9px;align-items:center;padding:7px 0;border-top:1px dashed #ecd9ba">
        <label style="display:flex;gap:7px;align-items:center;min-width:170px"><input type="checkbox" data-mirror-on="${i}" ${m.enabled?"checked":""}><b>${esc(m.name)}</b></label>
        <code style="flex:1;word-break:break-all">${esc(m.prefix||"（直连）")}</code>
        <button class="btn ghost sm" data-mirror-up="${i}">↑</button>
        <button class="btn ghost sm" data-mirror-del="${i}">删除</button></div>`).join("")}</div>
      <div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:11px">
        <input class="search-input" id="mirrorNameInput" placeholder="镜像名称" style="width:160px">
        <input class="search-input" id="mirrorPrefixInput" placeholder="前缀，如 https://gh-proxy.com/" style="flex:1;min-width:240px">
        <button class="btn ghost" id="mirrorAddBtn">添加镜像</button></div></div>
    <div class="card" style="grid-column:1/-1"><b style="font-size:17px">📦 攻略数据热更新</b>
      <p style="margin:10px 0;line-height:1.8;color:#5d3d24">图鉴/奖杯/收集点位等数据与软件分离：从仓库 Release 的 data.json 拉取新数据包（当前数据版本：<b>${esc(S.dataVersion||"内置")}</b>），版本比对后应用，旧包自动备份可回滚；数据包损坏时自动用内置数据。</p>
      <div style="display:flex;gap:9px;flex-wrap:wrap"><button class="btn" id="dataUpdateBtn">检查数据更新</button>
      <button class="btn ghost" id="dataRollbackBtn">回滚上一版数据</button></div>
      <div id="dataResult" style="margin-top:11px;line-height:1.85;color:#5d3d24"></div></div>
    <div class="card" style="grid-column:1/-1"><b style="font-size:17px">⬆️ 检查更新</b>
      <p style="margin:10px 0;line-height:1.8;color:#5d3d24">默认更新源为 GitHub 仓库 SadLIU666/GTA6-Guide 的最新 Release 清单，可改成自建清单地址（格式：<code>{"version":"1.3.0","url":"https://…/setup.exe","sha256":"…","notes":"…"}</code>）。
      下载后先校验 SHA256 再提示安装，不会自动运行。当前版本 v1.3.0。</p>
      <div style="display:flex;gap:9px;flex-wrap:wrap">
        <input class="search-input" id="updateUrlInput" style="flex:1;min-width:280px"
          placeholder="更新清单地址（默认 GitHub 官方源）" value="${esc(S.updateUrl||"")}">
        <button class="btn" id="checkUpdateBtn">检查更新</button>
      </div>
      <div id="updateResult" style="margin-top:13px;line-height:1.85;color:#5d3d24">
        ${S.updateUrl?"已配置更新源，点「检查更新」拉取清单。":"⚠️ 更新源为空，将使用默认 GitHub 更新源。"}
      </div></div>
    <div class="card" style="grid-column:1/-1"><b style="font-size:17px">ℹ️ 关于</b>
      <p style="margin:10px 0;line-height:1.9;color:#5d3d24" id="aboutText">GTA6 攻略 · Leonida 指南 v1.3.0（Tauri 2 + Rust）<br>
      进度保存在本机应用数据目录 state.json，兼容 v1.1 旧进度。地图瓦片 WebP 本地打包，离线可用；夜色为滤镜效果，非游戏夜图瓦片。</p></div>
  </div>` + sourcesHtml();
}
function bindSettings(){
  $("#setMiniBtn").onclick=openMini;
  $("#setExportBtn").onclick=()=>$("#exportBtn").click();
  $("#setImportBtn").onclick=()=>$("#importBtn").click();
  $("#importModeSel").onchange=e=>{S.importMode=e.target.value;saveState();
    toast("导入策略："+(S.importMode==="overwrite"?"覆盖":"合并取并集"));};
  $("#updateUrlInput").addEventListener("change",e=>{S.updateUrl=e.target.value.trim();saveState();render(false);});
  $("#checkUpdateBtn").onclick=checkUpdate;
  $$("[data-font]").forEach(b=>b.onclick=()=>{S.fontScale=Number(b.dataset.font);saveState();applyFontScale();render(false);});
  $("#shareCardBtn").onclick=async()=>{ const cv=drawShareCard();
    $("#sharePreview").innerHTML=`<img src="${cv.toDataURL("image/png")}" style="width:100%;border-radius:16px">`;
    await saveShareCard(); };
  $("#mirrorModeSel").onchange=e=>{S.mirrorMode=e.target.value;saveState();toast("镜像模式："+(S.mirrorMode==="manual"?"手动顺序":"自动测速"));};
  const saveMirrors=list=>{S.mirrors=list;saveState();render(false);};
  $$("[data-mirror-on]").forEach(c=>c.onchange=()=>{const l=mirrors().map(m=>({...m}));l[+c.dataset.mirrorOn].enabled=c.checked;saveMirrors(l);});
  $$("[data-mirror-del]").forEach(b=>b.onclick=()=>{const l=mirrors().map(m=>({...m}));l.splice(+b.dataset.mirrorDel,1);saveMirrors(l);});
  $$("[data-mirror-up]").forEach(b=>b.onclick=()=>{const l=mirrors().map(m=>({...m}));const i=+b.dataset.mirrorUp;
    if(i>0){[l[i-1],l[i]]=[l[i],l[i-1]];saveMirrors(l);}});
  $("#mirrorAddBtn").onclick=()=>{const name=$("#mirrorNameInput").value.trim(),prefix=$("#mirrorPrefixInput").value.trim();
    if(!name||!/^https:\/\//.test(prefix)){toast("请填写镜像名称与 https 前缀");return;}
    saveMirrors([...mirrors().map(m=>({...m})),{name,prefix:prefix.endsWith("/")?prefix:prefix+"/",enabled:true}]);};
  $("#mirrorTestBtn").onclick=async()=>{ const out=$("#mirrorTestResult");
    if(!invoke){out.textContent="浏览器预览不支持测速";return;}
    out.textContent="测速中…";
    const res=await Promise.all(mirrors().map(async m=>{const t0=performance.now();
      try{await invoke("fetch_text",{url:mirrorUrl(m.prefix,DEFAULT_UPDATE_URL)});
        return `${m.name} ${Math.round(performance.now()-t0)}ms ✅`;}
      catch(e){return `${m.name} ❌`;}}));
    out.textContent=res.join(" · "); };
  $("#dataUpdateBtn").onclick=()=>checkDataUpdate($("#dataResult"));
  $("#dataRollbackBtn").onclick=async()=>{ const box=$("#dataResult");
    if(!invoke){box.innerHTML="浏览器预览不支持。";return;}
    try{ const text=await invoke("rollback_data_pack");
      if(text){const pack=JSON.parse(text);applyDataPack(pack);saveState();render(false);
        box.innerHTML="✅ 已回滚到上一版数据包。";}
      else box.innerHTML="没有可回滚的备份数据包。";
    }catch(e){box.innerHTML="❌ 回滚失败："+esc(e.message||e);} };
  if(invoke&&!appInfoCache) invoke("app_info").then(info=>{ appInfoCache=info;
    const el=$("#aboutText"); if(el&&info.dataDir) el.innerHTML+=`<br>数据目录：${esc(info.dataDir)}`;
  }).catch(()=>{});
}
async function checkUpdate(){
  const box=$("#updateResult"); const url=($("#updateUrlInput").value||"").trim();
  const finalUrl=url||DEFAULT_UPDATE_URL; S.updateUrl=finalUrl; saveState();
  if(!invoke){ box.innerHTML="浏览器预览模式不支持检查更新，请在 Windows 软件中使用。"; return; }
  box.innerHTML="正在通过镜像拉取更新清单…";
  try{
    const {m:usedMirror,text,ms:mirrorMs}=await fetchViaMirrors(finalUrl);
    const info=JSON.parse(text);
    if(!info.version||!info.url||!info.sha256) throw new Error("清单缺少 version/url/sha256 字段");
    updateInfo=info;
    const newer=String(info.version)!="1.3.0";
    box.innerHTML=`经 ${esc(usedMirror.name)}（${mirrorMs}ms）拉取。清单版本 <b>v${esc(info.version)}</b>${newer?"（与当前 v1.3.0 不同）":"（已是最新）"}
      ${info.notes?`<br>${esc(info.notes)}`:""}
      ${newer?`<br><button class="btn teal" id="dlUpdateBtn" style="margin-top:9px">下载并校验 SHA256</button>`:""}`;
    const dl=$("#dlUpdateBtn");
    if(dl) dl.onclick=downloadUpdate;
  }catch(e){ box.innerHTML="❌ 检查失败："+esc(e.message||e); }
}
async function downloadUpdate(){
  const box=$("#updateResult"); if(!updateInfo)return;
  box.innerHTML="正在下载更新包并校验 SHA256…（大文件可能需要一会儿）";
  try{
    const name=decodeURIComponent(String(updateInfo.url).split("/").pop()||"GTA6-guide-setup.exe");
    let lastErr=null; updatePath=null;
    for(const m of mirrors().filter(x=>x.enabled)){
      try{ box.innerHTML=`正在经 ${esc(m.name)} 下载更新包并校验 SHA256…`;
        updatePath=await invoke("download_update",{url:mirrorUrl(m.prefix,updateInfo.url),sha256:updateInfo.sha256,filename:name});
        break; }catch(e){ lastErr=e; }
    }
    if(!updatePath) throw lastErr||new Error("全部镜像下载失败");
    box.innerHTML=`✅ 下载完成且 SHA256 校验通过：<br><code>${esc(updatePath)}</code><br>
      <button class="btn" id="installUpdateBtn" style="margin-top:9px">运行安装程序</button>
      <span style="opacity:.8">安装前建议先导出进度备份。</span>`;
    $("#installUpdateBtn").onclick=async()=>{
      try{ await invoke("open_path",{path:updatePath}); }catch(e){ toast("打开安装程序失败："+e); }
    };
  }catch(e){ box.innerHTML="❌ "+esc(e.message||e); }
}

/* ---------- 渲染分发 ---------- */
const VIEWS={overview:[viewOverview,bindOverview],story:[viewStory,null],missions:[viewMissions,bindMissions],
  map:[viewMap,bindMap],side:[viewSide,bindSide],catalog:[viewCatalog,bindCatalog],
  trophies:[viewTrophies,bindTrophies],pcmods:[viewPcMods,null],endings:[viewEndings,bindEndings],
  money:[viewMoney,bindMoney],hundred:[viewHundred,bindHundred],settings:[viewSettings,bindSettings]};
function render(scrollTop=true){
  renderNav();
  const [view,bind]=VIEWS[S.view]||VIEWS.overview;
  $("#content").innerHTML=view();
  bind&&bind();
  if(scrollTop) $("#content").scrollTop=0;
}
(async()=>{ await loadState(); await loadDataPack(); applyFontScale(); gpLoop();
  const h=location.hash.replace("#","").split("&");
  if(VIEWS[h[0]]) S.view=h[0];
  const hp=Object.fromEntries(h.slice(1).map(x=>x.split("=")));
  if(hp.base==="poster"||hp.base==="game") mapState.base=hp.base;
  if(hp.night==="1") S.mapNight=true;
  if(hp.collect) S.collectCats=hp.collect.split(",").filter(Boolean);
  if(hp.layer) mapState.layer=hp.layer;
  if(hp.route==="demo"){
    mapState.routeMode=true;
    const demo=[];
    COLLECT.forEach(c=>{ if(S.collectCats.includes(c.key)) demo.push(...c.points.slice(0,3).map(p=>p.id)); });
    if(demo.length) S.route=demo.slice(0,7);
  }
  if(hp.cx&&hp.cy&&hp.scale){ mapState.cx=+hp.cx; mapState.cy=+hp.cy;
    mapState.scale=+hp.scale; mapState.fitted=true; }
  render();
  if(hp.share==="1"&&S.view==="settings"){ const cv=drawShareCard();
    const pv=$("#sharePreview"); if(pv){pv.innerHTML=`<img src="${cv.toDataURL("image/png")}" style="width:100%;border-radius:16px">`;
    pv.scrollIntoView();} }
  const sel=h.find(x=>x.startsWith("sel="));
  if(sel) openInspector(sel.slice(4));
})();
