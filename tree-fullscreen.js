'use strict';
/* QQ秀 表达能力树：一张可平移/双指缩放的全局画幅，人和整棵树一起缩放。
   连接像脑图：人 → 两大维度 → 一级能力依次衔接 → 子分支往外长出。 */
window.createTreeFullscreen = function ({ growth, toast }) {
  const T = growth.tree;
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const fs = document.getElementById('tree-fullscreen');
  const head = document.getElementById('tree-fs-head');
  const phone = document.getElementById('phone');
  const stage = document.getElementById('tree-fs-stage');
  const detail = document.getElementById('tree-fs-detail');
  const back = document.getElementById('tree-fs-back');

  /* ---------- 世界画幅 ---------- */
  const WW = 1500, WH = 1700;
  let VIEW_W = 390, VIEW_H = 844;
  function measureView() { VIEW_W = stage.clientWidth || 390; VIEW_H = stage.clientHeight || 844; }
  const ROOT = { x: 750, y: 950 };          // 人在世界中的位置（脚底，与半屏原人对齐）
  const HUMAN_ORIGIN = { x: 750, y: 680 };  // 能力从人身上长出的位置
  const MIN_S = 0.28, MAX_S = 1.8;
  const DEFAULT = { s: 0.45, tx: -143, ty: 249 };

  /* 所有能力都直接连在人身上，呈扇形长出；
     左侧一组叫「个人表达」，右侧一组叫「社交表达」，这两个只是分类标签，不参与连线。 */
  const BRANCHES = [
    { key:'personal', label:'个人表达', en:'让我更像我自己', color:'#7c3aed', side:-1,
      hub:{ x:480, y:230 },
      nodes:[
        { key:'look',   no:'01', label:'形象表达', icon:'👗', lv:1, dim:'room',    x:480, y:300, kids:['穿搭','妆容','配饰','造型'] },
        { key:'persona',no:'02', label:'个性表达', icon:'💬', lv:2, dim:'trait',   x:450, y:560, kids:['口头禅','语气','签名','个性标签'] },
        { key:'emotion',no:'03', label:'情绪表达', icon:'😊', lv:3, dim:'action',  x:430, y:820, kids:['表情','情绪状态','情绪动作'] },
        { key:'hobby',  no:'04', label:'兴趣表达', icon:'🎮', lv:4, dim:'expand',  x:450, y:1080, kids:['IP','兴趣主题','收藏','爱好标签'] },
        { key:'scene',  no:'05', label:'场景表达', icon:'🏠', lv:5, dim:'room',    x:480, y:1340, kids:['房间','背景','摆件','主题空间'] }
      ]},
    { key:'social', label:'社交表达', en:'让我更好地参与社交', color:'#059669', side:1,
      hub:{ x:1020, y:230 },
      nodes:[
        { key:'chat',   no:'06', label:'对话表达', icon:'💬', lv:2, dim:'keyword',  x:1020, y:300, kids:['聊天话术','动态回复','关键词触发'] },
        { key:'action', no:'07', label:'动作互动', icon:'🤝', lv:3, dim:'action',   x:1050, y:560, kids:['打招呼','点赞','双人动作','合影'] },
        { key:'rel',    no:'08', label:'关系表达', icon:'💕', lv:4, dim:'postcard', x:1070, y:820, kids:['好友标识','亲密动作','关系纪念'] },
        { key:'group',  no:'09', label:'群体表达', icon:'👥', lv:5, dim:'expand',   x:1050, y:1080, kids:['群装扮','多人合框','群体动作','群身份'] }
      ]}
  ];
  const ALL = BRANCHES.flatMap(b => b.nodes.map(n => ({ ...n, cat:b.key, color:b.color, side:b.side })));
  const nodeState = n => { const lv = T.current().level; return lv >= n.lv ? 'unlocked' : (lv + 1 === n.lv ? 'available' : 'locked'); };

  let openKeys = new Set();
  let scale = DEFAULT.s, tx = DEFAULT.tx, ty = DEFAULT.ty;
  let pointers = new Map(), drag = null, pinch = null;

  function clampView() {
    measureView();
    const cw = WW * scale, ch = WH * scale;
    const padX = 130, padY = 150;
    const minTx = cw <= VIEW_W ? (VIEW_W - cw) / 2 - padX : VIEW_W - cw - padX;
    const maxTx = cw <= VIEW_W ? (VIEW_W - cw) / 2 + padX : padX;
    const minTy = ch <= VIEW_H ? (VIEW_H - ch) / 2 - padY : VIEW_H - ch - padY;
    const maxTy = ch <= VIEW_H ? (VIEW_H - ch) / 2 + padY : padY;
    // 边界永远包含默认视图，避免回到初始态时被夹走造成人物跳位
    tx = Math.max(Math.min(minTx, DEFAULT.tx), Math.min(Math.max(maxTx, DEFAULT.tx), tx));
    ty = Math.max(Math.min(minTy, DEFAULT.ty), Math.min(Math.max(maxTy, DEFAULT.ty), ty));
  }
  function focus(x, y, s) {
    scale = s != null ? s : scale;
    tx = VIEW_W / 2 - x * scale;
    ty = VIEW_H / 2 - y * scale;
    clampView(); applyView();
  }
  function applyView() {
    const w = stage.querySelector('.tree-world');
    if (w) w.style.transform = `translate(${tx}px,${ty}px) scale(${scale})`;
    const z = stage.querySelector('.tv-scale'); if (z) z.textContent = Math.round(scale * 100) + '%';
  }
  function resetView() { measureView(); scale = DEFAULT.s; tx = VIEW_W / 2 - ROOT.x * scale; ty = DEFAULT.ty; clampView(); applyView(); }

  /* 脑图连线：全部画在世界 SVG 里，随画幅一起缩放平移 */
  function path(from, to, color, on, kid) {
    const mx = (from.x + to.x) / 2, my = (from.y + to.y) / 2 - 10;
    const len = Math.hypot(to.x - from.x, to.y - from.y) + 30;
    const stroke = on ? '#d8b98a' : '#e2d2bb';
    return `<path class="world-line${kid ? ' kid-line' : ''}${on ? ' on' : ''}" d="M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}" stroke="${stroke}" style="--len:${len}"/>`;
  }
  function kidsPos(node) {
    const n = node.kids.length;
    const near = Math.ceil(n / 2), far = n - near;
    const gap = 84;                 // 同列节点纵向间距，大于卡片高 70
    const out = [];
    const put = (count, reach, dy) => {
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0 : (i - (count - 1) / 2);
        out.push({ x: node.x + node.side * reach, y: node.y + t * gap + dy });
      }
    };
    put(near, 178, -12);            // 近列：贴着父节点
    put(far, 296, 24);              // 远列：更外、上下错开，像树枝分叉
    return out;
  }
  /* 连线挂饰：单色剪影小图标（梅花 / 爆竹 / 铜钱 / 狮子头），克制、不抢戏 */
  const ICONS = [
    `<g fill="#cfab7a"><circle cx="0" cy="-7" r="5.5"/><circle cx="6.7" cy="-2.2" r="5.5"/><circle cx="4.1" cy="5.7" r="5.5"/><circle cx="-4.1" cy="5.7" r="5.5"/><circle cx="-6.7" cy="-2.2" r="5.5"/></g><circle r="2.2" fill="#fdf3e2"/>`,
    `<g fill="#cfab7a"><path d="M-1 -11h2v20h-2z"/><rect x="-5" y="-7" width="10" height="3.4" rx="1"/><rect x="-5" y="-1" width="10" height="3.4" rx="1"/><rect x="-5" y="5" width="10" height="3.4" rx="1"/></g><path d="M0 -11q4 -4 2 -7" stroke="#cfab7a" stroke-width="1.3" fill="none"/>`,
    `<circle r="8.5" fill="none" stroke="#cfab7a" stroke-width="3"/><rect x="-2.8" y="-2.8" width="5.6" height="5.6" fill="#cfab7a"/>`,
    `<g fill="#cfab7a"><circle cy="1" r="8.5"/><path d="M-8 -5Q-11 -11 -4 -9M8 -5Q11 -11 4 -9"/><circle cx="-3" cy="0" r="1.7" fill="#fdf3e2"/><circle cx="3" cy="0" r="1.7" fill="#fdf3e2"/><path d="M-4 6Q0 9 4 6"/></g>`
  ];
  function bezier(from, to, t) {
    const mx = (from.x + to.x) / 2, my = (from.y + to.y) / 2 - 10;
    const u = 1 - t;
    return { x: u * u * from.x + 2 * u * t * mx + t * t * to.x,
             y: u * u * from.y + 2 * u * t * my + t * t * to.y };
  }
  function lineDecor(from, to, i) {
    const t = 0.52 + (i % 3) * 0.05;
    const p = bezier(from, to, t);
    return `<g class="world-decor" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})" opacity=".65">${ICONS[i % ICONS.length]}</g>`;
  }

  function worldLines() {
    let s = '';
    BRANCHES.forEach(b => {
      const rc = b.key === 'personal' ? '#bdb1dd' : '#a7c6bb';
      b.nodes.forEach((n, i) => {
        const unlocked = nodeState(n) === 'unlocked';
        s += path(HUMAN_ORIGIN, n, rc, unlocked, false);
        s += lineDecor(HUMAN_ORIGIN, n, i);
      });
    });
    openKeys.forEach(key => {
      const n = ALL.find(x => x.key === key);
      if (n) kidsPos(n).forEach(p => s += path(n, p, n.color, true, true));
    });
    return s;
  }

  function buildWorld() {
    let nodes = '', labels = '';
    BRANCHES.forEach(b => {
      labels += `<div class="tree-world-label" style="left:${b.hub.x - 55}px;top:${b.hub.y - 62}px;color:${b.color}"><b>${b.label}</b><span>${b.en}</span></div>`;
      b.nodes.forEach(n => {
        const st = nodeState(n);
        const state = st === 'unlocked' ? '已长出' : st === 'available' ? '快解锁' : `Lv.${n.lv} 解锁`;
        nodes += `<button class="tree-world-node ${st}${openKeys.has(n.key) ? ' sel' : ''}" data-key="${n.key}" style="left:${n.x}px;top:${n.y}px;--sel-c:${b.color}" aria-label="${n.no} ${n.label}，${state}"><span class="nd-no">${n.no}</span><span class="nd-ic">${n.icon}</span><span class="nd-label">${n.label}</span>${st === 'unlocked' ? '' : '<span class="lk">🔒</span>'}</button>`;
      });
    });
    openKeys.forEach(key => {
      const n = ALL.find(x => x.key === key);
      if (!n) return;
      kidsPos(n).forEach((p, i) => {
        nodes += `<button class="tree-world-kid ${n.side < 0 ? 'left' : 'right'}" data-dim="${n.dim}" data-name="${esc(n.kids[i])}" data-parent="${n.key}" style="left:${p.x}px;top:${p.y}px;--c:${n.color};--d:${i * 0.05}s"><span class="kid-txt">${esc(n.kids[i])}</span></button>`;
      });
    });
    const meSrc = (() => { const el = document.querySelector('.solo img'); return el && el.src ? el.src : 'assets/characters/girl-puppy.webp'; })();
    stage.innerHTML = `<div class="tree-world" style="width:${WW}px;height:${WH}px">
      <svg class="tree-world-lines" viewBox="0 0 ${WW} ${WH}" width="${WW}" height="${WH}">${worldLines()}</svg>
      ${labels}${nodes}
      <div class="tree-world-me" style="left:${ROOT.x}px;top:${ROOT.y}px"><img src="${meSrc}" alt="我"></div>
    </div>
    <div class="tree-view-ctrls"><button class="tv-out" aria-label="缩小">−</button><span class="tv-scale">${Math.round(scale * 100)}%</span><button class="tv-in" aria-label="放大">+</button><button class="tv-fit" aria-label="回到全局">全局</button></div>`;
    stage.querySelector('.tv-out').addEventListener('click', e => { e.stopPropagation(); zoomBy(0.85); });
    stage.querySelector('.tv-in').addEventListener('click', e => { e.stopPropagation(); zoomBy(1.18); });
    stage.querySelector('.tv-fit').addEventListener('click', e => { e.stopPropagation(); if (openKeys.size) fitOpen(); else resetView(); });
    stage.querySelectorAll('.tree-world-node').forEach(el => el.addEventListener('click', e => { e.stopPropagation(); toggle(el.dataset.key); }));
    stage.querySelectorAll('.tree-world-kid').forEach(el => el.addEventListener('click', e => {
      e.stopPropagation();
      const n = ALL.find(x => x.key === el.dataset.parent);
      if (nodeState(n) === 'unlocked') { close(() => T.openDim(el.dataset.dim)); }
      else toast(`升到 Lv.${n.lv} 解锁「${n.label}」后可用「${el.dataset.name}」`);
    }));
    bindGestures();
    applyView();
  }

  function build() {
    buildWorld();
    const cur = T.current();
    document.getElementById('tree-fs-lv').textContent = cur.level >= 5 ? '已长满' : `Lv.${cur.level} · 再升 ${5 - cur.level} 级长满`;
    const sub = document.querySelector('#tree-fs-head p');
    if (sub) sub.textContent = openKeys.size ? `已展开 ${openKeys.size} 个维度 · 可继续点其他维度 · 装不下时自动缩小` : '点能力展开分支 · 人随画幅一起缩放';
  }

  function toggle(key) {
    measureView();
    if (openKeys.has(key)) openKeys.delete(key); else openKeys.add(key);
    build();
    if (openKeys.size === 0) resetView();
    else fitOpen();
  }

  // 把「人 + 所有已展开分支」适配进视野：默认只平移；装不下时才缩小（绝不放大）
  function fitOpen() {
    measureView();
    let minX = ROOT.x - 160, maxX = ROOT.x + 160;
    let minY = ROOT.y - 630, maxY = ROOT.y;
    openKeys.forEach(k => {
      const n = ALL.find(x => x.key === k);
      if (!n) return;
      minX = Math.min(minX, n.x); maxX = Math.max(maxX, n.x);
      minY = Math.min(minY, n.y); maxY = Math.max(maxY, n.y);
      kidsPos(n).forEach(p => {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      });
    });
    const bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
    const pad = 22;
    const fit = Math.min((VIEW_W - pad * 2) / bw, (VIEW_H - pad * 2) / bh);
    if (openKeys.size >= 2 && fit < scale) scale = Math.max(MIN_S, fit); // 单维度只平移；多维度装不下才缩小，绝不放大
    tx = VIEW_W / 2 - (minX + maxX) / 2 * scale;
    ty = VIEW_H / 2 - (minY + maxY) / 2 * scale;
    clampView(); applyView();
  }

  let zoomTimer = 0;
  function zoomBy(f, cx, cy) {
    const w = stage.querySelector('.tree-world');
    if (w) { w.classList.add('gesturing'); clearTimeout(zoomTimer); zoomTimer = setTimeout(() => w.classList.remove('gesturing'), 260); }
    cx = cx == null ? VIEW_W / 2 : cx; cy = cy == null ? VIEW_H / 2 : cy;
    const wx = (cx - tx) / scale, wy = (cy - ty) / scale;
    scale = Math.max(MIN_S, Math.min(MAX_S, scale * f));
    tx = cx - wx * scale; ty = cy - wy * scale;
    clampView(); applyView();
  }

  /* 拖拽 + 双指缩放（pointer 事件，兼容触屏与鼠标） */
  function bindGestures() {
    const w = stage.querySelector('.tree-world');
    function pos(e) { const r = stage.getBoundingClientRect(); return { x:e.clientX - r.left, y:e.clientY - r.top }; }
    w.addEventListener('pointerdown', e => {
      if (e.target.closest('.tree-world-node,.tree-world-kid,.tree-view-ctrls')) return;
      w.classList.add('gesturing');
      pointers.set(e.pointerId, pos(e)); w.setPointerCapture(e.pointerId);
      if (pointers.size === 1) drag = { p:pos(e), tx, ty };
      else if (pointers.size === 2) {
        const [a,b] = [...pointers.values()];
        pinch = { d:Math.hypot(a.x-b.x,a.y-b.y), s:scale, cx:(a.x+b.x)/2, cy:(a.y+b.y)/2 };
        drag = null;
      }
    });
    w.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, pos(e));
      if (pointers.size === 2 && pinch) {
        const [a,b] = [...pointers.values()];
        const d = Math.hypot(a.x-b.x,a.y-b.y);
        const ns = Math.max(MIN_S, Math.min(MAX_S, pinch.s * d / pinch.d));
        const wx = (pinch.cx - tx) / scale, wy = (pinch.cy - ty) / scale;
        scale = ns; tx = pinch.cx - wx * scale; ty = pinch.cy - wy * scale;
        clampView(); applyView();
      } else if (pointers.size === 1 && drag) {
        const p = pos(e);
        tx = drag.tx + (p.x - drag.p.x); ty = drag.ty + (p.y - drag.p.y);
        clampView(); applyView();
      }
    });
    const up = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null; if (pointers.size === 0) { drag = null; w.classList.remove('gesturing'); } };
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
    w.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.1 : 0.9, ...Object.values(pos(e))); }, { passive:false });
  }

  const toastEl = document.getElementById('toast');
  function hideToast() { if (toastEl) { toastEl.classList.remove('show'); toastEl.style.setProperty('opacity', '0', 'important'); } }
  function open() {
    openKeys.clear();
    build(); hideToast(); resetView();
    fs.hidden = false; head.hidden = false; detail.hidden = false;
    phone.classList.add('tree-open');
    requestAnimationFrame(() => fs.classList.add('open'));
  }
  function close(after) {
    fs.classList.remove('open');
    if (toastEl) toastEl.style.removeProperty('opacity');
    setTimeout(() => {
      phone.classList.remove('tree-open');
      fs.hidden = true; head.hidden = true; detail.hidden = true; openKeys.clear();
      if (after) after();
    }, 480);
  }
  back.addEventListener('click', () => close());
  document.addEventListener('keydown', e => { if (!fs.hidden && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } });
  document.addEventListener('click', e => {
    if (e.target.closest('.solo')) { e.stopPropagation(); open(); }
  }, true);

  return { open, close };
};
