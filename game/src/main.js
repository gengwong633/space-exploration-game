// Starlight Survey: the game loop, the screens, the HUD and the log.
// One module wires the world, the renderer, the input and the sound together.
import { createWorld, stepWorld, nearestUncharted, distance, SCAN_RANGE, MISSION_SECONDS } from './world.js';
import { drawScene, paintStarfield } from './render.js';
import { createInput, planetAt } from './input.js';
import { stageShot } from './shots.js';
import { unlockAudio, blip, scanChime, chartChime, winFanfare, loseTone, thrustHum } from './audio.js';

const STEP = 1 / 60;
const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const $ = (id) => document.getElementById(id);

let world = createWorld(seed);
let starfield = paintStarfield(world);
let screen = 'title';
let scanLock = null;
let toastTimer = 0;

/** Mission clock as M:SS. */
function clockText(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Add a line to the discovery log, newest on top. `atSeconds` stamps the
 * line with the mission time it happened at (shot replays pass it in). */
function addLog(text, atSeconds = world.elapsed) {
  const log = $('log');
  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.innerHTML = `<span class="log-time">T+${clockText(atSeconds)}</span> ${text}`;
  log.prepend(entry);
  while (log.children.length > 5) log.removeChild(log.lastChild);
}

function showToast(text) {
  const toast = $('toast');
  toast.textContent = text;
  toast.classList.add('visible');
  toastTimer = 2.5;
}

/** Fill the title / end overlay and show it; hide it during play. */
function showOverlay(kind) {
  const overlay = $('overlay');
  if (kind === 'title') {
    $('overlay-title').textContent = 'STARLIGHT SURVEY';
    $('overlay-body').innerHTML =
      'Pilot the survey ship <b>SS Lantern</b> across the Veridian Reach. ' +
      'Scan all <b>6 worlds</b>, chart them, and bring the survey home before the clock runs out. ' +
      'Thrust burns fuel, and every scan draws power too — the relay stations will fill your tanks.';
    $('overlay-hint').textContent = 'WASD / arrows to thrust · click a planet to scan · fly close to chart it · Enter to launch';
    overlay.classList.remove('hidden');
  } else if (kind === 'won') {
    $('overlay-title').textContent = 'SURVEY COMPLETE';
    $('overlay-body').innerHTML =
      `All <b>6 worlds charted</b> in ${clockText(world.elapsed)} with ` +
      `<b>${world.resources} resource units</b> aboard and ${Math.round(world.fuel)}% fuel to spare` +
      (world.relicBonus ? ', including the <b>+30 relic bonus</b> from Nadir\'s Veil' : '') +
      '. The Veridian Reach is on the charts. Command sends its thanks, Surveyor.';
    $('overlay-hint').textContent = 'Press R to fly again';
    overlay.classList.remove('hidden');
  } else if (kind === 'lost') {
    $('overlay-title').textContent = 'MISSION FAILED';
    $('overlay-body').innerHTML =
      `The clock ran out with <b>${world.chartedCount} of 6 worlds charted</b> and ` +
      `<b>${world.resources} resource units</b> aboard. The Reach keeps its secrets — for now.`;
    $('overlay-hint').textContent = 'Press R to fly again';
    overlay.classList.remove('hidden');
  } else {
    overlay.classList.add('hidden');
  }
}

/** One step's events become log lines and sounds. */
function handleEvents(events, silent = false) {
  for (const event of events) {
    if (event.type === 'scanned') {
      addLog(`<b>${event.planet.name}</b> scanned — ${event.planet.resource} × ${event.planet.units}. ${event.planet.flavor}`, event.t);
      if (!silent) scanChime();
    } else if (event.type === 'charted') {
      addLog(`<b>${event.planet.name}</b> charted ✓ — ${event.planet.resource} secured.`, event.t);
      if (!silent) chartChime();
    } else if (event.type === 'relic-bonus') {
      addLog(`<b>RELIC BONUS +${event.bonus}</b> — the ${event.planet.name} cipher cracks open. Command pays for the secret.`, event.t);
      if (!silent) blip(1320, 0.15, 'sine', 0.1);
    } else if (event.type === 'fuel-full') {
      addLog(`Tanks full at <b>${event.depot.name}</b>.`, event.t);
      if (!silent) blip(880, 0.1, 'sine', 0.08);
    } else if (event.type === 'mission-complete') {
      if (!silent) winFanfare();
      screen = 'end';
      showOverlay('won');
    } else if (event.type === 'time-up') {
      if (!silent) loseTone();
      screen = 'end';
      showOverlay('lost');
    }
  }
}

/** Write the world into the HUD panels. */
function updateHud() {
  $('fuel-fill').style.width = `${world.fuel}%`;
  $('fuel-fill').classList.toggle('low', world.fuel < 25);
  $('fuel-text').textContent = `${Math.round(world.fuel)}%`;
  $('clock').textContent = clockText(world.clock);
  $('clock').classList.toggle('low', world.clock < 60);
  $('charted').textContent = `${world.chartedCount} / 6`;
  $('resources').textContent = `${world.resources} units`;
  const target = world.scanTarget;
  if (world.scanBlocked) {
    $('scan-status').textContent = `Too fast — slow down to lock the scan on ${target ? target.name : 'the planet'}`;
  } else if (target) {
    $('scan-status').textContent = `SCANNING ${target.name}… ${Math.round(world.scanProgress * 100)}%`;
  } else if (scanLock) {
    $('scan-status').textContent = `Locked on ${scanLock.name} — fly closer to scan`;
  } else {
    const near = nearestUncharted(world);
    if (near) {
      const d = Math.round(distance(world.ship.x, world.ship.y, near.x, near.y));
      // Rough fuel to reach it: thrusting burns 14.5%/s and the ship cruises
      // near 120 units/s, so each 100 units of road costs about 12 fuel.
      const fuel = Math.max(1, Math.round(d * 0.12));
      $('scan-status').textContent = `Next survey: ${near.name} — ${d}u away, ~${fuel} fuel — click it to scan`;
    } else {
      $('scan-status').textContent = 'All worlds charted';
    }
  }
  if (toastTimer > 0) {
    toastTimer -= 1 / 60;
    if (toastTimer <= 0) $('toast').classList.remove('visible');
  }
}

/** Reset the mission to a fresh world with the same seed. */
function resetWorld() {
  world = createWorld(seed);
  starfield = paintStarfield(world);
  scanLock = null;
  $('log').innerHTML = '';
  addLog('Survey launched. Six worlds await in the Veridian Reach.');
  screen = 'title';
  showOverlay('title');
}

/** Enter/R on the title and end screens: start the mission, or fly again. */
function handleScreenKeys() {
  if (input.started) {
    input.started = false;
    if (screen === 'title') {
      unlockAudio();
      screen = 'play';
      showOverlay('none');
      addLog('Engines lit. Survey under way.');
    }
  }
  if (input.restarted) {
    input.restarted = false;
    if (screen === 'end') resetWorld();
  }
}

/** One fixed step of live play. */
function tick(dt) {
  if (screen !== 'play') return;

  if (input.click) {
    const click = input.click;
    input.click = null;
    const planet = planetAt(world, click.x, click.y);
    if (planet) {
      if (planet.charted) {
        showToast(`${planet.name} is already charted.`);
        scanLock = null;
      } else if (distance(world.ship.x, world.ship.y, planet.x, planet.y) <= SCAN_RANGE) {
        scanLock = planet;
        blip(520, 0.08, 'sine', 0.08);
      } else {
        showToast(`${planet.name} is out of scan range — fly closer.`);
        scanLock = null;
      }
    } else {
      scanLock = null;
    }
  }
  if (scanLock && (scanLock.charted || scanLock.scanned)) scanLock = null;

  const events = stepWorld(world, {
    thrustX: input.thrustX,
    thrustY: input.thrustY,
    scan: scanLock,
  }, dt);
  thrustHum(world.ship.thrusting && screen === 'play');
  handleEvents(events);
}

// E scans the nearest unscanned planet in range.
window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyE' || screen !== 'play') return;
  const planet = nearestUncharted(world);
  if (planet && !planet.scanned && distance(world.ship.x, world.ship.y, planet.x, planet.y) <= SCAN_RANGE) {
    scanLock = planet;
  }
});

/** The live loop: fixed steps under requestAnimationFrame. */
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleScreenKeys();
  if (screen === 'play') {
    accumulator += dt;
    let steps = 0;
    while (accumulator >= STEP && steps < 5) {
      tick(STEP);
      accumulator -= STEP;
      steps += 1;
    }
    if (steps === 5) accumulator = 0;
  } else {
    accumulator = 0;
  }
  drawScene(ctx, world, starfield, world.elapsed);
  updateHud();
  requestAnimationFrame(frame);
}

let last = performance.now();
let accumulator = 0;

// A tiny read-only hook for automated play-testing (?debug=1): it exposes
// the world and the screen, nothing more, and changes nothing about play.
if (params.get('debug')) {
  window.__starlight = {
    get world() { return world; },
    get screen() { return screen; },
  };
}

if (shot) {
  // Screenshot mode: stage the scene from the real rules, render once, stop.
  const staged = stageShot(shot, world);
  screen = staged.screen === 'title' ? 'title' : staged.screen === 'end' ? 'end' : 'play';
  for (const event of staged.events) handleEvents([event], true);
  if (screen === 'title') showOverlay('title');
  else if (screen === 'end') showOverlay(world.status === 'won' ? 'won' : 'lost');
  else showOverlay('none');
  drawScene(ctx, world, starfield, world.elapsed);
  updateHud();
  document.title = `Starlight Survey — ${shot}`;
} else {
  addLog('Survey launched. Six worlds await in the Veridian Reach.');
  showOverlay('title');
  requestAnimationFrame(frame);
}
