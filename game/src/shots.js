// Screenshot scenes for Starlight Survey: each ?shot= state plays the real
// rules forward from a fresh world under a simple autopilot, so every frame
// is what a short game really looks like and the same seed always gives the
// same frame. No DOM here — this module also runs in Node for tuning.
import { stepWorld, nearestUncharted, distance, SCAN_RANGE, DEPOT_RANGE } from './world.js';

const STEP = 1 / 60;
const START_DRIFT_SECONDS = 4;
const PLAY_CHART_TARGET = 2;
const PLAY_SECONDS_LIMIT = 60;
const PLAY2_CHART_TARGET = 4;
const PLAY2_SECONDS_LIMIT = 140;
const END_SECONDS_LIMIT = 300;

/** The nearest fuel depot to the ship. */
function nearestDepot(world) {
  let best = null;
  let bestDistance = Infinity;
  for (const depot of world.depots) {
    const d = distance(world.ship.x, world.ship.y, depot.x, depot.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = depot;
    }
  }
  return best;
}

/**
 * Steer the ship: fill the tanks before a long leg, aim for a depot when
 * they run low, else for the nearest uncharted planet; scan a planet in
 * range on the way in.
 */
export function autopilotInput(world, allowScan = true) {
  const ship = world.ship;
  // A skilled pilot fills the tanks — but only to a working level: topping
  // to full before every short hop wastes the mission clock, and a tank left
  // at ~42 still covers the next leg plus its scan. Hover until the tanks
  // hold enough for the next leg, then fly.
  for (const depot of world.depots) {
    if (distance(ship.x, ship.y, depot.x, depot.y) < DEPOT_RANGE && world.fuel < 42) {
      return { thrustX: 0, thrustY: 0, scan: null };
    }
  }
  let goal = null;
  if (world.fuel < 28) goal = nearestDepot(world);
  if (!goal) goal = nearestUncharted(world);
  if (!goal) return { thrustX: 0, thrustY: 0, scan: null };

  const dx = goal.x - ship.x;
  const dy = goal.y - ship.y;
  const dist = Math.hypot(dx, dy);
  // Cruise in fast, brake to a hover close to the goal so the scan beam locks.
  const speed = dist < 30 ? 0 : Math.min(220, Math.max(50, dist * 0.9));
  const wantVx = (dx / (dist || 1)) * speed;
  const wantVy = (dy / (dist || 1)) * speed;
  const ax = wantVx - ship.vx;
  const ay = wantVy - ship.vy;
  const accel = Math.hypot(ax, ay);
  const thrust = accel > 8 ? { thrustX: ax / accel, thrustY: ay / accel } : { thrustX: 0, thrustY: 0 };

  let scan = null;
  if (allowScan) {
    const planet = nearestUncharted(world);
    if (planet && !planet.scanned && distance(ship.x, ship.y, planet.x, planet.y) <= SCAN_RANGE) scan = planet;
  }
  return { ...thrust, scan };
}

/** Run the world forward for `seconds` under the autopilot. Returns its events. */
function runFor(world, seconds, allowScan = true) {
  const steps = Math.round(seconds / STEP);
  const events = [];
  for (let i = 0; i < steps; i += 1) {
    if (world.status !== 'playing') break;
    events.push(...stepWorld(world, autopilotInput(world, allowScan), STEP));
  }
  return events;
}

/** Run until `world.chartedCount` reaches `target` or `limit` seconds pass. Returns its events. */
function runUntilCharted(world, target, limit) {
  const steps = Math.round(limit / STEP);
  const events = [];
  for (let i = 0; i < steps; i += 1) {
    if (world.status !== 'playing' || world.chartedCount >= target) break;
    events.push(...stepWorld(world, autopilotInput(world), STEP));
  }
  return events;
}

/**
 * Set `world` to the named scene (start, play, play2 or end; any other name
 * is start) and return the screen to draw over it, plus the events the
 * staging produced so the log can show them.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    return { screen: 'play', events: runUntilCharted(world, PLAY_CHART_TARGET, PLAY_SECONDS_LIMIT) };
  }
  if (name === 'play2') {
    return { screen: 'play', events: runUntilCharted(world, PLAY2_CHART_TARGET, PLAY2_SECONDS_LIMIT) };
  }
  if (name === 'end') {
    return { screen: 'end', events: runFor(world, END_SECONDS_LIMIT) };
  }
  // start: a slow unpowered drift, nothing surveyed yet.
  world.ship.vx = 28;
  world.ship.vy = -12;
  const steps = Math.round(START_DRIFT_SECONDS / STEP);
  const events = [];
  for (let i = 0; i < steps; i += 1) {
    if (world.status !== 'playing') break;
    events.push(...stepWorld(world, { thrustX: 0, thrustY: 0, scan: null }, STEP));
  }
  return { screen: 'title', events };
}
