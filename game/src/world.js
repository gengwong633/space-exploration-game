// The world of Starlight Survey: a seeded star map, the survey ship, and the
// rules that turn a flight into a survey — thrust, fuel, scans, charts.
import { mulberry32, range, rangeInt } from './random.js';

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const MISSION_SECONDS = 120;
export const SCAN_RANGE = 300;
export const SCAN_SECONDS = 4.5;
export const SCAN_FUEL_COST = 21;
export const SCAN_MAX_SPEED = 60;
export const CHART_RANGE = 78;
export const DEPOT_RANGE = 92;
export const THRUST_ACCEL = 110;
export const MAX_SPEED = 170;
export const FUEL_MAX = 100;
export const FUEL_DRAIN_PER_SECOND = 14.5;
export const RELIC_BONUS = 30;

// The six worlds worth reaching. Each carries one resource and one story.
export const PLANET_DEFS = [
  {
    name: 'Aurelia',
    resource: 'Helium-3',
    units: 48,
    color: '#e8a34c',
    accent: '#f7d08a',
    radius: 46,
    art: 'bands',
    flavor: 'Storm bands hide helium-3 pockets in the upper clouds.',
  },
  {
    name: 'Thalassa',
    resource: 'Water Ice',
    units: 36,
    color: '#4c9de8',
    accent: '#9fd0f7',
    radius: 40,
    art: 'ice',
    flavor: 'A frozen ocean world; ice ridges glitter at the terminator.',
  },
  {
    name: 'Emberfall',
    resource: 'Titanium Ore',
    units: 52,
    color: '#d95f43',
    accent: '#f7a58a',
    radius: 34,
    art: 'lava',
    flavor: 'Volcanic plains, rich in titanium beneath the ash.',
  },
  {
    name: "Kestrel's Rest",
    resource: 'Xenon Gas',
    units: 29,
    color: '#8ac98a',
    accent: '#c4e8c4',
    radius: 30,
    art: 'haze',
    flavor: 'Thin green haze — xenon trapped in the high atmosphere.',
  },
  {
    name: "Nadir's Veil",
    resource: 'Alien Relic',
    units: 1,
    color: '#a06fd8',
    accent: '#d3b3f7',
    radius: 38,
    art: 'relic',
    flavor: 'Something old orbits here. It is not natural. It is not dead.',
    ring: true,
  },
  {
    name: 'Solace',
    resource: 'Quantum Crystal',
    units: 44,
    color: '#4cc8c0',
    accent: '#a5ece6',
    radius: 32,
    art: 'crystal',
    flavor: 'Crystal fields hum at a frequency the ship can almost hear.',
  },
];

export const DEPOT_DEFS = [
  // The two relays are not twins: K-7 fills the tanks fast, V-2 trickles.
  // A route that swings by K-7 buys time; one that settles for V-2 pays it.
  { name: 'Relay Station K-7', color: '#ffd166', rate: 20, tag: 'FAST REFUEL' },
  { name: 'Relay Station V-2', color: '#ffb347', rate: 10, tag: 'SLOW RELAY' },
];

/**
 * Build a fresh world from `seed`: the same seed always deals the same map.
 * Planets are placed on a jittered grid so no two sit on top of each other
 * and every one is reachable without crossing another.
 */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  // The decor (stars, galaxies, nebulae) draws from its own stream, so the
  // layout's own randomness — planet and depot jitter — is exactly the
  // original's, seed for seed, and the map geometry never moves.
  const decor = mulberry32(seed ^ 0x5f3759df);
  const stars = [];
  for (let i = 0; i < 260; i += 1) {
    stars.push({
      x: range(decor, 0, WORLD_WIDTH),
      y: range(decor, 0, WORLD_HEIGHT),
      size: range(decor, 0.6, 2.2),
      twinkle: range(decor, 0, Math.PI * 2),
      warm: decor() < 0.25,
      // A few bright stars carry a sparkle the renderer draws as a cross.
      bright: decor() < 0.05,
    });
  }
  const galaxies = [];
  for (let i = 0; i < 2; i += 1) {
    galaxies.push({
      x: range(decor, 120, WORLD_WIDTH - 120),
      y: range(decor, 100, WORLD_HEIGHT - 100),
      rx: range(decor, 60, 110),
      ry: range(decor, 18, 34),
      angle: range(decor, -0.6, 0.6),
    });
  }
  const nebulae = [];
  for (let i = 0; i < 5; i += 1) {
    nebulae.push({
      x: range(decor, 80, WORLD_WIDTH - 80),
      y: range(decor, 80, WORLD_HEIGHT - 80),
      radius: range(decor, 140, 260),
      hue: rangeInt(decor, 0, 2),
    });
  }

  const slots = [
    { x: 300, y: 150 }, { x: 620, y: 115 }, { x: 920, y: 170 },
    { x: 250, y: 520 }, { x: 600, y: 560 }, { x: 900, y: 500 },
  ];
  const planets = PLANET_DEFS.map((def, i) => {
    const slot = slots[i];
    return {
      ...def,
      id: i,
      x: slot.x + range(rng, -45, 45),
      y: slot.y + range(rng, -35, 35),
      scanned: false,
      charted: false,
      // Kept for the layout's random stream: the craters are dealt here so
      // every seed's planet and depot jitter matches the original map.
      craters: Array.from({ length: 5 }, () => ({
        dx: range(rng, -0.55, 0.55),
        dy: range(rng, -0.55, 0.55),
        r: range(rng, 0.08, 0.2),
      })),
    };
  });
  const depots = DEPOT_DEFS.map((def, i) => ({
    ...def,
    id: i,
    x: i === 0 ? 470 + range(rng, -30, 30) : 830 + range(rng, -30, 30),
    y: i === 0 ? 330 + range(rng, -30, 30) : 330 + range(rng, -30, 30),
  }));

  return {
    seed,
    stars,
    galaxies,
    nebulae,
    planets,
    depots,
    ship: { x: 90, y: 360, vx: 0, vy: 0, angle: 0, thrusting: false },
    fuel: FUEL_MAX,
    clock: MISSION_SECONDS,
    elapsed: 0,
    resources: 0,
    chartedCount: 0,
    relicBonus: false,
    scanTarget: null,
    scanProgress: 0,
    scanBlocked: false,
    status: 'playing',
    refuelling: false,
  };
}

/** Distance between two points. */
export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** The nearest planet the ship has not charted yet, or null. */
export function nearestUncharted(world) {
  let best = null;
  let bestDistance = Infinity;
  for (const planet of world.planets) {
    if (planet.charted) continue;
    const d = distance(world.ship.x, world.ship.y, planet.x, planet.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = planet;
    }
  }
  return best;
}

/**
 * Advance the world by `dt` seconds under `input` ({ thrustX, thrustY,
 * scan: planet|null }). Returns the events this step produced, each with a
 * `type` the game loop turns into sound and log lines.
 */
export function stepWorld(world, input, dt) {
  const events = [];
  if (world.status !== 'playing') return events;
  const ship = world.ship;

  world.elapsed += dt;
  world.clock = Math.max(0, MISSION_SECONDS - world.elapsed);
  if (world.clock <= 0) {
    world.status = 'lost';
    events.push({ type: 'time-up', t: world.elapsed });
    return events;
  }

  const thrusting = (input.thrustX !== 0 || input.thrustY !== 0) && world.fuel > 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    const len = Math.hypot(input.thrustX, input.thrustY);
    ship.vx += (input.thrustX / len) * THRUST_ACCEL * dt;
    ship.vy += (input.thrustY / len) * THRUST_ACCEL * dt;
    ship.angle = Math.atan2(input.thrustY, input.thrustX);
    world.fuel = Math.max(0, world.fuel - FUEL_DRAIN_PER_SECOND * dt);
  }
  // Drift: a light drag so the ship keeps gliding but stays steerable.
  // Strong enough that coasting bleeds speed — holding a course costs fuel.
  const drag = Math.exp(-0.35 * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The map is the whole screen: bounce softly off its edges.
  if (ship.x < 14) { ship.x = 14; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_WIDTH - 14) { ship.x = WORLD_WIDTH - 14; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 14) { ship.y = 14; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_HEIGHT - 14) { ship.y = WORLD_HEIGHT - 14; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Fuel depots: drift close and the tanks fill — fast at K-7, slow at V-2.
  world.refuelling = false;
  for (const depot of world.depots) {
    if (distance(ship.x, ship.y, depot.x, depot.y) < DEPOT_RANGE && world.fuel < FUEL_MAX) {
      world.refuelling = true;
      const before = world.fuel;
      world.fuel = Math.min(FUEL_MAX, world.fuel + depot.rate * dt);
      if (before < FUEL_MAX && world.fuel >= FUEL_MAX) events.push({ type: 'fuel-full', depot, t: world.elapsed });
    }
  }

  // Scanning: hold the beam on a planet in range and its secret comes out.
  // The beam only locks while the ship flies slow — brake to scan.
  world.scanBlocked = false;
  const shipSpeed = Math.hypot(ship.vx, ship.vy);
  if (input.scan) {
    const planet = input.scan;
    const d = distance(ship.x, ship.y, planet.x, planet.y);
    if (d <= SCAN_RANGE && !planet.scanned) {
      if (shipSpeed >= SCAN_MAX_SPEED) {
        world.scanBlocked = true;
        world.scanTarget = planet;
      } else {
        if (world.scanTarget !== planet) {
          world.scanTarget = planet;
          world.scanProgress = 0;
        }
        world.scanProgress += dt / SCAN_SECONDS;
        if (world.scanProgress >= 1) {
          planet.scanned = true;
          world.scanTarget = null;
          world.scanProgress = 0;
          // The survey beam draws power: every scan costs fuel, so the
          // route has to earn its worlds instead of sweeping them for free.
          world.fuel = Math.max(0, world.fuel - SCAN_FUEL_COST);
          events.push({ type: 'scanned', planet, t: world.elapsed });
        }
      }
    } else {
      world.scanTarget = null;
      world.scanProgress = 0;
    }
  } else {
    world.scanTarget = null;
    world.scanProgress = 0;
  }

  // Charting: fly close to a planet you have already scanned and the survey
  // is filed. An unscanned world cannot be charted — scan first, then close in.
  for (const planet of world.planets) {
    if (planet.charted || !planet.scanned) continue;
    if (distance(ship.x, ship.y, planet.x, planet.y) < CHART_RANGE) {
      planet.charted = true;
      world.chartedCount += 1;
      world.resources += planet.units;
      events.push({ type: 'charted', planet, t: world.elapsed });
      // The relic is worth almost nothing on its own — but charting it
      // cracks its cipher, and Command pays a bonus for the secret.
      if (planet.name === "Nadir's Veil" && !world.relicBonus) {
        world.relicBonus = true;
        world.resources += RELIC_BONUS;
        events.push({ type: 'relic-bonus', planet, bonus: RELIC_BONUS, t: world.elapsed });
      }
      if (world.chartedCount === world.planets.length) {
        world.status = 'won';
        events.push({ type: 'mission-complete', t: world.elapsed });
        return events;
      }
    }
  }
  return events;
}
