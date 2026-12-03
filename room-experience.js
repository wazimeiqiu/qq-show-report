'use strict';
window.createRoomExperience = function ({ phone, sheet, scene, homes, layouts, assetRoot, characterAsset, refresh, navigate, notify, resident, social, pet, growth }) {
  const track = (type, room, who, detail) => growth ? growth.emit(type, room, who, detail) : false;
  const friendOfOwner = owner => homes.find(h => h.owner === owner)?.id;
  const $ = id => document.getElementById(id);
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const roomHome = id => homes.find(h => h.id === id);
  const SAMPLE_LIKES = { me:128, yoru:86, bai:64, qing:97, kole:92, xiaomei:65 };
  const SAMPLE_MESSAGES = [
    ['message-yoru','me','小夜','帮你浇过水啦，下次一起玩！'],
    ['message-kole','me','可乐酱','你家的游戏屏幕好喜欢，明天再来。'],
    ['sample-me-bai','me','小白','今晚来我家开黑，给你留一个手柄！'],
    ['sample-me-qing','me','阿青','给你带了首新歌，下次一起听。'],
    ['sample-me-yuzu','me','柚子','昨晚在你家睡着了，毯子好暖和。'],
    ['sample-me-yoru-again','me','小夜','再来打个卡，植物又长高了一点！'],
    ['sample-yoru-bai','yoru','小白','小夜叔，你家的茶桌好舒服，打完游戏来歇会儿。'],
    ['sample-yoru-qing','yoru','阿青','木色客厅很安静，下次来陪你喝茶听老歌。'],
    ['sample-yoru-yuzu','yoru','柚子','帮你给植物浇水啦，晚点再来串门。'],
    ['sample-bai-yoru','bai','小夜','新游戏给我留个位置，晚上来联机！'],
    ['sample-bai-qing','bai','阿青','游戏位收拾得很清爽，下次陪你打双人关卡。'],
    ['sample-bai-kole','bai','可乐酱','大屏玩游戏太爽了，下次一起打！'],
    ['sample-bai-yuzu','bai','柚子','打累了就在你家睡会儿，等你叫我。'],
    ['sample-qing-yoru','qing','小夜','两个人在一起，日子就暖和了。'],
    ['sample-qing-bai','qing','小白','阿青和徐伦又在说悄悄话，我先打游戏啦。'],
    ['sample-qing-kole','qing','可乐酱','今天也被你们的爱心包围了！'],
    ['sample-yuzu-yoru','yuzu','小夜','你不在家，帮你照顾了一下植物。'],
    ['sample-yuzu-bai','yuzu','小白','小屋好安静，周末来这里休息一会。'],
    ['sample-yuzu-qing','yuzu','阿青','我来过啦，回来记得找我一起玩。'],
    ['sample-xingnai-bai','xingnai','小白','你的药水瓶好可爱，像游戏里的补给！'],
    ['sample-xingnai-mili','xingnai','米粒','下次来给我讲讲新学的魔法。'],
    ['sample-xingnai-yoru','xingnai','小夜','书架很漂亮，记得给好书留点地方。'],
    ['sample-mili-bai','mili','小白','蛋糕给我留一块，通关后来拿！'],
    ['sample-mili-kole','mili','可乐酱','刚烤好的面包好香，带一块回我的金色客厅。'],
    ['sample-mili-xingnai','mili','星奈','来借点糖，想试做新的小甜点。'],
    ['sample-kole-yoru','kole','小夜','这套金色家具气派，茶也给你带来了。'],
    ['sample-kole-qing','kole','阿青','金色手掌椅太抢眼了，和徐伦一起打个卡。'],
    ['sample-kole-mili','kole','米粒','我带了刚出炉的蛋糕，放在金币圆台上。'],
    ['sample-xiaomei-bai','xiaomei','小白','这里好适合放下手柄，出来透透气。'],
    ['sample-xiaomei-yoru','xiaomei','小夜','林间空气真好，带壶茶来坐会儿。'],
    ['sample-xiaomei-kole','xiaomei','可乐酱','我带了野餐点心，给我留把露营椅！']
  ].map(([id,room,actor,text]) => ({ id, room, actor, text, reply:'', sample:true }));
  const MAX_GUESTS = 4;
  const GUEST_SLOTS = ['side','sofa','guest3','guest4'];
  const friends = [
    ...homes.filter(h => !h.mine),
    ...homes.filter(h => h.companion).map(h => ({ id:h.companion.characterId, owner:h.companion.name, thumb:h.companion.img.replace(/\.webp$/,'.png') }))
  ];
  const friendById = id => friends.find(friend => friend.id === id);
  const characterKey = friend => friend.thumb.replace(/\.(png|webp)$/, '');
  const uniqueGuests = ids => {
    const used = new Set([characterKey(roomHome('me'))]);
    return ids.filter(id => {
      const friend = friendById(id);
      if (!friend || used.has(characterKey(friend))) return false;
      used.add(characterKey(friend));
      return true;
    }).slice(0,MAX_GUESTS);
  };
  const canInvite = id => uniqueGuests([...data.rooms.me.guests,id]).includes(id) && !data.rooms.me.guests.includes(id) && data.rooms.me.guests.length < MAX_GUESTS;
  const defaults = () => ({ rooms:Object.fromEntries(homes.map(h => [h.id, {
    dust:h.mine ? [true,true,true] : [true,false,false],
    watered:h.id === 'me', bloom:false, pose:'normal', covered:false, wake:false,
    gifts:[], note:'', guests:h.mine ? ['kole','xiaomei'] : [], joined:false, partner:'', arrangement:0, liked:false
  }])), logs:[{ id:'welcome', room:'me', actor:'小夜', text:'帮你照料了窗边的植物', reply:'', sample:true }], messages:SAMPLE_MESSAGES.filter(m => roomHome(m.room)).map(m => ({ ...m, actor:({ 柚子:'小美', 米粒:'徐伦' })[m.actor] || m.actor })), wishes:[] });
  let data = defaults();
  function changed() { refresh(); }
  function log(room, text, actor = '我', sample = false) {
    data.logs.push({ id:Date.now().toString(36) + Math.random().toString(36).slice(2,6), room, actor, text, reply:'', sample });
    data.logs = data.logs.slice(-60);
  }
  const boardMessages = id => data.messages.filter(m => m.room === id && (roomHome(id).mine ? m.actor !== '我' : m.actor !== roomHome(id).owner));
  const messagePeople = id => new Set(boardMessages(id).map(m => m.actor)).size;
  function getLayers(id) {
    const layers = layouts[id].layers.map(l => ({ ...l }));
    if (id === 'me' || id === 'yuzu') layers.push({ file:'kitchen_9.png', x:25, y:id === 'me' ? 307 : 325, w:49, label:'窗边植物', delay:300 });
    const offset = data.rooms[id].arrangement;
    if (offset) {
      const item = layers.find(l => /圆桌|小桌|摆件/.test(l.label));
      if (item) item.x = Math.max(8, item.x - offset * 22);
    }
    return layers;
  }
  const hasPlant = id => getLayers(id).some(l => /绿植|琴叶榕|窗边植物/.test(l.label));
  function getHome(h) {
    const s = data.rooms[h.id], clone = { ...h };
    ['main',...GUEST_SLOTS].forEach(k => { delete clone[k]; });
    if (h.main && !h.away) clone.main = { ...h.main, characterId:h.id };
    const self = h.mine || h.away ? 'main' : 'side';
    if (h.mine) {
      s.guests.forEach((id,i) => {
        const guest = friendById(id);
        clone[GUEST_SLOTS[i]] = { img:guest.thumb, name:guest.owner, guestId:id, characterId:id, head:.02, scale:guest.main?.scale || 1 };
      });
    } else if (s.joined) clone[self] = { ...roomHome('me').main, characterId:'me' };
    if (h.companion) clone.guest3 = { ...h.companion, household:true };
    clone.visitors = h.mine ? s.guests.map(friendById) : s.joined ? [{ owner:'我' }] : [];
    clone.selfSlot = self;
    clone.partnerSlot = h.mine ? GUEST_SLOTS.find(k => clone[k]?.guestId === s.partner) || GUEST_SLOTS.find(k => clone[k] && !clone[k].sleeping) : h.away ? null : 'main';
    ['main',...GUEST_SLOTS].forEach(k => {
      const person = clone[k];
      if (!person) return;
      person.pose = k === self ? s.pose : 'normal';
      if (k === self) {
        person.menu = [
          { label:s.pose === 'normal' ? '休息一会' : '恢复站立', action:s.pose === 'normal' ? 'rest' : 'stand' },
          { label:'在这里睡会', action:'sleep' },
          ...(!h.mine ? [{ label:'离开这家', action:'leave' }] : [])
        ];
      } else {
        person.menu = [
          ...(friendById(person.characterId) ? [{ label:'送礼 / 邀约', action:'social' }] : []),
          ...(!h.mine ? [{ label:'邀请去我家', action:'person-invite' }] : []),
          { label:'打招呼', action:'greet' }
        ];
      }
    });
    return clone;
  }
  function getActions(id) {
    const h = roomHome(id), s = data.rooms[id];
    return [h.mine ? ['邀请','invite','invite'] : s.joined ? ['离开','leave','leave'] : ['串门','join','join'],
      ...(!h.mine ? [['送礼 / 邀约','gift','social']] : [])];
  }
  function entryText() { return `${data.rooms.me.guests.length}/${MAX_GUESTS}位好友在家`; }
  function roomStatus(id) {
    const h = roomHome(id), s = data.rooms[id];
    return h.mine ? `${s.guests.length}/${MAX_GUESTS}位好友在家` : h.companion ? s.joined ? '两人在家 · 我已串门' : `${h.main.name}、${h.companion.name}在家` : s.joined ? '我已加入' : h.away ? '主人不在' : '主人在家';
  }
  const targetButton = (action, label, x, y, w, height, kind, content = '') => `<button class="scene-target ${kind}" data-ex-action="${action}" aria-label="${escape(label)}" style="left:${x}px;top:${y}px;width:${w}px;height:${height}px">${content}</button>`;
  function syncScene(root, home) {
    const id = home.id, s = data.rooms[id], layers = getLayers(id);
    let container = root.querySelector('.room-experience');
    if (!container) { container = document.createElement('div'); container.className = 'room-experience'; root.append(container); }
    const bits = [];
    s.dust.forEach((visible, i) => {
      if (!visible) return;
      const positions = [[316,604],[25,629],[60,585]], [x,y] = home.mine ? positions[i] : [25,629];
      bits.push(targetButton(`dust:${i}`,home.mine ? '打扫灰尘' : '帮'+home.owner+'打扫灰尘',x,y,54,46,'dust-target', '<svg viewBox="0 0 54 38"><g fill="#b2a396" opacity=".85"><ellipse cx="26" cy="28" rx="22" ry="8"/><circle cx="16" cy="22" r="9"/><circle cx="29" cy="17" r="12"/><circle cx="41" cy="23" r="8"/></g></svg>'));
    });
    const plant = layers.find(l => /绿植|琴叶榕|窗边植物/.test(l.label));
    if (plant) {
      const p = root.querySelector(`.room-prop[data-item="${plant.label}"]`);
      if (p) { p.classList.toggle('is-watered',s.watered); p.classList.toggle('is-thirsty',!s.watered); }
      const height = p && p.naturalWidth ? plant.w * p.naturalHeight / p.naturalWidth : 86;
      bits.push(targetButton('plant',s.bloom ? '一起照料过' : s.watered ? '植物精神了' : '植物想喝水',plant.x-3,plant.y,plant.w+6,height,'plant-target'+(s.watered ? ' is-watered' : '')));
      if (s.bloom) bits.push(`<svg class="plant-bloom" width="28" height="35" viewBox="0 0 28 35" style="position:absolute;left:${plant.x+14}px;top:${plant.y+12}px;pointer-events:none"><path d="M14 31V13" stroke="#769b58" stroke-width="2"/><g fill="#edb2bc" stroke="#fff5f0" stroke-width="1"><ellipse cx="14" cy="9" rx="5" ry="7"/><ellipse cx="9" cy="13" rx="7" ry="5"/><ellipse cx="19" cy="13" rx="7" ry="5"/><ellipse cx="14" cy="18" rx="5" ry="7"/></g><circle cx="14" cy="13" r="4" fill="#f4d77d"/></svg>`);
    }
    const furniture = layers.find(l => /游戏屏幕|星球展示柜|蛋糕推车|复古木柜|青蛙壁炉|魔法书架|荷叶茶桌|双人茶桌|金币圆台|林间帐篷|团圆茶桌|奶蓝下午茶桌|兔兔音乐舞台/.test(l.label));
    if (furniture) bits.push(targetButton('furniture', '看看'+furniture.label,furniture.x,furniture.y+8,Math.min(100,furniture.w),45,'furniture-target'));
    if (s.gifts.length) bits.push(targetButton('gifts','留下的礼物',77,602,50,46,'gift-target','<svg viewBox="0 0 40 40"><path d="M6 17h28v18H6ZM3 11h34v7H3ZM20 11v24M20 11C11 0 5 8 12 11m8 0C29 0 35 8 28 11"/></svg>'));
    if (id === 'haodaer') bits.push('<div class="festival-steam" aria-hidden="true"><i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i></div>');
    container.innerHTML = bits.join('');
    const occupants = getHome(roomHome(id));
    root.querySelectorAll('.char').forEach(c => {
      const person = occupants[c.dataset.slot];
      c.dataset.pose = person?.pose || 'normal';
      c.dataset.sleeping = String(!!person?.sleeping);
      c.dataset.covered = String(!!person?.covered);
      c.dataset.self = String(c.dataset.slot === occupants.selfSlot);
    });
    if (resident) resident.sync(root,occupants);
    if (social) social.sync(root,occupants);
    if (pet) pet.sync(root,occupants);
    if (root === scene) {
      const count = messagePeople(id);
      $('room-message-count').textContent = count;
      $('room-tools').querySelector('[data-tool="note"]').setAttribute('aria-label', `${home.mine ? '查看好友留言' : '留言板'}，${count}人留过言`);
      const like = $('room-tools').querySelector('[data-tool="like"]');
      like.setAttribute('aria-pressed', String(s.liked));
      const totalLikes = (SAMPLE_LIKES[id] || 0) + Number(s.liked);
      like.setAttribute('aria-label', `${s.liked ? '取消点赞' : '点赞'}，${totalLikes}赞（示例数据）`);
      $('room-like-count').textContent = totalLikes;
    }
  }
  function updateTargets() {
    const home = roomHome(scene.dataset.exRoom);
    if (home) syncScene(scene,home);
  }
  scene.addEventListener('load',e => { if (e.target.matches('.room-prop')) updateTargets(); },true);
  const overlay = document.createElement('div');
  overlay.className = 'experience-overlay'; overlay.hidden = true;
  overlay.setAttribute('role','dialog'); overlay.setAttribute('aria-modal','true'); overlay.setAttribute('aria-labelledby','experience-title');
  overlay.innerHTML = '<section class="experience-card"><header class="experience-head"><h3 id="experience-title"></h3><button class="experience-close" aria-label="关闭互动面板">×</button></header><div class="experience-content"></div></section>';
  phone.append(overlay);
  const content = overlay.querySelector('.experience-content');
  let previousFocus = null, clickAction = null;
  function close() {
    overlay.hidden = true; sheet.inert = false; document.querySelector('.profile').inert = false;
    if (previousFocus && previousFocus.isConnected && !previousFocus.closest('[hidden]')) previousFocus.focus({preventScroll:true});
    clickAction = null;
  }
  function show(title, html, handler) {
    if (overlay.hidden) previousFocus = document.activeElement;
    $('experience-title').textContent = title;
    const template = document.createElement('template');
    template.innerHTML = html;
    template.content.querySelectorAll('.demo-label,p:not(.empty-state):not(.confirmation)').forEach(el => el.remove());
    content.replaceChildren(template.content);
    clickAction = handler; overlay.hidden = false; sheet.inert = true; document.querySelector('.profile').inert = true;
    overlay.querySelector('.experience-close').focus({preventScroll:true});
  }
  overlay.querySelector('.experience-close').addEventListener('click',close);
  overlay.addEventListener('click',e => {
    if (e.target === overlay) { close(); return; }
    const b = e.target.closest('[data-command]'); if (b && clickAction) clickAction(b.dataset.command,b);
  });
  document.addEventListener('keydown',e => {
    if (overlay.hidden) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'Tab') {
      const focusable = [...overlay.querySelectorAll('button:not(:disabled),textarea,input')];
      const first = focusable[0], last = focusable[focusable.length-1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  },true);
  const primary = (label,command) => `<button class="experience-primary" data-command="${command}">${label}</button>`;
  const buttons = items => '<div class="experience-buttons">'+items.map(([label,command]) => `<button data-command="${escape(command)}">${escape(label)}</button>`).join('')+'</div>';
  const demoLabel = '<p class="demo-label">本地形象演示 · 无真实好友在线或消息发送</p>';
  function guide(id,kind) {
    close();
    const targets = [...scene.querySelectorAll(kind === 'clean' ? '.dust-target' : '.plant-target')];
    if (!targets.length) { notify('已经照顾好了，去看看好友吧'); return; }
    targets.forEach(t => t.classList.add('is-guided')); targets[0].focus({preventScroll:true});

  }
  function plantPanel(id) {
    const s = data.rooms[id], h = roomHome(id);
    show('照顾'+(h.mine ? '我的植物' : h.owner+'的植物'),`<div class="plant-detail"><img src="${assetRoot}kitchen_9.png" alt="植物"><div><strong>${s.bloom ? '长出新的花苞' : s.watered ? '今天已经喝过水' : '叶子有点没精神'}</strong></div></div><p>${s.watered ? '照料结果会保留，换个房间再回来也能看到。' : '浇水后植物恢复精神，留下谁来照料过的记录。'}</p>${!s.watered ? primary('给植物浇水','water') : ''}${!h.away ? buttons([['邀请一起照料','coop']]) : buttons([['留个招呼','note']])}`,command => {
      if (command === 'water') {
        if (s.watered) return;
        s.watered = true; log(id,h.mine ? '给植物浇了水' : '帮'+h.owner+'的植物浇了水'); track(h.mine ? 'tidy' : 'help', id, undefined, 'water'); changed(); close();
      } else if (command === 'coop') coop(id); else note(id);
    });
  }
  function coop(id) {
    const h = getHome(roomHome(id));
    const partner = h[h.partnerSlot];
    if (!h[h.selfSlot]) { notify('先点击串门'); close(); return; }
    if (h.away || !partner) { invite(id); return; }
    let stage = 0;
    function render() {
      const labels = ['发起邀请','两人准备','我来浇水','好友整理','共同成果'];
      const text = ['邀请'+partner.name+'一起照料这株植物。','邀请尚未真实送达。你可以模拟好友接受，继续体验双方操作。','你负责浇水，完成后轮到好友整理叶片。','我的部分完成了。请模拟好友整理叶片，不会假装对方本人正在操作。','植物长出一枚新花苞，这次共同照料已经记在房间里。'];
      const actions = ['发起照料邀请','模拟好友接受','我来浇水','模拟好友整理叶片','回房间看成果'];
      show('一起照料 · 双人小活动',demoLabel+`<div class="activity-partners"><figure><img src="${characterAsset('girl-puppy',true)}" alt="我的形象"><figcaption>我 · 浇水</figcaption></figure><figure><img src="${partner.img.replace(/\.webp$/,'.png')}" alt="好友形象"><figcaption>${escape(partner.name)} · 整理叶片</figcaption></figure></div><div class="coop-steps">${labels.map((l,i)=>`<span class="${i<stage?'done':i===stage?'current':''}">${l}</span>`).join('')}</div><p>${text[stage]}</p>`+primary(actions[stage],'next'), () => {
        if (stage === 4) { close(); return; }
        stage++;
        if (stage === 4) { data.rooms[id].watered = true; data.rooms[id].bloom = true; log(id,'和'+partner.name+'共同照料，长出新花苞','我',true); track('coop',id,partner.characterId); track('answer',id,partner.characterId); changed(); }
        render();
      });
    }
    render();
  }
  function messageBoard(id) {
    const h = roomHome(id), entries = boardMessages(id).slice().reverse();
    show(h.mine ? '好友留言 · '+messagePeople(id)+'人' : h.owner+'的留言板 · '+messagePeople(id)+'人',
      (entries.length ? entries.map(m => `<article class="experience-item board-message"><strong>${escape(m.actor)}</strong>${m.sample ? '<small>示例留言</small>' : ''}<div class="message-text">${escape(m.text)}</div>${m.reply ? `<div class="message-reply">${h.mine ? '我' : escape(h.owner)}：${escape(m.reply)}</div>` : ''}${h.mine ? buttons([['回复','reply:'+m.id],['去TA家','visit:'+m.id]]) : ''}</article>`).join('') : '<p class="empty-state">还没有好友留言</p>') +
      buttons(h.mine ? [['来访记录','records']] : [['写留言','write'],['来访记录','records']]), command => {
        const [action,key] = command.split(':'), item = data.messages.find(m => m.id === key && m.room === id);
        if (action === 'reply' && item && h.mine) {
          show('回复'+item.actor, `<div class="experience-item message-text">${escape(item.text)}</div><label for="message-reply">回复（最多120字）</label><textarea id="message-reply" maxlength="120">${escape(item.reply)}</textarea>`+primary('保存回复','save'), () => {
            const text = $('message-reply').value.trim();
            if (!text) { $('message-reply').focus(); notify('请填写回复'); return; }
            item.reply = text; track('reply','me',friendOfOwner(item.actor)); changed(); messageBoard(id);
          });
        } else if (action === 'visit' && item && h.mine) {
          const target = homes.find(home => home.owner === item.actor);
          close(); if (target) navigate(target.id); else notify('TA的房间暂未开放');
        } else if (command === 'write') note(id);
        else if (command === 'records') records(id);
      });
  }
  function note(id) {
    const h = roomHome(id), s = data.rooms[id];
    if (h.mine) { messageBoard(id); return; }
    show('给'+h.owner+'留言', `<label for="room-note">留言（最多120字）</label><textarea id="room-note" maxlength="120" placeholder="我来过啦，下次一起玩">${escape(s.note)}</textarea>`+primary('保存留言','save')+buttons([['查看留言板','board']]), command => {
      if (command === 'board') { messageBoard(id); return; }
      const text = $('room-note').value.trim();
      if (!text) { $('room-note').focus(); notify('请填写留言'); return; }
      s.note = text;
      data.messages.push({ id:Date.now().toString(36)+Math.random().toString(36).slice(2,6), room:id, actor:'我', text, reply:'', sample:false });
      log(id,'留下便签：'+text); track('note',id); changed(); messageBoard(id);
    });
  }
  function records(id) {
    const entries = data.logs.filter(l => l.room === id).slice().reverse();
    show(roomHome(id).mine ? '好友来访与回应' : roomHome(id).owner+'的来访记录', `<p>关照和招呼会留下痕迹，不会每做一次就打扰好友。</p>${entries.length ? entries.map(l=>`<div class="experience-item"><strong>${escape(l.actor)}</strong> · ${escape(l.text)}<small>${l.sample ? '演示事件 · ' : ''}${l.reply ? escape(l.reply) : l.actor === '我' ? '本地记录' : '等你回应'}</small>${l.actor !== '我' && !l.reply ? buttons([['谢谢TA','thanks:'+l.id],['去TA家看看','visit:'+l.id]]) : l.actor === '我' && !l.reply ? buttons([['模拟主人回应','simulate:'+l.id]]) : ''}</div>`).join('') : '<p class="empty-state">暂无来访记录</p>'}<p class="demo-label">当前页面有效 · 刷新后重置 · 不接入真实账号</p>`+buttons(roomHome(id).mine ? [['返回房间','close'],['设置','settings']] : [['返回房间','close']]), (command) => {
      const [action,key] = command.split(':'), item = data.logs.find(l => l.id === key);
      if (action === 'thanks' && item) { item.reply = '我回应：谢谢你的关照'; track('reply','me',friendOfOwner(item.actor)); changed(); records(id); }
      else if (action === 'visit' && item) {
        item.reply = '我去回访了'; track('reply','me',friendOfOwner(item.actor)); changed(); close();
        const h = homes.find(h => h.owner === item.actor); if (h) navigate(h.id);
      } else if (action === 'simulate' && item) { item.reply = '模拟主人回应：谢谢你来，下次一起玩'; item.sample = true; if (id !== 'me') track('answer',id); changed(); records(id); }
      else if (command === 'settings') settings(id); else close();
    });
  }
  function guestSlots() {
    const s = data.rooms.me;
    return `<div class="guest-summary"><strong>${s.guests.length}/${MAX_GUESTS}位好友在我家</strong><span>我 + ${s.guests.length}位好友 · 最多5人</span></div><div class="guest-slots">${Array.from({length:MAX_GUESTS},(_,i) => {
      const guest = friendById(s.guests[i]);
      return guest ? `<div class="guest-slot occupied"><img src="${guest.thumb}" alt="${escape(guest.owner)}"><strong>${escape(guest.owner)}</strong><button data-command="remove:${guest.id}" aria-label="模拟${escape(guest.owner)}离开">移出</button></div>`
        : `<button class="guest-slot vacant" data-command="choose" aria-label="邀请好友填入第${i+1}个空位"><span class="slot-plus">＋</span><strong>邀请好友</strong><small>空位 ${i+1}</small></button>`;
    }).join('')}</div>`;
  }
  function invite(id, choosing = false, selectedId = '') {
    const h = roomHome(id), s = data.rooms.me, full = s.guests.length >= MAX_GUESTS;
    const candidates = selectedId ? [friendById(selectedId)] : h.mine ? friends : [friendById(id)];
    show('邀请好友来我家', guestSlots() + (full ? '<div class="guest-full" role="status">好友位已满，移出一位后可继续邀请</div>' : '') +
      (choosing || !h.mine ? `<div class="guest-picker-title">选择好友${!h.mine ? '回访' : ''}</div><div class="experience-options">${candidates.map(c => {
        const present = s.guests.includes(c.id);
        const available = canInvite(c.id);
        return `<button class="experience-option" data-command="invite:${c.id}" ${available ? '' : 'disabled'}><img src="${c.thumb}" alt="${escape(c.owner)}">${escape(c.owner)}<small>${present ? '已在我家' : full ? '好友位已满' : !available ? '同款演示形象已在家' : '邀请来我家'}</small></button>`;
      }).join('')}</div>` : '') + '<div class="guest-demo">本地演示，好友加入需模拟接受</div>', command => {
      const [action,key] = command.split(':');
      if (action === 'choose') { invite(id,true); return; }
      if (action === 'remove') {
        s.guests = s.guests.filter(guest => guest !== key);
        if (s.partner === key || !s.guests.length) { s.pose = 'normal'; s.partner = ''; }
        changed(); invite(id,choosing); return;
      }
      const chosen = action === 'invite' && friendById(key);
      if (!chosen || !canInvite(key)) return;
      log('me','邀请'+chosen.owner+'来家里玩'); track('invite','me',key); changed();
      show('邀请'+chosen.owner,`<div class="activity-partners"><figure><img src="${chosen.thumb}" alt="${escape(chosen.owner)}"><figcaption>${escape(chosen.owner)}</figcaption></figure></div>`+primary('模拟好友加入我家','accept'), command => {
        if (command !== 'accept') return;
        if (!canInvite(key)) { invite(id); return; }
        s.guests.push(key); log('me','接受邀请来家里玩',chosen.owner,true); track('answer','me',key);
        changed(); close(); navigate('me');
      });
    });
  }
  function furniture(id) {
    const l = getLayers(id).find(l => /游戏屏幕|星球展示柜|蛋糕推车|复古木柜|青蛙壁炉|魔法书架|荷叶茶桌|双人茶桌|金币圆台|林间帐篷|团圆茶桌|奶蓝下午茶桌|兔兔音乐舞台/.test(l.label));
    if (!l) return;
    const wished = data.wishes.includes(l.file);
    show(l.label, `<div class="plant-detail"><img src="${assetRoot+l.file}" alt="${escape(l.label)}"><div><strong>${escape(l.label)}</strong></div></div>`+primary(wished ? '已加入心愿' : '加入我的心愿','wish')+buttons([['赠送一件家具','gift']]),command => {
      if (command === 'gift') gift(id);
      else { if (!data.wishes.includes(l.file)) data.wishes.push(l.file); changed(); furniture(id); }
    });
  }
  function gift(id) {
    if (growth) growth.social(id);
  }
  function gifts(id) {
    show('房间里的礼物', '<p>接收后再由主人决定怎样摆放。这里仅演示接收，不改变好友的布置。</p>'+data.rooms[id].gifts.map((g,i)=>`<div class="experience-item">${escape(g.label)}<small>${g.accepted ? '演示已接收 · 收入物品，不自动摆放' : '等待接收'}</small>${!g.accepted ? buttons([[roomHome(id).mine ? '接收礼物' : '模拟主人接收','accept:'+i]]) : ''}</div>`).join(''), command => {
      const g = data.rooms[id].gifts[Number(command.split(':')[1])]; if (!g) return;
      g.accepted = true; log(id,'演示接收了'+g.label,'我',true); changed(); gifts(id);
    });
  }
  function decorate(id) {
    if (!roomHome(id).mine) return;
    show('布置我的房间','<p>先试试圆桌的摆放位置，好友的房间不能由我改动。</p><div class="experience-options">'+['原来的位置','向左一点','更靠近床边'].map((label,i)=>`<button class="experience-option" data-command="position:${i}">${label}<small>${data.rooms[id].arrangement===i?'当前摆放':'预览并保留'}</small></button>`).join('')+'</div>'+buttons([['查看家具心愿','wishes']]),command => {
      if (command === 'wishes') show('我的家具心愿',data.wishes.length ? data.wishes.map(file=>`<div class="experience-item">${escape(getLayers(id).find(l=>l.file===file)?.label || '喜欢的家具')}<img src="${assetRoot+escape(file)}" alt="收藏的家具" style="height:70px;width:100%;object-fit:contain"></div>`).join('') : '<p>去好友房间点家具，可以收藏喜欢的同款。</p>',()=>{});
      else { data.rooms[id].arrangement = Number(command.split(':')[1]); changed(); decorate(id); }
    });
  }
  function settings(id) {
    if (!roomHome(id).mine) return;
    show('房间设置',buttons([['模拟好友离开','empty'],['恢复好友在场','present'],['来访记录','records'],['重置演示','reset']]),command => {
      if (command === 'reset') {
        show('重置演示？','<p class="confirmation">将恢复初始示例，重置本页的全部操作。</p>'+primary('确认重置','confirm'),()=>{data=defaults();growth&&growth.reset();changed();close();navigate('me');});
      } else if (command === 'records') records(id);
      else { data.rooms.me.guests = command === 'present' ? ['kole','xiaomei'] : []; data.rooms.me.pose = 'normal'; data.rooms.me.partner = ''; changed(); close(); navigate('me'); }
    });
  }
  function more(id) {
    show('房间里的其他操作',buttons([['送件礼物','gift'],['邀请回我家','invite'],['来访记录','records'],['休息一会','rest'],['在这里睡会','sleep']])+`<p>点场景照料物件，点人物互动。合影保留在右上角。${roomHome(id).away ? '主人不在，没有实时双人活动。' : '托管形象不代表好友本人在线。'}</p>`,command=>run(command,id));
  }
  function run(action,id,slot) {
    const s = data.rooms[id], h = roomHome(id);
    if (action === 'join' || action === 'leave') {
      if (h.mine || s.joined === (action === 'join')) return;
      s.joined = action === 'join'; s.pose = 'normal'; s.partner = '';
      log(id,s.joined ? '加入了房间' : '离开了房间'); if (s.joined) track('visit',id); changed(); close();
    } else if (action.startsWith('dust:')) {
      const i = Number(action.split(':')[1]); if (!s.dust[i]) return;
      s.dust[i] = false; log(id,h.mine ? '打扫了家里的灰尘' : '帮'+h.owner+'打扫了灰尘'); const rewarded = track(h.mine ? 'tidy' : 'help',id,undefined,'dust'); changed();
      if (!rewarded) notify(h.mine ? s.dust.some(Boolean) ? '扫掉一处灰尘，家里更干净啦' : '家里的灰尘都打扫干净啦' : s.dust.some(Boolean) ? '帮'+h.owner+'扫掉一处灰尘' : '已帮'+h.owner+'打扫干净，家里焕然一新啦');
    } else if (action === 'clean' || action === 'water') guide(id,action);
    else if (action === 'plant') plantPanel(id);
    else if (action === 'coop') coop(id);
    else if (action === 'note') note(id);
    else if (action === 'records') records(id);
    else if (action === 'invite') invite(id);
    else if (action === 'furniture') furniture(id);
    else if (action === 'social') {
      const person = slot && getHome(h)[slot];
      const target = person ? person.characterId : id;
      if (growth && friendById(target)) growth.social(target);
    }
    else if (action === 'gift') gift(id);
    else if (action === 'gifts') gifts(id);
    else if (action === 'more') more(id);
    else if (action === 'decorate') decorate(id);
    else if (action === 'settings') settings(id);
    else if (action === 'like') { s.liked = !s.liked; if (s.liked && !h.mine) track('like',id); changed(); }
    else if (action === 'person-invite') {
      const person = getHome(h)[slot];
      if (!h.mine && person && friendById(person.characterId)) invite('me',true,person.characterId);
    } else if (action === 'play-together') {
      if (id !== 'bai' || slot !== 'main' || !resident?.canPlay()) return;
      if (social) social.cancel();
      if (!s.joined) { s.joined = true; log(id,'加入了房间'); }
      s.pose = 'normal'; close(); changed();
      if (resident.startGame(getHome(h))) { log(id,'和小白一起打游戏'); track('play',id); }
    } else if (action === 'stop-game') {
      if (id !== 'bai') return;
      resident?.cancelGame(); changed();
    } else if (action === 'greet') {
      const occupants = getHome(h), targetSlot = slot || occupants.partnerSlot, other = occupants[targetSlot];
      if (!occupants[occupants.selfSlot]) { notify('先点击串门，再打招呼'); return; }
      if (!other || targetSlot === occupants.selfSlot) return;
      if (id === 'bai') resident?.cancelGame();
      s.pose = 'normal'; log(id,'向'+other.name+'打了招呼并聊了一会儿'); track('greet',id,other.characterId || id);
      close(); changed();
      if (social) social.greet(id,occupants.selfSlot,targetSlot);
    } else if (['rest','sleep','stand'].includes(action)) {
      if (!h.mine && !s.joined) { notify('先点击串门'); return; }
      s.pose = action === 'stand' ? 'normal' : action; s.partner = ''; changed(); close(); 
    } else if (action === 'blanket') { s.covered = true; log(id,'给睡着的柚子盖了毯子'); changed();  }
    else if (action === 'wake') {
      show('轻声叫醒',demoLabel+'<p>需要好友允许。这里可以模拟托管形象醒来，不表示本人被叫醒。</p>'+primary('模拟形象醒来','wake'),()=>{s.wake=true;changed();close();});
    }
  }
  scene.addEventListener('click',e => {
    const b = e.target.closest('[data-ex-action]'); if (!b) return;
    e.stopImmediatePropagation(); run(b.dataset.exAction,scene.dataset.exRoom);
  });
  return { getHome, getLayers, getActions, entryText, roomStatus, syncScene, run, close, panel:show, isOpen:()=>!overlay.hidden };
};
