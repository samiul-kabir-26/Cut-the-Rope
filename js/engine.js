import { STAGE, LEVELS } from './levels.js';

export const CANDY_RADIUS = 20;
export const GOAL_RADIUS = 38;
export const STAR_RADIUS = 19;
export const BUBBLE_RADIUS = 28;
export const CUSHION_RADIUS = 28;

const GRAVITY = 880;
const BUBBLE_BUOYANCY = -300;
const SUBSTEPS = 3;
const SOLVER_ITERS = 16;

export function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const ccw = (p1x, p1y, p2x, p2y, p3x, p3y) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

export function pointSegmentDistSq(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) return (px - ax) ** 2 + (py - ay) ** 2;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  const cx = ax + t * vx;
  const cy = ay + t * vy;
  return (px - cx) ** 2 + (py - cy) ** 2;
}

function createRope(ax, ay, tx, ty, length) {
  const segments = Math.max(8, Math.round(length / 13));
  const segLen = length / segments;
  const nodes = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = ax + (tx - ax) * t;
    const y = ay + (ty - ay) * t;
    nodes.push({ x, y, oldX: x, oldY: y });
  }
  return {
    ax,
    ay,
    segLen,
    nodes,
    cut: false,
    cutIndex: -1,
    fade: 1,
    tension: 0
  };
}

export class CutRopeEngine {
  constructor(levelIndex = 0) {
    this.loadLevel(levelIndex);
  }

  loadLevel(index) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = idx;
    this.level = LEVELS[idx];
    this.status = 'playing'; // 'playing' | 'won' | 'lost'
    this.elapsed = 0;
    this.starsCollected = 0;
    this.cuts = 0;

    this.candy = {
      x: this.level.candy.x,
      y: this.level.candy.y,
      oldX: this.level.candy.x,
      oldY: this.level.candy.y,
      angle: 0,
      omega: 0,
      bubble: null
    };

    this.goal = {
      x: this.level.goal.x,
      y: this.level.goal.y,
      chompTimer: 0,
      mouthOpen: 0
    };

    this.ropes = this.level.ropes.map(r =>
      createRope(r.ax, r.ay, this.candy.x, this.candy.y, r.length)
    );

    this.stars = this.level.stars.map((s, i) => ({
      x: s.x,
      y: s.y,
      collected: false,
      phase: i * 1.3
    }));

    this.bubbles = this.level.bubbles.map(b => ({
      x: b.x,
      y: b.y,
      state: 'waiting', // 'waiting' | 'carrying' | 'popped'
      phase: Math.random() * Math.PI * 2
    }));

    this.cushions = this.level.cushions.map(c => ({
      x: c.x,
      y: c.y,
      dir: c.dir || 'right',
      squeeze: 0,
      cooldown: 0
    }));

    this.hooks = this.level.hooks.map(h => ({
      x: h.x,
      y: h.y,
      radius: h.radius,
      used: false
    }));

    this.bumpers = this.level.bumpers.map(b => ({
      ...b,
      bounceAnim: 0
    }));

    this.spikes = this.level.spikes.map(s => ({ ...s }));

    this.particles = [];
    this.gusts = [];
    this.swipeTrail = [];
  }

  swipeCut(x1, y1, x2, y2) {
    if (this.status !== 'playing') return 0;
    let cutCount = 0;
    for (const rope of this.ropes) {
      if (rope.cut) continue;
      for (let i = 0; i < rope.nodes.length - 1; i++) {
        const a = rope.nodes[i];
        const b = rope.nodes[i + 1];
        if (segmentsIntersect(x1, y1, x2, y2, a.x, a.y, b.x, b.y)) {
          rope.cut = true;
          rope.cutIndex = i;
          cutCount += 1;
          this.cuts += 1;
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          this.spawnSparkles(mx, my, '#f7d794', 7);
          break;
        }
      }
    }
    return cutCount;
  }

  tapAt(x, y) {
    if (this.status !== 'playing') return null;

    // 1. Tap carrying bubble to pop it
    if (this.candy.bubble) {
      const d = Math.hypot(x - this.candy.x, y - this.candy.y);
      if (d <= BUBBLE_RADIUS + 20) {
        this.popActiveBubble();
        return 'bubble';
      }
    }

    // 2. Tap air cushion to blast air gust
    for (const c of this.cushions) {
      const d = Math.hypot(x - c.x, y - c.y);
      if (d <= CUSHION_RADIUS + 18 && c.cooldown <= 0) {
        this.triggerCushion(c);
        return 'cushion';
      }
    }

    return null;
  }

  popActiveBubble() {
    if (!this.candy.bubble) return;
    this.candy.bubble.state = 'popped';
    this.candy.bubble = null;
    this.spawnSparkles(this.candy.x, this.candy.y, '#a8e6ff', 14);
  }

  triggerCushion(c) {
    c.squeeze = 1;
    c.cooldown = 0.25;

    const dirs = {
      right: [1, 0],
      left: [-1, 0],
      up: [0, -1],
      down: [0, 1]
    };
    const [dx, dy] = dirs[c.dir] || [1, 0];

    // Spawn visual wind gust
    for (let i = 0; i < 6; i++) {
      this.gusts.push({
        x: c.x + dx * (22 + i * 10),
        y: c.y + dy * (22 + i * 10) + (Math.random() - 0.5) * 18,
        vx: dx * (340 + Math.random() * 140),
        vy: dy * (340 + Math.random() * 140),
        life: 0.34,
        maxLife: 0.34
      });
    }

    // Apply impulse if candy is within the gust cone
    const relX = this.candy.x - c.x;
    const relY = this.candy.y - c.y;
    const along = relX * dx + relY * dy;
    const perp = Math.abs(relX * -dy + relY * dx);
    if (along > -25 && along < 245 && perp < 86) {
      const falloff = 1 - Math.max(0, along) / 280;
      const strength = 8.4 * falloff;
      this.candy.oldX -= dx * strength;
      this.candy.oldY -= dy * strength - 1.2;
    }
  }

  step(dt) {
    const clampedDt = Math.min(dt, 0.033);
    this.elapsed += clampedDt;

    this.updateVfx(clampedDt);

    for (const c of this.cushions) {
      if (c.squeeze > 0) c.squeeze = Math.max(0, c.squeeze - clampedDt * 5);
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - clampedDt);
    }
    for (const b of this.bumpers) {
      if (b.bounceAnim > 0) b.bounceAnim = Math.max(0, b.bounceAnim - clampedDt * 5);
    }

    if (this.status !== 'playing') {
      if (this.goal.chompTimer > 0) this.goal.chompTimer += clampedDt;
      return;
    }

    const subDt = clampedDt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s++) {
      this.stepPhysics(subDt);
    }

    // Update Munchy excitement based on candy proximity
    const distToGoal = Math.hypot(this.candy.x - this.goal.x, this.candy.y - this.goal.y);
    const targetOpen = distToGoal < 135 ? 1 : 0;
    this.goal.mouthOpen += (targetOpen - this.goal.mouthOpen) * Math.min(1, clampedDt * 12);

    // Check game outcomes
    this.checkInteractions();
  }

  stepPhysics(dt) {
    const dtSq = dt * dt;
    const damping = this.candy.bubble ? 0.985 : 0.9965;
    const accelY = this.candy.bubble ? BUBBLE_BUOYANCY : GRAVITY;

    // 1. Integrate candy
    const vx = (this.candy.x - this.candy.oldX) * damping;
    const vy = (this.candy.y - this.candy.oldY) * damping;
    this.candy.oldX = this.candy.x;
    this.candy.oldY = this.candy.y;
    this.candy.x += vx;
    this.candy.y += vy + accelY * dtSq;
    this.candy.angle += vx * 0.02;

    // Keep inside side walls gently
    if (this.candy.x < CANDY_RADIUS + 14) {
      this.candy.x = CANDY_RADIUS + 14;
      this.candy.oldX = this.candy.x + vx * 0.4;
    } else if (this.candy.x > STAGE.width - CANDY_RADIUS - 14) {
      this.candy.x = STAGE.width - CANDY_RADIUS - 14;
      this.candy.oldX = this.candy.x + vx * 0.4;
    }
    if (this.candy.bubble && this.candy.y < CANDY_RADIUS + 36) {
      this.candy.y = CANDY_RADIUS + 36;
      this.candy.oldY = this.candy.y;
    }

    // 2. Integrate rope nodes
    for (const rope of this.ropes) {
      if (rope.cut) {
        rope.fade = Math.max(0, rope.fade - dt * 1.4);
      }
      for (let i = 1; i < rope.nodes.length; i++) {
        const n = rope.nodes[i];
        const nvx = (n.x - n.oldX) * 0.99;
        const nvy = (n.y - n.oldY) * 0.99;
        n.oldX = n.x;
        n.oldY = n.y;
        n.x += nvx;
        n.y += nvy + GRAVITY * dtSq;
      }
    }

    // 3. Solve rope constraints
    for (let iter = 0; iter < SOLVER_ITERS; iter++) {
      for (const rope of this.ropes) {
        rope.nodes[0].x = rope.ax;
        rope.nodes[0].y = rope.ay;

        const last = rope.nodes.length - 1;
        if (!rope.cut) {
          // Couple final rope node with candy (candy weight 4 vs node weight 1)
          const endNode = rope.nodes[last];
          const mx = (endNode.x + this.candy.x * 4) / 5;
          const my = (endNode.y + this.candy.y * 4) / 5;
          endNode.x = mx;
          endNode.y = my;
          this.candy.x = mx;
          this.candy.y = my;
        }

        for (let i = 0; i < last; i++) {
          if (rope.cut && i === rope.cutIndex) continue;
          const a = rope.nodes[i];
          const b = rope.nodes[i + 1];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.0001;
          const diff = (dist - rope.segLen) / dist;

          if (i === 0) {
            b.x -= dx * diff;
            b.y -= dy * diff;
          } else if (!rope.cut && i + 1 === last) {
            // Pull mostly on the node, partially on the candy
            a.x += dx * diff * 0.72;
            a.y += dy * diff * 0.72;
            b.x -= dx * diff * 0.28;
            b.y -= dy * diff * 0.28;
            this.candy.x = b.x;
            this.candy.y = b.y;
          } else {
            a.x += dx * diff * 0.5;
            a.y += dy * diff * 0.5;
            b.x -= dx * diff * 0.5;
            b.y -= dy * diff * 0.5;
          }
        }
      }
    }

    // Measure rope tension for visual stretch feedback
    for (const rope of this.ropes) {
      if (rope.cut) {
        rope.tension = 0;
        continue;
      }
      const end = rope.nodes[rope.nodes.length - 1];
      const maxLen = rope.segLen * (rope.nodes.length - 1);
      const actual = Math.hypot(end.x - rope.ax, end.y - rope.ay);
      rope.tension = Math.max(0, Math.min(1, (actual / maxLen - 0.92) / 0.14));
    }

    // 4. Bumper collisions
    for (const b of this.bumpers) {
      const half = b.width * 0.5;
      const cos = Math.cos(b.angle);
      const sin = Math.sin(b.angle);
      const ax = b.x - cos * half;
      const ay = b.y - sin * half;
      const bx = b.x + cos * half;
      const by = b.y + sin * half;

      const dSq = pointSegmentDistSq(this.candy.x, this.candy.y, ax, ay, bx, by);
      const hitR = CANDY_RADIUS + 8;
      if (dSq < hitR * hitR) {
        // Normal pointing upward-ish
        let nx = sin;
        let ny = -cos;
        if (ny > 0) {
          nx = -nx;
          ny = -ny;
        }
        const curVx = this.candy.x - this.candy.oldX;
        const curVy = this.candy.y - this.candy.oldY;
        const vn = curVx * nx + curVy * ny;
        if (vn < 0) {
          const d = Math.sqrt(dSq) || 1;
          const push = hitR - d + 1;
          this.candy.x += nx * push;
          this.candy.y += ny * push;
          const bounce = -1.95 * vn;
          const rvx = curVx + nx * bounce + nx * 1.4;
          const rvy = curVy + ny * bounce + ny * 1.4;
          this.candy.oldX = this.candy.x - rvx;
          this.candy.oldY = this.candy.y - rvy;
          b.bounceAnim = 1;
          this.spawnSparkles(this.candy.x, this.candy.y, '#ff9f43', 8);
        }
      }
    }
  }

  checkInteractions() {
    const cx = this.candy.x;
    const cy = this.candy.y;

    // Collect stars
    for (const s of this.stars) {
      if (s.collected) continue;
      if (Math.hypot(cx - s.x, cy - s.y) <= CANDY_RADIUS + STAR_RADIUS) {
        s.collected = true;
        this.starsCollected += 1;
        this.spawnSparkles(s.x, s.y, '#ffd43b', 16);
      }
    }

    // Enter waiting bubble
    if (!this.candy.bubble) {
      for (const b of this.bubbles) {
        if (b.state !== 'waiting') continue;
        if (Math.hypot(cx - b.x, cy - b.y) <= CANDY_RADIUS + BUBBLE_RADIUS * 0.75) {
          b.state = 'carrying';
          this.candy.bubble = b;
          this.spawnSparkles(b.x, b.y, '#a8e6ff', 10);
          break;
        }
      }
    }

    // Auto-Hook Ring catch
    for (const h of this.hooks) {
      if (h.used) continue;
      const d = Math.hypot(cx - h.x, cy - h.y);
      if (d <= h.radius) {
        h.used = true;
        this.ropes.push(createRope(h.x, h.y, cx, cy, Math.max(48, d)));
        this.spawnSparkles(h.x, h.y, '#ffeaa7', 10);
      }
    }

    // Spike hazard
    for (const sp of this.spikes) {
      if (pointSegmentDistSq(cx, cy, sp.x1, sp.y1, sp.x2, sp.y2) <= (CANDY_RADIUS + 7) ** 2) {
        this.status = 'lost';
        this.spawnSparkles(cx, cy, '#ff4d4d', 22);
        return;
      }
    }

    // Munchy goal reached!
    if (Math.hypot(cx - this.goal.x, cy - this.goal.y) <= GOAL_RADIUS + CANDY_RADIUS * 0.45) {
      this.status = 'won';
      this.goal.chompTimer = 0.01;
      this.candy.bubble = null;
      this.spawnSparkles(this.goal.x, this.goal.y - 10, '#5cd65c', 18);
      this.spawnSparkles(this.goal.x, this.goal.y - 10, '#ffd43b', 16);
      return;
    }

    // Out of bounds
    if (cy > STAGE.height + 55 || cy < -120) {
      this.status = 'lost';
    }
  }

  spawnSparkles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 3 + Math.random() * 3.5,
        color,
        life: 0.42 + Math.random() * 0.25,
        maxLife: 0.65
      });
    }
  }

  updateVfx(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += 320 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);

    for (const g of this.gusts) {
      g.life -= dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
    }
    this.gusts = this.gusts.filter(g => g.life > 0);

    for (const s of this.swipeTrail) {
      s.life -= dt;
    }
    this.swipeTrail = this.swipeTrail.filter(s => s.life > 0);
  }
}
