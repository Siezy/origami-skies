// Origami Skies — screens: title, mission briefing overlay, crash/game-over, victory.
// All ink-on-paper cards over the live world render.

import { VIEW_W, VIEW_H, PAL } from './config.js';

export function drawTitle(ctx, highScore) {
  dim(ctx, 0.45);
  ctx.textAlign = 'center';
  // Title card.
  ctx.fillStyle = PAL.hudPaper;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2;
  roundCard(ctx, VIEW_W / 2 - 250, 140, 500, 300);
  ctx.fill(); ctx.stroke();

  // Small origami dart above the title.
  ctx.save();
  ctx.translate(VIEW_W / 2, 210);
  ctx.fillStyle = PAL.accent;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(-34, 16); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.paperDark;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(34, 16); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
  ctx.restore();

  ctx.fillStyle = PAL.ink;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('ORIGAMI SKIES', VIEW_W / 2, 278);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = PAL.foldLine;
  ctx.fillText('fold a paper dart · ride the sunset · thread every ring', VIEW_W / 2, 308);

  ctx.fillStyle = PAL.ink;
  ctx.font = '14px sans-serif';
  const lines = [
    '↑/↓ or W/S  pitch      ←/→ or A/D  bank & turn',
    'Shift/Ctrl  throttle   Space  boost   R  restart',
    'Click to capture the mouse; move it to steer gently.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 348 + i * 24));

  ctx.fillStyle = PAL.accent;
  ctx.font = 'bold 18px sans-serif';
  const blink = Math.floor(Date.now() / 500) % 2 === 0;
  if (blink) ctx.fillText('PRESS ANY KEY TO TAKE OFF', VIEW_W / 2, 422);

  if (highScore > 0) {
    ctx.fillStyle = PAL.foldLine;
    ctx.font = '13px sans-serif';
    ctx.fillText(`best sortie score: ${highScore}`, VIEW_W / 2, 452);
  }
  ctx.textAlign = 'left';
}

export function drawCrash(ctx, score, highScore, isHigh) {
  dim(ctx, 0.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.hudPaper;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2;
  roundCard(ctx, VIEW_W / 2 - 220, 200, 440, 220);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = PAL.accent;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('CRUMPLED!', VIEW_W / 2, 268);
  ctx.fillStyle = PAL.ink;
  ctx.font = '15px sans-serif';
  ctx.fillText(`The paper didn't survive that one.`, VIEW_W / 2, 300);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`SCORE ${score}${isHigh ? '  ★ NEW BEST' : ''}   BEST ${highScore}`, VIEW_W / 2, 340);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = PAL.foldLine;
  ctx.fillText('press R to fold a fresh dart', VIEW_W / 2, 380);
  ctx.textAlign = 'left';
}

export function drawVictory(ctx, score, highScore, ringsAll, crashed) {
  dim(ctx, 0.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.hudPaper;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2;
  roundCard(ctx, VIEW_W / 2 - 240, 190, 480, 240);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = crashed ? PAL.foldLine : PAL.accent;
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText(crashed ? 'SORTIE OVER' : 'EVERY RING THREADED!', VIEW_W / 2, 254);
  ctx.fillStyle = PAL.ink;
  ctx.font = '15px sans-serif';
  ctx.fillText(crashed
    ? `You reached the far paper hills with ${ringsAll} rings threaded.`
    : 'A clean flight across the paper city at sunset.', VIEW_W / 2, 286);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`SCORE ${score}${score >= highScore && score > 0 ? '  ★ NEW BEST' : ''}   BEST ${highScore}`, VIEW_W / 2, 326);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = PAL.foldLine;
  ctx.fillText('press R for another sortie', VIEW_W / 2, 366);
  ctx.textAlign = 'left';
}

function dim(ctx, a) {
  ctx.fillStyle = `rgba(29,19,48,${a})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function roundCard(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x + 14, y);
  ctx.lineTo(x + w - 14, y); ctx.quadraticCurveTo(x + w, y, x + w, y + 14);
  ctx.lineTo(x + w, y + h - 14); ctx.quadraticCurveTo(x + w, y + h, x + w - 14, y + h);
  ctx.lineTo(x + 14, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - 14);
  ctx.lineTo(x, y + 14); ctx.quadraticCurveTo(x, y, x + 14, y);
  ctx.closePath();
}
