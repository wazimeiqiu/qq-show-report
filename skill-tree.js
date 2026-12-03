'use strict';
/* 表达能力树：长在「我的QQ秀」面板系统里。人在中心，三条能力支线从背后展开。
   数据全部取自 growth.tree（DIMS / CATS / GROUPS / 等级解锁），点节点回到原有设定面板。 */
window.createSkillTree = function ({ growth, panel, closePanel, toast }) {
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const T = growth.tree;
  const ME_IMG = 'assets/characters/girl-puppy.png';

  /* 三条支线在 340×430 画布上的节点布局（百分比），顺序与 GROUPS.keys 对齐 */
  const LAYOUT = {
    express: { label:'自我表达', en:'EXPRESS', color:'#a78bfa', lx:'4%', ly:'2%',
      pos:{ trait:[18,58], room:[32,38], voice:[20,18] } },
    act:     { label:'互动能力', en:'ACT', color:'#34d399', lx:'41%', ly:'2%',
      pos:{ action:[50,55], keyword:[50,20] } },
    social:  { label:'社交能力', en:'SOCIAL', color:'#fbbf24', lx:'75%', ly:'2%',
      pos:{ postcard:[82,55], expand:[80,18] } }
  };
  const ROOT = [50, 84];

  function nodeState(d) {
    if (T.isOpen(d)) return 'unlocked';
    const lv = T.current().level + 1;
    return d.lv === lv ? 'available' : 'locked';
  }

  function linePath(points) {
    return points.map((p, i) => {
      const [x, y] = p;
      return `${i ? 'L' : 'M'} ${x} ${y}`;
    }).join(' ');
  }

  function drawLine(from, to, color, on, dashed) {
    const x1 = from[0] * 3.4, y1 = from[1] * 4.3, x2 = to[0] * 3.4, y2 = to[1] * 4.3;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - 12;
    return `<path class="tree-line${dashed ? ' root' : ''}${on ? ' on' : ''}" d="M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}" stroke="${color}" opacity="${on ? .95 : .42}"/>`;
  }

  function stageHtml() {
    const cur = T.current();
    const next = T.DIMS.filter(d => !T.isOpen(d)).sort((a, b) => a.lv - b.lv)[0];
    let lines = '';
    let nodes = '';
    let labels = '';
    T.GROUPS.forEach(g => {
      const L = LAYOUT[g.key];
      labels += `<div class="tree-branch-label" style="left:${L.lx};top:${L.ly};color:${L.color}"><b>${L.label}</b>${L.en}</div>`;
      const keys = g.keys.filter(k => L.pos[k]);
      let prev = ROOT;
      keys.forEach(k => {
        const d = T.dimOf(k), pos = L.pos[k], st = nodeState(d);
        lines += drawLine(prev, pos, L.color, st === 'unlocked', prev === ROOT);
        prev = pos;
        const lock = st === 'unlocked' ? '' : '<span class="lock">🔒</span>';
        nodes += `<button class="tree-node ${st}" data-command="tree:node:${k}" style="left:${pos[0]}%;top:${pos[1]}%" aria-label="${esc(d.label)}，${st === 'unlocked' ? '已解锁' : 'Lv.' + d.lv + ' 解锁'}">${T.svg(k)}${lock}</button>`;
      });
    });
    const bubble = next
      ? `再攒 <b>${Math.max(0, T.need(next) - cur.value)}</b> 经验，解锁「${esc(next.label)}」`
      : '所有表达能力都长出来了';
    return `<div class="tree-wrap">
      <div class="tree-stage">
        <div class="tree-halo"></div>
        <svg class="tree-lines" viewBox="0 0 340 430" preserveAspectRatio="none">${lines}</svg>
        ${labels}${nodes}
        <div class="tree-bubble">${bubble}</div>
        <div class="tree-me"><img src="${ME_IMG}" alt="我 · 沙拉酱"><span class="tree-me-tag">我 · 沙拉酱</span></div>
      </div>
      <div class="tree-legend"><span><i class="on"></i>已长出</span><span><i class="av"></i>快解锁</span><span><i class="off"></i>未解锁</span></div>
      <div id="tree-detail-slot"></div>
      <div class="tree-foot">我站在中间，三条支线都是 <b>我的表达能力</b>。<br>等级开维度，秀米丰富内容；点一颗节点看它能用在哪。</div>
    </div>`;
  }

  function detailHtml(key) {
    const d = T.dimOf(key); if (!d) return '';
    const st = nodeState(d);
    const stateText = st === 'unlocked' ? '已长出' : st === 'available' ? '快解锁' : `Lv.${d.lv} 解锁`;
    const btn = st === 'unlocked'
      ? `<button class="experience-primary" data-command="tree:open:${key}">看看能用在哪</button>`
      : `<button class="experience-primary" data-command="tasks">怎么升级 · 今日行为</button>`;
    return `<div class="tree-detail"><div class="td-ic">${T.svg(d.key)}</div>
      <div class="td-main"><b>${esc(d.label)} · ${esc(d.desc)}</b><small>${esc(d.use)}</small></div>
      <span class="td-state${st === 'unlocked' ? '' : ' locked'}">${stateText}</span></div>${btn}`;
  }

  function renderDetail(key) {
    const slot = document.getElementById('tree-detail-slot');
    if (slot) slot.innerHTML = detailHtml(key);
  }

  function open() {
    panel('我的表达能力树', stageHtml(), (cmd) => {
      const [a, b, k] = cmd.split(':');
      if (a === 'tree' && b === 'node') { renderDetail(k); return; }
      if (a === 'tree' && b === 'open') { T.openDim(k); return; }
      if (a === 'tree' && b === 'back') { open(); return; }
    });
  }

  return { open };
};
