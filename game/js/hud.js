// Origami Skies — paper-styled HUD: altimeter, airspeed, heading tape, throttle,
// fuel, ring counter. Drawn as inked paper cards so they read as flown instruments.

import { VIEW_W, VIEW_H, PAL, MAX_SPEED, FUEL_MAX, WORLD_LENGTH } from './config.js';

export class Hud {
  constructor() {
    this.flashMsg = '';
    this.flashT = 0;
  }

  flash(msg, t = 1.6) {
    this.flashMsg = msg;
    this.flashT = t;
  }

  update(dt) {
    this.flashT = Math.max(0, this.flashT - dt);
  }

  draw(ctx, plane, world, score, highScore) {
    const ctx2 = ctx;
    ctx2.textAlign = 'left';
    const nextRing = world.rings.find((q) => !q.passed);

    // --- Left stack: airspeed + altitude cards ---
    this.card(ctx2, 18, 18, 160, 66);
    ctx2.fillStyle = PAL.accent;
    ctx2.fillRect(18, 18, 5, 66);
    ctx2.fillStyle = PAL.hudInk;
    ctx2.font = 'bold 11px sans-serif';
    ctx2.fillText('AIRSPEED', 32, 37);
    ctx2.font = 'bold 24px sans-serif';
    ctx2.fillText(`${Math.round(plane.speed * 3.6)} km/h`, 32, 65);

    this.card(ctx2, 18, 92, 160, 66);
    ctx2.fillStyle = PAL.accent;
    ctx2.fillRect(18, 92, 5, 66);
    ctx2.fillStyle = PAL.hudInk;
    ctx2.font = 'bold 11px sans-serif';
    ctx2.fillText('ALTITUDE', 32, 111);
    ctx2.font = 'bold 24px sans-serif';
    ctx2.fillText(`${Math.round(plane.y)} m`, 32, 139);
    // Vertical speed needle.
    ctx2.fillStyle = plane.vSpeed < -6 ? PAL.accent : PAL.foldLine;
    ctx2.fillRect(158, 135 - Math.max(-18, Math.min(18, plane.vSpeed)), 8, 3);

    // --- Right stack: throttle + fuel ---
    this.card(ctx2, VIEW_W - 188, 18, 170, 66);
    ctx2.fillStyle = PAL.accent;
    ctx2.fillRect(VIEW_W - 23, 18, 5, 66);
    ctx2.fillStyle = PAL.hudInk;
    ctx2.font = 'bold 11px sans-serif';
    ctx2.fillText('THROTTLE', VIEW_W - 176, 37);
    const tw = 136 * plane.throttle;
    ctx2.fillStyle = plane.throttle > 0.9 ? PAL.accent : PAL.foldLine;
    ctx2.fillRect(VIEW_W - 176, 44, tw, 12);
    ctx2.strokeStyle = PAL.hudInk; ctx2.lineWidth = 1.5;
    ctx2.strokeRect(VIEW_W - 176, 44, 136, 12);

    this.card(ctx2, VIEW_W - 188, 92, 170, 66);
    ctx2.fillStyle = PAL.hudInk;
    ctx2.font = 'bold 11px sans-serif';
    ctx2.fillText('FUEL', VIEW_W - 176, 111);
    const fw = 136 * (plane.fuel / FUEL_MAX);
    ctx2.fillStyle = plane.fuel < 20 ? PAL.accent : PAL.paperDark;
    ctx2.fillRect(VIEW_W - 176, 118, Math.max(0, fw), 12);
    ctx2.strokeStyle = PAL.hudInk;
    ctx2.lineWidth = 1.5;
    ctx2.strokeRect(VIEW_W - 176, 118, 136, 12);
    if (plane.fuel <= 0) {
      ctx2.fillStyle = PAL.accent;
      ctx2.font = 'bold 11px sans-serif';
      ctx2.fillText('GLIDING', VIEW_W - 176, 146);
    }

    // --- Next objective chip, top centre ---
    if (nextRing && plane.airborne) {
      const dist = Math.max(0, Math.round(nextRing.z - plane.z));
      ctx2.textAlign = 'center';
      ctx2.fillStyle = 'rgba(43,26,51,0.82)';
      ctx2.beginPath();
      ctx2.roundRect(VIEW_W / 2 - 110, 14, 220, 34, 8);
      ctx2.fill();
      ctx2.strokeStyle = PAL.accent; ctx2.lineWidth = 2;
      ctx2.beginPath();
      ctx2.roundRect(VIEW_W / 2 - 110, 14, 220, 34, 8);
      ctx2.stroke();
      ctx2.fillStyle = PAL.paperLight;
      ctx2.font = 'bold 16px sans-serif';
      ctx2.fillText(`NEXT RING ${nextRing.num} — ${dist} m`, VIEW_W / 2, 37);
      ctx2.textAlign = 'left';
    }

    // --- Bottom centre: heading tape ---
    this.headingTape(ctx2, plane);

    // --- Bottom left: rings & score ---
    this.card(ctx2, 18, VIEW_H - 86, 190, 68);
    ctx2.fillStyle = PAL.hudInk;
    ctx2.font = '11px sans-serif';
    ctx2.fillText('TARGET RINGS', 30, VIEW_H - 68);
    ctx2.font = 'bold 20px sans-serif';
    const left = world.ringsRemaining();
    ctx2.fillText(`${world.rings.length - left} / ${world.rings.length}`, 30, VIEW_H - 44);
    ctx2.font = '12px sans-serif';
    ctx2.fillStyle = PAL.foldLine;
    ctx2.fillText(`SCORE ${score}`, 30, VIEW_H - 26);
    ctx2.fillText(`BEST ${highScore}`, 110, VIEW_H - 26);

    // --- Flight-path marker (velocity vector) ---
    const fpX = VIEW_W / 2 + Math.sin(plane.heading) * -VIEW_H * 0.4;
    ctx2.strokeStyle = PAL.paperLight;
    ctx2.lineWidth = 1.5;
    ctx2.beginPath();
    ctx2.arc(VIEW_W / 2, VIEW_H * 0.55, 8, 0, Math.PI * 2);
    ctx2.moveTo(VIEW_W / 2 - 14, VIEW_H * 0.55); ctx2.lineTo(VIEW_W / 2 - 8, VIEW_H * 0.55);
    ctx2.moveTo(VIEW_W / 2 + 8, VIEW_H * 0.55); ctx2.lineTo(VIEW_W / 2 + 14, VIEW_H * 0.55);
    ctx2.stroke();

    // --- Stall / messages ---
    if (plane.speed < 24 && plane.airborne) {
      ctx2.fillStyle = PAL.accent;
      ctx2.font = 'bold 18px sans-serif';
      ctx2.textAlign = 'center';
      ctx2.fillText('STALL — LOWER NOSE, MORE POWER', VIEW_W / 2, 130);
      ctx2.textAlign = 'left';
    }
    if (this.flashT > 0) {
      ctx2.globalAlpha = Math.min(1, this.flashT);
      ctx2.fillStyle = PAL.hudPaper;
      ctx2.font = 'bold 26px sans-serif';
      ctx2.textAlign = 'center';
      ctx2.fillText(this.flashMsg, VIEW_W / 2, 84);
      ctx2.textAlign = 'left';
      ctx2.globalAlpha = 1;
    }
  }

  card(ctx, x, y, w, h) {
    ctx.fillStyle = PAL.hudPaper;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.5;
    // Slightly folded corner top-right for the paper feel.
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + w - 12, y); ctx.lineTo(x + w, y + 12);
    ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.paperShade;
    ctx.beginPath();
    ctx.moveTo(x + w - 12, y); ctx.lineTo(x + w, y + 12); ctx.lineTo(x + w - 12, y + 12);
    ctx.closePath(); ctx.fill();
  }

  headingTape(ctx, plane) {
    const deg = ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
    const cx = VIEW_W / 2, cy = VIEW_H - 46;
    ctx.fillStyle = PAL.hudPaper;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 170, cy + 20); ctx.lineTo(cx + 170, cy + 20);
    ctx.lineTo(cx + 170, cy); ctx.lineTo(cx + 30, cy);
    ctx.lineTo(cx, cy - 12); ctx.lineTo(cx - 30, cy);
    ctx.lineTo(cx - 170, cy); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.hudInk;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    // Degree labels every 30° on the tape (skip the centre, the readout sits there).
    for (let d = -60; d <= 60; d += 30) {
      const hdg = Math.round((deg + d + 360 * 4)) % 360;
      const px = cx + d * 2.5;
      if (d !== 0 && px > cx - 160 && px < cx + 160) ctx.fillText(String(hdg).padStart(3, '0'), px, cy + 12);
    }
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${Math.round(deg).toString().padStart(3, '0')}°`, cx, cy + 18);
    ctx.textAlign = 'left';
  }
}
