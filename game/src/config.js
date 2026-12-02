// Lumen Diver — tuning, wave table and colours. One clear job: numbers only.
export const ARENA_W = 960;
export const ARENA_H = 600;
export const PLAYER_R = 20;
export const PLAYER_SPEED = 265;
export const PLAYER_ACCEL = 2400;
export const DASH_SPEED = 560;
export const DASH_TIME = 0.16;
export const DASH_COOLDOWN = 1.1;
export const PEARL_R = 12;
export const COMBO_WINDOW = 3.0;
export const MAX_COMBO = 5;
export const PEARL_POINTS = 10;
export const RISK_PEARL_POINTS = 20;
export const START_LIVES = 3;
export const INVULN_TIME = 2.0;
export const WAVE_BONUS = 50;
export const SHIELD_TIME = 0; // shield is one free hit, not timed
export const MAGNET_TIME = 8;
export const SLOW_TIME = 6;
export const POWERUP_EVERY = 14; // seconds between power-up drops

// Wave n (1-based): quota of pearls to clear, mines, eels, hazard speed factor.
export function waveSpec(wave) {
  return {
    quota: 8 + 2 * (wave - 1),
    mines: Math.min(2 + wave, 9),
    eels: wave < 2 ? 0 : Math.min(1 + Math.floor((wave - 1) / 2), 4),
    clouds: Math.min(Math.floor(wave / 2), 3),
    hazardSpeed: 1 + 0.12 * (wave - 1),
    eelSpeed: 55 + 9 * wave,
  };
}

export const COLOURS = {
  deep: '#04141f',
  waterTop: '#0b4258',
  waterBottom: '#041c2b',
  reef: '#0d4a38',
  reefLight: '#14704e',
  pearl: '#d8f4ff',
  pearlCore: '#ffffff',
  riskPearl: '#ffd166',
  riskPearlCore: '#fff3c4',
  mine: '#ff5d5d',
  mineCore: '#7a1010',
  eel: '#c77dff',
  eelBelly: '#7b2fbe',
  cloud: '#123a4d',
  player: '#7ef0d4',
  playerSuit: '#0e7c66',
  shield: '#6fd3ff',
  magnet: '#ff9de2',
  slow: '#9dff6e',
  text: '#eafcff',
  muted: '#8fb8c4',
};
