import { STAGE, LEVELS } from './levels.js';
import { CutRopeEngine } from './engine.js';
import { renderStage } from './renderer.js';

const SAVE_KEY = 'cut-the-rope.save.v1';

const SOUND = {
  ctx: null,
  enabled: true,
  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },
  tone(freq, dur, type = 'triangle', vol = 0.08, endFreq = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  },
  snip() {
    this.tone(720, 0.06, 'triangle', 0.06, 480);
  },
  star(count) {
    const pitch = [587.33, 739.99, 880][Math.min(2, Math.max(0, count - 1))];
    this.tone(pitch, 0.14, 'triangle', 0.085, pitch * 1.25);
  },
  pop() {
    this.tone(420, 0.08, 'sine', 0.075, 760);
  },
  gust() {
    this.tone(240, 0.14, 'sine', 0.065, 420);
  },
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      window.setTimeout(() => this.tone(f, 0.16, 'triangle', 0.08), idx * 75);
    });
  },
  lose() {
    [320, 260, 200].forEach((f, idx) => {
      window.setTimeout(() => this.tone(f, 0.15, 'sawtooth', 0.04), idx * 95);
    });
  }
};

function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return { starsByLevel: {}, score: 0 };
    const parsed = JSON.parse(raw);
    return {
      starsByLevel: parsed.starsByLevel && typeof parsed.starsByLevel === 'object' ? parsed.starsByLevel : {},
      score: Number(parsed.score) || 0
    };
  } catch {
    return { starsByLevel: {}, score: 0 };
  }
}

function writeSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* ignore in sandboxed iframes */
  }
}

class CutRopeApp {
  constructor() {
    this.save = loadSave();
    this.engine = new CutRopeEngine(0);
    this.pointer = { active: false, x: 0, y: 0, moved: false };
    this.outcomeHandled = false;
    this.prevStars = 0;
    this.lastTime = 0;
    this.sdk = null;
    this.sdkStarted = false;
    this.sdkCompleted = false;

    this.dom = {
      canvas: document.getElementById('gameCanvas'),
      hudLevel: document.getElementById('hudLevel'),
      hudTotalStars: document.getElementById('hudTotalStars'),
      hudScore: document.getElementById('hudScore'),
      levelName: document.getElementById('levelName'),
      levelHint: document.getElementById('levelHint'),
      liveStars: Array.from(document.querySelectorAll('#liveStars .star-dot')),
      retryBtn: document.getElementById('retryBtn'),
      levelsBtn: document.getElementById('levelsBtn'),
      soundBtn: document.getElementById('soundBtn'),
      winOverlay: document.getElementById('winOverlay'),
      winTitle: document.getElementById('winTitle'),
      winStars: document.getElementById('winStars'),
      winScore: document.getElementById('winScore'),
      replayStageBtn: document.getElementById('replayStageBtn'),
      nextLevelBtn: document.getElementById('nextLevelBtn'),
      loseOverlay: document.getElementById('loseOverlay'),
      tryAgainBtn: document.getElementById('tryAgainBtn'),
      levelsOverlay: document.getElementById('levelsOverlay'),
      closeLevelsBtn: document.getElementById('closeLevelsBtn'),
      levelsGrid: document.getElementById('levelsGrid')
    };

    this.ctx = this.dom.canvas.getContext('2d');
    this.initSDK();
    this.setupCanvas();
    this.bindEvents();
    this.syncHUD();
    this.renderLevelTiles();

    this.lastTime = performance.now();
    requestAnimationFrame(t => this.loop(t));
  }

  initSDK() {
    if (typeof window.PlatformGameSDK !== 'function' && !window.platformGame) return;
    try {
      this.sdk = window.platformGame || new window.PlatformGameSDK();
      window.platformGame = this.sdk;
      this.sdk.onReady(() => {
        if (!this.sdkStarted) {
          this.sdkStarted = true;
          this.sdk.start({ game: 'cut-the-rope' });
        }
      });
    } catch {
      this.sdk = null;
    }
  }

  setupCanvas() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dom.canvas.width = STAGE.width * this.dpr;
    this.dom.canvas.height = STAGE.height * this.dpr;
  }

  toStageCoords(clientX, clientY) {
    const rect = this.dom.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * STAGE.width,
      y: ((clientY - rect.top) / rect.height) * STAGE.height
    };
  }

  bindEvents() {
    this.dom.canvas.addEventListener('pointerdown', e => {
      const pt = this.toStageCoords(e.clientX, e.clientY);
      this.pointer = { active: true, x: pt.x, y: pt.y, moved: false };
      this.engine.swipeTrail.push({ x: pt.x, y: pt.y, life: 0.16 });

      if (this.sdk && !this.sdkStarted) {
        this.sdkStarted = true;
        this.sdk.start({ game: 'cut-the-rope' });
      }

      const tapped = this.engine.tapAt(pt.x, pt.y);
      if (tapped === 'bubble') SOUND.pop();
      else if (tapped === 'cushion') SOUND.gust();
    });

    this.dom.canvas.addEventListener('pointermove', e => {
      if (!this.pointer.active) return;
      const pt = this.toStageCoords(e.clientX, e.clientY);
      const d = Math.hypot(pt.x - this.pointer.x, pt.y - this.pointer.y);
      if (d > 3) {
        this.pointer.moved = true;
        const cutCount = this.engine.swipeCut(this.pointer.x, this.pointer.y, pt.x, pt.y);
        if (cutCount > 0) SOUND.snip();
        this.engine.swipeTrail.push({ x: pt.x, y: pt.y, life: 0.16 });
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
      }
    });

    const endSwipe = () => {
      this.pointer.active = false;
    };
    window.addEventListener('pointerup', endSwipe);
    window.addEventListener('pointercancel', endSwipe);

    window.addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (k === 'r') this.loadStage(this.engine.levelIndex);
      if (k === ' ' && this.engine.candy.bubble) {
        e.preventDefault();
        this.engine.popActiveBubble();
        SOUND.pop();
      }
    });

    this.dom.retryBtn.addEventListener('click', () => this.loadStage(this.engine.levelIndex));
    this.dom.replayStageBtn.addEventListener('click', () => this.loadStage(this.engine.levelIndex));
    this.dom.tryAgainBtn.addEventListener('click', () => this.loadStage(this.engine.levelIndex));

    this.dom.nextLevelBtn.addEventListener('click', () => {
      const nextIdx = (this.engine.levelIndex + 1) % LEVELS.length;
      this.loadStage(nextIdx);
    });

    this.dom.levelsBtn.addEventListener('click', () => {
      this.renderLevelTiles();
      this.dom.levelsOverlay.hidden = false;
    });
    this.dom.closeLevelsBtn.addEventListener('click', () => {
      this.dom.levelsOverlay.hidden = true;
    });

    this.dom.soundBtn.addEventListener('click', () => {
      SOUND.enabled = !SOUND.enabled;
      this.dom.soundBtn.textContent = SOUND.enabled ? '🔊' : '🔇';
    });

    window.addEventListener('resize', () => this.setupCanvas());
  }

  loadStage(index) {
    this.engine.loadLevel(index);
    this.outcomeHandled = false;
    this.prevStars = 0;
    this.dom.winOverlay.hidden = true;
    this.dom.loseOverlay.hidden = true;
    this.dom.levelsOverlay.hidden = true;
    this.syncHUD();
  }

  syncHUD() {
    const lvl = this.engine.level;
    const totalStars = Object.values(this.save.starsByLevel).reduce((sum, n) => sum + (Number(n) || 0), 0);
    this.dom.hudLevel.textContent = `${lvl.id} / ${LEVELS.length}`;
    this.dom.hudTotalStars.textContent = `${totalStars} / ${LEVELS.length * 3}`;
    this.dom.hudScore.textContent = this.save.score.toLocaleString('en-US');
    this.dom.levelName.textContent = `${lvl.id}. ${lvl.name}`;
    this.dom.levelHint.textContent = lvl.hint;

    this.dom.liveStars.forEach((el, idx) => {
      el.classList.toggle('earned', idx < this.engine.starsCollected);
    });
  }

  renderLevelTiles() {
    this.dom.levelsGrid.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-tile' + (idx === this.engine.levelIndex ? ' is-current' : '');
      const stars = this.save.starsByLevel[lvl.id] || 0;
      btn.innerHTML = `<strong>${lvl.id}</strong><span>${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>`;
      btn.addEventListener('click', () => this.loadStage(idx));
      this.dom.levelsGrid.appendChild(btn);
    });
  }

  loop(now) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.04);
    this.lastTime = now;

    this.engine.step(dt);

    if (this.engine.starsCollected > this.prevStars) {
      this.prevStars = this.engine.starsCollected;
      SOUND.star(this.prevStars);
      this.syncHUD();
    }

    if (!this.outcomeHandled && this.engine.status !== 'playing') {
      this.outcomeHandled = true;
      if (this.engine.status === 'won') {
        this.onWin();
      } else {
        SOUND.lose();
        this.dom.loseOverlay.hidden = false;
      }
    }

    renderStage(this.ctx, this.engine, this.dpr);
    requestAnimationFrame(t => this.loop(t));
  }

  onWin() {
    SOUND.win();
    const lvl = this.engine.level;
    const stars = this.engine.starsCollected;
    const stageScore = 100 + stars * 150;

    const prevBest = this.save.starsByLevel[lvl.id] || 0;
    if (stars > prevBest) {
      this.save.starsByLevel[lvl.id] = stars;
    }
    this.save.score += stageScore;
    writeSave(this.save);
    this.syncHUD();

    const isLast = this.engine.levelIndex === LEVELS.length - 1;
    this.dom.winTitle.textContent = isLast ? 'All Stages Complete!' : 'Level Cleared!';
    this.dom.winStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    this.dom.winScore.textContent = String(stageScore);
    this.dom.nextLevelBtn.textContent = isLast ? 'Play Again from Lv 1' : 'Next Level';
    this.dom.winOverlay.hidden = false;

    if (this.sdk) {
      this.sdk.levelCompleted({ level: lvl.id, stars, score: this.save.score });
      this.sdk.submitScore({ score: this.save.score, level: lvl.id });
      if (isLast && !this.sdkCompleted) {
        this.sdkCompleted = true;
        this.sdk.complete({ result: 'completed', score: this.save.score, level: lvl.id });
      }
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__cutTheRope = new CutRopeApp();
});
