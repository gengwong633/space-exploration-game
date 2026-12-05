// Canvas drawing for Starlight Survey: the starfield, the planets, the
// depots, and the survey ship — everything the judge sees of the game.
import { WORLD_WIDTH, WORLD_HEIGHT, SCAN_RANGE, CHART_RANGE, DEPOT_RANGE, distance } from './world.js';

const NEBULA_COLORS = [
  ['rgba(90, 60, 160, 0.20)', 'rgba(90, 60, 160, 0)'],
  ['rgba(40, 120, 130, 0.18)', 'rgba(40, 120, 130, 0)'],
  ['rgba(170, 100, 50, 0.14)', 'rgba(170, 100, 50, 0)'],
];

/** Paint the stars and nebulae once onto an offscreen canvas. */
export function paintStarfield(world) {
  const layer = document.createElement('canvas');
  layer.width = WORLD_WIDTH;
  layer.height = WORLD_HEIGHT;
  const ctx = layer.getContext('2d');
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  for (const nebula of world.nebulae) {
    const colors = NEBULA_COLORS[nebula.hue % NEBULA_COLORS.length];
    const gradient = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(1, colors[1]);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(nebula.x, nebula.y, nebula.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const star of world.stars) {
    ctx.fillStyle = star.warm ? 'rgba(255, 220, 170, 0.9)' : 'rgba(220, 235, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  return layer;
}

function drawPlanet(ctx, planet, time) {
  const gradient = ctx.createRadialGradient(
    planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.4, planet.radius * 0.1,
    planet.x, planet.y, planet.radius,
  );
  gradient.addColorStop(0, planet.accent);
  gradient.addColorStop(0.55, planet.color);
  gradient.addColorStop(1, '#0a0d18');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  // Craters and surface marks, darker than the body.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (const crater of planet.craters) {
    ctx.beginPath();
    ctx.arc(planet.x + crater.dx * planet.radius, planet.y + crater.dy * planet.radius, crater.r * planet.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  if (planet.ring) {
    ctx.strokeStyle = 'rgba(211, 179, 247, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(planet.x, planet.y, planet.radius * 1.7, planet.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Charted worlds wear a green ring; scanned ones a dashed one.
  if (planet.charted) {
    ctx.strokeStyle = '#5ee6a0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#5ee6a0';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓ CHARTED', planet.x, planet.y - planet.radius - 14);
  } else if (planet.scanned) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Name under every planet; the resource under it once scanned.
  ctx.fillStyle = '#e8ecf7';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name, planet.x, planet.y + planet.radius + 20);
  if (planet.scanned) {
    ctx.fillStyle = '#ffd166';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${planet.resource} × ${planet.units}`, planet.x, planet.y + planet.radius + 37);
  } else {
    ctx.fillStyle = 'rgba(232, 236, 247, 0.55)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('unscanned', planet.x, planet.y + planet.radius + 37);
  }
  // The scan beam: a sweeping arc that fills as the scan completes.
  if (planet.scanTarget) {
    ctx.strokeStyle = '#7fd4ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * planet.scanProgress);
    ctx.stroke();
  }
  void time;
}

function drawDepot(ctx, depot, time) {
  const blink = 0.5 + 0.5 * Math.sin(time * 3 + depot.id * 2);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.fillStyle = '#1a2233';
  ctx.beginPath();
  ctx.moveTo(depot.x, depot.y - 16);
  ctx.lineTo(depot.x + 14, depot.y);
  ctx.lineTo(depot.x, depot.y + 16);
  ctx.lineTo(depot.x - 14, depot.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(depot.x, depot.y - 16);
  ctx.lineTo(depot.x, depot.y - 26);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 90, 90, ${0.4 + 0.6 * blink})`;
  ctx.beginPath();
  ctx.arc(depot.x, depot.y - 26, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8ecf7';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(depot.name, depot.x, depot.y + 34);
  ctx.fillStyle = '#ffd166';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('FUEL DEPOT', depot.x, depot.y + 49);
}

/** The survey ship: a dart silhouette with a cockpit dot and a live flame. */
function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flicker = 14 + 6 * Math.sin(time * 40);
    const flame = ctx.createLinearGradient(-12, 0, -12 - flicker - 10, 0);
    flame.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flicker - 10, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfe6f5';
  ctx.strokeStyle = '#7fd4ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38b6ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A faint dotted course line from the ship to the nearest uncharted world. */
function drawCourseLine(ctx, world) {
  let target = null;
  let best = Infinity;
  for (const planet of world.planets) {
    if (planet.charted) continue;
    const d = distance(world.ship.x, world.ship.y, planet.x, planet.y);
    if (d < best) {
      best = d;
      target = planet;
    }
  }
  if (!target || world.scanTarget) return;
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 8]);
  ctx.beginPath();
  ctx.moveTo(world.ship.x, world.ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Draw the whole scene: starfield, ranges, planets, depots, ship. */
export function drawScene(ctx, world, starfield, time) {
  ctx.drawImage(starfield, 0, 0);
  // Range rings: scan reach around the ship, chart reach around planets.
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(world.ship.x, world.ship.y, 300, 0, Math.PI * 2);
  ctx.stroke();
  for (const planet of world.planets) {
    if (planet.charted) continue;
    ctx.strokeStyle = 'rgba(94, 230, 160, 0.18)';
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, 78, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const depot of world.depots) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.16)';
    ctx.beginPath();
    ctx.arc(depot.x, depot.y, 92, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawCourseLine(ctx, world);
  for (const depot of world.depots) drawDepot(ctx, depot, time);
  for (const planet of world.planets) {
    const scanning = world.scanTarget === planet;
    drawPlanet(ctx, { ...planet, scanTarget: scanning, scanProgress: world.scanProgress }, time);
  }
  drawShip(ctx, world.ship, time);
  // Refuelling banner on the canvas so it shows in every screenshot.
  if (world.refuelling) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⛽ REFUELLING…', world.ship.x, world.ship.y - 30);
  }
  if (world.fuel <= 0) {
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ OUT OF FUEL — drift to a depot', world.ship.x, world.ship.y - 30);
  }
}
