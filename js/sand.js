// すなば たからさがし：かずを ヒントに おたからを ほりあてろ！
'use strict';
window.Games = window.Games || {};

window.Games.sand = (() => {
  const GRID = 5;
  const CELL = 60;
  const OX = (360 - GRID * CELL) / 2;
  const OY = 160;
  const ITEMS = [
    { type: '💎', pt: 50, n: 1 },
    { type: '💍', pt: 30, n: 2 },
    { type: '🪙', pt: 10, n: 3 },
  ];
  const TOTAL = 6;
  const NUM_COLORS = ['#9e9e9e', '#1976d2', '#388e3c', '#e53935', '#6a1b9a'];

  let api, cells, scoops, points, found, ending, endTimer, endMsg;

  function init(a) {
    api = a;
    scoops = 10;
    points = 0;
    found = 0;
    ending = false;
    endTimer = 0;
    endMsg = '';
    cells = [];
    for (let i = 0; i < GRID * GRID; i++) {
      cells.push({ dug: false, item: null, pt: 0, n: 0 });
    }
    // おたからを かくす
    const spots = [];
    for (let i = 0; i < GRID * GRID; i++) spots.push(i);
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    let k = 0;
    for (const it of ITEMS) {
      for (let c = 0; c < it.n; c++) {
        cells[spots[k]].item = it.type;
        cells[spots[k]].pt = it.pt;
        k++;
      }
    }
    // となりの おたからのかず
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        let n = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const rr = r + dr, cc = c + dc;
            if (rr < 0 || rr >= GRID || cc < 0 || cc >= GRID) continue;
            if (cells[rr * GRID + cc].item) n++;
          }
        }
        cells[r * GRID + c].n = n;
      }
    }
    api.setScore('0 pt');
  }

  function finish(msg) {
    ending = true;
    endTimer = 1.2;
    endMsg = msg;
  }

  function update(dt) {
    if (ending) {
      endTimer -= dt;
      if (endTimer <= 0) {
        api.gameOver(points, { unit: 'pt', msg: endMsg });
      }
    }
  }

  function pointerdown(x, y) {
    if (ending) return;
    const c = Math.floor((x - OX) / CELL);
    const r = Math.floor((y - OY) / CELL);
    if (r < 0 || r >= GRID || c < 0 || c >= GRID) return;
    const cell = cells[r * GRID + c];
    if (cell.dug || scoops <= 0) return;

    cell.dug = true;
    scoops--;
    const cx = OX + c * CELL + CELL / 2;
    const cy = OY + r * CELL + CELL / 2;

    if (cell.item) {
      points += cell.pt;
      found++;
      api.sound.good();
      api.pop(cx, cy - 14, '+' + cell.pt + ' pt！', '#e07b00');
      if (found === TOTAL) {
        points += 50;
        api.sound.fanfare();
        api.pop(180, 120, 'ぜんぶ みつけた！ +50pt', '#e53935');
        finish('コンプリート！ ボーナス +50pt！');
        api.setScore(points + ' pt');
        return;
      }
    } else {
      api.sound.dig();
    }
    api.setScore(points + ' pt');

    if (scoops === 0) {
      finish(found > 0 ? 'おたから ' + found + 'こ ゲット！' : 'ざんねん！ つぎは みつかるよ');
    }
  }

  function draw(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, '#a5d8f0');
    g.addColorStop(1, '#ffe9b8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 360, 600);

    // ヘッダー：のこりスコップ
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.roundRect(20, 24, 320, 92, 14);
    ctx.fill();
    ctx.fillStyle = '#5d4037';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('のこりスコップ', 36, 50);
    ctx.font = '20px serif';
    let sx = 36;
    for (let i = 0; i < scoops; i++) {
      ctx.fillText('🥄', sx, 78);
      sx += 26;
    }
    if (scoops === 0) {
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('おしまい！', 36, 74);
    }
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#8d6e63';
    ctx.fillText('💎50pt ×1　💍30pt ×2　🪙10pt ×3', 36, 104);

    // すなばのわく
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.roundRect(OX - 12, OY - 12, GRID * CELL + 24, GRID * CELL + 24, 14);
    ctx.fill();

    // マス
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const cell = cells[r * GRID + c];
        const x = OX + c * CELL;
        const y = OY + r * CELL;
        if (!cell.dug) {
          // まだのすな（もりあがり）
          ctx.fillStyle = '#f0c878';
          ctx.beginPath();
          ctx.roundRect(x + 3, y + 3, CELL - 6, CELL - 6, 10);
          ctx.fill();
          ctx.fillStyle = '#e0b25e';
          ctx.beginPath();
          ctx.arc(x + CELL / 2, y + CELL / 2, 8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // ほったあと
          ctx.fillStyle = '#c9a25c';
          ctx.beginPath();
          ctx.roundRect(x + 3, y + 3, CELL - 6, CELL - 6, 10);
          ctx.fill();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          if (cell.item) {
            ctx.font = '30px serif';
            ctx.fillText(cell.item, x + CELL / 2, y + CELL / 2);
          } else if (cell.n > 0) {
            ctx.font = 'bold 24px sans-serif';
            ctx.fillStyle = NUM_COLORS[Math.min(cell.n, NUM_COLORS.length - 1)];
            ctx.fillText(String(cell.n), x + CELL / 2, y + CELL / 2);
          }
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
        }
      }
    }

    // あんない
    ctx.fillStyle = '#6d4c41';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('すうじ ＝ まわり8マスの おたからのかず', 180, OY + GRID * CELL + 44);
    ctx.textAlign = 'left';
  }

  return {
    title: 'すなば たからさがし',
    emoji: '🏖️',
    desc: 'すうじを ヒントに 10かいで おたからを ほれ！',
    unit: 'pt',
    init, update, draw, pointerdown,
  };
})();
