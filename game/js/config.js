// Origami Skies — shared tuning constants.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Flight model (units: metres, seconds).
export const GRAVITY = 3.2;           // gentle sag when slow
export const PITCH_RATE = 1.35;       // rad/s from arrow keys
export const ROLL_RATE = 2.6;
export const THROTTLE_ACCEL = 9.0;
export const THROTTLE_MIN = 0.22;
export const THROTTLE_MAX = 1.0;
export const STALL_SPEED = 24;        // below this the plane sinks hard
export const MAX_SPEED = 68;
export const CRASH_VSPEED = -14;      // harder sink than this on ground = crash

// World layout.
export const RUNWAY_Z = 0;            // runway plane start, world grows in +z away
export const RUNWAY_LENGTH = 420;
export const WORLD_LENGTH = 9000;     // total course length
export const RING_COUNT = 8;
export const RING_SPACING = 850;
export const RING_FIRST_Z = 1400;
export const RING_RADIUS = 42;
export const GROUND_Y = 0;            // y = up, ground at 0
export const START_ALT = 60;          // airborne after takeoff roll

// Camera.
export const CHASE_BACK = 26;
export const CHASE_UP = 9;
export const FOV_SCALE = 620;         // focal length in pixels

// Scoring.
export const RING_SCORE = 100;
export const FUEL_MAX = 100;
export const FUEL_BURN = 2.6;         // per second at full throttle
export const RING_FUEL = 9;           // fuel bonus per ring

// Palette — folded-paper sunset.
export const PAL = {
  skyTop: '#1b1038',
  skyMid: '#5b2a6e',
  skyHigh: '#a34a6d',
  skyLow: '#e8745f',
  skyHorizon: '#ffc36b',
  sun: '#ffd98a',
  sunCore: '#fff3cf',
  sunGlow: '#ff9d5c',
  paperLight: '#fdf3e3',
  paperShade: '#f3d9b8',
  paperDark: '#d9a878',
  foldLine: '#c08a55',
  ink: '#3a2a3f',
  accent: '#e05263',
  accentGlow: '#ff8a7a',
  river: '#7fb8d9',
  riverGlint: '#cfeaf7',
  park: '#9ec98a',
  hudPaper: 'rgba(253,243,227,0.94)',
  hudInk: '#2b1a33',
};
