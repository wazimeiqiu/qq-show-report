'use strict';
window.createRoomPet = function ({ phone, scene, reduce }) {
  const assetRoot = 'assets/pets/qzai/';
  const actions = [
    { id:'curious', label:'好奇发呆', lines:['小美负责露营，我负责可爱！','这里的风，是不是零食味的？'] },
    { id:'brave', label:'勇敢出击', lines:['草地巡逻队，Q崽出动！','别看我腿短，探险我很勇！'] },
    { id:'snack', label:'开心吃吃', lines:['野餐篮里，给崽留一口嘛。','吃饱才有力气继续卖萌！'] },
    { id:'happy', label:'重启好心情', lines:['好心情加载完毕，今天也要开心！','阳光一晒，崽就满电啦！'] },
    { id:'relax', label:'躺平休息', lines:['不是偷懒，是给草地一个拥抱。','我先躺一会儿，快乐不打烊。'] },
    { id:'back', label:'帅气背影', lines:['这个背影，有没有一点点帅？','别追啦，崽的魅力藏不住！'] },
    { id:'groom', label:'后爪护理', lines:['精致小崽，出门先理理毛。','爪爪洗香香，准备去撒欢！'] },
    { id:'flip', label:'翻个跟头', lines:['给你翻个跟头，快乐加倍！','看好啦，崽的拿手好戏！'] },
    { id:'cool', label:'耍个帅', lines:['露营可以随便，崽的帅气不行。','今天的可爱，有点超标了！'] }
  ];
  const route = [
    { x:91, bottom:704 }, { x:169, bottom:718 }, { x:250, bottom:711 },
    { x:333, bottom:690 }, { x:338, bottom:568 }, { x:333, bottom:690 },
    { x:255, bottom:721 }, { x:164, bottom:711 }, { x:69, bottom:700 }
  ];
  const size = 96, interval = 5000, walkDuration = 3200;
  const preload = new Map();
  let room = '', step = 0, waypoint = 0, elapsed = 0, motionTime = walkDuration, lastTime = 0;
  let position = { ...route[0] }, from = { ...position }, target = { ...position };
  const ease = value => value*value*(3-2*value);
  function ensure(root) {
    let pet = root.querySelector('.room-pet');
    if (!pet) {
      pet = document.createElement('button'); pet.className = 'room-pet'; pet.type = 'button';
      const shadow = document.createElement('span'); shadow.className = 'pet-shadow';
      const image = document.createElement('img'); image.alt = ''; image.draggable = false;
      const name = document.createElement('span'); name.className = 'pet-name'; name.textContent = 'Q崽';
      pet.append(shadow,image,name); root.append(pet);
    }
    let bubble = root.querySelector('.pet-speech');
    if (!bubble) {
      bubble = document.createElement('div'); bubble.className = 'resident-speech pet-speech';
      bubble.setAttribute('role','status'); bubble.setAttribute('aria-live','polite'); root.append(bubble);
    }
    return { pet, bubble };
  }
  function blocked() {
    return document.hidden || room !== 'xiaomei' || phone.dataset.state !== 'home' || phone.dataset.room !== room ||
      phone.classList.contains('dragging') || scene.dataset.residentPaused === 'true' ||
      !!document.querySelector('.room-snapshot,.menu.open,.experience-overlay:not([hidden]),.photo-overlay:not([hidden])');
  }
  function preloadActions() {
    if (preload.size) return;
    actions.forEach(action => {
      const source = assetRoot+action.id+(reduce ? '.png' : '.webp'), image = new Image();
      image.src = source;
      const ready = image.decode().then(() => true, () => false);
      preload.set(action.id,{ image, ready });
    });
  }
  function render(root = scene) {
    const { pet, bubble } = ensure(root), action = actions[step%actions.length];
    const live = root === scene, source = assetRoot+action.id+(reduce || !live ? '.png' : '.webp');
    if (pet.querySelector('img').getAttribute('src') !== source) pet.querySelector('img').src = source;
    const moving = !reduce && motionTime<walkDuration;
    pet.dataset.action = action.id; pet.dataset.moving = String(moving && live && !blocked());
    pet.setAttribute('aria-label',`小美的宠物Q崽，${action.label}，点击切换动作`);
    Object.assign(pet.style,{ left:(position.x-size/2)+'px', top:(position.bottom-size)+'px' });
    pet.style.setProperty('--pet-facing',moving && target.x<from.x ? '-1' : '1');
    const text = action.lines[Math.floor(step/actions.length)%action.lines.length];
    if (bubble.textContent !== text) bubble.textContent = text;
    bubble.style.left = Math.max(92,Math.min(298,position.x))+'px';
    bubble.style.top = (position.bottom-83)+'px';
    bubble.hidden = !live || blocked();
    if (!live) { pet.tabIndex = -1; pet.setAttribute('aria-hidden','true'); }
    else { pet.tabIndex = 0; pet.removeAttribute('aria-hidden'); }
    if (live) scene.dataset.petAction = action.id;
  }
  function next() {
    from = { ...position }; waypoint = (waypoint+1)%route.length; target = { ...route[waypoint] };
    step++; elapsed = 0; motionTime = 0;
    if (reduce) { position = { ...target }; motionTime = walkDuration; }
    render();
  }
  function sync(root,h) {
    if (root === scene) room = h.id;
    if (h.id !== 'xiaomei') {
      root.querySelectorAll('.room-pet,.pet-speech').forEach(el => el.remove());
      if (root === scene) delete scene.dataset.petAction;
      return;
    }
    if (root === scene) preloadActions();
    render(root);
  }
  let pointer = null;
  scene.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button !== 0 || !event.target.closest('.room-pet')) return;
    pointer = { id:event.pointerId, x:event.clientX, y:event.clientY, moved:false };
  });
  window.addEventListener('pointermove',event => {
    if (pointer?.id === event.pointerId && Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>8) pointer.moved = true;
  });
  window.addEventListener('pointercancel',() => { pointer = null; });
  scene.addEventListener('click',event => {
    if (!event.target.closest('.room-pet')) return;
    event.stopPropagation();
    const moved = event.detail>0 && pointer?.moved; pointer = null;
    if (moved || blocked()) return;
    next();
  });
  function tick(now) {
    const delta = lastTime ? Math.min(250,now-lastTime) : 0; lastTime = now;
    if (!blocked()) {
      elapsed += delta; motionTime = Math.min(walkDuration,motionTime+delta);
      if (elapsed>=interval) next();
      else {
        const progress = ease(motionTime/walkDuration);
        position = { x:from.x+(target.x-from.x)*progress, bottom:from.bottom+(target.bottom-from.bottom)*progress };
        render();
      }
    } else {
      const speech = scene.querySelector('.pet-speech'); if (speech) speech.hidden = true;
      const pet = scene.querySelector('.room-pet'); if (pet) pet.dataset.moving = 'false';
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  return { sync, ready:() => Promise.all(Array.from(preload.values()).map(entry => entry.ready)) };
};
