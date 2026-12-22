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
    const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 40);
    g.addColorStop(0, PAL.skyTop);
    g.addColorStop(0.4, PAL.skyMid);
    g.addColorStop(0.72, PAL.skyHigh);
    g.addColorStop(0.9, PAL.skyLow);
    g.addColorStop(1, PAL.skyHorizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, HORIZON + 40);
    // Warm glow bleed just above the horizon line.
    const hb = ctx.createLinearGradient(0, HORIZON - 90, 0, HORIZON + 6);
    hb.addColorStop(0, 'rgba(255,157,92,0)');
    hb.addColorStop(1, 'rgba(255,157,92,0.55)');
    ctx.fillStyle = hb;
    ctx.fillRect(0, HORIZON - 90, VIEW_W, 96);
    // Stars fading into the dusk at the very top.
    for (let i = 0; i < 26; i++) {
      const sx = (i * 173.3) % VIEW_W;
      const sy = (i * 71.7) % 120;
      ctx.globalAlpha = 0.12 + (i % 5) * 0.05;
      ctx.fillStyle = PAL.paperLight;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    // Big low sun with layered glow + paper rings.
    const sunX = VIEW_W * 0.5 - Math.sin(plane.heading) * 420;
    const sunY = HORIZON - 70;
    const glow = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 340);
    glow.addColorStop(0, 'rgba(255,157,92,0.75)');
    glow.addColorStop(0.4, 'rgba(255,157,92,0.3)');
    glow.addColorStop(1, 'rgba(255,157,92,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 340, sunY - 340, 680, 680);
    ctx.fillStyle = PAL.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 95, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.sunCore;
    ctx.beginPath(); ctx.arc(sunX, sunY + 8, 70, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.25;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath(); ctx.arc(sunX, sunY, 95 + i * 34, 0, Math.PI * 2);
      ctx.strokeStyle = PAL.sun; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Stylised flat clouds (paper strips), warm-toned, slow parallax.
    const cloudTones = [PAL.paperLight, '#ffd9c0', '#f7c8c9', '#fde9c8'];
    for (let i = 0; i < 8; i++) {
      const cx = ((i * 300 + t * 6 + plane.z * 0.05) % (VIEW_W + 400)) - 200;
      const cy = 40 + (i % 4) * 62;
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = cloudTones[i % cloudTones.length];
      ctx.beginPath();
      ctx.ellipse(cx, cy, 130, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.ellipse(cx + 40, cy + 8, 70, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawGround(plane) {
    const ctx = this.ctx;
    // Ground: warm paper field with darker far band (fog feel).
    const g = ctx.createLinearGradient(0, HORIZON, 0, VIEW_H);
    g.addColorStop(0, '#c89565');
    g.addColorStop(0.3, PAL.paperShade);
    g.addColorStop(1, '#ecc494');
    ctx.fillStyle = g;
    ctx.fillRect(0, HORIZON, VIEW_W, VIEW_H - HORIZON);
    ctx.fillStyle = PAL.foldLine;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(0, HORIZON, VIEW_W, 8);
    ctx.globalAlpha = 1;
  }

  drawPatches(world) {
    const ctx = this.ctx;
    // Ground detail: rivers & park patches, painter-sorted far to near.
    const sorted = world.patches
      .map((p) => ({ p, pr: this.project(p.x, 0.05, p.z) }))
      .filter((o) => o.pr && o.pr.depth > 20 && o.pr.depth < 3000)
      .sort((a, b) => b.pr.depth - a.pr.depth);
    for (const { p, pr } of sorted) {
      const w = p.w * pr.scale, h = p.h * pr.scale;
      if (w < 3) continue;
      ctx.globalAlpha = fog(pr.depth, 2800) * 0.9;
      ctx.fillStyle = p.kind === 'river' ? PAL.river : PAL.park;
      ctx.beginPath();
      ctx.ellipse(pr.sx, pr.sy, Math.max(2, w / 2), Math.max(1.5, h / 2), 0, 0, Math.PI * 2);
      ctx.fill();
      if (p.kind === 'river' && w > 20) {
        // Sun glint stripe down the river.
        ctx.fillStyle = PAL.riverGlint;
        ctx.globalAlpha = fog(pr.depth, 2800) * 0.5;
        ctx.fillRect(pr.sx - w * 0.05, pr.sy - h / 2, Math.max(1, w * 0.1), h);
      }
      ctx.globalAlpha = 1;
    }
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
      .filter((o) => o.p && o.p.depth > 20 && o.p.depth < 2400)
      .sort((a, b) => b.p.depth - a.p.depth);
    for (const { b, p } of sorted) {
      const w = Math.max(4, b.w * p.scale);
      const top = p.sy - b.h * p.scale;
      const fade = Math.min(1, fog(p.depth, 2400) * 1.25);
      ctx.globalAlpha = fade;
      // Wall (lit face) + shade face — deeper tones so towers read against the pale ground.
      ctx.fillStyle = tone(PAL.paperShade, b.tone);
      ctx.fillRect(p.sx - w / 2, top, w, p.sy - top);
      ctx.fillStyle = tone(PAL.paperDark, Math.min(1, b.tone + 0.2));
      ctx.fillRect(p.sx + w * 0.1, top, w * 0.4, p.sy - top);
      // Ink outline for crisp paper-fold edges.
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.2;
      ctx.globalAlpha = fade * 0.8;
      ctx.strokeRect(p.sx - w / 2, top, w, p.sy - top);
      ctx.globalAlpha = fade;
      // Warm sunset rim on the sun-facing edge.
      ctx.fillStyle = 'rgba(255,157,92,0.4)';
      ctx.fillRect(p.sx - w / 2, top, Math.max(1, w * 0.08), p.sy - top);
      // Origami roof: triangle fold, subtle per-building colour.
      if (b.roof && b.h > 40) {
        const rc = b.roofCol;
        ctx.fillStyle = rc < 0.5 ? PAL.accent : (rc < 0.8 ? '#d97b8a' : '#b06a9e');
        ctx.beginPath();
        ctx.moveTo(p.sx - w * 0.62, top);
        ctx.lineTo(p.sx, top - w * 0.5);
        ctx.lineTo(p.sx + w * 0.62, top);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = PAL.foldLine;
        ctx.beginPath(); ctx.moveTo(p.sx, top - w * 0.5); ctx.lineTo(p.sx, top); ctx.stroke();
        // Beacon light on tall towers.
        if (b.h > 160 && w > 6) {
          ctx.fillStyle = PAL.sun;
          ctx.beginPath(); ctx.arc(p.sx, top - w * 0.55, Math.max(1.5, w * 0.07), 0, Math.PI * 2); ctx.fill();
        }
      }
      // Lit windows: denser grid + warm variety for a lived-in night city.
      const cols = Math.max(1, Math.floor(w / 8));
      const rows = Math.max(1, Math.floor((p.sy - top) / 10));
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        const key = (c * 7 + r * 13 + Math.floor(b.z)) % 7;
        if (key < 3) {
          ctx.fillStyle = key === 0 ? PAL.sun : (key === 1 ? '#ffbf87' : '#ffe9b8');
          ctx.globalAlpha = fade * (key === 0 ? 0.95 : 0.75);
          ctx.fillRect(p.sx - w / 2 + 3 + c * 8, top + 4 + r * 10, 3.5, 4.5);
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

  drawRings(world, plane) {
    const ctx = this.ctx;
    const next = world.rings.find((q) => !q.passed);
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 300);
    for (const ring of world.rings) {
      const p = this.project(ring.x, ring.y, ring.z);
      if (!p || p.depth < 6) continue;
      const r = ring.r * p.scale;
      if (r < 2 || p.depth > 3200) continue;
      ctx.globalAlpha = fog(p.depth, 3200);
      if (ring.passed) {
        ctx.lineWidth = Math.max(2, r * 0.1);
        ctx.strokeStyle = PAL.paperShade;
        ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
        continue;
      }
      // Outer glow for unpassed rings.
      const glowR = r * (1.3 + 0.2 * pulse);
      const gr = ctx.createRadialGradient(p.sx, p.sy, r * 0.4, p.sx, p.sy, glowR);
      gr.addColorStop(0, 'rgba(224,82,99,0.75)');
      gr.addColorStop(0.5, 'rgba(255,138,122,0.4)');
      gr.addColorStop(1, 'rgba(224,82,99,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, glowR, 0, Math.PI * 2); ctx.fill();
      // Double ring body.
      ctx.lineWidth = Math.max(3, r * 0.14);
      ctx.strokeStyle = PAL.accent;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.strokeStyle = PAL.sun;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 0.86, 0, Math.PI * 2); ctx.stroke();
      if (next === ring) {
        // Pulsing inner fill for the current target.
        ctx.globalAlpha = 0.25 + 0.3 * pulse;
        ctx.fillStyle = PAL.sun;
        ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 0.8, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        // Number flag on a dark chip for contrast.
        const chip = Math.max(11, r * 0.42);
        ctx.fillStyle = 'rgba(43,26,51,0.85)';
        ctx.beginPath(); ctx.arc(p.sx, p.sy + r * 0.15, chip * 0.62, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PAL.paperLight;
        ctx.font = `bold ${chip}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(String(ring.num), p.sx, p.sy + r * 0.15 + chip * 0.35);
      }
      ctx.globalAlpha = 1;
    }
    // Arrow pointing at the next ring when it's offscreen.
    if (next && plane.airborne) {
      const p = this.project(next.x, next.y, next.z);
      const off = !p || p.depth < 6 || p.sx < 30 || p.sx > VIEW_W - 30 || p.sy < 30 || p.sy > VIEW_H - 30;
      if (off) {
        // Direction from camera to ring, projected to a screen-edge chevron.
        const dx = next.x - plane.x, dz = next.z - plane.z;
        const cos = Math.cos(-plane.heading), sin = Math.sin(-plane.heading);
        const cx = dx * cos - dz * sin, cz = dx * sin + dz * cos;
        let ax = cx, ay = (plane.y - next.y);
        const m = Math.max(Math.abs(ax) / (VIEW_W / 2 - 60), Math.abs(ay) / (VIEW_H / 2 - 60), 0.0001);
        ax = VIEW_W / 2 + ax / m;
        ay = VIEW_H * 0.45 + ay / m;
        const ang = Math.atan2(ay - VIEW_H * 0.45, ax - VIEW_W / 2);
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = PAL.accent;
        ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(18, 0); ctx.lineTo(-10, -12); ctx.lineTo(-4, 0); ctx.lineTo(-10, 12);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = PAL.paperLight;
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`RING ${next.num}`, ax, ay + 30);
        ctx.textAlign = 'left';
      }
    }
  }

  drawEffects(plane, t) {
    const ctx = this.ctx;
    // Thin speed lines when at high throttle/speed, radiating near the plane.
    const intensity = Math.max(0, (plane.speed - 45) / 23);
    if (intensity > 0.05) {
      ctx.strokeStyle = PAL.paperLight;
      for (let i = 0; i < 10; i++) {
        const seed = i * 97.13 + Math.floor(t * 14 + i) * 311.7;
        const lx = ((seed % 97) / 97) * VIEW_W;
        const ly = 90 + ((seed * 1.7) % (VIEW_H - 180));
        const len = 26 + (seed % 40);
        ctx.globalAlpha = intensity * 0.28;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lx, ly); ctx.lineTo(lx - len * 0.4, ly + len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // Contrails from both wingtips when fast.
    if (plane.airborne && plane.speed > 38) {
      const a = Math.min(0.55, (plane.speed - 38) / 30);
      const cxp = VIEW_W / 2 + Math.sin(plane.roll) * 30;
      const s = 2.6;
      for (const side of [-1, 1]) {
        ctx.strokeStyle = 'rgba(255,243,227,0.85)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 5; k++) {
          ctx.globalAlpha = a * (1 - k / 5) * 0.5;
          ctx.beginPath();
          ctx.moveTo(cxp + side * 22 * s * (1 + k * 0.15), VIEW_H * 0.56 + 8 * s + k * 5);
          ctx.lineTo(cxp + side * 30 * s + k * 6, VIEW_H * 0.56 + 12 * s + k * 5 + 14);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  drawPlane(plane) {
    const ctx = this.ctx;
    // Chase cam: the dart is anchored to a fixed screen point so it always stays
    // in frame; size and tilt follow the flight attitude.
    const s = 2.6 + Math.sin(plane.pitch) * 0.4;
    const bob = Math.sin(plane.wobbleT * 4) * 2;
    const anchorY = VIEW_H * 0.56 + bob;
    ctx.save();
    ctx.translate(VIEW_W / 2 + Math.sin(plane.roll) * 30, anchorY);
    ctx.rotate(-plane.roll * 0.55);
    ctx.scale(s, s * (1 + Math.sin(plane.pitch) * 0.3));
    // Drop shadow of the dart onto the world for grounding.
    ctx.fillStyle = 'rgba(58,42,63,0.18)';
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(26, 12);
    ctx.lineTo(8, 10);
    ctx.closePath(); ctx.fill();
    // Folded paper dart: main wings, body keel, fold shadow.
    // Left wing: lit face with warm underside.
    ctx.fillStyle = PAL.paperLight;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(-22, 8);
    ctx.lineTo(-4, 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.paperShade;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(-22, 8);
    ctx.lineTo(-9, 8.6);
    ctx.closePath(); ctx.fill();
    // Right wing: lit face + shade face.
    ctx.fillStyle = PAL.paperLight;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(22, 8);
    ctx.lineTo(4, 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.paperShade;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(22, 8);
    ctx.lineTo(9, 8.6);
    ctx.closePath(); ctx.fill();
    // Keel (below fold) with crease shading.
    ctx.fillStyle = PAL.paperDark;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 12);
    ctx.lineTo(4, 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.foldLine;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 12);
    ctx.lineTo(-2, 9);
    ctx.closePath(); ctx.fill();
    // Fold lines (creases) — centre + wing creases for the origami feel.
    ctx.strokeStyle = PAL.foldLine; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 12); ctx.stroke();
    ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(-16, 6.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, -4); ctx.lineTo(16, 6.4); ctx.stroke();
    ctx.globalAlpha = 1;
    // Warm rim from the sunset side + nose highlight.
    ctx.strokeStyle = PAL.sun; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-22, 8); ctx.lineTo(0, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, 8); ctx.lineTo(0, -6); ctx.stroke();
    ctx.fillStyle = PAL.sunCore;
    ctx.beginPath(); ctx.arc(0, -5, 1.4, 0, Math.PI * 2); ctx.fill();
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
