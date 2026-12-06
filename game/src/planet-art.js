// One face per world: each planet of Starlight Survey draws its own
// surface, so the six worlds read as six different places in one frame.
// Every function is clipped to its planet's disc and is deterministic —
// the same planet always wears the same face.
import { mulberry32, range } from './random.js';

/** Clip the canvas to the planet's disc, run `draw`, then restore. */
function clipped(ctx, planet, draw) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
  ctx.clip();
  draw();
  ctx.restore();
}

/** Aurelia, the banded gas giant: storm bands and one great oval storm. */
export function drawAureliaBands(ctx, planet) {
  const r = planet.radius;
  clipped(ctx, planet, () => {
    const bands = [
      { y: -0.62, h: 0.22, c: 'rgba(247, 208, 138, 0.55)' },
      { y: -0.28, h: 0.16, c: 'rgba(120, 70, 20, 0.5)' },
      { y: 0.02, h: 0.24, c: 'rgba(247, 208, 138, 0.45)' },
      { y: 0.34, h: 0.18, c: 'rgba(120, 70, 20, 0.45)' },
      { y: 0.66, h: 0.2, c: 'rgba(247, 208, 138, 0.35)' },
    ];
    for (const band of bands) {
      ctx.fillStyle = band.c;
      ctx.fillRect(planet.x - r, planet.y + band.y * r, r * 2, band.h * r);
    }
    ctx.fillStyle = 'rgba(232, 163, 76, 0.8)';
    ctx.beginPath();
    ctx.ellipse(planet.x + r * 0.25, planet.y + r * 0.3, r * 0.3, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 70, 20, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });
}

/** Thalassa, the frozen ocean: a bright polar cap and glittering cracks. */
export function drawThalassaIce(ctx, planet) {
  const r = planet.radius;
  const rng = mulberry32(planet.id * 97 + 11);
  clipped(ctx, planet, () => {
    ctx.fillStyle = 'rgba(230, 244, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(planet.x, planet.y - r * 0.72, r * 0.72, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 238, 255, 0.7)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i += 1) {
      const a = range(rng, -0.4, 0.4) + (i - 2) * 0.5;
      ctx.beginPath();
      ctx.moveTo(planet.x + Math.sin(a) * r * 0.2, planet.y - r * 0.4);
      ctx.lineTo(planet.x + Math.sin(a + 0.3) * r * 0.7, planet.y + r * 0.75);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(planet.x + range(rng, -0.6, 0.6) * r, planet.y + range(rng, -0.3, 0.6) * r, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Emberfall, the volcanic world: glowing lava fissures on dark ash. */
export function drawEmberfallLava(ctx, planet) {
  const r = planet.radius;
  const rng = mulberry32(planet.id * 97 + 23);
  clipped(ctx, planet, () => {
    ctx.strokeStyle = 'rgba(255, 140, 60, 0.9)';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(255, 120, 40, 0.9)';
    ctx.shadowBlur = 6;
    for (let i = 0; i < 4; i += 1) {
      let x = planet.x + range(rng, -0.7, 0.7) * r;
      let y = planet.y + range(rng, -0.7, -0.2) * r;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 4; j += 1) {
        x += range(rng, -0.25, 0.25) * r;
        y += range(rng, 0.15, 0.35) * r;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 200, 90, 0.95)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(planet.x + range(rng, -0.5, 0.5) * r, planet.y + range(rng, -0.5, 0.5) * r, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Kestrel's Rest: thin green haze, soft cloud wisps over a pale world. */
export function drawKestrelHaze(ctx, planet) {
  const r = planet.radius;
  const rng = mulberry32(planet.id * 97 + 37);
  clipped(ctx, planet, () => {
    ctx.strokeStyle = 'rgba(230, 255, 230, 0.5)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i += 1) {
      const y = planet.y + range(rng, -0.55, 0.55) * r;
      ctx.beginPath();
      ctx.moveTo(planet.x - r * 0.85, y);
      ctx.quadraticCurveTo(planet.x, y + range(rng, -0.2, 0.2) * r, planet.x + r * 0.85, y + range(rng, -0.15, 0.15) * r);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(196, 232, 196, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(planet.x + range(rng, -0.5, 0.5) * r, planet.y + range(rng, -0.4, 0.4) * r, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Nadir's Veil: a dark relic world, its glyph ring glowing violet. */
export function drawNadirRelic(ctx, planet) {
  const r = planet.radius;
  clipped(ctx, planet, () => {
    ctx.fillStyle = 'rgba(211, 179, 247, 0.9)';
    ctx.shadowColor = 'rgba(160, 111, 216, 1)';
    ctx.shadowBlur = 8;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(planet.x + Math.cos(a) * r * 0.58, planet.y + Math.sin(a) * r * 0.58, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(211, 179, 247, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, r * 0.58, 0, Math.PI * 2);
    ctx.stroke();
  });
}

/** Solace: crystal fields, bright facets that catch the light. */
export function drawSolaceCrystal(ctx, planet) {
  const r = planet.radius;
  const rng = mulberry32(planet.id * 97 + 53);
  clipped(ctx, planet, () => {
    for (let i = 0; i < 6; i += 1) {
      const cx = planet.x + range(rng, -0.6, 0.6) * r;
      const cy = planet.y + range(rng, -0.6, 0.6) * r;
      const s = range(rng, 0.14, 0.3) * r;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(230, 255, 252, 0.75)' : 'rgba(165, 236, 230, 0.6)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - s);
      ctx.lineTo(cx + s * 0.7, cy + s * 0.5);
      ctx.lineTo(cx - s * 0.7, cy + s * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  });
}

/** Draw the surface that belongs to this planet's `art`, or nothing. */
export function drawPlanetSurface(ctx, planet) {
  if (planet.art === 'bands') drawAureliaBands(ctx, planet);
  else if (planet.art === 'ice') drawThalassaIce(ctx, planet);
  else if (planet.art === 'lava') drawEmberfallLava(ctx, planet);
  else if (planet.art === 'haze') drawKestrelHaze(ctx, planet);
  else if (planet.art === 'relic') drawNadirRelic(ctx, planet);
  else if (planet.art === 'crystal') drawSolaceCrystal(ctx, planet);
}
