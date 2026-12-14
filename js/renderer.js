import { STAGE } from './levels.js';
import { CANDY_RADIUS, STAR_RADIUS, BUBBLE_RADIUS, CUSHION_RADIUS } from './engine.js';

export function renderStage(ctx, engine, dpr = 1) {
  const W = STAGE.width;
  const H = STAGE.height;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  drawCardboardBox(ctx, W, H);
  drawHooks(ctx, engine);
  drawSpikes(ctx, engine);
  drawBumpers(ctx, engine);
  drawMunchy(ctx, engine);
  drawStars(ctx, engine);
  drawRopes(ctx, engine);
  drawCushions(ctx, engine);
  drawCandy(ctx, engine);
  drawBubbles(ctx, engine);
  drawGusts(ctx, engine);
  drawParticles(ctx, engine);
  drawSwipeTrail(ctx, engine);
}

function drawCardboardBox(ctx, W, H) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#e6c291');
  bg.addColorStop(0.55, '#d5a870');
  bg.addColorStop(1, '#ba884e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Corrugated cardboard subtle vertical ribs
  ctx.fillStyle = 'rgba(130, 82, 34, 0.055)';
  for (let x = 0; x < W; x += 14) {
    ctx.fillRect(x, 0, 6, H);
  }

  // Soft warm spotlight behind Munchy & play area
  const spot = ctx.createRadialGradient(W * 0.5, H * 0.42, 30, W * 0.5, H * 0.48, 340);
  spot.addColorStop(0, 'rgba(255, 245, 218, 0.42)');
  spot.addColorStop(1, 'rgba(255, 245, 218, 0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);

  // Stitched inner border
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 74, 30, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 7]);
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.setLineDash([]);
  ctx.restore();

  // Cardboard corner tape strips
  ctx.save();
  ctx.fillStyle = 'rgba(245, 224, 175, 0.48)';
  ctx.strokeStyle = 'rgba(160, 118, 65, 0.35)';
  ctx.lineWidth = 1;
  [
    [22, 16, -0.45],
    [W - 22, 16, 0.45]
  ].forEach(([tx, ty, rot]) => {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.fillRect(-26, -8, 52, 16);
    ctx.strokeRect(-26, -8, 52, 16);
    ctx.restore();
  });
  ctx.restore();
}

function drawHooks(ctx, engine) {
  for (const h of engine.hooks) {
    ctx.save();
    ctx.strokeStyle = h.used ? 'rgba(92, 214, 92, 0.55)' : 'rgba(255, 244, 196, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pin mount
    ctx.fillStyle = h.used ? '#5cd65c' : '#ffeaa7';
    ctx.strokeStyle = '#6e451d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6e451d';
    ctx.beginPath();
    ctx.arc(h.x, h.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRopes(ctx, engine) {
  for (const rope of engine.ropes) {
    if (rope.fade <= 0.02) continue;

    ctx.save();
    ctx.globalAlpha = rope.fade;

    // Draw pin at anchor
    ctx.fillStyle = '#e8b976';
    ctx.strokeStyle = '#5c3513';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(rope.ax, rope.ay, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5c3513';
    ctx.beginPath();
    ctx.arc(rope.ax, rope.ay, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Draw rope segments (if cut, draw two detached halves!)
    const drawChain = (startIdx, endIdx) => {
      if (endIdx <= startIdx) return;
      // Outer rope stroke
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = rope.tension > 0.6
        ? `rgb(${Math.round(138 + rope.tension * 95)}, ${Math.round(86 - rope.tension * 30)}, 40)`
        : '#73451d';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(rope.nodes[startIdx].x, rope.nodes[startIdx].y);
      for (let i = startIdx + 1; i <= endIdx; i++) {
        ctx.lineTo(rope.nodes[i].x, rope.nodes[i].y);
      }
      ctx.stroke();

      // Inner warm braided highlight
      ctx.strokeStyle = '#d49a59';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    if (!rope.cut) {
      drawChain(0, rope.nodes.length - 1);
    } else {
      drawChain(0, rope.cutIndex);
      drawChain(rope.cutIndex + 1, rope.nodes.length - 1);
    }

    ctx.restore();
  }
}

function drawCandy(ctx, engine) {
  if (engine.status === 'won' && engine.goal.chompTimer > 0.12) return;
  if (engine.status === 'lost') return;

  const { x, y, angle } = engine.candy;
  const r = CANDY_RADIUS;

  ctx.save();
  ctx.translate(x, y);

  // Soft shadow
  ctx.fillStyle = 'rgba(70, 38, 12, 0.22)';
  ctx.beginPath();
  ctx.arc(3, 5, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(angle);

  // Cream candy base
  const baseGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
  baseGrad.addColorStop(0, '#fff9f2');
  baseGrad.addColorStop(0.75, '#f8dcc0');
  baseGrad.addColorStop(1, '#d9a477');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Swirl peppermint stripes clipped inside sphere
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#e63946';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 2) * i);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(r * 0.55, -r * 0.25, r * 1.15, r * 0.3);
    ctx.lineTo(r * 1.15, r * 0.78);
    ctx.quadraticCurveTo(r * 0.45, r * 0.28, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Glossy candy shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.36, r * 0.32, r * 0.16, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp caramel rim
  ctx.strokeStyle = '#8c232d';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawBubbles(ctx, engine) {
  for (const b of engine.bubbles) {
    if (b.state === 'popped') continue;
    const bx = b.state === 'carrying' ? engine.candy.x : b.x;
    const by = b.state === 'carrying' ? engine.candy.y : b.y + Math.sin(engine.elapsed * 3 + b.phase) * 4;
    const r = BUBBLE_RADIUS;

    ctx.save();
    ctx.translate(bx, by);

    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
    grad.addColorStop(0.65, 'rgba(135, 224, 255, 0.22)');
    grad.addColorStop(1, 'rgba(180, 240, 255, 0.55)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(235, 252, 255, 0.88)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Iridescent highlight arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.76, Math.PI * 1.12, Math.PI * 1.48);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(r * 0.42, -r * 0.4, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawStars(ctx, engine) {
  for (const s of engine.stars) {
    if (s.collected) continue;
    const bob = Math.sin(engine.elapsed * 3.5 + s.phase) * 3.5;
    const rot = Math.sin(engine.elapsed * 2 + s.phase) * 0.12;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.rotate(rot);

    // Warm golden glow
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, STAR_RADIUS * 1.5);
    glow.addColorStop(0, 'rgba(255, 224, 102, 0.52)');
    glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, STAR_RADIUS * 1.5, 0, Math.PI * 2);
    ctx.fill();

    drawStarPath(ctx, STAR_RADIUS, STAR_RADIUS * 0.46, 5);
    const sg = ctx.createLinearGradient(0, -STAR_RADIUS, 0, STAR_RADIUS);
    sg.addColorStop(0, '#fff3b0');
    sg.addColorStop(0.5, '#ffd43b');
    sg.addColorStop(1, '#f08c00');
    ctx.fillStyle = sg;
    ctx.fill();

    ctx.strokeStyle = '#9c5600';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.restore();
  }
}

export function drawStarPath(ctx, outerR, innerR, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (Math.PI * i) / points;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawCushions(ctx, engine) {
  for (const c of engine.cushions) {
    ctx.save();
    ctx.translate(c.x, c.y);

    const rotMap = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
    ctx.rotate(rotMap[c.dir] || 0);

    const sq = 1 - c.squeeze * 0.22;
    ctx.scale(sq, 1 / sq);

    // Nozzle pointing right
    ctx.fillStyle = '#495057';
    ctx.strokeStyle = '#212529';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(10, -9, 18, 18, 4);
    ctx.fill();
    ctx.stroke();

    // Rubber puffer bulb
    const grad = ctx.createRadialGradient(-6, -6, 4, 0, 0, CUSHION_RADIUS);
    grad.addColorStop(0, '#ff8787');
    grad.addColorStop(0.65, '#3b82f6');
    grad.addColorStop(1, '#1d4ed8');
    // Actually warm sky-blue & brass bellows
    const blueGrad = ctx.createRadialGradient(-7, -7, 3, -2, 0, CUSHION_RADIUS);
    blueGrad.addColorStop(0, '#93c5fd');
    blueGrad.addColorStop(0.55, '#3b82f6');
    blueGrad.addColorStop(1, '#1e40af');

    ctx.fillStyle = blueGrad;
    ctx.strokeStyle = '#172554';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-4, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.beginPath();
    ctx.ellipse(-10, -8, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Tiny wind arrow icon
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(2, 0);
    ctx.lineTo(-2, -4);
    ctx.moveTo(2, 0);
    ctx.lineTo(-2, 4);
    ctx.stroke();

    ctx.restore();
  }
}

function drawBumpers(ctx, engine) {
  for (const b of engine.bumpers) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    const pop = 1 + b.bounceAnim * 0.16;
    ctx.scale(pop, pop);

    ctx.fillStyle = '#ff9f43';
    ctx.strokeStyle = '#7c3f00';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-b.width * 0.5, -8, b.width, 16, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe0b2';
    ctx.beginPath();
    ctx.roundRect(-b.width * 0.42, -5, b.width * 0.84, 5, 3);
    ctx.fill();
    ctx.restore();
  }
}

function drawSpikes(ctx, engine) {
  for (const sp of engine.spikes) {
    const dx = sp.x2 - sp.x1;
    const dy = sp.y2 - sp.y1;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(sp.x1, sp.y1);
    ctx.rotate(ang);

    // Metallic beam
    ctx.fillStyle = '#495057';
    ctx.strokeStyle = '#212529';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(0, -5, len, 10, 4);
    ctx.fill();
    ctx.stroke();

    // Sharp saw teeth along top and bottom
    ctx.fillStyle = '#dee2e6';
    const step = 14;
    for (let x = 6; x < len - 6; x += step) {
      ctx.beginPath();
      ctx.moveTo(x - 5, -5);
      ctx.lineTo(x, -14);
      ctx.lineTo(x + 5, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x - 5, 5);
      ctx.lineTo(x, 14);
      ctx.lineTo(x + 5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawMunchy(ctx, engine) {
  const { x, y, mouthOpen, chompTimer } = engine.goal;
  const r = 36;
  const happy = engine.status === 'won';
  const bounce = happy ? Math.abs(Math.sin(chompTimer * 12)) * 6 : Math.sin(engine.elapsed * 2.6) * 1.5;

  ctx.save();
  ctx.translate(x, y - bounce);

  // Pedestal cushion
  ctx.fillStyle = '#8b5e34';
  ctx.strokeStyle = '#4e2f14';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, r + 4, 42, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Antenna / tuft
  ctx.strokeStyle = '#1f7a2d';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r + 3);
  ctx.quadraticCurveTo(-5, -r - 12, -10, -r - 14);
  ctx.stroke();
  ctx.fillStyle = '#70e85c';
  ctx.strokeStyle = '#1f7a2d';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-11, -r - 14, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Body sphere
  const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 6, 0, 0, r * 1.05);
  bodyGrad.addColorStop(0, '#9cf57a');
  bodyGrad.addColorStop(0.55, '#4ed442');
  bodyGrad.addColorStop(1, '#208a2a');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#165e1d';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 118, 140, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-22, 4, 6.5, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(22, 4, 6.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes tracking candy!
  const lookAng = Math.atan2(engine.candy.y - y, engine.candy.x - x);
  const px = Math.cos(lookAng) * 3;
  const py = Math.sin(lookAng) * 3;

  [-13, 13].forEach(ex => {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#165e1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, -10, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (happy) {
      ctx.strokeStyle = '#1c3b1e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ex, -8, 4.8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(ex + px, -10 + py, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + px - 1.5, -11.5 + py, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Mouth (excited open or happy smile)
  const openAmt = happy ? Math.abs(Math.sin(chompTimer * 14)) * 0.65 + 0.2 : mouthOpen;
  if (openAmt > 0.12) {
    const mh = 6 + openAmt * 15;
    ctx.fillStyle = '#6e1423';
    ctx.strokeStyle = '#165e1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 12, 16, mh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute white teeth
    ctx.fillStyle = '#ffffff';
    [-8, 0, 8].forEach(tx => {
      ctx.beginPath();
      ctx.moveTo(tx - 3.5, 12 - mh + 1);
      ctx.lineTo(tx, 12 - mh + 6);
      ctx.lineTo(tx + 3.5, 12 - mh + 1);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    ctx.strokeStyle = '#165e1d';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 9, 12, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}

function drawGusts(ctx, engine) {
  for (const g of engine.gusts) {
    const alpha = Math.max(0, g.life / g.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha * 0.8;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x - g.vx * 0.04, g.y - g.vy * 0.04);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, engine) {
  for (const p of engine.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSwipeTrail(ctx, engine) {
  const pts = engine.swipeTrail;
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const alpha = Math.max(0, p1.life / 0.16);
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
    ctx.lineWidth = 4.5 * alpha + 1;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  ctx.restore();
}
