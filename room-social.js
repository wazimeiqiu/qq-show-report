'use strict';
window.createRoomSocial = function ({ phone, scene, reduce, keepsake }) {
  const yoruRoot = 'assets/characters/yoru-actions/';
  const topics = {
    me:['今天的心情','朋友间的趣事','周末计划'],
    yoru:['最近读的书','喜欢的茶','周末散步'],
    bai:['刚玩的游戏','双人通关','下一场开黑'],
    qing:['周末一起去哪里','两人的小默契','今天的开心事'],
    kole:['喜欢的家具','房间布置','朋友间的趣事'],
    xiaomei:['下一次露营','沿途的风景','野餐准备'],
    haodaer:['年夜饭吃什么','过年想去哪儿玩','今年的新年愿望'],
    xiaohei:['喜欢的粉蓝搭配','可爱的小摆件','周末的下午茶'],
    lina:['喜欢的乐队','下一首想听的歌','音乐节的现场气氛']
  };
  const coupleTopics = ['周末约会','两人的小秘密','一起看的电影','下一次旅行','今天的开心事'];
  const festivalTopics = ['年夜饭的拿手菜','饺子里藏什么惊喜','春联和福字怎么贴','新衣服怎么搭','拜年时的吉祥话','红包里的小心愿','窗外的烟花','过年一起逛花市','家乡的春节习俗','新一年的愿望'];
  const topicIndexes = {};
  let home = null, lastTime = 0, joined = false, greetingTime = 0, coupleTime = 0, festivalTime = 0, chat = null;
  const element = (root,id) => root === scene ? document.getElementById(id) : root.querySelector(`[data-scene-id="${id}"]`);
  const ease = t => t*t*(3-2*t);
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  function blocked() {
    return document.hidden || phone.dataset.state !== 'home' || phone.dataset.room !== home?.id ||
      phone.classList.contains('dragging') || scene.dataset.residentPaused === 'true' ||
      !!document.querySelector('.room-snapshot,.menu.open,.experience-overlay:not([hidden]),.photo-overlay:not([hidden])');
  }
  function speech(root,className) {
    let bubble = root.querySelector('.'+className);
    if (!bubble) {
      bubble = document.createElement('div'); bubble.className = 'resident-speech '+className;
      bubble.hidden = true; root.append(bubble);
    }
    return bubble;
  }
  function dots(root,className) {
    const bubble = speech(root,className);
    if (!bubble.firstChild) {
      for (let i=0;i<3;i++) { const dot=document.createElement('span'); dot.style.setProperty('--i',i); bubble.append(dot); }
    }
    return bubble;
  }
  function place(root,slot,p) {
    const el = element(root,'c-'+slot);
    if (!el || el.hidden) return;
    el.style.left = (p.x-60)+'px'; el.style.top = p.top+'px';
    const menu = element(root,'m-'+slot);
    if (menu && !menu.firstElementChild.classList.contains('open')) {
      menu.style.left = clamp(p.x,80,310)+'px'; menu.style.top = (p.top+216)+'px';
    }
  }
  function renderGreeting(root,h) {
    const el = element(root,'c-main'), bubble = speech(root,'yoru-greeting');
    if (chat || !el || h.main?.pose !== 'normal') { bubble.hidden=true; return; }
    const walking = !!h.side && greetingTime < 2000 && !reduce;
    const progress = !h.side ? 0 : reduce ? 1 : ease(Math.min(1,greetingTime/2000));
    const p = { x:150+70*progress, top:450+15*progress };
    place(root,'main',p);
    const source = yoruRoot+(walking ? 'walk' : 'idle')+(reduce ? '.png' : '.webp');
    const image = el.querySelector('img');
    if (image.getAttribute('src') !== source) image.src=source;
    el.dataset.resident=walking ? 'walk' : 'idle'; el.dataset.greeting=walking ? 'approach' : 'idle';
    el.style.setProperty('--resident-facing','1');
    el.setAttribute('aria-label',walking ? '小夜走过来迎接你' : '小夜，点击互动');
    const show = !!h.side && greetingTime >= (reduce ? 0 : 2000) && greetingTime < (reduce ? 3500 : 5500);
    bubble.hidden = !show || root !== scene || blocked();
    if (!bubble.hidden) {
      bubble.textContent='hi'; bubble.style.left=p.x+'px'; bubble.style.top=(p.top-12)+'px';
      el.dataset.greeting='hi';
    }
  }
  function couplePose() {
    const phase=coupleTime%8000;
    let closeness=0;
    if (!reduce) {
      if (phase<1200) closeness=ease(phase/1200);
      else if (phase<6200) closeness=1;
      else closeness=1-ease((phase-6200)/1800);
    }
    return { main:{ x:140+10*closeness, top:429 }, guest3:{ x:230-10*closeness, top:429 } };
  }
  function renderCouple(root,h) {
    let hearts = root.querySelector('.couple-hearts');
    if (!hearts) {
      hearts=document.createElement('div'); hearts.className='couple-hearts'; hearts.setAttribute('aria-hidden','true');
      hearts.innerHTML=Array.from({length:5},(_,i)=>`<svg style="--i:${i}" viewBox="0 0 24 24"><path d="M12 21S2 14 2 7a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 7-10 14-10 14Z"/></svg>`).join('');
      root.append(hearts);
    }
    const active = !!h.main && !!h.guest3;
    const hidden = !active || root !== scene || blocked() || !!chat;
    hearts.hidden=hidden;
    const positions=couplePose();
    ['main','guest3'].forEach(slot => {
      const el=element(root,'c-'+slot);
      if (el) el.dataset.couple=String(active);
      if (!chat) place(root,slot,positions[slot]);
    });
    const bubble = speech(root,'couple-whisper');
    const phase = coupleTime%6000;
    bubble.hidden = hidden || phase < 700 || phase > 5100;
    if (!bubble.hidden) {
      const index=Math.floor(coupleTime/6000);
      bubble.textContent='似乎在聊'+coupleTopics[index%coupleTopics.length];
      bubble.style.left='185px'; bubble.style.top='408px';
      bubble.dataset.speaker=index%2 ? '徐伦' : '阿青';
    }
    ['main','guest3'].forEach((slot,i) => {
      const indicator=dots(root,'couple-dots-'+slot);
      indicator.classList.add('conversation-dots');
      indicator.hidden=hidden || phase<700 || phase>5100;
      indicator.style.left=positions[slot].x+'px'; indicator.style.top='420px';
      indicator.dataset.active=String(Math.floor(phase/900)%2===i);
    });
  }
  function renderFestival(root,h) {
    const hidden = root !== scene || blocked() || !!chat || !h.main || !h.guest3;
    const phase = festivalTime%9000;
    const closeness = reduce ? 0 : phase<1500 ? ease(phase/1500) : phase<6500 ? 1 : 1-ease((phase-6500)/2500);
    const positions = { main:{ x:119+7*closeness, top:405 }, guest3:{ x:259-7*closeness, top:405 } };
    const speaker = Math.floor(festivalTime/1800)%2;
    ['main','guest3'].forEach((slot,i) => {
      const el = element(root,'c-'+slot);
      if (el) {
        el.dataset.festival = 'true';
        el.dataset.festivalSpeaking = String(!hidden && speaker===i);
      }
      if (!chat) place(root,slot,positions[slot]);
      const indicator = dots(root,'festival-dots-'+slot);
      indicator.classList.add('conversation-dots');
      indicator.hidden = hidden;
      indicator.style.left = positions[slot].x+'px';
      indicator.style.top = (positions[slot].top+190*(1-(h[slot]?.scale || 1))-12)+'px';
      indicator.dataset.active = String(speaker===i);
    });
    const bubble = speech(root,'festival-topic');
    bubble.hidden = hidden;
    if (!hidden) {
      const index = Math.floor(festivalTime/6000)%festivalTopics.length;
      bubble.textContent = '似乎在聊'+festivalTopics[index];
      bubble.style.left = '189px'; bubble.style.top = '360px';
      bubble.dataset.speaker = h[speaker ? 'guest3' : 'main'].name;
      bubble.dataset.topic = String(index);
      keepsake?.recordTopic(index);
    }
    const steam = root.querySelector('.festival-steam');
    if (steam) steam.hidden = hidden;
  }
  function hideChatUI(root) {
    root.querySelectorAll('.chat-topic,.chat-dots-0,.chat-dots-1').forEach(el => { el.hidden=true; });
  }
  function cancelChat() {
    if (chat && scene.dataset.exRoom===chat.room) chat.actors.forEach(a => {
      const el=element(scene,'c-'+a.slot);
      if (!el || el.hidden || el.querySelector('.name').textContent!==a.name) return;
      place(scene,a.slot,a.from);
      el.querySelector('img').src=a.previousImage;
    });
    scene.querySelectorAll('.char[data-chat]').forEach(el => {
      el.removeAttribute('data-chat'); el.style.removeProperty('--chat-lean');
    });
    chat=null; delete scene.dataset.socialChat; hideChatUI(scene);
  }
  function greet(id,selfSlot,targetSlot) {
    if (!home || home.id!==id || !home[selfSlot] || !home[targetSlot]) return;
    cancelChat();
    const slots=[selfSlot,targetSlot];
    const actors=slots.map(slot => {
      const el=element(scene,'c-'+slot);
      return { slot, name:home[slot].name, id:home[slot].characterId, previousImage:el.querySelector('img').getAttribute('src'), image:home[slot].img,
        from:{ x:parseFloat(el.style.left)+60, top:parseFloat(el.style.top) } };
    });
    const center=clamp((actors[0].from.x+actors[1].from.x)/2,145,245);
    const top=id==='qing' || id==='haodaer' ? 492 : clamp((actors[0].from.top+actors[1].from.top)/2,420,493);
    const leftFirst=actors[0].from.x<actors[1].from.x;
    actors.forEach((a,i) => { a.to={ x:center+((i===0)===leftFirst ? -45 : 45), top }; });
    const index=topicIndexes[id] || 0; topicIndexes[id]=index+1;
    chat={ room:id, actors, elapsed:0, topicIndex:index };
    greetingTime=6000; scene.dataset.socialChat='approach';
    renderChat(scene);
  }
  function renderChat(root) {
    if (!chat || root!==scene) { hideChatUI(root); return; }
    root.querySelectorAll('.festival-topic,.festival-dots-main,.festival-dots-guest3,.festival-steam').forEach(el => { el.hidden=true; });
    root.querySelectorAll('[data-festival-speaking]').forEach(el => { el.dataset.festivalSpeaking='false'; });
    const t=chat.elapsed, movingEnd=reduce ? 0 : 1500;
    const returning=t>=13700;
    const progress=reduce ? returning ? 0 : 1 : returning ? 1-ease(clamp((t-13700)/1300,0,1)) : ease(clamp(t/1500,0,1));
    const state=t<movingEnd ? 'approach' : t<3800 ? 'greeting' : returning ? 'return' : 'chatting';
    scene.dataset.socialChat=state;
    const hidden=blocked();
    chat.actors.forEach((a,i) => {
      const p={ x:a.from.x+(a.to.x-a.from.x)*progress, top:a.from.top+(a.to.top-a.from.top)*progress };
      const el=element(root,'c-'+a.slot);
      place(root,a.slot,p); el.dataset.chat=state;
      el.style.setProperty('--chat-lean',a.to.x<chat.actors[1-i].to.x ? '2deg' : '-2deg');
      const image=el.querySelector('img'); if (image.getAttribute('src')!==a.image) image.src=a.image;
      const indicator=dots(root,'chat-dots-'+i); indicator.classList.add('conversation-dots');
      indicator.hidden=hidden || state==='approach' || returning;
      indicator.style.left=p.x+'px'; indicator.style.top=(p.top-7)+'px';
      indicator.dataset.active=String(Math.floor(t/850)%2===i);
    });
    const bubble=speech(root,'chat-topic');
    bubble.hidden=hidden || state==='approach' || returning;
    if (!bubble.hidden) {
      const list=topics[chat.room] || topics.me;
      const index=chat.topicIndex+Math.max(0,Math.floor((t-3800)/3300));
      bubble.textContent=state==='greeting' ? '两个人正在互相问好' : '似乎在聊'+list[index%list.length];
      bubble.style.left=((chat.actors[0].to.x+chat.actors[1].to.x)/2)+'px'; bubble.style.top=(chat.actors[0].to.top-34)+'px';
      bubble.dataset.stage=state;
    }
  }
  function hideOther(root,id) {
    root.querySelectorAll('.yoru-greeting,.couple-hearts,.couple-whisper,.couple-dots-main,.couple-dots-guest3,.festival-topic,.festival-dots-main,.festival-dots-guest3,.festival-steam').forEach(el => { el.hidden=true; });
    root.querySelectorAll('.char').forEach(el => {
      if (id!=='qing') el.removeAttribute('data-couple');
      if (id!=='haodaer') { el.removeAttribute('data-festival'); el.removeAttribute('data-festival-speaking'); }
      if (id!=='yoru') el.removeAttribute('data-greeting');
      if (root!==scene || !chat) el.removeAttribute('data-chat');
    });
    if (root!==scene || !chat) hideChatUI(root);
  }
  function render(root,h) {
    if (h.id==='yoru') renderGreeting(root,h);
    else if (h.id==='qing') renderCouple(root,h);
    else if (h.id==='haodaer') renderFestival(root,h);
    renderChat(root);
  }
  function sync(root,h) {
    if (root===scene) {
      if (chat && (chat.room!==h.id || chat.actors.some(a => h[a.slot]?.characterId!==a.id) || h[h.selfSlot]?.pose!=='normal')) cancelChat();
      home=h;
      if (h.id==='yoru') { const next=!!h.side; if (next!==joined) greetingTime=0; joined=next; }
    }
    hideOther(root,h.id); render(root,h);
  }
  function tick(now) {
    const delta=lastTime ? Math.min(80,now-lastTime) : 0; lastTime=now;
    if (home && !blocked()) {
      if (chat) {
        chat.elapsed+=delta;
        if (chat.elapsed>=15000) cancelChat();
        else renderChat(scene);
      } else if (home.id==='yoru' && home.main?.pose==='normal') { if (joined) greetingTime+=delta; render(scene,home); }
      else if (home.id==='qing') { coupleTime+=delta; render(scene,home); }
      else if (home.id==='haodaer') { festivalTime+=delta; render(scene,home); }
    } else {
      scene.querySelectorAll('.yoru-greeting,.couple-hearts,.couple-whisper,.conversation-dots,.chat-topic,.festival-topic,.festival-steam').forEach(el => { el.hidden=true; });
      scene.querySelectorAll('[data-festival-speaking]').forEach(el => { el.dataset.festivalSpeaking='false'; });
    }
    requestAnimationFrame(tick);
  }
  if (!reduce) ['idle','walk'].forEach(action => { const image=new Image(); image.src=yoruRoot+action+'.webp'; });
  requestAnimationFrame(tick);
  return { sync, greet, cancel:cancelChat };
};
