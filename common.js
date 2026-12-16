const ROOM = (new URLSearchParams(location.search).get('room') || DEFAULT_ROOM).replace(/[^a-zA-Z0-9-]/g,'').slice(0,40) || 'svyato';
const BASE = DB_URL.replace(/\/+$/,'');
const DEMO = !BASE;
const BALLS_URL = `${BASE}/rooms/${ROOM}/balls.json`;
const DEMO_KEY = 'yalynka-demo-' + ROOM;

const COLORS = ['#d7263d','#f18f01','#ffd23f','#2a9d4b','#19b5c4','#2563c9','#7b3fc4','#e5548f','#c9ced6','#d4a017'];
const COLOR_NAMES = ['червона','помаранчева','жовта','зелена','бірюзова','синя','фіолетова','рожева','срібна','золота'];
const PATTERNS = ['Гладка','Смужки','Горошок','Зірочки','Сніжинки','Зигзаг'];
const SHAPES = ['Кулька','Крапля','Сніжинка','Серце'];

const SHAPE_PATHS = [
  'M0,-44 A44,44 0 1,1 -0.1,-44 Z',
  'M0,-52 C10,-30 42,-10 42,14 A42,40 0 1,1 -42,14 C-42,-10 -10,-30 0,-52 Z',
  'M0,-40 A40,40 0 1,1 -0.1,-40 Z',
  'M0,46 C-20,30 -50,10 -50,-16 C-50,-48 -12,-52 0,-24 C12,-52 50,-48 50,-16 C50,10 20,30 0,46 Z'
];
const SHAPE_TOP = [-44,-52,-54,-30];
// ширина, доступна для слова (з відступами від країв), і висота рядка для кожної форми
const TEXT_W = [66,60,58,70], TEXT_Y = [2,12,2,-10];
const meter = document.createElement('canvas').getContext('2d');
meter.font = '800 100px Segoe UI,Arial,sans-serif';
function flakeArms(len,color,width){
  let s='';
  for(let a=0;a<360;a+=60) s+=`<path transform="rotate(${a})" d="M0,0V${-len}M0,${-len*.78}l${-len*.17},${-len*.15}M0,${-len*.78}l${len*.17},${-len*.15}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none"/>`;
  return s;
}
let uid = 0;

function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function idx(v,n){v=Math.floor(Number(v));return v>=0&&v<n?v:0;}

function pattern(p){
  const W='rgba(255,255,255,.65)';
  let s='';
  if(p===1) for(const y of [-30,24]) s+=`<rect x="-55" y="${y}" width="110" height="9" fill="${W}"/>`;
  if(p===2) for(let x=-36;x<=36;x+=24) for(const y of [-30,28]) s+=`<circle cx="${x}" cy="${y}" r="5.5" fill="${W}"/>`;
  if(p===3) for(const [x,y] of [[-22,-26],[20,-30],[0,29],[-27,22],[28,20]]) s+=`<path transform="translate(${x},${y})" d="M0,-9 L2.6,-3 9,-2.8 4,1.5 5.6,8 0,4.4 -5.6,8 -4,1.5 -9,-2.8 -2.6,-3Z" fill="${W}"/>`;
  if(p===4) for(const [x,y] of [[0,-27],[-22,26],[22,26]]) for(const a of [0,60,120]) s+=`<path transform="translate(${x},${y}) rotate(${a})" d="M-11,0H11M7,-4L11,0L7,4M-7,-4L-11,0L-7,4" stroke="${W}" stroke-width="2.2" fill="none"/>`;
  if(p===5) for(const y of [-27,27]) s+=`<path d="M-55,${y} l11,-10 11,10 11,-10 11,10 11,-10 11,10 11,-10 11,10 11,-10 11,10" stroke="${W}" stroke-width="5" fill="none"/>`;
  return s;
}

// SVG-вміст іграшки з центром у (0,0), приблизно 100×100
function ornament(b){
  const c=idx(b.c,COLORS.length), p=idx(b.p,PATTERNS.length), sh=idx(b.s,SHAPES.length);
  const id='o'+(++uid), d=SHAPE_PATHS[sh], top=SHAPE_TOP[sh], word=String(b.w||'').slice(0,30).trim();
  // кожне слово з нового рядка (не більше трьох рядків)
  const parts=word.split(/\s+/), lines=parts.length>3?[parts[0],parts[1],parts.slice(2).join(' ')]:parts;
  const widest=Math.max(...lines.map(l=>meter.measureText(l).width/100));
  const fs=Math.min(28,TEXT_W[sh]*(lines.length>2?.9:1)/(widest+.22),58/(lines.length*1.1));
  const text=lines.map((l,i)=>`<tspan x="0" y="${TEXT_Y[sh]+(i-(lines.length-1)/2)*fs*1.1}">${esc(l)}</tspan>`).join('');
  return `<defs><clipPath id="${id}c"><path d="${d}"/></clipPath>
  <radialGradient id="${id}g" cx=".32" cy=".28" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>
  <path d="M0,${top-6} v-10" stroke="#e8c766" stroke-width="3" fill="none"/>
  <rect x="-9" y="${top-7}" width="18" height="11" rx="3" fill="#e8c766"/>
  ${sh===2?flakeArms(54,'#eaf6ff',5):''}
  <path d="${d}" fill="${COLORS[c]}"/>
  <g clip-path="url(#${id}c)">${pattern(p)}<rect x="-55" y="-55" width="110" height="110" fill="url(#${id}g)"/></g>
  <text text-anchor="middle" dominant-baseline="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="#fff" stroke="#14202b" stroke-width="${fs/5}" stroke-linejoin="round" paint-order="stroke">${text}</text>`;
}

async function sendBall(b){
  if(DEMO){
    const all=JSON.parse(localStorage.getItem(DEMO_KEY)||'{}');
    all[Date.now()+'-'+Math.random().toString(36).slice(2,7)]=b;
    localStorage.setItem(DEMO_KEY,JSON.stringify(all));
    return;
  }
  const r=await fetch(BALLS_URL,{method:'POST',body:JSON.stringify({...b,t:{'.sv':'timestamp'}})});
  if(!r.ok) throw new Error('HTTP '+r.status);
}

// onBall(id, data) викликається для кожної іграшки; повтори відсіює отримувач
function listenBalls(onBall,onStatus){
  if(DEMO){
    const read=()=>Object.entries(JSON.parse(localStorage.getItem(DEMO_KEY)||'{}')).forEach(([k,v])=>onBall(k,v));
    addEventListener('storage',e=>{if(e.key===DEMO_KEY) read();});
    setInterval(read,700); read(); onStatus('демо-режим'); return;
  }
  const es=new EventSource(BALLS_URL);
  const handle=e=>{
    const {path,data}=JSON.parse(e.data); if(!data) return;
    if(path==='/') Object.entries(data).sort((a,b)=>a[1].t-b[1].t).forEach(([k,v])=>onBall(k,v));
    else if(path.split('/').length===2) onBall(path.slice(1),data);
  };
  es.addEventListener('put',handle); es.addEventListener('patch',handle);
  es.onopen=()=>onStatus('з’єднано');
  es.onerror=()=>onStatus('немає зв’язку, повторюю…');
}
