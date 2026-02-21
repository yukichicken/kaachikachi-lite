const STORAGE_KEY = "kachikachi_lite_kachikachi_v1";

function nowISO(){ return new Date().toISOString(); }
function clamp0(n){ n=Number(n); return Number.isFinite(n)?Math.max(0,Math.floor(n)):0; }
function deepCopy(o){ return JSON.parse(JSON.stringify(o)); }
function uuid(){
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,10);
}

function defaultState(){
  // 物理っぽく：固定本数（8本）
  return {
    g: 0,
    counters: [
      { id: uuid(), label: "ベル", count: 0 },
      { id: uuid(), label: "スイカ", count: 0 },
      { id: uuid(), label: "チェリー", count: 0 },
      { id: uuid(), label: "リプレイ", count: 0 },
      { id: uuid(), label: "弱チェ", count: 0 },
      { id: uuid(), label: "強チェ", count: 0 },
      { id: uuid(), label: "チャンス目", count: 0 },
      { id: uuid(), label: "その他", count: 0 },
    ],
    updatedAt: nowISO()
  };
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return defaultState();
    const s = JSON.parse(raw);
    if(!s || typeof s !== "object") return defaultState();
    s.g = clamp0(s.g);
    if(!Array.isArray(s.counters) || s.counters.length !== 8) return defaultState();
    for(const c of s.counters){
      if(!c.id) c.id = uuid();
      if(typeof c.label !== "string") c.label = "項目";
      c.count = clamp0(c.count);
    }
    return s;
  }catch{
    return defaultState();
  }
}

let state = loadState();
function save(){
  state.updatedAt = nowISO();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/* UI */
const gCountEl = document.getElementById("gCount");
const gridEl = document.getElementById("grid");

const allResetBtn = document.getElementById("allReset");
const gResetBtn = document.getElementById("gReset");

const labelBtn = document.getElementById("labelBtn");
const labelDialog = document.getElementById("labelDialog");
const labelList = document.getElementById("labelList");
document.getElementById("closeLabel").onclick = () => labelDialog.close();
labelBtn.onclick = () => { renderLabelEditor(); labelDialog.showModal(); };

function render(){
  gCountEl.textContent = String(state.g);

  gridEl.innerHTML = "";
  for(const c of state.counters){
    const div = document.createElement("div");
    div.className = "counter";
    div.innerHTML = `
      <div class="counter__top">
        <div class="counter__label">${escapeHTML(c.label)}</div>
        <div class="counter__value">${c.count}</div>
      </div>
      <button class="btn counter__btn" data-inc="${c.id}" type="button">+1</button>
    `;
    gridEl.appendChild(div);
  }
}

function escapeHTML(s){
  return String(s)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#39;");
}

/* G buttons */
document.querySelectorAll("button[data-g]").forEach(btn=>{
  btn.addEventListener("click", ()=>{
    state.g = clamp0(state.g + Number(btn.dataset.g));
    save(); render();
  });
});

gResetBtn.onclick = ()=>{
  if(!confirm("Gを0に戻します。よろしいですか？")) return;
  state.g = 0;
  save(); render();
};

/* ALL RESET */
allResetBtn.onclick = ()=>{
  if(!confirm("全カウンタとGを0に戻します。よろしいですか？")) return;
  state.g = 0;
  for(const c of state.counters) c.count = 0;
  save(); render();
};

/* counter inc (+1 only) with long-press repeat */
let repeatTimer = null;
let repeating = false;

function startRepeat(fn){
  stopRepeat();
  repeating = true;
  fn();
  repeatTimer = setInterval(fn, 90);
}
function stopRepeat(){
  repeating = false;
  if(repeatTimer) clearInterval(repeatTimer);
  repeatTimer = null;
}

gridEl.addEventListener("pointerdown", (e)=>{
  const b = e.target.closest("button[data-inc]");
  if(!b) return;
  const id = b.dataset.inc;
  const c = state.counters.find(x=>x.id===id);
  if(!c) return;

  e.preventDefault();
  startRepeat(()=>{
    c.count = clamp0(c.count + 1);
    save(); render();
  });
});

window.addEventListener("pointerup", stopRepeat);
window.addEventListener("pointercancel", stopRepeat);

/* single click (when not repeating) */
gridEl.addEventListener("click", (e)=>{
  const b = e.target.closest("button[data-inc]");
  if(!b) return;
  if(repeating) return;

  const id = b.dataset.inc;
  const c = state.counters.find(x=>x.id===id);
  if(!c) return;

  c.count = clamp0(c.count + 1);
  save(); render();
});

/* label editor */
function renderLabelEditor(){
  labelList.innerHTML = "";
  state.counters.forEach((c, idx)=>{
    const row = document.createElement("div");
    row.className = "labelRow";
    row.innerHTML = `
      <div>#${idx+1}</div>
      <input data-label="${c.id}" value="${escapeHTML(c.label)}" />
    `;
    labelList.appendChild(row);
  });
  labelList.querySelectorAll("input[data-label]").forEach(inp=>{
    inp.addEventListener("input", ()=>{
      const id = inp.dataset.label;
      const c = state.counters.find(x=>x.id===id);
      if(!c) return;
      c.label = inp.value;
      save();
      render();
    });
  });
}

/* init */
render();