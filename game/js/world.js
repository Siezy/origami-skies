// Origami Skies — world: runway, target rings, origami city & hills with deterministic layout.

import { WORLD_LENGTH, RING_COUNT, RING_FIRST_Z, RING_SPACING, RING_RADIUS, RUNWAY_LENGTH } from './config.js';

// Small deterministic PRNG so the city is identical every run (and every replay).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(seed = 20261220) {
    const rng = mulberry32(seed);
    // Course rings: the mission targets, straight down the valley with gentle offsets.
    this.rings = [];
    for (let i = 0; i < RING_COUNT; i++) {
      this.rings.push({
        z: RING_FIRST_Z + i * RING_SPACING,
        x: Math.sin(i * 1.7) * 90,
        y: 55 + Math.sin(i * 2.3) * 30 + 20,
        r: RING_RADIUS,
        passed: false,
        num: i + 1,
      });
    }
    // Paper buildings flanking the corridor — varied heights give a real skyline.
    this.buildings = [];
    for (let z = 200; z < WORLD_LENGTH; z += 90) {
      const sides = 3 + Math.floor(rng() * 4);
      for (let s = 0; s < sides; s++) {
        const side = rng() < 0.5 ? -1 : 1;
        const off = 150 + rng() * 420;
        // Occasional landmark tower; mostly mid-rise with a short tail.
        const tall = rng() < 0.14;
        const h = tall ? 170 + rng() * 150 : 20 + rng() * 110;
        this.buildings.push({
          x: side * off,
          z: z + rng() * 70,
          w: 26 + rng() * 34,
          h,
          d: 26 + rng() * 30,
          tone: rng(),
          roof: rng() < 0.7,        // has an origami roof fold
          roofCol: rng(),           // subtle per-roof colour variation
        });
      }
    }
    // Ground feature patches: rivers and parks scattered along the course.
    this.patches = [];
    for (let i = 0; i < 34; i++) {
      this.patches.push({
        x: (rng() * 2 - 1) * 780,
        z: 200 + rng() * (WORLD_LENGTH - 400),
        w: 60 + rng() * 180,
        h: 40 + rng() * 260,
        kind: rng() < 0.42 ? 'river' : 'park',
        tone: rng(),
      });
    }
    // Folded hills further out, drawn as big paper ridges.
    this.hills = [];
    for (let i = 0; i < 60; i++) {
      this.hills.push({
        x: (rng() < 0.5 ? -1 : 1) * (520 + rng() * 900),
        z: rng() * WORLD_LENGTH,
        r: 220 + rng() * 340,
        h: 60 + rng() * 130,
        tone: rng(),
      });
    }
    // Paper clouds between altitudes.
    this.clouds = [];
    for (let i = 0; i < 40; i++) {
      this.clouds.push({
        x: (rng() * 2 - 1) * 900,
        y: 150 + rng() * 160,
        z: rng() * WORLD_LENGTH,
        s: 60 + rng() * 130,
        tone: rng(),
      });
    }
    // Landing strip markers on the ground near the runway.
    this.runwayEnd = RUNWAY_LENGTH;
  }

  ringsRemaining() {
    return this.rings.filter((r) => !r.passed).length;
  }
}
