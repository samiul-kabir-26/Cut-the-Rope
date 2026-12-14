import assert from 'node:assert/strict';
import { STAGE, LEVELS } from '../js/levels.js';
import { CutRopeEngine } from '../js/engine.js';

let checks = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  checks += 1;
};

// 1. Validate all 8 levels
ok(LEVELS.length === 8, '8 levels defined');
for (const lvl of LEVELS) {
  ok(lvl.stars.length === 3, `Level ${lvl.id} has 3 stars`);
  ok(lvl.ropes.length >= 1, `Level ${lvl.id} has at least 1 rope`);
  ok(lvl.goal.x > 20 && lvl.goal.x < STAGE.width - 20, `Level ${lvl.id} goal within stage`);
}

// 2. Simulate Level 1 solve: cut single rope -> collect 3 stars -> Munchy eats candy
const e1 = new CutRopeEngine(0);
const cuts = e1.swipeCut(180, 140, 300, 140);
ok(cuts === 1, 'Level 1 rope cut by swipe');
for (let i = 0; i < 180 && e1.status === 'playing'; i++) {
  e1.step(1 / 60);
}
ok(e1.status === 'won', `Level 1 won after cutting rope (status=${e1.status})`);
ok(e1.starsCollected === 3, `Level 1 collected all 3 stars (got ${e1.starsCollected})`);

// 3. Simulate Level 3 Bubble lift and pop
const e3 = new CutRopeEngine(2);
e3.swipeCut(100, 140, 200, 140);
for (let i = 0; i < 120; i++) e3.step(1 / 60);
ok(e3.candy.bubble !== null, 'Candy entered waiting bubble in Level 3');
const yBeforeRise = e3.candy.y;
for (let i = 0; i < 40; i++) e3.step(1 / 60);
ok(e3.candy.y < yBeforeRise, 'Bubble lifts candy upward');
const tapped = e3.tapAt(e3.candy.x, e3.candy.y);
ok(tapped === 'bubble' && e3.candy.bubble === null, 'Tapping bubble pops it');

// 4. Simulate Spike hazard loss
const e6 = new CutRopeEngine(5);
e6.candy.x = 235;
e6.candy.y = 375;
e6.candy.oldX = 235;
e6.candy.oldY = 375;
e6.ropes = [];
e6.step(1 / 60);
ok(e6.status === 'lost', 'Touching spike triggers lost status');

console.log(`Cut the Rope engine tests passed (${checks} checks).`);
