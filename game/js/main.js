// Origami Skies — game loop: wires input, world, plane, renderer, HUD and sound
// into the mission loop (take off → thread the rings → land or finish).

import { VIEW_W, VIEW_H, RING_SCORE, FUEL_BURN, WORLD_LENGTH } from './config.js';
import { Input } from './input.js';
import { Plane } from './plane.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Hud } from './hud.js';
import { Sound } from './sound.js';
import { drawTitle, drawCrash, drawVictory } from './screens.js';

const STATE = { TITLE: 'title', FLYING: 'flying', CRASHED: 'crashed', FINISHED: 'finished' };

export class Game {
  constructor(canvas) {
    window.__game = this; // QC / automation handle
    this.canvas = canvas;
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.renderer = new Renderer(canvas);
    this.hud = new Hud();
    this.sound = new Sound();
    this.highScore = Number(sessionStorage.getItem('origami-skies-best') || 0);
    this.world = new World();
    this.plane = new Plane();
    this.state = STATE.TITLE;
    this.score = 0;
    this.t = 0;
    this.prevKeysDown = false;
    this.last = performance.now();
    this._raf = this.loop.bind(this);
    requestAnimationFrame(this._raf);
  }

  newFlight() {
    this.plane.reset();
    this.world = new World();
    this.score = 0;
    this.state = STATE.FLYING;
    this.hud.flash('THROTTLE UP — PULL UP AT 110 km/h', 3.5);
    this.sound.start();
  }

  endFlight(byCrash) {
    const isHigh = this.score > this.highScore;
    if (isHigh) {
      this.highScore = this.score;
      sessionStorage.setItem('origami-skies-best', String(this.highScore));
    }
    if (byCrash) this.sound.crash();
    else this.sound.land();
  }

  checkRings() {
    const p = this.plane;
    for (const ring of this.world.rings) {
      if (ring.passed) continue;
      const dz = ring.z - p.z;
      if (dz < 0 && dz > -60) {
        const dx = ring.x - p.x, dy = ring.y - p.y;
        if (Math.hypot(dx, dy) < ring.r + 12) {
          ring.passed = true;
          this.score += RING_SCORE;
          p.fuel = Math.min(100, p.fuel + 9);
          this.hud.flash(`RING ${ring.num} — +${RING_SCORE}`, 1.4);
          this.sound.ring();
        }
      }
    }
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;

    const intent = this.input.poll();
    // Compute the fuel burn rate the physics expects this frame.
    intent.burnRate = FUEL_BURN * (intent.boost ? 2.4 : 1) * (this.state === STATE.FLYING ? 1 : 0);

    if (this.state === STATE.TITLE) {
      if (this.input.anyKeyPressed) {
        this.input.anyKeyPressed = false;
        this.sound.start();
        this.sound.ui();
        this.newFlight();
      }
    } else if (this.state === STATE.FLYING) {
      const wasAir = this.plane.airborne;
      this.plane.update(dt, intent, null);
      if (!wasAir && this.plane.airborne) {
        this.hud.flash('AIRBORNE — RINGS AHEAD', 2);
        this.sound.takeoff();
      }
      this.checkRings();
      if (this.plane.crashed) {
        this.state = STATE.CRASHED;
        this.endFlight(true);
      } else if (this.plane.landed) {
        this.state = STATE.FINISHED;
        this.score += 50; // safe finish bonus
        this.endFlight(false);
      }
      this.sound.setWind(Math.min(1, this.plane.speed / 68));
    } else {
      // CRASHED / FINISHED: wait for restart.
      if (intent.restart) this.newFlight();
      this.sound.setWind(0);
    }

    this.hud.update(dt);

    // ---- render ----
    const r = this.renderer;
    r.beginFrame(this.plane, this.t);
    r.drawSky(this.plane, this.t);
    r.drawGround(this.plane);
    r.drawPatches(this.world);
    r.drawHills(this.world);
    r.drawRunway(this.plane);
    r.drawBuildings(this.world, this.plane);
    r.drawClouds(this.world);
    r.drawRings(this.world, this.plane);
    r.drawPlane(this.plane);
    r.drawEffects(this.plane, this.t);
    r.endFrame();
    if (this.state !== STATE.TITLE) {
      this.hud.draw(this.ctx, this.plane, this.world, this.score, this.highScore);
    }
    if (this.state === STATE.TITLE) drawTitle(this.ctx, this.highScore);
    else if (this.state === STATE.CRASHED) drawCrash(this.ctx, this.score, this.highScore, this.score >= this.highScore && this.score > 0);
    else if (this.state === STATE.FINISHED) drawVictory(this.ctx, this.score, this.highScore, this.world.rings.length - this.world.ringsRemaining(), false);

    requestAnimationFrame(this._raf);
  }
}

// Boot.
new Game(document.getElementById('game'));
