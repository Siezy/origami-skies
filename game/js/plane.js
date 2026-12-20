// Origami Skies — flight model: paper-plane physics, position/attitude, crash & landing checks.

import { GRAVITY, PITCH_RATE, ROLL_RATE, THROTTLE_ACCEL, THROTTLE_MIN, THROTTLE_MAX,
         STALL_SPEED, MAX_SPEED, CRASH_VSPEED, GROUND_Y, WORLD_LENGTH, FUEL_MAX } from './config.js';

export class Plane {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 0; this.y = GROUND_Y; this.z = 0;
    this.pitch = 0.10;         // slight nose-up for the takeoff roll
    this.roll = 0;
    this.heading = 0;          // radians, 0 = straight down the +z course
    this.speed = 18;
    this.throttle = 0.55;
    this.vSpeed = 0;
    this.airborne = false;
    this.crashed = false;
    this.landed = false;
    this.fuel = FUEL_MAX;
    this.propSpin = 0;
    this.wobbleT = 0;
    this.distFlown = 0;
  }

  update(dt, intent, rng) {
    if (this.crashed || this.landed) return;

    // Controls.
    if (intent.pitchUp) this.pitch += PITCH_RATE * dt;
    if (intent.pitchDown) this.pitch -= PITCH_RATE * dt;
    let steer = 0;
    if (intent.rollLeft) steer -= 1;
    if (intent.rollRight) steer += 1;
    steer += Math.max(-1, Math.min(1, intent.mouseSteer / 420));
    this.roll += steer * ROLL_RATE * dt;
    // Banked turns turn the heading; the plane rolls back level on its own (paper is stable).
    this.heading += Math.sin(this.roll) * 1.5 * dt;
    this.roll *= (1 - 1.8 * dt);
    this.pitch *= (1 - 0.35 * dt);
    // Ground roll: slight natural nose-up so holding throttle alone can lift off.
    if (!this.airborne && this.pitch < 0.06) this.pitch += 0.5 * dt;

    if (intent.throttleUp) this.throttle = Math.min(THROTTLE_MAX, this.throttle + 0.6 * dt);
    if (intent.throttleDown) this.throttle = Math.max(THROTTLE_MIN, this.throttle - 0.6 * dt);

    // Fuel burn; empty fuel = gliding only (throttle floored).
    if (this.airborne) this.fuel = Math.max(0, this.fuel - intent.burnRate * dt);
    const effThrottle = this.fuel > 0 ? this.throttle : 0;
    if (intent.boost && this.fuel > 0) effThrottleCalcBoost(this, dt);
    else this.speed += (effThrottle * THROTTLE_ACCEL - drag(this) * this.speed) * dt;

    // Gravity bites when slow (stall) — paper falls in soft swoops.
    const stall = Math.max(0, (STALL_SPEED - this.speed) / STALL_SPEED);
    // Paper glides: lift is proportional to speed², pitch sets climb angle.
    const lift = Math.sin(this.pitch) * this.speed * 0.9 + (this.speed / 12) * 1.2;
    this.vSpeed = lift - (1.0 + stall * 6);
    if (!this.airborne) this.vSpeed = 0;  // wheels on the tarmac: no drift up
    this.vSpeed = Math.max(-30, Math.min(28, this.vSpeed));

    // Integrate.
    const horiz = this.speed * Math.cos(this.pitch);
    this.z += horiz * Math.cos(this.heading) * dt;
    this.x += horiz * Math.sin(this.heading) * dt;
    this.y += this.vSpeed * dt;
    this.distFlown += horiz * dt;
    this.propSpin += dt * (6 + this.speed);
    this.wobbleT += dt;

    // Ground contact.
    if (this.y <= GROUND_Y) {
      if (!this.airborne) {
        // Takeoff roll: accelerate, lift off past a threshold speed with pitch up.
        this.y = GROUND_Y;
        this.vSpeed = 0;
        if (this.speed > 26 && this.pitch > 0.02) {
          this.airborne = true;
          this.vSpeed = 9;
        }
      } else if (this.vSpeed < CRASH_VSPEED || Math.abs(this.roll) > 0.7 || this.pitch < -0.45) {
        this.crashed = true;
      } else {
        // Touchdown.
        this.airborne = false;
        this.landed = true;
        this.y = GROUND_Y;
      }
    }
    if (this.z > WORLD_LENGTH + 400 && !this.landed) {
      this.landed = true; // flew the whole course
    }
  }

  // Helper used by the boost branch: thrust spike, extra burn.
  boost(dt) {
    this.speed += 26 * dt;
    this.fuel = Math.max(0, this.fuel - 6 * dt);
  }
}

function drag(plane) {
  // Quadratic-ish drag tuned so full level flight settles near MAX_SPEED.
  return 0.055 + (plane.speed / MAX_SPEED) * 0.05;
}

function effThrottleCalcBoost(plane, dt) {
  plane.boost(dt);
}
