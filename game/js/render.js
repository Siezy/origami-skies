// Origami Skies — renderer: pseudo-3D chase view over a folded-paper world.
//
// All drawing is flat-colour "paper" polygon art: things are drawn as filled
// shapes with a fold-line, painter-sorted by distance. Perspective is a simple
// pinhole projection tuned for the chase camera.

import { VIEW_W, VIEW_H, PAL, FOV_SCALE, CHASE_BACK, CHASE_UP, WORLD_LENGTH } from './config.js';

const HORIZON = VIEW_H * 0.42;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.camX = 0; this.camY = 0; this.camZ = 0;
    this.camHeading = 0;
    this.shakeT = 0;
  }

  // Project a world point to screen. Returns null if behind the camera.
  project(x, y, z) {
    const dx = x - this.camX, dy = y - this.camY, dz = z - this.camZ;
    // Rotate around Y (heading) into camera space.
    const cos = Math.cos(-this.camHeading), sin = Math.sin(-this.camHeading);
    const cx = dx * cos - dz * sin;
    const cz = dx * sin + dz * cos;
    if (cz < 4) return null;
    const f = FOV_SCALE / cz;
    return { sx: VIEW_W / 2 + cx * f, sy: HORIZON + (this.camY - dy) * f, scale: f, depth: cz };
  }

  beginFrame(plane, t) {
    const ctx = this.ctx;
    // Camera trails the plane, eased.
    const back = CHASE_BACK * Math.cos(plane.heading);
    const side = CHASE_BACK * Math.sin(plane.heading);
    this.camX += ((plane.x - side) - this.camX) * 0.12;
    this.camY += ((plane.y + CHASE_UP) - this.camY) * 0.12;
    this.camZ += ((plane.z - back) - this.camZ) * 0.14;
    this.camHeading += ((plane.heading) - this.camHeading + Math.PI * 3) % (Math.PI * 2) - Math.PI === 0
      ? 0 : angularEase(this.camHeading, plane.heading, 0.14);
    if (plane.crashed && this.shakeT < 0.5) this.shakeT = 0.5;
    this.shakeT = Math.max(0, this.shakeT - 0.016);
    const shake = this.shakeT > 0 ? this.shakeT * 8 : 0;
    ctx.save();
    if (shake > 0) ctx.translate((Math.sin(t * 60) * shake), (Math.cos(t * 47) * shake));
  }

  endFrame() {
    this.ctx.restore();
  }

  drawSky(plane, t) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, PAL.skyTop);
    g.addColorStop(0.35, PAL.skyMid);
    g.addColorStop(0.62, PAL.skyLow);
    g.addColorStop(1, PAL.skyHorizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Big low sun with paper rings.
    const sunX = VIEW_W * 0.5 - Math.sin(plane.heading) * 420;
    const sunY = HORIZON - 70;
    ctx.fillStyle = PAL.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 95, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.25;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath(); ctx.arc(sunX, sunY, 95 + i * 34, 0, Math.PI * 2);
      ctx.strokeStyle = PAL.sun; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Stylised flat clouds (paper strips) high in the sky, slow parallax.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = PAL.paperLight;
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 300 + t * 6 + plane.z * 0.05) % (VIEW_W + 400)) - 200;
      const cy = 50 + (i % 3) * 55;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 130, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawGround(plane) {
    const ctx = this.ctx;
    // Ground: warm paper field with darker far band (fog feel).
    ctx.fillStyle = PAL.paperShade;
    ctx.fillRect(0, HORIZON, VIEW_W, VIEW_H - HORIZON);
    ctx.fillStyle = PAL.paperDark;
    ctx.fillRect(0, HORIZON, VIEW_W, 26);
    ctx.fillStyle = PAL.foldLine;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(0, HORIZON + 26, VIEW_W, 8);
    ctx.globalAlpha = 1;
  }

  drawHills(world) {
    const ctx = this.ctx;
    const sorted = world.hills
      .map((h) => ({ h, p: this.project(h.x, h.h * 0.5, h.z) }))
      .filter((o) => o.p && o.p.depth > 60 && o.p.depth < 4200)
      .sort((a, b) => b.p.depth - a.p.depth);
    for (const { h, p } of sorted) {
      const w = h.r * p.scale;
      const top = p.sy - h.h * p.scale * 0.9;
      ctx.fillStyle = tone(PAL.paperDark, h.tone);
      ctx.beginPath();
      ctx.moveTo(p.sx - w, p.sy);
      ctx.lineTo(p.sx - w * 0.35, top);
      ctx.lineTo(p.sx + w * 0.2, top + h.h * p.scale * 0.25);
      ctx.lineTo(p.sx + w, p.sy);
      ctx.closePath(); ctx.fill();
      // Fold line.
      ctx.strokeStyle = PAL.foldLine; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(p.sx - w * 0.35, top); ctx.lineTo(p.sx - w * 0.1, p.sy); ctx.stroke();
    }
  }

  drawBuildings(world, plane) {
    const ctx = this.ctx;
    const sorted = world.buildings
      .map((b) => ({ b, p: this.project(b.x, b.h / 2, b.z) }))
      .filter((o) => o.p && o.p.depth > 20 && o.p.depth < 3000)
      .sort((a, b) => b.p.depth - a.p.depth);
    for (const { b, p } of sorted) {
      const w = b.w * p.scale;
      const top = p.sy - b.h * p.scale;
      const fade = fog(p.depth, 3000);
      ctx.globalAlpha = fade;
      // Wall (lit face) + shade face.
      ctx.fillStyle = tone(PAL.paperLight, b.tone);
      ctx.fillRect(p.sx - w / 2, top, w, p.sy - top);
      ctx.fillStyle = PAL.paperShade;
      ctx.fillRect(p.sx + w * 0.1, top, w * 0.4, p.sy - top);
      // Origami roof: triangle fold.
      if (b.roof && b.h > 40) {
        ctx.fillStyle = PAL.accent;
        ctx.beginPath();
        ctx.moveTo(p.sx - w * 0.62, top);
        ctx.lineTo(p.sx, top - w * 0.5);
        ctx.lineTo(p.sx + w * 0.62, top);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = PAL.foldLine;
        ctx.beginPath(); ctx.moveTo(p.sx, top - w * 0.5); ctx.lineTo(p.sx, top); ctx.stroke();
      }
      // Lit windows.
      ctx.fillStyle = PAL.sun;
      const cols = Math.max(1, Math.floor(w / 9));
      const rows = Math.max(1, Math.floor((p.sy - top) / 11));
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        if ((c * 7 + r * 13 + Math.floor(b.z)) % 5 === 0) {
          ctx.fillRect(p.sx - w / 2 + 3 + c * 9, top + 4 + r * 11, 3.5, 4.5);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  drawClouds(world) {
    const ctx = this.ctx;
    const sorted = world.clouds
      .map((c) => ({ c, p: this.project(c.x, c.y, c.z) }))
      .filter((o) => o.p && o.p.depth > 20)
      .sort((a, b) => b.p.depth - a.p.depth);
    for (const { c, p } of sorted) {
      const s = c.s * p.scale;
      ctx.globalAlpha = fog(p.depth, 2600) * 0.9;
      ctx.fillStyle = tone(PAL.paperLight, c.tone);
      ctx.beginPath(); ctx.ellipse(p.sx, p.sy, s, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.paperShade;
      ctx.beginPath(); ctx.ellipse(p.sx + s * 0.2, p.sy + s * 0.08, s * 0.7, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawRunway(plane) {
    const ctx = this.ctx;
    // Runway strip: light paper band from z 0..RUNWAY_END with centre dashes.
    const nearZ = Math.max(0, plane.z - 60);
    const segs = 14;
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < segs; i++) {
      const z0 = nearZ + (i / segs) * 300;
      const z1 = z0 + 300 / segs;
      const p0l = this.project(-9, 0.1, z0), p0r = this.project(9, 0.1, z0);
      const p1l = this.project(-9, 0.1, z1), p1r = this.project(9, 0.1, z1);
      if (!p0l || !p0r || !p1l || !p1r) continue;
      ctx.fillStyle = PAL.paperLight;
      ctx.beginPath();
      ctx.moveTo(p0l.sx, p0l.sy); ctx.lineTo(p0r.sx, p0r.sy);
      ctx.lineTo(p1r.sx, p1r.sy); ctx.lineTo(p1l.sx, p1l.sy);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1;
      ctx.globalAlpha = 0.5;
      ctx.stroke();
      ctx.globalAlpha = 0.95;
    }
    // Centre dashes.
    for (let z = nearZ + 10; z < nearZ + 320; z += 24) {
      const a = this.project(-1, 0.15, z), b = this.project(-1, 0.15, z + 12);
      if (a && b) {
        ctx.strokeStyle = PAL.accent; ctx.lineWidth = Math.max(1, 8 * a.scale);
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawRings(world) {
    const ctx = this.ctx;
    for (const ring of world.rings) {
      const p = this.project(ring.x, ring.y, ring.z);
      if (!p || p.depth < 6) continue;
      const r = ring.r * p.scale;
      if (r < 2 || p.depth > 3200) continue;
      const col = ring.passed ? PAL.paperShade : PAL.accent;
      ctx.globalAlpha = fog(p.depth, 3200);
      ctx.lineWidth = Math.max(2, r * 0.12);
      ctx.strokeStyle = col;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.stroke();
      // Inner glow for the next unpassed ring.
      const next = world.rings.find((q) => !q.passed);
      if (next === ring) {
        ctx.globalAlpha = 0.35 + 0.25 * Math.sin(Date.now() / 300);
        ctx.fillStyle = PAL.sun;
        ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 0.85, 0, Math.PI * 2); ctx.fill();
        // Number flag.
        ctx.globalAlpha = 1;
        ctx.fillStyle = PAL.ink;
        ctx.font = `bold ${Math.max(10, r * 0.4)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(String(ring.num), p.sx, p.sy + r * 0.15);
      }
      ctx.globalAlpha = 1;
    }
  }

  drawPlane(plane) {
    const ctx = this.ctx;
    // Draw the paper plane at its projected position, scaled by distance,
    // rotated by pitch+roll approximations. Chase view: plane in frame centre-low.
    const p = this.project(plane.x, plane.y, plane.z);
    if (!p) return;
    const s = Math.max(0.35, Math.min(1.6, p.scale * 26));
    ctx.save();
    ctx.translate(p.sx, p.sy);
    ctx.rotate(-plane.roll * 0.55);
    const pitchK = 1 + Math.sin(plane.pitch) * 0.35;
    ctx.scale(s, s * pitchK);
    // Folded paper dart: main wings, body keel, fold shadow.
    ctx.fillStyle = PAL.paperLight;
    ctx.beginPath();
    ctx.moveTo(0, -6);        // nose
    ctx.lineTo(-22, 8);       // left wingtip
    ctx.lineTo(-4, 6);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(22, 8);        // right wingtip
    ctx.lineTo(4, 6);
    ctx.closePath(); ctx.fill();
    // Keel (below fold).
    ctx.fillStyle = PAL.paperShade;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 12);
    ctx.lineTo(4, 6);
    ctx.closePath(); ctx.fill();
    // Fold line.
    ctx.strokeStyle = PAL.foldLine; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 12); ctx.stroke();
    // Warm rim from the sunset side.
    ctx.strokeStyle = PAL.sun; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-22, 8); ctx.lineTo(0, -6); ctx.stroke();
    ctx.restore();
  }
}

function fog(depth, max) {
  return Math.max(0.05, 1 - depth / max);
}

function tone(hex, t) {
  // Slight warm variation of a paper tone: t in [0,1).
  const c = parseInt(hex.slice(1), 16);
  const k = 1 - (t - 0.5) * 0.12;
  const r = Math.min(255, Math.round(((c >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((c >> 8) & 255) * k));
  const b = Math.min(255, Math.round((c & 255) * k));
  return `rgb(${r},${g},${b})`;
}

function angularEase(from, to, k) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d * k;
}
