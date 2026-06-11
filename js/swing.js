// ブランコジャンプ：タイミングよくこいで、おもいっきりとべ！
'use strict';
window.Games = window.Games || {};

window.Games.swing = (() => {
  const PIVOT = { x: 150, y: 110 };
  const ROPE = 170;
  const GROUND = 480;
  const GRAV = 1100;
  const PX_PER_M = 35;

  let api, state, phase, amp, freq;
  let flyer, cam, dist, landTimer, spin;

  function init(a) {
    api = a;
    state = 'swing';
    phase = 0;
    amp = 0.25;
    freq = (Math.PI * 2) / 2.2;
    flyer = null;
    cam = 0;
    dist = 0;
    landTimer = 0;
    spin = 0;
    api.setScore('0.0 m');
  }

  function theta() {
    return amp * Math.sin(phase);
  }

  function seatPos() {
    const t = theta();
    return {
      x: PIVOT.x + ROPE * Math.sin(t),
      y: PIVOT.y + ROPE * Math.cos(t),
    };
  }

  function pump() {
    const s = Math.abs(Math.sin(phase));
    const p = seatPos();
    if (s > 0.8) {
      amp = Math.min(amp + 0.14, 1.25);
      api.pop(p.x - cam, p.y - 30, 'ナイス！', '#e07b00');
      api.sound.good();
    } else {
      amp *= 0.96;
      api.pop(p.x - cam, p.y - 30, 'タイミング！', '#888');
      api.sound.tap();
    }
  }

  function jump() {
    const t = theta();
    const dtheta = amp * freq * Math.cos(phase); // 角速度
    const p = seatPos();
    flyer = {
      x: p.x,
      y: p.y,
      vx: ROPE * dtheta * Math.cos(t) + 40,
      vy: -ROPE * dtheta * Math.sin(t) - 160,
    };
    if (flyer.vx < 60) flyer.vx = 60; // 後ろ向きでも前へぽてっと
    state = 'fly';
    api.sound.jump();
  }

  function update(dt) {
    if (state === 'swing') {
      phase += freq * dt;
    } else if (state === 'fly') {
      flyer.vy += GRAV * dt;
      flyer.x += flyer.vx * dt;
      flyer.y += flyer.vy * dt;
      spin += dt * 6;
      cam = Math.max(0, flyer.x - 140);
      dist = Math.max(0, (flyer.x - PIVOT.x) / PX_PER_M);
      api.setScore(dist.toFixed(1) + ' m');
      if (flyer.y >= GROUND - 18) {
        flyer.y = GROUND - 18;
        state = 'land';
        landTimer = 1.1;
        api.sound.land();
        api.pop(flyer.x - cam, flyer.y - 50, dist.toFixed(1) + ' m とんだ！', '#e07b00');
      }
    } else if (state === 'land') {
      landTimer -= dt;
      if (landTimer <= 0) {
        api.gameOver(Math.round(dist * 10) / 10, {
          unit: 'm',
          msg: dist >= 18 ? 'スーパージャンプ！！' : dist >= 12 ? 'おみごと！' : 'ナイスジャンプ！',
        });
      }
    }
  }

  function pointerdown(x, y) {
    if (state !== 'swing') return;
    if (y > 470) {
      if (x < 180) pump();
      else jump();
    } else {
      pump();
    }
  }

  function drawBg(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, '#8fd3f4');
    g.addColorStop(1, '#d8f0d8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 360, 600);
    // 太陽
    ctx.font = '34px serif';
    ctx.fillText('☀️', 296 - cam * 0.1, 56);
    // 雲（ゆっくりパララックス）
    ctx.font = '30px serif';
    ctx.fillText('☁️', ((80 - cam * 0.25) % 480 + 480) % 480 - 60, 90);
    ctx.fillText('☁️', ((260 - cam * 0.25) % 480 + 480) % 480 - 60, 140);
    // 地面
    ctx.fillStyle = '#8bc34a';
    ctx.fillRect(0, GROUND, 360, 600 - GROUND);
    ctx.fillStyle = '#7cb342';
    ctx.fillRect(0, GROUND, 360, 6);
    // 距離マーカー（5mごと）
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    for (let m = 5; m <= 60; m += 5) {
      const sx = PIVOT.x + m * PX_PER_M - cam;
      if (sx < -20 || sx > 380) continue;
      ctx.fillStyle = '#5d8a3a';
      ctx.fillRect(sx - 2, GROUND - 14, 4, 14);
      ctx.fillStyle = '#33691e';
      ctx.fillText(m + 'm', sx, GROUND + 22);
    }
    // 花
    ctx.font = '16px serif';
    for (let i = 0; i < 8; i++) {
      const fx = ((i * 137 - cam) % 480 + 480) % 480 - 60;
      ctx.fillText(i % 2 ? '🌼' : '🌷', fx, GROUND + 46 + (i % 3) * 14);
    }
    ctx.textAlign = 'left';
  }

  function drawFrame(ctx) {
    const px = PIVOT.x - cam;
    ctx.strokeStyle = '#1565c0';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - 70, GROUND);
    ctx.lineTo(px, PIVOT.y);
    ctx.lineTo(px + 70, GROUND);
    ctx.stroke();
    ctx.fillStyle = '#0d47a1';
    ctx.beginPath();
    ctx.arc(px, PIVOT.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawChar(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.font = '30px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🧒', 0, -6);
    ctx.restore();
  }

  function draw(ctx) {
    drawBg(ctx);
    drawFrame(ctx);

    if (state === 'swing') {
      const t = theta();
      const p = seatPos();
      // ロープ
      ctx.strokeStyle = '#5d4037';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(PIVOT.x - cam, PIVOT.y);
      ctx.lineTo(p.x - cam, p.y);
      ctx.stroke();
      // 座板
      ctx.save();
      ctx.translate(p.x - cam, p.y);
      ctx.rotate(t);
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(-18, 0, 36, 7);
      ctx.restore();
      drawChar(ctx, p.x - cam, p.y - 8, t);
      drawButtons(ctx);
      // パワーゲージ
      const pw = (amp - 0.25) / 1.0;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(40, 30, 280, 14);
      ctx.fillStyle = pw > 0.75 ? '#e53935' : '#ff9d2e';
      ctx.fillRect(42, 32, 276 * Math.max(0.02, Math.min(1, pw)), 10);
      ctx.fillStyle = '#1d5c2e';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('パワー（はしっこで「こぐ！」）', 180, 60);
      ctx.textAlign = 'left';
    } else {
      drawChar(ctx, flyer.x - cam, flyer.y, state === 'fly' ? spin : 0);
      if (state === 'land') {
        ctx.font = '22px serif';
        ctx.fillText('💨', flyer.x - cam - 28, flyer.y + 8);
      }
    }
  }

  function drawButtons(ctx) {
    ctx.fillStyle = 'rgba(33,150,243,0.92)';
    roundRect(ctx, 16, 506, 152, 74, 16);
    ctx.fillStyle = 'rgba(255,87,34,0.92)';
    roundRect(ctx, 192, 506, 152, 74, 16);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('こぐ！', 92, 543);
    ctx.fillText('とぶ！', 268, 543);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  return {
    title: 'ブランコジャンプ',
    emoji: '🧒',
    desc: 'はしっこで「こぐ！」 さいこうそくで「とぶ！」',
    unit: 'm',
    init, update, draw, pointerdown,
  };
})();
