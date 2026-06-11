// てつぼう ぐるぐる：みどりのゾーンで タップして かいてんしつづけろ！
'use strict';
window.Games = window.Games || {};

window.Games.bar = (() => {
  const CX = 180;
  const CY = 290;
  const R = 95;
  const TWO_PI = Math.PI * 2;

  let api, p, w, zoneA, zoneW, grip, count;
  let wasIn, doneThisPass, alive, faller, flash;

  function init(a) {
    api = a;
    p = -Math.PI / 2;
    w = 3.6;
    zoneA = Math.PI / 2;
    zoneW = 0.62;
    grip = 3;
    count = 0;
    wasIn = false;
    doneThisPass = false;
    alive = true;
    faller = null;
    flash = 0;
    api.setScore('0 かいてん');
  }

  function angDist(a, b) {
    let d = (a - b) % TWO_PI;
    if (d > Math.PI) d -= TWO_PI;
    if (d < -Math.PI) d += TWO_PI;
    return Math.abs(d);
  }

  function inZone() {
    return angDist(p, zoneA) < zoneW;
  }

  function relocateZone() {
    // いまのいちから はんしゅう くらい さきへ
    zoneA = (p + Math.PI * (0.7 + Math.random() * 0.6)) % TWO_PI;
  }

  function miss(label) {
    grip--;
    flash = 0.35;
    api.sound.bad();
    api.pop(CX, CY - R - 28, label, '#e53935');
    if (grip <= 0) {
      alive = false;
      const vx = Math.cos(p + Math.PI / 2) * w * R;
      const vy = Math.sin(p + Math.PI / 2) * w * R;
      faller = {
        x: CX + Math.cos(p) * R,
        y: CY + Math.sin(p) * R,
        vx, vy: vy - 150,
        spin: 0, timer: 1.3,
      };
    }
  }

  function update(dt) {
    if (!alive) {
      faller.vy += 1300 * dt;
      faller.x += faller.vx * dt;
      faller.y += faller.vy * dt;
      faller.spin += dt * 9;
      faller.timer -= dt;
      if (faller.timer <= 0) {
        api.gameOver(count, {
          unit: 'かいてん',
          msg: count >= 20 ? 'たいそうせんしゅ きゅう！！' : count >= 10 ? 'だいしゃりん マスター！' : 'てから すべった〜！',
        });
      }
      return;
    }

    p = (p + w * dt) % TWO_PI;
    flash = Math.max(0, flash - dt);

    const now = inZone();
    if (now && !wasIn) doneThisPass = false;
    if (!now && wasIn && !doneThisPass) {
      miss('タップわすれ！');
    }
    wasIn = now;
  }

  function pointerdown() {
    if (!alive) return;
    if (inZone() && !doneThisPass) {
      doneThisPass = true;
      count++;
      w = Math.min(11.5, w + 0.38);
      zoneW = Math.max(0.3, zoneW * 0.94);
      api.sound.good();
      api.pop(CX, CY - R - 28, count % 10 === 0 ? count + 'かいてん！すごい！' : 'グルン！', '#e07b00');
      relocateZone();
      api.setScore(count + ' かいてん');
    } else {
      miss('ミス！');
    }
  }

  function draw(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, '#ffd8a8');
    g.addColorStop(1, '#ffb38a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 360, 600);
    // ゆうやけのこうえん
    ctx.font = '30px serif';
    ctx.fillText('🌇', 24, 70);
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(0, 470, 360, 130);

    // ミスのフラッシュ
    if (flash > 0) {
      ctx.fillStyle = `rgba(229,57,53,${flash * 0.5})`;
      ctx.fillRect(0, 0, 360, 600);
    }

    // てつぼうのはしら
    ctx.strokeStyle = '#455a64';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(CX - 90, 470);
    ctx.lineTo(CX - 90, CY);
    ctx.moveTo(CX + 90, 470);
    ctx.lineTo(CX + 90, CY);
    ctx.stroke();
    ctx.strokeStyle = '#263238';
    ctx.beginPath();
    ctx.moveTo(CX - 96, CY);
    ctx.lineTo(CX + 96, CY);
    ctx.stroke();

    // かいてんのみち
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, TWO_PI);
    ctx.stroke();
    ctx.setLineDash([]);

    // タップゾーン（みどり）
    if (alive) {
      ctx.strokeStyle = 'rgba(76,175,80,0.9)';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(CX, CY, R, zoneA - zoneW, zoneA + zoneW);
      ctx.stroke();
    }

    // キャラクター
    if (alive) {
      // ざんぞう
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(CX, CY, R, p - 0.7, p - 0.15);
      ctx.stroke();
      const x = CX + Math.cos(p) * R;
      const y = CY + Math.sin(p) * R;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p + Math.PI / 2);
      ctx.font = '32px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🤸', 0, 0);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(faller.x, faller.y);
      ctx.rotate(faller.spin);
      ctx.font = '32px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🤸', 0, 0);
      ctx.restore();
    }

    // かいてんすう（まんなか）
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(count), CX, CY + 14);

    // グリップ（ハート）
    ctx.font = '24px serif';
    let hs = '';
    for (let i = 0; i < 3; i++) hs += i < grip ? '❤️' : '🤍';
    ctx.fillText(hs, 180, 56);

    // あんない
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('みどりのゾーンに はいったら タップ！', 180, 545);
    ctx.textAlign = 'left';
  }

  return {
    title: 'てつぼう ぐるぐる',
    emoji: '🤸',
    desc: 'みどりのゾーンで タップ！ なんかいてん できる？',
    unit: 'かいてん',
    init, update, draw, pointerdown,
  };
})();
