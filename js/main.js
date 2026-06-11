// わいわいこうえん：メニュー・ゲームループ・サウンド・スコア管理
'use strict';

(() => {
  const W = 360;
  const H = 600;
  const GAME_LIST = ['swing', 'slide', 'seesaw', 'sand', 'bar'];
  const Games = window.Games;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);

  // ===== サウンド（WebAudioでピコピコおと） =====
  const Sound = {
    ac: null,
    on: true,
    ensure() {
      if (!this.on) return;
      if (!this.ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ac = new AC();
      }
      if (this.ac && this.ac.state === 'suspended') this.ac.resume();
    },
    beep(freq, dur = 0.08, type = 'square', vol = 0.04, glide = 0) {
      if (!this.on || !this.ac) return;
      const t = this.ac.currentTime;
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.ac.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    },
    tap() { this.beep(520, 0.05); },
    dig() { this.beep(300, 0.07, 'triangle', 0.06, 180); },
    good() { this.beep(660, 0.07); setTimeout(() => this.beep(880, 0.09), 70); },
    jump() { this.beep(380, 0.15, 'square', 0.04, 760); },
    land() { this.beep(200, 0.1, 'triangle', 0.05, 120); },
    gust() { this.beep(900, 0.25, 'sawtooth', 0.02, 200); },
    bad() { this.beep(220, 0.2, 'sawtooth', 0.05, 90); },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => this.beep(f, 0.14, 'square', 0.05), i * 110);
      });
    },
  };

  // ===== ふわっとうかぶテキスト =====
  let pops = [];
  function pop(x, y, text, color) {
    pops.push({ x, y, text, color: color || '#e07b00', life: 1.0 });
  }
  function drawPops(dt) {
    pops = pops.filter((q) => (q.life -= dt) > 0);
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    for (const q of pops) {
      ctx.globalAlpha = Math.min(1, q.life * 2);
      ctx.fillStyle = '#fff';
      ctx.fillText(q.text, q.x + 1, q.y - (1 - q.life) * 30 + 1);
      ctx.fillStyle = q.color;
      ctx.fillText(q.text, q.x, q.y - (1 - q.life) * 30);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  // ===== ハイスコア =====
  function bestKey(id) { return 'park.best.' + id; }
  function getBest(id) {
    const v = localStorage.getItem(bestKey(id));
    return v === null ? null : Number(v);
  }
  function setBest(id, score) {
    localStorage.setItem(bestKey(id), String(score));
  }

  // ===== がめんせつぞく =====
  let currentId = null;
  let current = null;
  let running = false;
  let lastT = 0;

  const api = {
    W, H,
    sound: Sound,
    pop,
    setScore(text) { $('score').textContent = text; },
    gameOver(score, opts) {
      running = false;
      const o = opts || {};
      const best = getBest(currentId);
      const isNew = best === null || score > best;
      if (isNew) setBest(currentId, score);
      $('ov-emoji').textContent = isNew ? '🏆' : current.emoji;
      $('ov-msg').textContent = (o.msg || 'おつかれさま！') + (isNew ? '　✨しんきろく！✨' : '');
      $('ov-score').textContent = score + ' ' + (o.unit || '');
      $('ov-best').textContent = isNew ? '' : 'ベスト：' + best + ' ' + (o.unit || '');
      $('overlay').classList.remove('hidden');
      if (isNew) Sound.fanfare();
    },
  };

  function fitCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.033, (t - lastT) / 1000) || 0;
    lastT = t;
    if (!current || !running) return;
    current.update(dt);
    if (!current) return; // gameOver中にもどった場合
    current.draw(ctx);
    drawPops(dt);
  }

  function startGame(id) {
    currentId = id;
    current = Games[id];
    pops = [];
    $('gtitle').textContent = current.title;
    $('menu').classList.add('hidden');
    $('play').classList.remove('hidden');
    $('overlay').classList.add('hidden');
    fitCanvas();
    current.init(api);
    running = true;
  }

  function toMenu() {
    running = false;
    current = null;
    currentId = null;
    $('play').classList.add('hidden');
    $('overlay').classList.add('hidden');
    $('menu').classList.remove('hidden');
    buildMenu();
  }

  // ===== にゅうりょく =====
  function logicalPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * W,
      y: ((e.clientY - r.top) / r.height) * H,
    };
  }
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Sound.ensure();
    if (!current || !running) return;
    const p = logicalPos(e);
    if (current.pointerdown) current.pointerdown(p.x, p.y);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!current || !running) return;
    const p = logicalPos(e);
    if (current.pointerup) current.pointerup(p.x, p.y);
  });
  canvas.addEventListener('pointercancel', () => {
    if (current && running && current.pointerup) current.pointerup(0, 0);
  });

  // ===== メニューづくり =====
  function buildMenu() {
    const wrap = $('cards');
    wrap.innerHTML = '';
    for (const id of GAME_LIST) {
      const g = Games[id];
      const best = getBest(id);
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML =
        '<div class="card-emoji">' + g.emoji + '</div>' +
        '<div class="card-body">' +
        '<div class="card-name">' + g.title + '</div>' +
        '<div class="card-desc">' + g.desc + '</div>' +
        '</div>' +
        '<div class="card-best">' + (best === null ? '－' : '🏅 ' + best + ' ' + g.unit) + '</div>';
      card.addEventListener('click', () => {
        Sound.ensure();
        Sound.tap();
        startGame(id);
      });
      wrap.appendChild(card);
    }
  }

  // ===== ボタン =====
  $('back').addEventListener('click', toMenu);
  $('to-menu').addEventListener('click', toMenu);
  $('retry').addEventListener('click', () => {
    Sound.tap();
    startGame(currentId);
  });
  $('snd').addEventListener('click', () => {
    Sound.on = !Sound.on;
    $('snd').textContent = Sound.on ? '🔊' : '🔇';
    if (Sound.on) { Sound.ensure(); Sound.tap(); }
  });

  window.addEventListener('resize', () => { if (current) fitCanvas(); });

  buildMenu();
  requestAnimationFrame(frame);
})();
