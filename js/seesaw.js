// シーソーバランス：かたむけて スイカを おとすな！
'use strict';
window.Games = window.Games || {};

window.Games.seesaw = (() => {
  const CX = 180;
  const CY = 390;
  const R = 130; // いたの はんけい

  let api, angle, hold, ballS, ballV, time, alive;
  let nextEvent, gust, bird, fallY, fallTimer;

  function init(a) {
    api = a;
    angle = 0;
    hold = 0;
    ballS = 0;
    ballV = 0;
    time = 0;
    alive = true;
    nextEvent = 2.0;
    gust = null;
    bird = null;
    fallY = 0;
    fallTimer = 0;
    api.setScore('0.0 びょう');
  }

  function update(dt) {
    if (!alive) {
      fallTimer -= dt;
      fallY += 320 * dt;
      if (fallTimer <= 0) {
        api.gameOver(Math.round(time * 10) / 10, { unit: 'びょう', msg: 'スイカが ころげおちた！' });
      }
      return;
    }

    time += dt;

    // いたのかたむき（おしているがわが さがる）
    const target = hold * 0.3;
    angle += (target - angle) * Math.min(1, 9 * dt);

    // スイカのころがり
    let acc = 620 * Math.sin(angle);
    if (bird) acc += bird.side * (90 + time * 4);
    ballV += acc * dt;
    ballV *= 1 - 0.2 * dt;
    ballS += ballV * dt;

    // イベント（とつぷう / とり）
    nextEvent -= dt;
    if (nextEvent <= 0) {
      if (Math.random() < 0.55) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const power = 130 + Math.min(260, time * 14) + Math.random() * 80;
        ballV += side * power;
        gust = { side, timer: 0.8 };
        api.sound.gust();
        api.pop(CX + side * 110, CY - 90, '💨 とっぷう！', '#1565c0');
      } else {
        bird = { side: Math.random() < 0.5 ? -1 : 1, timer: 2.6 };
        api.sound.tap();
        api.pop(CX + bird.side * R, CY - 70, '🐦 とりが きた！', '#6d4c41');
      }
      nextEvent = Math.max(1.1, 2.6 - time * 0.06) + Math.random() * 1.2;
    }
    if (gust) {
      gust.timer -= dt;
      if (gust.timer <= 0) gust = null;
    }
    if (bird) {
      bird.timer -= dt;
      if (bird.timer <= 0) bird = null;
    }

    // おちたら ゲームオーバー
    if (Math.abs(ballS) > R + 12) {
      alive = false;
      fallTimer = 1.0;
      api.sound.bad();
    }

    api.setScore(time.toFixed(1) + ' びょう');
  }

  function pointerdown(x) {
    hold = x < 180 ? -1 : 1;
  }

  function pointerup() {
    hold = 0;
  }

  function ballPos() {
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    const s = Math.max(-R - 14, Math.min(R + 14, ballS));
    return {
      x: CX + dirX * s + Math.sin(angle) * 18,
      y: CY + dirY * s - Math.cos(angle) * 18 + (alive ? 0 : fallY),
    };
  }

  function draw(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, '#a5d8f0');
    g.addColorStop(1, '#d7eec8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 360, 600);
    ctx.font = '28px serif';
    ctx.fillText('🌳', 30, 120);
    ctx.fillText('🌳', 300, 100);

    // じめん
    ctx.fillStyle = '#9ccc65';
    ctx.fillRect(0, 470, 360, 130);

    // おしているがわのハイライト
    if (hold !== 0 && alive) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(hold < 0 ? 0 : 180, 0, 180, 600);
    }

    // しちゅう（さんかく）
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.moveTo(CX, CY);
    ctx.lineTo(CX - 34, 470);
    ctx.lineTo(CX + 34, 470);
    ctx.closePath();
    ctx.fill();

    // いた
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(angle);
    ctx.fillStyle = '#1976d2';
    ctx.beginPath();
    ctx.roundRect(-R - 18, -7, (R + 18) * 2, 14, 7);
    ctx.fill();
    // とって
    ctx.fillStyle = '#0d47a1';
    ctx.fillRect(-R - 6, -18, 6, 12);
    ctx.fillRect(R, -18, 6, 12);
    ctx.restore();

    // とり
    if (bird) {
      const bx = CX + Math.cos(angle) * bird.side * (R + 4);
      const by = CY + Math.sin(angle) * bird.side * (R + 4) - 26;
      ctx.font = '26px serif';
      ctx.textAlign = 'center';
      ctx.fillText('🐦', bx, by);
      ctx.textAlign = 'left';
    }

    // スイカ
    const bp = ballPos();
    ctx.font = '34px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍉', bp.x, bp.y);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    // とっぷうエフェクト
    if (gust) {
      ctx.font = '30px serif';
      const gx = gust.side < 0 ? 320 : 10;
      ctx.fillText('💨', gx, CY - 60);
    }

    // あんない
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ひだり／みぎを ながおしして バランス！', 180, 545);
    ctx.textAlign = 'left';
  }

  return {
    title: 'シーソーバランス',
    emoji: '⚖️',
    desc: 'ながおしで かたむけて スイカを まもれ！',
    unit: 'びょう',
    init, update, draw, pointerdown, pointerup,
  };
})();
