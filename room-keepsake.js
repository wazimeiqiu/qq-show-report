'use strict';
window.createFestivalKeepsake = function () {
  const storageKey = 'qqshow-festival-journal-v1';
  const topicStories = [
    ['年夜饭的拿手菜','他们先聊起年夜饭的拿手菜，把团圆饭的期待一点点聊热了。'],
    ['饺子里藏什么惊喜','话题转到饺子里的小惊喜，两个人似乎都在期待那一口好运气。'],
    ['春联和福字怎么贴','看着满屋的红色，他们又讨论起春联和福字该怎么贴。'],
    ['新衣服怎么搭','新衣服怎么搭也成了话题，过年的仪式感从穿搭聊起。'],
    ['拜年时的吉祥话','他们聊了聊拜年时的吉祥话，想把好听的祝福留给新年。'],
    ['红包里的小心愿','说到红包里的小心愿，聊天又多了一点对新年的期待。'],
    ['窗外的烟花','窗外的烟花让他们聊起了过年最热闹的时刻。'],
    ['过年一起逛花市','他们还讨论了过年一起逛花市，把热闹的新春计划慢慢聊开。'],
    ['家乡的春节习俗','聊起家乡的春节习俗，两个人一起感受各不相同的年味。'],
    ['新一年的愿望','新一年的愿望也被提起，团圆的小日常里多了一份向前的期待。']
  ];
  let journal = {};
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      Object.entries(saved).slice(-7).forEach(([day, entry]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !entry || !Array.isArray(entry.topics)) return;
        journal[day] = { topics:entry.topics.filter(t => t && Number.isInteger(t.index) && t.index>=0 && t.index<topicStories.length && Number.isFinite(t.at)).slice(0,10) };
      });
    }
  } catch {}
  function dateKey(date = new Date()) {
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  }
  function recordTopic(index) {
    if (!Number.isInteger(index) || !topicStories[index]) return;
    const day = dateKey(), entry = journal[day] || (journal[day] = { topics:[] });
    if (entry.topics.some(topic => topic.index === index)) return;
    entry.topics.push({ index, at:Date.now() });
    journal = Object.fromEntries(Object.entries(journal).sort(([a],[b]) => a.localeCompare(b)).slice(-7));
    try { localStorage.setItem(storageKey,JSON.stringify(journal)); } catch {}
  }
  function today() {
    const now = new Date(), day = dateKey(now);
    const entries = (journal[day]?.topics || []).slice().sort((a,b) => a.at-b.at);
    const selected = entries.length>4 ? [...entries.slice(0,2),...entries.slice(-2)] : entries;
    const paragraphs = ['今天，好大儿和乖女儿在红灯笼和福字围着的小客厅里，守着热气腾腾的团圆火锅，聊起了过年的各种期待。'];
    if (selected.length) paragraphs.push(...selected.map(entry => topicStories[entry.index][1]));
    else paragraphs.splice(0,1,'今天的新春故事刚刚开始，好大儿和乖女儿已在团圆客厅里相聚，还没有记录到完整的话题。');
    return {
      day, date:`${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日`,
      title:'今天的团圆小故事', paragraphs, topics:entries.map(entry => topicStories[entry.index][0]),
      note:'本地 Demo 话题演绎 · 仅记录今天实际呈现的话题，不代表本人真实动态'
    };
  }
  function freezeScene(scene) {
    const snapshot = scene.cloneNode(true);
    const originals = [scene,...scene.querySelectorAll('*')], clones = [snapshot,...snapshot.querySelectorAll('*')];
    originals.forEach((source,index) => {
      const target = clones[index], style = getComputedStyle(source);
      target.style.cssText = Array.from(style).map(key => `${key}:${style.getPropertyValue(key)};`).join('');
      target.style.animation = 'none'; target.style.transition = 'none';
      target.removeAttribute('id'); target.removeAttribute('tabindex');
      if (source instanceof HTMLImageElement && source.complete && source.naturalWidth) {
        const image = document.createElement('canvas');
        image.width = source.naturalWidth; image.height = source.naturalHeight;
        image.getContext('2d').drawImage(source,0,0);
        target.src = image.toDataURL('image/png'); target.removeAttribute('srcset');
      }
    });
    Object.assign(snapshot.style,{ position:'relative', left:'0px', top:'0px', bottom:'auto', transform:'none', margin:'0px', clipPath:'none', width:'390px', height:'844px' });
    snapshot.querySelectorAll('.anchor,.menu').forEach(el => el.remove());
    const host = document.createElement('div');
    host.setAttribute('aria-hidden','true');
    Object.assign(host.style,{ position:'fixed', left:'-10000px', top:'0px', width:'390px', height:'844px', pointerEvents:'none' });
    host.append(snapshot); document.body.append(host);
    return {
      async capture() {
        await Promise.all(Array.from(snapshot.querySelectorAll('img')).filter(img => !img.closest('[hidden]') && img.getAttribute('src')).map(img => img.decode()));
        if (!window.html2canvas) throw new Error('Capture library unavailable');
        return window.html2canvas(snapshot,{ scale:2, width:390, height:844, backgroundColor:null, logging:false, imageTimeout:15000 });
      },
      dispose() { host.remove(); }
    };
  }
  function wrap(ctx,text,width) {
    const lines = []; let line = '';
    for (const char of text) {
      if (line && ctx.measureText(line+char).width>width) { lines.push(line); line=''; }
      line += char;
    }
    if (line) lines.push(line);
    return lines;
  }
  function compose(screenshot,story) {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    const width = 480, inset = 26, photoWidth = width-inset*2, photoHeight = photoWidth*844/390;
    const font = '-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
    ctx.font = `14px ${font}`;
    const lines = story.paragraphs.flatMap(text => [...wrap(ctx,text,photoWidth-32),'']);
    const storyTop = 88+photoHeight+26, storyHeight = 65+lines.length*24+48;
    canvas.width = width*2; canvas.height = Math.ceil(storyTop+storyHeight+26)*2;
    ctx.scale(2,2);
    ctx.fillStyle = '#fff6e7'; ctx.fillRect(0,0,width,canvas.height/2);
    ctx.fillStyle = '#b82c34'; ctx.fillRect(0,0,width,7);
    ctx.font = `600 24px ${font}`; ctx.fillText('把今天的团圆留住',inset,43);
    ctx.fillStyle = '#9b785d'; ctx.font = `12px ${font}`;
    ctx.fillText(story.date+' · 好大儿 & 乖女儿',inset,66);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(inset,88,photoWidth,photoHeight,16); ctx.clip();
    ctx.drawImage(screenshot,inset,88,photoWidth,photoHeight); ctx.restore();
    ctx.fillStyle = '#fffcf5'; ctx.beginPath(); ctx.roundRect(inset,storyTop,photoWidth,storyHeight,16); ctx.fill();
    ctx.fillStyle = '#b82c34'; ctx.font = `600 19px ${font}`; ctx.fillText(story.title,inset+16,storyTop+34);
    ctx.fillStyle = '#665242'; ctx.font = `14px ${font}`;
    lines.forEach((line,index) => ctx.fillText(line,inset+16,storyTop+64+index*24));
    ctx.fillStyle = '#a18b75'; ctx.font = `10px ${font}`;
    wrap(ctx,story.note,photoWidth-32).forEach((line,index) => ctx.fillText(line,inset+16,storyTop+storyHeight-27+index*15));
    return canvas.toDataURL('image/png');
  }
  return { recordTopic, today, freezeScene, compose };
};
