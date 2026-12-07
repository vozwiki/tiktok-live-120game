(function () {
  'use strict';
  const stage = document.getElementById('stage');
  const tik = window.TikLive;
  const slug = window.__tiklive?.gameId;
  const dialogue = window.LoiDanTroChoi?.[slug];
  if (!stage || !tik || !dialogue) return;

  const params = new URLSearchParams(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const audio = new Audio();
  audio.preload = 'none';
  const clips = new URL('../../voices/', location.href);
  const toolbar = document.createElement('section');
  toolbar.className = 'tl-tools';
  toolbar.setAttribute('aria-label', 'Công cụ trò chơi');
  toolbar.innerHTML = [
    '<a href="../../">Danh mục</a>',
    '<button type="button" aria-pressed="false">Bật giọng đọc</button>',
    '<button type="button">Cách chơi</button>',
    '<output aria-live="polite"></output>'
  ].join('');
  const [voice, guide] = toolbar.querySelectorAll('button');
  const status = toolbar.querySelector('output');
  if (!params.has('clean')) {
    document.body.classList.add('tl-has-tools');
    document.body.append(toolbar);
    tik.fitStage();
  }

  const light = document.createElement('div');
  light.className = 'tl-light';
  light.setAttribute('aria-hidden', 'true');
  const particles = document.createElement('div');
  particles.className = 'tl-light-particles';
  light.append(particles);
  const [, motif, primary, secondary] = window.TikLiveSceneProfiles?.[slug] ?? [];
  light.dataset.motif = motif || 'sparks';
  light.style.setProperty('--tl-main', primary || '#9cbcff');
  light.style.setProperty('--tl-secondary', secondary || '#72d6d2');
  stage.append(light);

  let enabled = params.get('giong') === '1';
  let lastNarration = -Infinity;
  let lastGift = -Infinity;
  let request;
  let objectUrl;
  let currentKind;

  function stop() {
    request?.abort();
    request = undefined;
    audio.pause();
    audio.removeAttribute('src');
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = undefined;
    currentKind = undefined;
  }
  function sync() {
    voice.setAttribute('aria-pressed', String(enabled));
    voice.textContent = enabled ? 'Tắt giọng đọc' : 'Bật giọng đọc';
  }
  function play(kind) {
    stop();
    currentKind = kind;
    audio.src = new URL(slug + '-' + kind + '.mp3', clips).href;
    status.textContent = '';
    audio.play().catch(error => {
      if (error.name === 'AbortError') return;
      status.textContent = error.name === 'NotAllowedError'
        ? 'Mở Cách chơi và bấm Nghe lời hướng dẫn để mở âm thanh.'
        : 'Tệp giọng đọc chưa tải được.';
    });
  }
  // Existing hosts can read game-specific lines through the optional local worker.
  async function say(text) {
    if (currentKind === 'guide' && !audio.paused) return;
    const line = String(text).replace(/[^\p{L}\p{M}\p{N}\s,.!?…:–—-]/gu, ' ').trim().slice(0, 450);
    if (!line) return;
    stop();
    const controller = new AbortController();
    request = controller;
    try {
      const response = await fetch('/api/giong-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: line }),
        signal: controller.signal
      });
      if (!response.ok || response.status === 204) throw new Error();
      const data = await response.blob();
      if (request !== controller) return;
      objectUrl = URL.createObjectURL(data);
      audio.src = objectUrl;
      await audio.play();
    } catch (error) {
      if (!controller.signal.aborted && audio.paused) play('gift');
    }
  }
  function toggle() {
    enabled = !enabled;
    sync();
    if (enabled) play('guide');
    else { stop(); status.textContent = ''; }
    return enabled;
  }
  window.GiongDocTroChoi = { toggle, say, stop };
  voice.addEventListener('click', toggle);
  const help = document.createElement('dialog');
  help.className = 'tl-help';
  help.innerHTML = '<form method="dialog"><h2></h2><p></p><button type="button">Nghe lời hướng dẫn</button><button>Đóng</button></form>';
  help.querySelector('h2').textContent = dialogue.title;
  help.querySelector('p').textContent = dialogue.guide;
  help.querySelector('[type="button"]').addEventListener('click', () => play('guide'));
  document.body.append(help);
  guide.addEventListener('click', () => help.showModal());
  sync();

  const colors = { like: '#ff82a7', gift: '#ffe19b', share: '#65f3fa', follow: '#b6f780' };
  let lastEffect = -Infinity;
  tik.on('*', event => {
    const now = performance.now();
    const isGift = event.type === 'gift';
    const canRead = enabled && dialogue[event.type] && !request;
    if (canRead && (audio.paused || (isGift && currentKind !== 'guide'))) {
      const due = isGift ? now - lastGift >= 12000 : now - lastNarration >= 20000;
      if (due) {
        if (isGift) lastGift = now;
        lastNarration = now;
        play(event.type);
      }
    }
    const color = event.type === 'gift' ? (primary || colors.gift) : colors[event.type];
    if (!color || reduced.matches || params.get('hieu-ung') === '0' || now - lastEffect < 220) return;
    lastEffect = now;
    const burst = document.createElement('div');
    burst.className = 'tl-light-burst';
    burst.style.setProperty('--tl-event-color', color);
    const count = event.type === 'gift' ? ({ small: 10, medium: 14, large: 18 }[event.tier] || 12) : 6;
    for (let index = 0; index < count; index++) {
      const point = document.createElement('i');
      const angle = index * Math.PI * 2 / count;
      const radius = 80 + Math.random() * 150;
      point.style.setProperty('--tl-x', Math.cos(angle) * radius + 'px');
      point.style.setProperty('--tl-y', Math.sin(angle) * radius + 'px');
      point.style.setProperty('--tl-delay', index * 13 + 'ms');
      burst.append(point);
    }
    particles.append(burst);
    burst.addEventListener('animationend', () => burst.remove(), { once: true });
    setTimeout(() => burst.remove(), 1000);
  });
})();
