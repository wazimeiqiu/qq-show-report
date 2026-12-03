'use strict';
window.createRoomResident = function ({ phone, scene, reduce }) {
  const assetRoot = 'assets/characters/bai-actions/';
  const route = [
    { action:'idle', duration:3200, x:195, top:426 },
    { action:'walk', duration:2800, x:107, top:351 },
    { action:'play', duration:6200, x:107, top:351, item:'游戏屏幕' },
    { action:'inspect', duration:3400, x:107, top:351, item:'游戏屏幕' },
    { action:'walk', duration:3300, x:268, top:419 },
    { action:'sleep', duration:7400, x:268, top:382, item:'休息床' },
    { action:'idle', duration:1800, x:268, top:409 },
    { action:'walk', duration:2900, x:195, top:426 }
  ];
  const labels = { idle:'在游戏房里休息', walk:'在房间里走动', play:'拿着手柄玩游戏', inspect:'整理游戏位', sleep:'在床上睡觉' };
  const lines = {
    idle:['来啦？手柄给你留着呢。','打游戏也要记得休息呀。','今天想打点轻松的。'],
    play:['这关再试一次，我能过！','来一局双人？我带你。','差一点就破纪录啦！'],
    inspect:['存个档，别白打啦。','游戏位收拾好了，继续！'],
    sleep:['存档了，眯一会儿。','打累了，先充个电。']
  };
  const lineIndexes = {};
  let activeTime = 0, nextSpeech = 4500, speechEnd = 0, speechAction = '', speechText = '';
  let home = null, step = 0, elapsed = 0, lastTime = 0, game = null;
  let start = { x:195, top:426 }, duration = route[0].duration;
  const element = (root,id) => root === scene ? document.getElementById(id) : root.querySelector(`[data-scene-id="${id}"]`);
  const actor = () => element(scene,'c-main');
  const ease = value => value * value * (3 - 2 * value);

  function position() {
    const target = route[step], t = ease(Math.min(1,elapsed / (target.action === 'walk' ? duration : 450)));
    return { x:start.x + (target.x-start.x)*t, top:start.top + (target.top-start.top)*t };
  }
  function eligible(h) { return h?.id === 'bai' && h.main?.pose === 'normal'; }
  function canPlay() {
    return eligible(home) && phone.dataset.room === 'bai' && phone.dataset.state === 'home' &&
      route[step].action === 'play' && !game && !scene.dataset.socialChat;
  }
  function updateMenu(root,slot) {
    const menu = element(root,'m-'+slot)?.firstElementChild;
    if (!menu || root !== scene) return;
    const action = slot === 'main' && canPlay() ? 'play-together' : slot === home?.selfSlot && game ? 'stop-game' : '';
    menu.querySelectorAll('[data-person-action="play-together"],[data-person-action="stop-game"]').forEach(button => {
      if (button.dataset.personAction !== action) button.remove();
    });
    if (!action || menu.querySelector(`[data-person-action="${action}"]`)) return;
    const button = document.createElement('button');
    button.className = 'ghost'; button.dataset.personAction = action; button.dataset.slot = slot;
    button.textContent = action === 'play-together' ? '一起打游戏' : '结束游戏';
    menu.append(button);
  }
  function gameBubble() {
    let bubble = scene.querySelector('.bai-game-speech');
    if (!bubble) {
      bubble = document.createElement('div'); bubble.className = 'resident-speech bai-game-speech';
      bubble.setAttribute('role','status'); bubble.hidden = true; scene.append(bubble);
    }
    return bubble;
  }
  function cancelGame(restore = true) {
    if (restore && game && scene.dataset.exRoom === 'bai') {
      const el = element(scene,'c-'+game.slot);
      if (el && !el.hidden && el.querySelector('.name').textContent === game.name) {
        el.style.left = (game.from.x-60)+'px'; el.style.top = game.from.top+'px';
      }
    }
    scene.querySelectorAll('.char[data-game]').forEach(el => el.removeAttribute('data-game'));
    scene.querySelectorAll('.game-controller').forEach(el => el.remove());
    const bubble = scene.querySelector('.bai-game-speech'); if (bubble) bubble.hidden = true;
    game = null; delete scene.dataset.residentGame;
    ['main','side'].forEach(slot => updateMenu(scene,slot));
  }
  function startGame(h) {
    if (!canPlay() || !h[h.selfSlot] || h[h.selfSlot].pose !== 'normal') return false;
    home = h;
    const el = element(scene,'c-'+h.selfSlot);
    game = { slot:h.selfSlot, name:h[h.selfSlot].name, id:h[h.selfSlot].characterId, elapsed:0,
      from:{ x:parseFloat(el.style.left)+60, top:parseFloat(el.style.top) } };
    render(scene,h);
    return true;
  }
  function renderGame() {
    if (!game) return;
    const el = element(scene,'c-'+game.slot), progress = reduce ? 1 : ease(Math.min(1,game.elapsed/1600));
    const x = game.from.x+(201-game.from.x)*progress, top = game.from.top+(351-game.from.top)*progress;
    const state = progress < 1 ? 'approach' : 'playing';
    scene.dataset.residentGame = state; el.dataset.game = state;
    element(scene,'c-main').dataset.game = 'playing';
    el.style.left = (x-60)+'px'; el.style.top = top+'px';
    el.setAttribute('aria-label',game.name+'，和小白一起打游戏，点击互动');
    const menu = element(scene,'m-'+game.slot);
    if (menu && !menu.firstElementChild.classList.contains('open')) {
      menu.style.left = x+'px'; menu.style.top = (top+216)+'px';
    }
    let controller = el.querySelector('.game-controller');
    if (!controller) {
      controller = document.createElementNS('http://www.w3.org/2000/svg','svg');
      controller.classList.add('game-controller'); controller.setAttribute('viewBox','0 0 64 36'); controller.setAttribute('aria-hidden','true');
      controller.innerHTML = '<path d="M17 7h30c9 0 14 11 14 20 0 7-8 9-13 3l-7-7H23l-7 7C11 36 3 34 3 27 3 18 8 7 17 7Z" fill="#e8eefb" stroke="#7091c5" stroke-width="2.5"/><path d="M18 12v12m-6-6h12" stroke="#6a88b6" stroke-width="3" stroke-linecap="round"/><circle cx="45" cy="14" r="3" fill="#a1bbe9"/><circle cx="51" cy="20" r="3" fill="#edb5c7"/>';
      el.append(controller);
    }
    controller.toggleAttribute('hidden',state !== 'playing');
    const bubble = gameBubble(); bubble.hidden = blocked();
    bubble.textContent = state === 'approach' ? '正在加入小白的游戏' : ['两个人正在一起打游戏','似乎在配合闯关','似乎在挑战下一关'][Math.floor(Math.max(0,game.elapsed-1600)/4500)%3];
    bubble.style.left = '155px'; bubble.style.top = '333px';
    const soloSpeech = scene.querySelector('.bai-speech'); if (soloSpeech) soloSpeech.hidden = true;
    ['main',game.slot].forEach(slot => updateMenu(scene,slot));
  }
  function renderSpeech(root,p,action) {
    let bubble = root.querySelector('.bai-speech');
    if (!bubble) {
      bubble = document.createElement('div');
      bubble.className = 'resident-speech bai-speech'; bubble.hidden = true;
      root.append(bubble);
    }
    if (root !== scene || blocked()) { bubble.hidden = true; return; }
    if (activeTime >= nextSpeech && lines[action]) {
      const index = lineIndexes[action] || 0;
      speechText = lines[action][index % lines[action].length];
      lineIndexes[action] = index+1;
      speechAction = action; speechEnd = activeTime+3500;
      nextSpeech = activeTime+18000+Math.random()*6000;
    }
    bubble.hidden = activeTime >= speechEnd || speechAction !== action;
    if (bubble.hidden) return;
    bubble.textContent = speechText;
    bubble.style.left = Math.max(110,Math.min(280,p.x))+'px';
    bubble.style.top = (action === 'sleep' ? p.top+42 : p.top-12)+'px';
  }
  function render(root,h) {
    const el = element(root,'c-main');
    if (!el || !eligible(h)) return;
    const phase = game ? route[2] : route[step], p = game || reduce ? phase : position();
    const action = phase.action, image = el.querySelector('img');
    const source = assetRoot+action+(reduce ? '.png' : '.webp');
    if (image.getAttribute('src') !== source) image.src = source;
    el.dataset.resident = action;
    el.dataset.sleeping = 'false';
    el.style.left = (p.x-60)+'px';
    el.style.top = p.top+'px';
    el.style.setProperty('--resident-facing',action === 'walk' && phase.x < start.x ? '-1' : '1');
    el.setAttribute('aria-label','小白，'+labels[action]+'，点击互动');
    ['b-main','m-main'].forEach(id => {
      const anchor = element(root,id);
      if (!anchor) return;
      anchor.style.left = Math.max(80,Math.min(310,p.x))+'px';
      if (id === 'm-main' && !anchor.firstElementChild.classList.contains('open')) anchor.style.top = (p.top+216)+'px';
    });
    root.dataset.residentAction = action;
    root.querySelectorAll('.room-prop').forEach(prop => {
      prop.classList.toggle('resident-interacting',!!phase.item && prop.dataset.item === phase.item && action !== 'sleep');
    });
    renderSpeech(root,p,action);
    if (root === scene) {
      updateMenu(root,'main'); updateMenu(root,h.selfSlot);
      if (game) renderGame();
    }
  }
  function blocked() {
    return document.hidden || phone.dataset.state !== 'home' || phone.dataset.room !== 'bai' ||
      phone.classList.contains('dragging') || !!scene.dataset.socialChat || scene.dataset.residentPaused === 'true' || !!document.querySelector('.room-snapshot,.menu.open,.experience-overlay:not([hidden]),.photo-overlay:not([hidden])');
  }
  function tick(now) {
    const delta = lastTime ? Math.min(80,now-lastTime) : 0;
    lastTime = now;
    if (eligible(home) && !blocked()) {
      activeTime += delta;
      if (game) game.elapsed += delta;
      else {
        elapsed += delta;
        if (elapsed >= duration) {
          start = { x:route[step].x, top:route[step].top };
          elapsed -= duration;
          step = (step+1)%route.length;
          duration = route[step].duration * (.86+Math.random()*.28);
        }
      }
      render(scene,home);
    } else {
      scene.querySelectorAll('.bai-speech,.bai-game-speech').forEach(bubble => { bubble.hidden = true; });
    }
    requestAnimationFrame(tick);
  }
  function sync(root,h) {
    if (root === scene) {
      if (game && (!eligible(h) || h[game.slot]?.characterId !== game.id || h[game.slot]?.pose !== 'normal')) cancelGame(false);
      home = h;
    }
    const el = element(root,'c-main');
    if (root !== scene || !game) {
      delete root.dataset.residentGame;
      root.querySelectorAll('.char[data-game]').forEach(char => char.removeAttribute('data-game'));
      root.querySelectorAll('.game-controller').forEach(controller => controller.remove());
      const gameSpeech = root.querySelector('.bai-game-speech'); if (gameSpeech) gameSpeech.hidden = true;
    }
    if (!eligible(h)) {
      root.removeAttribute('data-resident-action');
      if (el) { el.removeAttribute('data-resident'); el.style.removeProperty('--resident-facing'); }
      root.querySelectorAll('.resident-interacting').forEach(prop => prop.classList.remove('resident-interacting'));
      const bubble = root.querySelector('.bai-speech');
      if (bubble) bubble.hidden = true;
      return;
    }
    render(root,h);
  }
  function pauseImage(paused) {
    const el = actor();
    if (!eligible(home) || !el?.dataset.resident) return;
    const source = assetRoot+el.dataset.resident+(paused || reduce ? '.png' : '.webp');
    el.querySelector('img').src = source;
  }
  document.addEventListener('visibilitychange',() => pauseImage(document.hidden));
  window.addEventListener('pagehide',() => pauseImage(true));
  window.addEventListener('pageshow',() => { lastTime=0; pauseImage(false); });
  if (!reduce) ['idle','walk','play','inspect','sleep'].forEach(action => { const image=new Image(); image.src=assetRoot+action+'.webp'; });
  requestAnimationFrame(tick);
  return { sync, updateMenu, canPlay, startGame, cancelGame };
};
