// すべりだいダッシュ：タップでジャンプ！いわをよけて⭐をあつめろ！
'use strict';
window.Games = window.Games || {};

window.Games.slide = (() => {
  const FOOTX = 90;
  const GRAV = 1500;

  let api, worldX, speed, charY, vy, onGround;
  let obstacles, stars, nextObs, nextStar;
  let bonus, alive, tumble, tumbleSpin;

  function surfaceY(wx) {
    return 360 + Math.sin(wx * 0.006) * 50 + Math.sin(wx * 0.0023) * 32;
  }

  function init(a) {
    api = a;
    worldX = 0;
    speed = 230;
    charY = surfaceY(FOOTX);
    vy = 0;
    onGround = true;
    obstacles = [];
    stars = [];
    nextObs = 700;
    nextStar = 1100;
    bonus = 0;
    alive = true;
    tumble = 0;
    tumbleSpin = 0;
    api.setScore('0 m');
  }

  function score() {
    return Math.floor(worldX / 35) + bonus;
  }

  function update(dt) {
    if (!alive) {
      tumble -= dt;
      tumbleSpin += dt * 10;
      if (tumble <= 0) {
        api.gameOver(score(), { unit: 'm', msg: 'いわに ぶつかった！' });
      }
      return;
    }

    worldX += speed * dt;
    speed = Math.min(540, 230 + worldX * 0.012);

    const gy = surfaceY(worldX + FOOTX);
    if (onGround) {
      charY = gy;
    } else {
      vy += GRAV * dt;
      charY += vy * dt;
      if (charY >= gy) {
        charY = gy;
        onGround = true;
        api.sound.land();
      }
    }

    // しょうがいぶつ・⭐のスポーン
    if (worldX > nextObs) {
      const wx = worldX + 420;
      obstacles.push({ wx, type: Math.random() < 0.75 ? '🪨' : '🐌' });
      nextObs += 270 + Math.random() * 320;
    }
    if (worldX > nextStar) {
      const wx = worldX + 460;
      stars.push({ wx, y: surfaceY(wx) - 115, got: false });
      nextStar += 600 + Math.random() * 700;
    }
    obstacles = obstacles.filter((o) => o.wx - worldX > -80);
    stars = stars.filter((s) => s.wx - worldX > -80);

    // あたりはんてい
    for (const o of obstacles) {
      const sx = o.wx - worldX;
      if (Math.abs(sx - FOOTX) < 24 && charY > surfaceY(o.wx) - 36) {
        alive = false;
        tumble = 0.9;
        api.sound.bad();
        api.pop(FOOTX, charY - 60, 'いたい！', '#e53935');
        return;
      }
    }
    for (const s of stars) {
      if (s.got) continue;
      const sx = s.wx - worldX;
      const dx = sx - FOOTX;
      const dy = s.y - (charY - 22);
      if (dx * dx + dy * dy < 34 * 34) {
        s.got = true;
        bonus += 5;
        api.sound.good();
        api.pop(sx, s.y - 16, '+5 m！', '#e07b00');
      }
    }

    api.setScore(score() + ' m');
  }

  function pointerdown() {
    if (!alive) return;
    if (onGround) {
      onGround = false;
      vy = -580;
      api.sound.jump();
    }
  }

  function draw(ctx) {
    // そら
    const g = ctx.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, '#90d6f5');
    g.addColorStop(1, '#e8f7e0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 360, 600);
    ctx.font = '30px serif';
    ctx.fillText('☁️', ((140 - worldX * 0.12) % 480 + 480) % 480 - 60, 80);
    ctx.fillText('🌲', ((300 - worldX * 0.35) % 480 + 480) % 480 - 60, surfaceY(worldX + 300) - 60);

    // すべりだいのめん
    ctx.beginPath();
    ctx.moveTo(-10, 610);
    for (let x = -10; x <= 370; x += 10) {
      ctx.lineTo(x, surfaceY(worldX + x));
    }
    ctx.lineTo(370, 610);
    ctx.closePath();
    ctx.fillStyle = '#ffd54f';
    ctx.fill();
    // めんのふち（レール）
    ctx.beginPath();
    for (let x = -10; x <= 370; x += 10) {
      const y = surfaceY(worldX + x);
      if (x === -10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#f57f17';
    ctx.lineWidth = 6;
    ctx.stroke();
    // スピードしま
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const sx = ((i * 96 - worldX) % 480 + 480) % 480 - 60;
      const sy = surfaceY(worldX + sx) + 30;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 22, sy + 10);
      ctx.stroke();
    }

    // しょうがいぶつ・⭐
    ctx.font = '28px serif';
    ctx.textAlign = 'center';
    for (const o of obstacles) {
      const sx = o.wx - worldX;
      ctx.fillText(o.type, sx, surfaceY(o.wx) - 2);
    }
    for (const s of stars) {
      if (!s.got) ctx.fillText('⭐', s.wx - worldX, s.y + 10);
    }

    // キャラ（しゃめんにあわせてかたむける）
    const slope = (surfaceY(worldX + FOOTX + 12) - surfaceY(worldX + FOOTX - 12)) / 24;
    ctx.save();
    ctx.translate(FOOTX, charY - 16);
    ctx.rotate(alive ? Math.atan(slope) * 0.8 : tumbleSpin);
    ctx.font = '32px serif';
    ctx.fillText('🧒', 0, 4);
    ctx.restore();
    if (!onGround && alive) {
      ctx.font = '18px serif';
      ctx.fillText('💨', FOOTX - 30, charY + 4);
    }
    ctx.textAlign = 'left';

    // あんない
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('タップで ジャンプ！', 16, 28);
  }

  return {
    title: 'すべりだいダッシュ',
    emoji: '🛝',
    desc: 'タップでジャンプ！ いわをよけて ⭐ゲット！',
    unit: 'm',
    init, update, draw, pointerdown,
  };
})();
