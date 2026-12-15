// ==================== CACTUS SURVIVOR — MOTEUR ====================
// 1 seul fichier pour tout le jeu. Les images viennent de config.js.

(function () {
  'use strict';

  const CFG = window.CONFIG;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  // ==================== CHARGEMENT DES IMAGES ====================
  const images = {}; // { key: Image }
  let loadedCount = 0;
  const totalImages = Object.keys(CFG.IMAGES).length;

  function loadAllImages() {
    return Promise.all(Object.entries(CFG.IMAGES).map(([key, path]) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => { images[key] = img; loadedCount++; resolve(); };
        img.onerror = () => { images[key] = null; loadedCount++; resolve(); };
        img.src = path;
      });
    }));
  }

  // ==================== ÉTAT GLOBAL ====================
  let viewW = 480, viewH = 270;
  let state = 'menu'; // 'menu' | 'playing' | 'levelup' | 'gameover' | 'victory'
  let gameTime = 0;
  let kills = 0;
  let screenShake = 0;
  let pendingLevelUps = 0;

  const camera = { x: 0, y: 0 };
  const keys = {};
  const joystick = { active: false, touchId: null, sx: 0, sy: 0, dx: 0, dy: 0, maxR: 40 };

  let player = null;
  let enemies = [];
  let projectiles = [];
  let pickups = [];
  let particles = [];
  let damageNumbers = [];
  let dust = [];
  let boss = null;
  let nextBossTime = CFG.BOSS_INTERVAL;
  let spawnTimer = 0;

  // ==================== AUDIO ====================
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  }
  function beep(freq, dur, type, vol) {
    if (!audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.05, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    } catch (e) {}
  }
  const sfx = {
    shoot: () => beep(900, 0.04, 'square', 0.02),
    hit:   () => beep(180, 0.06, 'square', 0.03),
    hurt:  () => beep(120, 0.15, 'sawtooth', 0.05),
    pickup:() => beep(1200, 0.05, 'sine', 0.03),
    levelUp:() => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.1, 'square', 0.04), i * 60)),
    death: () => { beep(300, 0.15, 'sawtooth', 0.05); setTimeout(() => beep(150, 0.35, 'square', 0.04), 120); },
  };

  // ==================== SPRITES ====================
  function getSprite(key) {
    const img = images[key];
    if (img) return { img };
    const fb = window.SPRITE_FALLBACKS[key];
    if (fb) return { fallback: fb };
    return null;
  }

  function getPlayerSprite(character, dir, frame) {
    const key = `player_${character}_${dir}_${frame}`;
    return getSprite(key) || getSprite(`player_${character}_${dir}_${1 - frame}`);
  }

  function drawSprite(spr, x, y, w, h) {
    if (!spr) return;
    if (spr.img) {
      ctx.drawImage(spr.img, x, y, w || spr.img.width, h || spr.img.height);
      return;
    }
    const f = spr.fallback;
    if (!f) return;
    ctx.fillStyle = f.color;
    const fw = w || f.w, fh = h || f.h;
    const cx = x + fw / 2, cy = y + fh / 2;
    if (f.shape === 'circle') {
      ctx.beginPath(); ctx.arc(cx, cy, fw / 2, 0, Math.PI * 2); ctx.fill();
    } else if (f.shape === 'ellipse') {
      ctx.beginPath(); ctx.ellipse(cx, cy, fw / 2, fh / 2, 0, 0, Math.PI * 2); ctx.fill();
    } else if (f.shape === 'capsule') {
      ctx.beginPath(); ctx.ellipse(cx, cy, fw / 2, fh / 2, 0, 0, Math.PI * 2); ctx.fill();
    } else if (f.shape === 'diamond') {
      ctx.beginPath(); ctx.moveTo(cx, cy - fh / 2); ctx.lineTo(cx + fw / 2, cy);
      ctx.lineTo(cx, cy + fh / 2); ctx.lineTo(cx - fw / 2, cy); ctx.closePath(); ctx.fill();
    } else if (f.shape === 'tuft') {
      ctx.fillRect(cx - 1, cy, 2, fh); ctx.fillRect(cx - fw / 2, cy + 2, 2, fh * 0.6);
      ctx.fillRect(cx + fw / 2 - 2, cy + 1, 2, fh * 0.7);
    } else if (f.shape === 'dots') {
      ctx.fillRect(cx - fw / 2, cy - 1, 2, 2); ctx.fillRect(cx + fw / 2 - 2, cy + 1, 2, 2);
    } else
