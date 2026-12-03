'use strict';
/* 身份成长与主动邀约。仅本地演示，刷新后重置。 */
window.createGrowth = function ({ phone, homes, notify, panel, closePanel, visit, refresh }) {
  const $ = id => document.getElementById(id);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

  /* ---------- 规则配置（均可调） ---------- */
  const LEVELS = [
    { lv:1, title:'新手', need:0 }, { lv:2, title:'熟客', need:10 }, { lv:3, title:'常客', need:25 }, { lv:4, title:'达人', need:45 },
    { lv:5, title:'红人', need:70 }, { lv:6, title:'名人', need:100 }, { lv:7, title:'明星', need:140 }, { lv:8, title:'传奇', need:190 }
  ];
  const CATS = { express:'扩展表达维度', act:'互动能力', social:'社交能力' };
  const GROUPS = [
    { key:'express', hint:'我是什么样的人', keys:['trait','voice','room'] },
    { key:'act', hint:'我怎样对你表达', keys:['action','keyword'] },
    { key:'social', hint:'让表达被收到、被发现', keys:['postcard','expand'] }
  ];
  const ICONS = {
    avatar:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    friend:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 6a3 3 0 0 1 0 6M18 15a5 5 0 0 1 3 5"/>',
    trait:'<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01"/>',
    room:'<path d="M4 11 12 4l8 7v9H4Z"/><path d="M10 20v-5h4v5"/>',
    action:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
    voice:'<path d="M4 9h4l5-4v14l-5-4H4ZM16 9a4 4 0 0 1 0 6"/>',
    postcard:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="m3 8 9 6 9-6"/>',
    keyword:'<path d="M4 8h16M4 16h16M9 4 7 20M17 4l-2 16"/>',
    expand:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M19 8v6M16 11h6"/>',
    lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    edit:'<path d="M4 20h4L19 9l-4-4L4 16Z"/>'
  };
  const DIMS = [
    { key:'trait', label:'性格', cat:'express', lv:2, opts:['温柔体贴型','元气开朗型'], desc:'性格标签 + 微个性与小习惯', examples:'安静慢热、害羞问候、元气挥手', use:'用性格介绍自己，用问候方式、小习惯让形象更像你。', effect:'性格标签已回显到资料卡；小习惯为表现示意，尚未接入形象动作。' },
    { key:'room', label:'场景', cat:'express', lv:3, opts:['冬日卧室','星际游戏房'], desc:'房间背景 + 物件 + 节日主题', examples:'冬日卧室、兔耳花瓶、春节主题', use:'选择背景、摆放物件、搭配主题，让形象有自己的生活空间。', effect:'预览仅展示内容搭配；当前不替换主场景画面或摆放家具。' },
    { key:'action', label:'互动动作', cat:'act', lv:4, opts:['击掌','拥抱'], desc:'用两个形象对彼此做动作', examples:'击掌、拥抱、摸头、碰拳', use:'选择一个招牌动作，表达想与你互动的心意。', effect:'此处是动作内容预览，不向好友发送；对方参与仍需明确回应。' },
    { key:'voice', label:'声音', cat:'express', lv:5, opts:['软糯','清爽'], desc:'形象说话时的声音风格', examples:'软糯、清爽、元气、慵懒', use:'让同一句问候带上你的语气与声音特点。', effect:'仅预览声音风格，不生成或播放音频，也不发送语音。' },
    { key:'postcard', label:'收到明信片', cat:'social', lv:6, opts:['风景'], desc:'接住好友的分享与旅行纪念', examples:'旅行风景、手写心意、拍立得', use:'收到好友的明信片，用喜欢的样式展示与收藏。', effect:'当前只演示接收展示样式；没有真实来信，不自动产生共同记忆。' },
    { key:'keyword', label:'关键词', cat:'act', lv:7, opts:['晚安','加油'], desc:'对话里的形象表达彩蛋', examples:'晚安、加油、生日快乐', use:'在真实聊天里用关键词，让形象补充这句话的情绪。', effect:'这里只预览关键词与彩蛋方向，不自动发消息或触发真实聊天。' },
    { key:'expand', label:'引导扩列', cat:'social', lv:8, opts:['找游戏搭子'], desc:'带着形象、兴趣去认识新朋友', examples:'找游戏搭子、找同好、找聊天对象', use:'选择想认识谁，将形象和个人表达带到扩列卡中。', effect:'仅生成本地扩列卡预览，不发布、不匹配、不自动加好友。' }
  ];
  /* 两套资源的分工：经验 → 等级 → 解锁「维度」；秀米 → 抽取 → 解锁维度里的「内容」。
     opts 是该维度的基础款（解锁即拥有）；POOL 是需要用秀米抽取的内容，[名称, 类别, 稀有度] */
  const COST = 30;
  const POOL = {
    trait:[['安静慢热型','性格','普通'],['嘴硬心软型','性格','普通'],['治愈陪伴型','性格','稀有'],['戏精本精型','性格','稀有'],['害羞问候','微个性','普通'],['元气挥手','微个性','普通'],['先闻再吃','小习惯','普通'],['得意眨眼','微个性','稀有']],
    room:[['暖木客厅','背景','普通'],['林间露营','背景','普通'],['海边夏日','背景','稀有'],['复古唱片机','物件','普通'],['星空投影灯','物件','稀有'],['兔耳花瓶','物件','普通'],['春节主题','主题','限定'],['情人节主题','主题','限定'],['圣诞小屋','主题','限定']],
    action:[['摸头','动作','普通'],['贴贴','动作','稀有'],['碰拳','动作','普通'],['转圈圈','动作','稀有']],
    voice:[['元气','声音','普通'],['低沉','声音','普通'],['奶音','声音','稀有'],['慵懒','声音','稀有']],
    postcard:[['手写','样式','普通'],['拍立得','样式','普通'],['烫金','样式','稀有'],['复古邮票','样式','限定']],
    keyword:[['想你了','彩蛋','普通'],['哈哈哈','彩蛋','普通'],['生日快乐','彩蛋','稀有'],['新年好','彩蛋','限定']],
    expand:[['找聊天对象','卡片','普通'],['找同好','卡片','普通'],['找搭子逛街','卡片','稀有']]
  };
  const RARITY = { '普通':'r1', '稀有':'r2', '限定':'r3' };
  const poolOf = key => POOL[key] || [];
  const TASKS = {
    login:{ label:'每日登录', cap:1, hint:'首次进入 · 经验+3 秀米+10' },
    visit:{ label:'拜访好友', cap:3, hint:'串门好友的家 · 经验+3 秀米+5' },
    act:{ label:'日常互动', cap:6, hint:'打扫、浇水、留言、一起玩 · 赚经验和秀米，不自动推进关系' },
    care:{ label:'打理小家', cap:2, hint:'打扫、浇水自己的家 · 经验+1 秀米+3~5' }
  };
  const EVENTS = {
    login:{ label:'每日登录', g:3, c:10, task:'login', story:{ _:'今日首次登录，领到每日登录礼' } },
    visit:{ label:'串门拜访', g:3, c:5, task:'visit', story:{ _:'进门时，在脚垫下摸到了钱' } },
    greet:{ label:'打招呼', g:2, c:2, task:'act', story:{ _:'打了个招呼，拿到日常小奖励' } },
    help:{ label:'帮好友照料', g:3, c:6, task:'act', story:{ dust:'帮忙打扫，在角落里翻到了钱', water:'帮忙浇水，在花盆边捡到了钱', _:'帮了个小忙，发现一份小惊喜' }, coin:{ dust:10, water:8 } },
    note:{ label:'留言', g:3, c:3, task:'act', story:{ _:'留言已收进信箱' } },
    coop:{ label:'一起照料', g:6, c:12, task:'act', story:{ _:'花盆里长出新花苞，底下还压着一份惊喜' } },
    play:{ label:'一起玩游戏', g:4, c:6, task:'act', story:{ _:'一起玩了一局，拿到日常奖励' } },
    reply:{ label:'回应来访', g:2, c:2, task:'act', story:{ _:'回应了好友的来访' } },
    like:{ label:'点赞', g:1, c:1, task:'act', story:{ _:'给好友的家点了个赞' } },
    invite:{ label:'邀请来家', g:3, task:'act', story:{ _:'发出了邀请，等好友来家里坐坐' } },
    photo:{ label:'合影', g:2, task:'act', story:{ _:'保存一张场景照片，不代表好友本人参与' } },
    tidy:{ label:'打理小家', g:1, c:3, task:'care', story:{ dust:'打扫时，在沙发缝里摸出了钱', water:'浇水时，在花盆底下发现了钱', _:'把家里收拾了一下' }, coin:{ dust:5, water:3 } }
  };
  const OFFERS = [
    { key:'gift', name:'送一束小花', verb:'送你一束小花', price:20, kind:'gift', caption:'收到的一束小花', token:'小花束', scene:'flowers', desc:'送一点心意，由对方决定是否收下' },
    { key:'cafe', name:'一起喝咖啡', verb:'请你一起喝咖啡', price:30, kind:'activity', caption:'一起喝咖啡', token:'咖啡合影', scene:'cafe', desc:'留一段只属于我们俩的聊天时间' },
    { key:'dinner', name:'一起吃饭', verb:'请你一起吃饭', price:50, kind:'activity', caption:'一起吃饭', token:'晚餐合影', scene:'dinner', desc:'聊聊近况，吃一顿慢慢的晚餐' },
    { key:'travel', name:'海边旅行', verb:'邀你一起去海边', price:80, kind:'activity', caption:'一起去海边旅行', token:'海边明信片', scene:'beach', desc:'买一张双人体验票，带回共同记忆' },
    { key:'space', name:'宇宙旅行', verb:'邀你一起去看星星', price:160, kind:'activity', caption:'一起去宇宙旅行', token:'星空纪念照', scene:'space', desc:'攒秀米，实现一次想和你完成的旅行' },
    { key:'walk', name:'一起散步', verb:'邀你一起散步', price:0, kind:'activity', caption:'一起散步', token:'散步合影', scene:'walk', desc:'不用花钱，也可以主动靠近你' }
  ];
  const TITLES = ['好朋友','游戏搭子','旅行搭子'];
  const STATUS = { pending:'等待回应', accepted:'已接受 · 待出发', active:'体验中', done:'已完成', declined:'已婉拒', cancelled:'已取消', expired:'已过期' };
  const ALIAS = { xulun:'qing', guainver:'haodaer' };
  const ME_IMG = 'assets/characters/girl-puppy.png';

  /* ---------- 状态 ---------- */
  const friendsList = homes.filter(h => !h.mine);
  const fHome = id => friendsList.find(h => h.id === id);
  const friendId = id => ALIAS[id] || id;
  let S, curRoom = 'me';
  function fresh() {
    const rel = {};
    friendsList.forEach(h => { rel[h.id] = { title:'', titleRequest:null, visits:[], memories:[] }; });
    if (rel.bai) {
      rel.bai.title = '游戏搭子';
      rel.bai.memories.push({ id:'seed-game', name:'一起玩游戏', token:'游戏合影', scene:'game', day:-1, sample:true, kind:'activity' });
    }
    const owned = {};
    DIMS.forEach(d => { if (d.opts) owned[d.key] = new Set(d.opts); });
    const proposals = rel.kole ? [{ id:'seed-cafe', friend:'kole', offer:'cafe', direction:'in', state:'pending', day:0, note:'今天想和你聊聊近况，要一起喝杯咖啡吗？', price:30 }] : [];
    return { value:18, coins:230, counts:{ login:0, visit:0, act:0, care:0 }, day:0, rel, proposals, seq:0, profile:{ trait:'温柔体贴型' }, details:{}, seen:new Set(['trait']), owned, drawn:0 };
  }
  S = fresh();
  const dimOf = key => DIMS.find(d => d.key === key);
  const baseKind = d => ({ trait:'性格', room:'背景', action:'动作', voice:'声音', postcard:'样式', keyword:'彩蛋', expand:'卡片' }[d.key]);
  const itemsOf = d => [...d.opts.map(n => [n, baseKind(d), '普通']), ...poolOf(d.key)];
  const slotOf = (d, kind) => d.key === 'room' || (d.key === 'trait' && kind !== '性格') ? kind : '当前';
  const picked = (d, n, kind) => (S.details[d.key] || {})[slotOf(d, kind)] === n || (slotOf(d, kind) === '当前' && S.profile[d.key] === n);
  const ownedCount = d => itemsOf(d).filter(([n]) => S.owned[d.key].has(n)).length;
  const missing = d => poolOf(d.key).filter(([n]) => !S.owned[d.key].has(n));
  const drawable = d => !!d.opts && isOpen(d) && poolOf(d.key).length > 0;
  const levelOf = v => LEVELS.reduce((a, l, i) => v >= l.need ? i : a, 0);
  const ranked = () => friendsList.slice();
  const offerOf = key => OFFERS.find(o => o.key === key);
  const requestOf = id => S.proposals.find(p => p.id === id);
  const held = () => S.proposals.filter(p => p.direction === 'out' && p.state === 'pending').reduce((n, p) => n + p.price, 0);
  const available = () => S.coins - held();
  const walletText = () => `秀米 ${S.coins}${held() ? ' · 预留 ' + held() + ' · 可用 ' + available() : ''}`;
  const waitingForMe = () => S.proposals.filter(p => p.direction === 'in' && p.state === 'pending').length;
  const common = r => r.memories.filter(m => m.kind === 'activity');
  function changed() { render(); if (refresh) refresh(); }
  const dayLabel = d => { const n = S.day - d; return n <= 0 ? '今天' : n === 1 ? '昨天' : n + '天前'; };
  const need = d => LEVELS[d.lv - 1].need;
  const isOpen = d => S.value >= need(d);
  const pending = d => isOpen(d) && !!d.opts && !S.profile[d.key];
  const nextLocked = () => DIMS.filter(d => !isOpen(d)).sort((a, b) => a.lv - b.lv)[0];
  function valueOf(d) {
    if (d.key === 'room') return (S.details.room || {}).背景 || S.profile.room;
    return S.profile[d.key];
  }
  const svg = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`;

  /* ---------- 飘字 ---------- */
  let floats;
  function floatEl(kind, life) {
    if (!floats) { floats = document.createElement('div'); floats.className = 'g-floats'; phone.append(floats); }
    const el = document.createElement('div');
    el.className = 'g-float ' + kind;
    floats.append(el);
    setTimeout(() => el.remove(), life);
    return el;
  }
  function float(text, kind = '') { floatEl(kind, 2700).textContent = text; }
  // 日常奖励只结算经验和秀米。
  function reward(story, chips, tags = []) {
    // 同一时间只留一条奖励提示，新的顶掉旧的，避免叠成一摞
    floats && floats.querySelectorAll('.g-float.reward').forEach(el => el.remove());
    floatEl('reward', 3600).innerHTML = `<div class="g-r-story">${esc(story)}</div>` +
      (chips.length ? `<div class="g-r-chips">${chips.map(([k, t]) => `<span class="${k}">${esc(t)}</span>`).join('')}</div>` : '') +
      (tags.length ? `<div class="g-r-note">${esc(tags.join(' · '))}</div>` : '');
  }
  function addCoins(n) { S.coins += n; syncCoins(); }
  function syncCoins() {
    const el = $('coin-num'); if (el) el.textContent = S.coins;
    const wallet = $('coin-pill'); if (wallet) wallet.setAttribute('aria-label', `${walletText()}，点开钱包`);
  }

  /* ---------- 经验 ---------- */
  function addGrowth(n) {
    const before = levelOf(S.value);
    S.value += n;
    const after = levelOf(S.value), msgs = [];
    for (let i = before + 1; i <= after; i++) {
      const u = DIMS.find(x => x.lv === LEVELS[i].lv && x.lv > 1);
      msgs.push(`升级 Lv.${LEVELS[i].lv} ${LEVELS[i].title}${u ? ' · 身份卡解锁「' + u.label + '」' : ''}`);
    }
    return msgs;
  }

  function emit(type, room, who, detail) {
    const ev = EVENTS[type]; if (!ev) return;
    const chips = [], extra = [], tags = [];
    let coin = 0, capped = false;
    if (ev.g) {
      const t = TASKS[ev.task];
      if (S.counts[ev.task] < t.cap) {
        S.counts[ev.task]++;
        chips.push(['exp', `经验 +${ev.g}`]); extra.push(...addGrowth(ev.g).map(m => [m, 'up']));
        coin = ev.c ? (ev.coin && ev.coin[detail]) || ev.c : 0;
        if (coin) { addCoins(coin); chips.push(['coin', `秀米 +${coin}`]); }
      } else capped = true;
    }
    const raw = who != null ? [].concat(who) : room && room !== 'me' ? [room] : [];
    const ids = [...new Set(raw.map(friendId))].filter(id => S.rel[id]);
    ids.forEach(id => {
      S.rel[id].visits.unshift({ text:detail === 'dust' ? '帮忙打扫' : detail === 'water' ? '帮忙浇水' : ev.label, day:S.day });
      S.rel[id].visits = S.rel[id].visits.slice(0, 12);
    });
    if (capped) tags.unshift(`${TASKS[ev.task].label}今日经验、秀米已满`);
    let shown = false;
    if (chips.length || tags.length) {
      // 拿不到秀米时，不讲「捡到钱」的剧情，只写行为名；剧情句里不重复数字，数字只出现在标签里
      const story = ev.c && !coin ? ev.label : (ev.story && (ev.story[detail] || ev.story._)) || ev.label;
      reward(story, chips, tags);
      shown = true;
    }
    extra.forEach(([m, k]) => float(m, k));
    render();
    if (extra.some(e => e[1] === 'up')) { const b = $('g-entry'); b && (b.classList.remove('pulse'), void b.offsetWidth, b.classList.add('pulse')); }
    return shown;
  }

  function dayPass() {
    S.day++;
    S.counts = { login:0, visit:0, act:0, care:0 };
    S.proposals.forEach(p => { if (p.state === 'pending' && S.day - p.day >= 3) p.state = 'expired'; });
    syncCoins();
    float('新的一天 · 每日行为重置；满3天未回应的邀约释放预留秀米，关系不衰减');
    render(); emit('login', 'me');
  }

  /* ---------- 半屏：安静的入口 + 有事才提示 ---------- */
  function syncTrait() {
    const tags = document.querySelector('.p-tags'); if (!tags) return;
    let t = $('p-trait');
    if (S.profile.trait) { if (!t) { t = document.createElement('span'); t.id = 'p-trait'; tags.prepend(t); } t.textContent = S.profile.trait; }
    else if (t) t.remove();
  }
  let nudgeKey = '', nudgeTimer = 0;
  function hintOf() {
    const fresh = DIMS.find(pending);
    if (fresh) return { key:'u:' + fresh.key, text:`解锁了「${fresh.label}」· 去设定`, go:'card' };
    const waiting = waitingForMe();
    if (waiting) return { key:'w:' + waiting, text:`${waiting}份邀约等你回应`, go:'rel' };
    return null;
  }
  function render() {
    syncRoom(curRoom); syncTrait();
    const entry = $('g-entry'), nudge = $('g-nudge'); if (!entry || !nudge) return;
    const h = hintOf(), L = LEVELS[levelOf(S.value)];
    entry.dataset.dot = String(!!h);
    entry.setAttribute('aria-label', `打开我的身份卡，Lv.${L.lv}${L.title}，已解锁${DIMS.filter(isOpen).length}/${DIMS.length}个维度${h ? '，' + h.text : ''}`);
    if (!h) { nudgeKey = ''; nudge.hidden = true; clearTimeout(nudgeTimer); return; }
    nudge.dataset.go = h.go;
    if (h.key === nudgeKey) return;
    nudgeKey = h.key;
    nudge.textContent = h.text; nudge.hidden = false; nudge.classList.remove('fade');
    clearTimeout(nudgeTimer);
    nudgeTimer = setTimeout(() => nudge.classList.add('fade'), 7000);
  }

  /* ---------- 房间内：关系入口 / 名牌 / 合影 ---------- */
  function syncRoom(room) {
    curRoom = room;
    const chip = $('rel-chip'); if (!chip) return;
    if (room === 'me' || !S.rel[room]) { chip.dataset.stage = ''; chip.textContent = '邀约与共同记忆 ›'; return; }
    const r = S.rel[room];
    chip.dataset.stage = r.title ? '2' : '';
    chip.textContent = `${r.title || '我和' + fHome(room).owner} · 送礼 / 邀约 ›`;
  }
  function tagName(el, charId) {
    const id = charId && friendId(charId), r = id && S.rel[id];
    if (r && r.title) el.dataset.rel = r.title; else delete el.dataset.rel;
  }
  function photoTitle() { return '场景留念'; }

  /* ---------- 面板：我的身份卡 ---------- */
  const btns = items => '<div class="experience-buttons">' + items.map(([t, c]) => `<button data-command="${c}">${t}</button>`).join('') + '</div>';
  function tileHtml(d, isNew) {
    const wide = d.key === 'trait' ? ' wide' : '';
    const title = `<span class="idc-label">${svg(d.key)}${d.label}</span>`;
    if (!isOpen(d)) return `<button class="idc-tile locked${wide}" data-command="tile:${d.key}" aria-label="${d.label}，Lv.${d.lv}解锁，查看用途">${title}<span class="idc-lock">${svg('lock')}Lv.${d.lv} 解锁</span><small class="idc-brief">${d.desc}</small></button>`;
    const v = valueOf(d), own = `${ownedCount(d)}/${itemsOf(d).length}`;
    return `<button class="idc-tile${wide}${isNew ? ' fresh' : ''}" data-command="tile:${d.key}" aria-label="${d.label}，${v || '点我设定'}，已收集${own}">${title}<span class="idc-own idc-edit">${own}</span>${isNew ? '<span class="idc-new">NEW</span>' : ''}<span class="idc-val${v ? '' : ' set'}">${v ? esc(v) : '点我设定'}</span><small class="idc-brief">${d.desc}</small></button>`;
  }
  function groupsHtml(fresh) {
    return GROUPS.map(g => `<section class="idc-group ${g.key}"><div class="idc-group-title"><b>${CATS[g.key]}</b><small>${g.hint}</small></div><div class="idc-group-grid">${g.keys.map(k => tileHtml(dimOf(k), fresh.has(k))).join('')}</div></section>`).join('');
  }
  function idPanel() {
    const i = levelOf(S.value), L = LEVELS[i], N = LEVELS[i + 1];
    const pct = N ? (S.value - L.need) / (N.need - L.need) * 100 : 100;
    const nl = nextLocked(), open = DIMS.filter(isOpen).length;
    const fresh = new Set(DIMS.filter(d => isOpen(d) && !S.seen.has(d.key)).map(d => d.key));
    DIMS.filter(isOpen).forEach(d => S.seen.add(d.key));
    panel('我的身份卡', `<div class="idc">
      <div class="idc-top"><img class="idc-ava" src="${ME_IMG}" alt="我的形象">
        <div class="idc-head">
          <div class="idc-name"><span class="idc-label">名字</span><b>沙拉酱</b></div>
          <button class="idc-level" data-command="tasks" aria-label="查看成长任务"><span class="idc-label">成长等级 · ${open}/${DIMS.length} 已解锁</span><b>Lv.${L.lv} ${L.title}</b><span class="g-bar"><i style="width:${pct.toFixed(1)}%"></i></span><small>${nl ? `再积累 ${need(nl) - S.value} 解锁「${nl.label}」` : '身份卡已全部解锁'}</small></button>
        </div></div>
      <div class="idc-sheet grouped">${groupsHtml(fresh)}</div></div>
      <div class="idc-wallet"><i class="coin-dot"></i><div><b>${walletText()}</b><small>丰富自己，也可以向好友表达心意</small></div><button data-command="wallet">去使用</button></div>
      <div class="g-note">等级开维度，秀米丰富内容，抽到后由你选择使用。关系成长独立于个人能力，新的关系与称号仍需双方确认。</div>
      ${btns([['怎么升级 · 今日行为', 'tasks'], ['邀约与共同记忆', 'rel:list'], ['演示：+10 经验', 'boost:card'], ['演示：查看全部维度', 'unlockdemo'], ['演示：+100 秀米', 'coins:card']])}`, command);
  }

  function tasksPanel() {
    const i = levelOf(S.value), L = LEVELS[i], N = LEVELS[i + 1];
    const pct = N ? (S.value - L.need) / (N.need - L.need) * 100 : 100;
    const nl = nextLocked();
    const tasks = Object.entries(TASKS).map(([k, t]) => `<div class="g-task ${S.counts[k] >= t.cap ? 'full' : ''}"><div><strong>${t.label}</strong><small>${t.hint}</small></div><em>${S.counts[k]}/${t.cap}</em></div>`).join('');
    const unlocks = DIMS.filter(d => d.lv > 1).map(d => { const open = isOpen(d); return `<div class="g-unlock ${open ? 'open' : 'locked'}"><span class="g-tag ${d.cat}">${CATS[d.cat]}</span><div><strong>${d.label}</strong><small>${d.desc}</small></div><em>${open ? '已解锁' : 'Lv.' + d.lv + ' · ' + need(d)}</em></div>`; }).join('');
    panel('成长任务', `<div class="g-hero"><div class="g-hero-lv"><b>Lv.${L.lv}</b><span>${L.title}</span></div><div class="g-bar big"><i style="width:${pct.toFixed(1)}%"></i></div><div class="g-hero-tip">${N ? `经验 ${S.value} / ${N.need} · 再积累 ${N.need - S.value} 解锁「${nl.label}」` : `经验 ${S.value} · 已满级`}</div></div>
      <div class="g-note">日常行为赚<b>经验和秀米</b>，只留来访记录，不自动推进关系。想靠近某个好友，需要主动选择TA、发出邀约并获得回应。每类日常收益仍有上限。</div>
      <div class="g-sec">今日行为<small>秀米 ${S.coins}</small></div>${tasks}
      <div class="g-sec">身份卡解锁路线<small>经验到档自动解锁</small></div>${unlocks}
      ${btns([['返回身份卡', 'card'], ['演示：+10 经验', 'boost:tasks'], ['演示：模拟过一天', 'day:g']])}`, command);
  }

  function lockedPanel(d) {
    panel(`${d.label} · 待解锁`, `<div class="ability-intro">${svg(d.key)}<small>${CATS[d.cat]}</small><b>${d.label}</b><span>${d.use}</span></div>
      <div class="g-sec">可以获得的表达内容</div><div class="g-note">${d.examples}</div>
      <div class="idc-draw-tip">Lv.${d.lv} 解锁 · 还需 ${need(d) - S.value} 经验<br>解锁后获得基础款，再用秀米丰富内容。</div>
      ${btns([['怎么升级', 'tasks'], ['返回身份卡', 'card']])}`, command);
  }
  function previewHtml(d) {
    const name = esc(valueOf(d) || '还未设定'), details = S.details[d.key] || {};
    const figure = `<img src="${ME_IMG}" alt="我的QQ秀形象">`;
    let inner;
    if (d.key === 'trait') inner = `<div class="ability-person">${figure}<div><b>${name}</b><span class="ability-copy">${esc(details.微个性 || '微个性未设定')}<br>${esc(details.小习惯 || '小习惯未设定')}</span><small>性格介绍与日常表现，分别搭配</small></div></div>`;
    else if (d.key === 'voice') inner = `<div class="ability-person">${figure}<div><span class="ability-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><b>${name}</b><span class="ability-copy">“今天也很高兴见到你。”</span><small>声音风格示意 · 无音频</small></div></div>`;
    else if (d.key === 'room') inner = `<div class="ability-room" data-theme="${esc(details.主题 || '')}">${figure}<div><b>${name}</b><span>物件 · ${esc(details.物件 || '还未选择')}</span><span>主题 · ${esc(details.主题 || '还未选择')}</span></div></div>`;
    else if (d.key === 'action') {
      const friend = friendsList[0];
      inner = `<div class="ability-duo">${figure}${svg('action')}<img src="${friend ? friend.thumb : ME_IMG}" alt="示例好友形象"></div><b class="ability-center">${name}</b><small class="ability-center">双人表达内容 · 不代表对方已参与</small>`;
    }
    else if (d.key === 'keyword') inner = `<div class="ability-chat"><span class="ability-chat-word">${name}</span><div>${figure}<span>让形象接住这句话的情绪<br><small>聊天彩蛋示意</small></span></div></div>`;
    else if (d.key === 'postcard') inner = `<div class="ability-postcard"><span>示例来信 · 非真实接收</span><div>${figure}<b>旅行中看到的风景，想分享给你。</b></div><small>接收展示样式 · ${name}</small></div>`;
    else inner = `<div class="ability-expand">${figure}<div><b>沙拉酱 · ${name}</b><span class="ability-copy">${esc(S.profile.trait || '一起认识更完整的我')}</span><small>扩列卡草稿 · 仅本地预览</small></div></div>`;
    return `<div class="ability-preview ${d.key}">${inner}</div>`;
  }
  function pickPanel(key) {
    const d = dimOf(key); if (!d) return;
    if (!isOpen(d)) { lockedPanel(d); return; }
    const items = itemsOf(d), lack = missing(d).length;
    const kinds = [...new Set(items.map(i => i[1]))];
    const collections = kinds.map(kind => `<div class="g-sec">${kind}<small>${kind === '背景' || kind === '物件' || kind === '主题' ? '独立搭配，不互相替换' : '选一个喜欢的设定'}</small></div><div class="idc-opts">${items.filter(i => i[1] === kind).map(([n, k, rar]) => S.owned[key].has(n)
      ? `<button class="idc-opt${picked(d, n, k) ? ' on' : ''}" data-command="set:${key}:${n}" aria-pressed="${picked(d, n, k)}">${esc(n)}</button>`
      : `<button class="idc-opt miss ${RARITY[rar]}" data-command="draw:${key}">${svg('lock')}${esc(n)}</button>`).join('')}</div>`).join('');
    panel(`设定${d.label}`, `<div class="ability-header"><span>${CATS[d.cat]}</span><b>${d.use}</b></div>
      ${previewHtml(d)}${collections}
      <div class="g-note">${d.effect}</div>
      ${btns([...(lack ? [[`丰富内容 · ${COST} 秀米抽取`, 'draw:' + key]] : []), ['返回身份卡', 'card']])}`, command);
  }

  /* ---------- 面板：抽取表达内容（秀米） ---------- */
  const pickWeight = { '普通':6, '稀有':3, '限定':1 };
  function pull(key) {
    const d = dimOf(key), left = d && missing(d);
    if (!d || !isOpen(d) || !left.length) return null;
    if (available() < COST) return null;
    S.coins -= COST; S.drawn++;
    const total = left.reduce((a, it) => a + pickWeight[it[2]], 0);
    let r = Math.random() * total, got = left[left.length - 1];
    for (const it of left) { r -= pickWeight[it[2]]; if (r <= 0) { got = it; break; } }
    S.owned[key].add(got[0]);
    syncCoins(); render();
    return got;
  }
  function drawPanel(key, got) {
    const tabs = DIMS.filter(d => d.opts);
    let d = key && dimOf(key);
    if (!d || !d.opts) d = tabs.find(x => drawable(x) && missing(x).length) || tabs.find(drawable) || tabs[0];
    const open = isOpen(d), left = missing(d).length, ok = open && left && available() >= COST;
    const items = itemsOf(d);
    const gotHtml = got ? `<div class="idc-got ${RARITY[got[2]]}"><small>获得 · ${got[2]}${got[1] ? ' · ' + got[1] : ''}</small><b>${esc(got[0])}</b><span>已放入「${d.label}」收藏</span></div>` : '';
    const action = !open ? `<div class="idc-draw-tip">Lv.${d.lv} 解锁「${d.label}」后，才能抽取其中的内容</div>`
      : !left ? '<div class="idc-draw-tip">这个维度的内容已经集齐了</div>'
      : `<button class="experience-primary${ok ? '' : ' off'}" data-command="pull:${d.key}" ${ok ? '' : 'disabled'}>${available() < COST ? `可用秀米不足 · 差 ${COST - available()}，去好友家帮帮忙` : `许愿抽一次 · ${COST} 秀米`}</button>`;
    panel('许愿抽取 · 表达内容', `<div class="idc-wallet slim"><i class="coin-dot"></i><div><b>${walletText()}</b><small>每次 ${COST} 秀米 · 只会抽到还没有的内容</small></div></div>
      <div class="idc-tabs">${tabs.map(t => `<button class="idc-tab${t === d ? ' on' : ''}${isOpen(t) ? '' : ' locked'}" data-command="${isOpen(t) ? 'draw:' + t.key : 'drawlock:' + t.key}">${isOpen(t) ? '' : svg('lock')}${t.label}</button>`).join('')}</div>
      ${gotHtml}
      <div class="g-sec">${d.label}<small>已收集 ${ownedCount(d)}/${items.length} · ${d.desc}</small></div>
      <div class="idc-pool">${items.map(([n, kind, rar]) => `<div class="idc-card ${RARITY[rar]}${S.owned[d.key].has(n) ? ' own' : ''}"><b>${S.owned[d.key].has(n) ? esc(n) : '？？？'}</b><small>${kind}${S.owned[d.key].has(n) ? '' : ' · ' + rar}</small></div>`).join('')}</div>
      ${action}
      ${btns([...(got ? [[`去设定${d.label}`, 'pick:' + d.key]] : []), ['返回身份卡', 'card']])}`, command);
  }

  function pairHtml(id, scene = '', caption = '') {
    const h = fHome(id);
    return `<div class="together-scene ${scene}" role="img" aria-label="我和${esc(h.owner)}${esc(caption)}"><span class="together-sky"></span><div class="together-people"><figure><img src="${ME_IMG}" alt="我"><figcaption>我</figcaption></figure><span class="together-prop" aria-hidden="true"></span><figure><img src="${h.thumb}" alt="${esc(h.owner)}"><figcaption>${esc(h.owner)}</figcaption></figure></div>${caption ? `<b class="together-caption">${esc(caption)}</b>` : ''}</div>`;
  }
  function requestHtml(p) {
    const o = offerOf(p.offer), h = fHome(p.friend), inbound = p.direction === 'in';
    return `<button class="bond-request" data-command="request:${p.id}"><div><strong>${inbound ? h.owner + '邀我' : '我邀' + h.owner} · ${o.name}</strong><small>${STATUS[p.state]} · ${inbound ? '对方请客' : p.price ? p.price + ' 秀米' : '免费'}</small></div><span class="g-chev">›</span></button>`;
  }
  function relList() {
    const incoming = S.proposals.filter(p => p.direction === 'in' && p.state === 'pending');
    const rows = ranked().map(h => {
      const r = S.rel[h.id], ps = S.proposals.filter(p => p.friend === h.id && ['pending','accepted','active'].includes(p.state));
      return `<button class="g-friend" data-command="rel:${h.id}"><i class="g-ava" style="background-image:url(${h.thumb})"></i><div><strong>${esc(h.owner)}</strong>${r.title ? `<span class="g-stage s2">${r.title} · 已确认</span>` : ''}<small>${common(r).length ? common(r).length + '段共同记忆' : '还没有共同记忆'}${ps.length ? ' · ' + ps.length + '份进行中的邀约' : ''}</small></div><span class="g-chev">›</span></button>`;
    }).join('');
    panel('邀约与共同记忆', `<div class="bond-intro"><b>想和谁多相处一会儿？</b><span>秀米买心意与相处机会，关系由我们自己定义。</span></div>
      ${incoming.length ? `<div class="g-sec">等我回应<small>示例好友邀请</small></div>${incoming.map(requestHtml).join('')}` : ''}
      <div class="g-sec">选择一个好友<small>不按分数或消费排名</small></div>${rows}
      <div class="g-note">打扫、点赞只留下来访记录，不自动变亲密。共同活动需要接受；关系称号需要单独确认。当前全为本地模拟。</div>
      ${btns([['返回身份卡', 'card'], ['演示：模拟过一天', 'day:r']])}`, command);
  }
  function relDetail(id) {
    const h = fHome(id), r = S.rel[id]; if (!h) return;
    const ps = S.proposals.filter(p => p.friend === id).slice().reverse();
    const tr = r.titleRequest;
    const memories = r.memories.slice().reverse().map(m => `<button class="bond-memory" data-command="memory:${id}:${m.id}"><b>${esc(m.name)}</b><span>${dayLabel(m.day)} · ${esc(m.token)} · 本地演示</span></button>`).join('');
    const titleHtml = tr && tr.state === 'pending'
      ? `<div class="bond-request"><div><strong>提议成为「${tr.name}」</strong><small>等待对方确认 · 当前称号不变</small></div></div>${btns([['模拟对方确认称号', 'titleaccept:' + id], ['模拟婉拒', 'titledecline:' + id], ['撤回提议', 'titlecancel:' + id]])}`
      : btns(TITLES.map(t => [t, `title:${id}:${t}`]));
    panel(`我和${h.owner}`, `${pairHtml(id)}
      <div class="bond-label">${r.title ? `${r.title} <small>双方已确认 · 本地演示</small>` : '关系由我们定义，不用分数排名'}</div>
      <button class="experience-primary" data-command="social:${id}">送礼 / 邀请一起做点事</button>
      ${ps.length ? `<div class="g-sec">我们的邀约<small>单方提议不是共同经历</small></div>${ps.map(requestHtml).join('')}` : ''}
      <div class="g-sec">共同记忆与心意<small>只在明确回应后留下</small></div>${memories || '<div class="g-note">还没有记忆。不妨先邀请TA喝杯咖啡。</div>'}
      <div class="g-sec">我们想成为什么关系？<small>与活动接受分开确认</small></div>${titleHtml}
      <div class="g-note">送礼或旅行不会自动授予称号；婉拒不扣关系分，也不影响现有关系。</div>
      ${r.visits.length ? `<details class="bond-visits"><summary>普通来访记录 · 不推进关系</summary>${r.visits.map(l => `<div class="g-log"><span>${dayLabel(l.day)}</span><b>${esc(l.text)}</b></div>`).join('')}</details>` : ''}
      ${btns([['去TA家', 'go:' + id], ['全部好友', 'rel:list']])}`, command);
  }
  function socialPanel(id) {
    if (!fHome(id)) { relList(); return; }
    const cards = OFFERS.map(o => `<button class="bond-offer ${o.scene}" data-command="compose:${id}:${o.key}"><span class="offer-icon" aria-hidden="true"></span><div><b>${o.name}</b><small>${o.desc}</small></div><em>${o.price ? o.price + ' 秀米' : '免费'}</em></button>`).join('');
    panel(`想和${fHome(id).owner}做点什么？`, `<div class="idc-wallet slim"><i class="coin-dot"></i><div><b>${walletText()}</b><small>先预留，接受后才扣；婉拒、撤回、过期释放</small></div></div>${cards}
      <div class="g-note">价格仅为示例。花费不会转换成关系分；免费散步同样可以留下共同记忆。</div>${btns([['查看我们的记忆', 'rel:' + id]])}`, command);
  }
  function composePanel(id, key) {
    const h = fHome(id), o = offerOf(key); if (!h || !o) return;
    const duplicate = S.proposals.find(p => p.friend === id && p.offer === key && p.direction === 'out' && ['pending','accepted','active'].includes(p.state));
    if (duplicate) { requestPanel(duplicate.id); return; }
    const ok = available() >= o.price;
    panel(`${o.verb} · ${h.owner}`, `${pairHtml(id, o.scene, o.name)}
      <label for="bond-note">想对TA说的话</label><textarea id="bond-note" maxlength="120" placeholder="${o.verb}，你愿意吗？"></textarea>
      <div class="g-note">${o.price ? `本次 ${o.price} 秀米 · 可用 ${available()}。发出后预留，${o.kind === 'gift' ? '收下礼物' : '接受邀约'}后扣除。` : '免费邀请，不用花秀米。'}<br>未回应满3个演示日自动过期，不产生共同记忆。</div>
      <button class="experience-primary" data-command="send:${id}:${key}" ${ok ? '' : 'disabled'}>${ok ? '发出' + (o.kind === 'gift' ? '送礼提议' : '邀约') : '秀米不足，先去好友家帮帮忙'}</button>
      ${btns([['返回选择', 'social:' + id]])}<div class="bond-demo">本地演示 · 不会向真实好友发消息</div>`, command);
  }
  function send(id, key) {
    const o = offerOf(key); if (!S.rel[id] || !o || available() < o.price) return;
    const existing = S.proposals.find(p => p.friend === id && p.offer === key && p.direction === 'out' && ['pending','accepted','active'].includes(p.state));
    if (existing) { requestPanel(existing.id); return; }
    const note = $('bond-note') ? $('bond-note').value.trim().slice(0, 120) : '';
    const p = { id:'invite-' + ++S.seq, friend:id, offer:key, direction:'out', state:'pending', day:S.day, price:o.price, note };
    S.proposals.push(p); syncCoins(); changed(); requestPanel(p.id);
  }
  function requestPanel(id) {
    const p = requestOf(id); if (!p) return;
    const o = offerOf(p.offer), inbound = p.direction === 'in', h = fHome(p.friend);
    const pending = p.state === 'pending';
    const controls = pending ? inbound
      ? [['接受这次邀请', 'accept:' + id], ['这次先不了', 'decline:' + id]]
      : [['模拟对方' + (o.kind === 'gift' ? '收下礼物' : '接受'), 'accept:' + id], ['模拟对方婉拒', 'decline:' + id], ['撤回', 'cancel:' + id]]
      : p.state === 'accepted' ? [['一起出发', 'start:' + id], [inbound || !p.price ? '取消这次体验' : '取消体验并退回秀米', 'cancel:' + id]]
      : p.state === 'active' ? [['完成体验，留下记忆', 'finish:' + id]] : [];
    panel(`${inbound ? h.owner + '邀我' : '我邀' + h.owner} · ${o.name}`, `${pairHtml(p.friend, o.scene, o.name)}
      <div class="bond-state">${STATUS[p.state]}</div>${p.note ? `<div class="bond-quote">${esc(p.note)}</div>` : ''}
      <div class="g-note">${pending ? (inbound ? '示例来信，对方请客。你可以接受，也可以婉拒。' : `发出方已选择，${p.price ? '预留 ' + p.price + ' 秀米，尚未扣除' : '不消耗秀米'}。等待对方回应。`)
        : p.state === 'accepted' ? '接受了这次活动，但还没有共同经历，也不代表同意某种关系称号。'
        : p.state === 'active' ? '两人形象同框体验 · 本地模拟；完成后留存纪念物，不返秀米、不加关系分。'
        : p.state === 'done' ? '已经留下心意或共同记忆，关系称号仍由双方另行确认。' : '没有产生共同记忆，预留秀米已释放；取消已接受的体验时，退回出资方。'}<br>${walletText()}</div>
      ${btns(controls)}${btns([['查看我们的记忆', 'rel:' + p.friend]])}<div class="bond-demo">对方操作均为模拟，不表示真实好友已回应</div>`, command);
  }
  function accept(id) {
    const p = requestOf(id); if (!p || p.state !== 'pending') return;
    if (p.direction === 'out') { if (S.coins < p.price) return; S.coins -= p.price; }
    p.state = offerOf(p.offer).kind === 'gift' ? 'done' : 'accepted';
    if (p.state === 'done') saveMemory(p);
    syncCoins(); changed(); requestPanel(id);
  }
  function closeRequest(id, state) {
    const p = requestOf(id); if (!p || !['pending','accepted'].includes(p.state)) return;
    if (state === 'declined' && p.state !== 'pending') return;
    if (p.state === 'accepted' && p.direction === 'out') S.coins += p.price;
    p.state = state; syncCoins(); changed(); requestPanel(id);
  }
  function saveMemory(p) {
    const r = S.rel[p.friend], o = offerOf(p.offer);
    if (r.memories.some(m => m.id === p.id)) return;
    r.memories.push({ id:p.id, name:o.kind === 'gift' ? (p.direction === 'out' ? 'TA收下了我的小花束' : '收到TA送的小花束') : o.caption, token:o.token, scene:o.scene, day:S.day, kind:o.kind, sample:true });
  }
  function memoryPanel(id, key) {
    const r = S.rel[id], m = r && r.memories.find(m => m.id === key); if (!m) return;
    panel(m.name, `${pairHtml(id, m.scene, m.name)}<div class="bond-keepsake"><small>我们的纪念物</small><b>${m.token}</b><span>${dayLabel(m.day)} · ${m.kind === 'gift' ? '对方明确收下的心意，不计为共同活动' : '双方接受并完成后的共同经历'}</span></div>
      <div class="g-note">形象留下“我们做过”的痕迹。所有共同记忆与回应当前均为本地演示。</div>${btns([['回到我们的记忆', 'rel:' + id], ['再邀请一次', 'social:' + id]])}`, command);
  }

  function walletPanel() {
    panel('我的秀米', `<div class="wallet-hero"><i class="coin-dot"></i><small>秀米余额</small><b>${S.coins}</b><span>可用 ${available()}${held() ? ' · 邀约预留 ' + held() : ''}</span></div>
      <button class="wallet-way" data-command="draw:"><b>丰富自己</b><span>选择已解锁维度，抽微个性、房间内容等</span><i>去许愿抽取 ›</i></button>
      <button class="wallet-way" data-command="rel:list"><b>向你表达</b><span>选择一个好友，送礼、咖啡、吃饭或旅行</span><i>去选择好友 ›</i></button>
      <div class="g-note">所有货币统一为秀米。它可以买表达内容和相处机会，不能买对方的意愿。</div>
      ${btns([['怎么赚秀米', 'tasks'], ['返回身份卡', 'card'], ['演示：+100 秀米', 'coins:wallet']])}`, command);
  }
  function command(cmd) {
    const [a, b, c] = cmd.split(':');
    if (a === 'card' || a === 'growth') idPanel();
    else if (a === 'tasks') tasksPanel();
    else if (a === 'wallet') walletPanel();
    else if (a === 'rel') b === 'list' ? relList() : relDetail(b);
    else if (a === 'social') socialPanel(b);
    else if (a === 'compose') composePanel(b, c);
    else if (a === 'send') send(b, c);
    else if (a === 'request') requestPanel(b);
    else if (a === 'accept') accept(b);
    else if (a === 'decline') closeRequest(b, 'declined');
    else if (a === 'cancel') closeRequest(b, 'cancelled');
    else if (a === 'start') { const p = requestOf(b); if (p && p.state === 'accepted') { p.state = 'active'; changed(); requestPanel(b); } }
    else if (a === 'finish') { const p = requestOf(b); if (p && p.state === 'active') { p.state = 'done'; saveMemory(p); changed(); memoryPanel(p.friend, p.id); } }
    else if (a === 'memory') memoryPanel(b, c);
    else if (a === 'title') {
      const r = S.rel[b]; if (!r || !TITLES.includes(c) || r.title === c) return;
      if (r.titleRequest && r.titleRequest.state === 'pending') return;
      r.titleRequest = { name:c, state:'pending' }; changed(); relDetail(b);
    }
    else if (['titleaccept','titledecline','titlecancel'].includes(a)) {
      const r = S.rel[b], tr = r && r.titleRequest; if (!tr || tr.state !== 'pending') return;
      tr.state = a === 'titleaccept' ? 'confirmed' : a === 'titledecline' ? 'declined' : 'cancelled';
      if (tr.state === 'confirmed') r.title = tr.name;
      changed(); relDetail(b);
    }
    else if (a === 'tile') {
      const d = DIMS.find(x => x.key === b); if (!d) return;
      pickPanel(b);
    }
    else if (a === 'pick') pickPanel(b);
    else if (a === 'set') {
      const d = dimOf(b); if (!d || !isOpen(d) || !S.owned[b].has(c)) return;
      const item = itemsOf(d).find(i => i[0] === c); if (!item) return;
      const slot = slotOf(d, item[1]);
      if (!S.details[b]) S.details[b] = {};
      S.details[b][slot] = c;
      if (slot === '当前' || (b === 'room' && slot === '背景')) S.profile[b] = c;
      float(`已设定 · ${d.label}：${c}`); render(); pickPanel(b);
    }
    else if (a === 'draw') drawPanel(b);
    else if (a === 'drawlock') { const d = dimOf(b); float(`升到 Lv.${d.lv} 解锁「${d.label}」后，才能抽取其中的内容`); }
    else if (a === 'pull') { const got = pull(b); got ? drawPanel(b, got) : drawPanel(b); }
    else if (a === 'coins') { addCoins(100); float('秀米 +100（演示）'); render(); b === 'card' ? idPanel() : walletPanel(); }
    else if (a === 'unlockdemo') { addGrowth(Math.max(0, LEVELS[LEVELS.length - 1].need - S.value)); render(); idPanel(); }
    else if (a === 'boost') { const m = addGrowth(10); float('经验 +10（演示）'); m.forEach(x => float(x, 'up')); render(); b === 'card' ? idPanel() : tasksPanel(); }
    else if (a === 'day') { dayPass(); b === 'r' ? relList() : tasksPanel(); }
    else if (a === 'go') visit(b);
  }

  /* ---------- 事件绑定 ---------- */
  document.addEventListener('click', e => {
    if (e.target.closest('#g-entry')) { e.stopPropagation(); idPanel(); return; }
    if (e.target.closest('#coin-pill')) { e.stopPropagation(); walletPanel(); return; }
    const n = e.target.closest('#g-nudge');
    if (n) { e.stopPropagation(); n.dataset.go === 'rel' ? relList() : idPanel(); return; }
    if (e.target.closest('#rel-chip')) { e.stopPropagation(); curRoom === 'me' || !S.rel[curRoom] ? relList() : relDetail(curRoom); }
  });

  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('#coin-pill')) { e.preventDefault(); walletPanel(); }
  });

  function reset() { S = fresh(); syncCoins(); render(); }
  syncCoins();
  render();
  return { emit, render, syncRoom, tagName, photoTitle, reset, social:socialPanel,
    tree: { DIMS, CATS, GROUPS, LEVELS, isOpen, levelOf, need, dimOf, svg, itemsOf, ownedCount,
            openDim:key => pickPanel(key), current:() => ({ value:S.value, level:levelOf(S.value), coins:S.coins }) } };
};
