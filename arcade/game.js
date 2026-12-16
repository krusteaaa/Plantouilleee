// ==================== CACTUS SURVIVOR — MOTEUR ====================
(function () {
  'use strict';

  const CFG = window.CONFIG;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  // ==================== CHARGEMENT DES IMAGES ====================
  const images = {};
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
  let state = 'menu';
  let gameTime = 0;
  let kills = 0;
  let screenShake = 0;
  let talentPoints = 0;
  const unlockedTalents = new Set();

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

  // ==================== ÉCHELLE DES SPRITES ====================
  // Récupéré depuis config.js. Multiplie la taille des images (source).
  // 0.5 → source 2× plus grande que la taille affichée à l'écran.
  const SRC_SCALE = (CFG.SPRITE_SCALE || 1);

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
    talent:() => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.08, 'square', 0.04), i * 50)); },
    death: () => { beep(300, 0.15, 'sawtooth', 0.05); setTimeout(() => beep(150, 0.35, 'square', 0.04), 120); },
    victory:() => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.15, 'square', 0.05), i * 100)); },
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
    } else if (f.shape === 'ellipse' || f.shape === 'capsule') {
      ctx.beginPath(); ctx.ellipse(cx, cy, fw / 2, fh / 2, 0, 0, Math.PI * 2); ctx.fill();
    } else if (f.shape === 'diamond') {
      ctx.beginPath(); ctx.moveTo(cx, cy - fh / 2); ctx.lineTo(cx + fw / 2, cy);
      ctx.lineTo(cx, cy + fh / 2); ctx.lineTo(cx - fw / 2, cy); ctx.closePath(); ctx.fill();
    } else if (f.shape === 'tuft') {
      ctx.fillRect(cx - 1, cy, 2, fh);
      ctx.fillRect(cx - fw / 2, cy + 2, 2, fh * 0.6);
      ctx.fillRect(cx + fw / 2 - 2, cy + 1, 2, fh * 0.7);
    } else if (f.shape === 'dots') {
      ctx.fillRect(cx - fw / 2, cy - 1, 2, 2);
      ctx.fillRect(cx + fw / 2 - 2, cy + 1, 2, 2);
    } else {
      ctx.fillRect(x, y, fw, fh);
    }
  }

  // ==================== ENTITÉS ====================
  function createPlayer(character) {
    return {
      character, x: 0, y: 0,
      hp: CFG.PLAYER.baseHp, maxHp: CFG.PLAYER.baseHp,
      speed: CFG.PLAYER.baseSpeed * (character === 'drcactus' ? CFG.PLAYER.drcactusSpeedMult : 1),
      xp: 0, xpNext: CFG.XP.baseNext, level: 1,
      weapons: [{ id: 'needle', level: 1, timer: 0 }],
      passives: {},
      iframe: 0, facing: 'down', walkTime: 0,
      damageMult: character === 'tibo' ? CFG.PLAYER.tiboDamageMult : 1.0,
      auraRadius: 0,
    };
  }

  function getDamageMult() {
    const p = player.passives.damage || 0;
    return (1 + p * 0.15) * player.damageMult;
  }
  function getCooldownMult() {
    const p = player.passives.cooldown || 0;
    return Math.max(0.4, 1 - p * 0.10);
  }
  function getMagnetRange() {
    const p = player.passives.magnet || 0;
    return CFG.PLAYER.magnetBaseRange * (1 + p * 0.3);
  }
  function getSpeedMult() {
    const p = player.passives.speed || 0;
    return 1 + p * 0.12;
  }

  // ==================== ARMES ====================
  const WEAPON_DEFS = {
    needle:    { name: 'Aiguilles',        icon: '🌵', maxLevel: 8 },
    aura:      { name: 'Aura d\'Épines',   icon: '✨', maxLevel: 8 },
    boomerang: { name: 'Cactus Boomerang', icon: '🌱', maxLevel: 8 },
    lightning: { name: 'Foudre',           icon: '⚡', maxLevel: 8 },
  };

  // ==================== ENNEMIS ====================
  const ENEMY_DEFS = {
    scorpion:   { hp: 12,  speed: 35, damage: 8,  xp: 1, size: 8,  isBoss: false },
    tumbleweed: { hp: 8,   speed: 65, damage: 5,  xp: 1, size: 7,  isBoss: false },
    snake:      { hp: 22,  speed: 45, damage: 10, xp: 2, size: 8,  isBoss: false },
    lizard:     { hp: 40,  speed: 35, damage: 14, xp: 3, size: 9,  isBoss: false },
    boss:       { hp: 400, speed: 25, damage: 22, xp: 40, size: 12, isBoss: true },
  };

  function spawnEnemy(type) {
    const def = ENEMY_DEFS[type];
    if (!def) return;
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.max(viewW, viewH) * 0.65;
    const e = {
      type, x: player.x + Math.cos(angle) * dist, y: player.y + Math.sin(angle) * dist,
      hp: def.hp, maxHp: def.hp, speed: def.speed, damage: def.damage, xp: def.xp,
      size: def.size, isBoss: def.isBoss,
      flashTimer: 0, hitCooldown: 0, animTime: Math.random() * 6.28,
    };
    enemies.push(e);
    if (e.isBoss) boss = e;
  }

  function pickEnemyType() {
    const t = gameTime;
    const pool = ['scorpion', 'scorpion'];
    if (t > 20) pool.push('tumbleweed');
    if (t > 40) pool.push('tumbleweed', 'snake');
    if (t > 80) pool.push('snake', 'lizard');
    if (t > 130) pool.push('lizard', 'lizard');
    if (t > 180) pool.push('lizard', 'snake');
    if (t > 240) pool.push('lizard', 'lizard', 'lizard');
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function spawnPickup(x, y, xpValue) {
    const key = xpValue >= 5 ? 'pickup_xp_large' : xpValue >= 3 ? 'pickup_xp_medium' : 'pickup_xp_small';
    const color = xpValue >= 5 ? CFG.COLORS.xpLarge : xpValue >= 3 ? CFG.COLORS.xpMedium : CFG.COLORS.xpSmall;
    pickups.push({
      x, y, xp: xpValue, key, color,
      vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30,
      age: 0, magnet: false,
      size: xpValue >= 5 ? 5 : xpValue >= 3 ? 4 : 3,
    });
  }

  // ==================== TIR ====================
  function fireWeapon(weapon) {
    const id = weapon.id, lvl = weapon.level, dmgMult = getDamageMult();

    if (id === 'needle') {
      const target = findNearestEnemy(player.x, player.y, 250);
      if (!target) return;
      const count = 1 + Math.floor(lvl / 2);
      const damage = 8 * (1 + lvl * 0.35) * dmgMult;
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.12;
        const angle = Math.atan2(target.y - player.y, target.x - player.x) + spread;
        projectiles.push({
          type: 'needle', x: player.x, y: player.y,
          vx: Math.cos(angle) * 200, vy: Math.sin(angle) * 200,
          damage, life: 2.0, pierce: 1 + Math.floor(lvl / 3),
          hitSet: new Set(), size: 2.5,
        });
      }
      sfx.shoot();
    } else if (id === 'boomerang') {
      const count = 1 + Math.floor(lvl / 3);
      const damage = 15 * (1 + lvl * 0.3) * dmgMult;
      for (let i = 0; i < count; i++) {
        const angle = (i * Math.PI * 2 / count) + Math.random() * 0.4;
        projectiles.push({
          type: 'boomerang', x: player.x, y: player.y,
          vx: Math.cos(angle) * 150, vy: Math.sin(angle) * 150,
          damage, life: 3.0, returnPhase: false, returnTimer: 0.5,
          hitSet: new Set(), size: 5, spin: 0,
        });
      }
      sfx.shoot();
    } else if (id === 'lightning') {
      const targetCount = 2 + Math.floor(lvl / 2);
      const damage = 20 * (1 + lvl * 0.25) * dmgMult;
      const pool = enemies.slice();
      for (let i = 0; i < targetCount && pool.length > 0; i++) {
        const idx = Math.floor(Math.random() * pool.length);
        const target = pool[idx];
        pool.splice(idx, 1);
        damageEnemy(target, damage);
        particles.push({ type: 'lightning', x: target.x, y: target.y, life: 0.35, maxLife: 0.35 });
      }
      sfx.shoot();
    }
  }

  function updateAura(dt) {
    const w = player.weapons.find(w => w.id === 'aura');
    if (!w) { player.auraRadius = 0; return; }
    const radius = 30 + w.level * 6;
    const dps = 6 * (1 + w.level * 0.5) * getDamageMult();
    for (const e of enemies) {
      if (Math.hypot(e.x - player.x, e.y - player.y) < radius + e.size) damageEnemy(e, dps * dt);
    }
    player.auraRadius = radius;
  }

  // ==================== DÉGÂTS ====================
  function damageEnemy(enemy, dmg) {
    if (enemy.dead) return;
    enemy.hp -= dmg;
    enemy.flashTimer = 0.08;
    if (dmg >= 1) {
      damageNumbers.push({
        x: enemy.x + (Math.random() - 0.5) * 6, y: enemy.y - enemy.size,
        value: Math.floor(dmg), life: 0.7, maxLife: 0.7,
      });
    }
    if (enemy.hp <= 0) { enemy.dead = true; killEnemy(enemy); }
  }

  function killEnemy(enemy) {
    const idx = enemies.indexOf(enemy);
    if (idx === -1) return;
    enemies.splice(idx, 1);
    kills++;
    spawnPickup(enemy.x, enemy.y, enemy.xp);
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      particles.push({
        type: 'hit', x: enemy.x, y: enemy.y,
        vx: Math.cos(a) * (30 + Math.random() * 60),
        vy: Math.sin(a) * (30 + Math.random() * 60),
        life: 0.4, maxLife: 0.4, color: '#fff', size: 2,
      });
    }
    if (enemy === boss) boss = null;
  }

  function findNearestEnemy(x, y, maxDist) {
    let best = null, bestDist = maxDist * maxDist;
    for (const e of enemies) {
      const d2 = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d2 < bestDist) { bestDist = d2; best = e; }
    }
    return best;
  }

  // ==================== GESTION DES TALENTS ====================
  function updateTalentHud() {
    const btn = document.getElementById('hud-talent-btn');
    const countEl = document.getElementById('hud-talent-points');
    if (countEl) countEl.textContent = String(talentPoints);
    if (btn) btn.classList.toggle('has-points', talentPoints > 0);
  }

  function isTalentUnlocked(id) { return unlockedTalents.has(id); }

  function buyTalent(talent) {
    if (unlockedTalents.has(talent.id)) return;
    if (talentPoints < talent.cost) return;
    for (const req of talent.requires) if (!unlockedTalents.has(req)) return;
    talentPoints -= talent.cost;
    unlockedTalents.add(talent.id);
    window.applyTalentEffect(player, talent);
    updateTalentHud();
    updateWeaponList();
    updateHUD();
    sfx.talent();
  }

  // ==================== UPDATE ====================
  function update(dt) {
    if (state !== 'playing') return;
    gameTime += dt;

    if (gameTime >= CFG.LEVEL_DURATION) {
      state = 'victory';
      showVictory();
      return;
    }

    let dx = 0, dy = 0;
    if (keys.KeyW || keys.ArrowUp) dy -= 1;
    if (keys.KeyS || keys.ArrowDown) dy += 1;
    if (keys.KeyA || keys.ArrowLeft) dx -= 1;
    if (keys.KeyD || keys.ArrowRight) dx += 1;
    if (joystick.active) {
      const mag = Math.hypot(joystick.dx, joystick.dy);
      if (mag > joystick.maxR * 0.15) {
        const r = Math.min(1, mag / joystick.maxR);
        dx = joystick.dx / mag * r;
        dy = joystick.dy / mag * r;
      }
    }
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len; dy /= len;
      const speed = player.speed * getSpeedMult();
      player.x += dx * speed * dt;
      player.y += dy * speed * dt;
      player.walkTime += dt;
      if (Math.abs(dx) > Math.abs(dy)) player.facing = dx > 0 ? 'right' : 'left';
      else player.facing = dy > 0 ? 'down' : 'up';
    } else {
      player.walkTime = 0;
    }

    camera.x += (player.x - camera.x) * Math.min(1, dt * CFG.CAMERA.followLerp);
    camera.y += (player.y - camera.y) * Math.min(1, dt * CFG.CAMERA.followLerp);

    for (const w of player.weapons) {
      w.timer -= dt;
      if (w.timer <= 0) {
        fireWeapon(w);
        let baseCd = 1.0;
        if (w.id === 'needle') baseCd = Math.max(0.35, 1.0 - w.level * 0.08);
        else if (w.id === 'boomerang') baseCd = Math.max(0.9, 2.0 - w.level * 0.12);
        else if (w.id === 'lightning') baseCd = Math.max(1.2, 2.0 - w.level * 0.1);
        else baseCd = 0.5;
        w.timer = baseCd * getCooldownMult();
      }
    }
    updateAura(dt);

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      if (p.life <= 0) { projectiles.splice(i, 1); continue; }
      if (p.type === 'boomerang') {
        p.spin += dt * 20;
        p.returnTimer -= dt;
        if (!p.returnPhase && p.returnTimer <= 0) p.returnPhase = true;
        if (p.returnPhase) {
          const ang = Math.atan2(player.y - p.y, player.x - p.x);
          const dist = Math.hypot(player.x - p.x, player.y - p.y);
          p.vx = Math.cos(ang) * 180; p.vy = Math.sin(ang) * 180;
          if (dist < 15) { projectiles.splice(i, 1); continue; }
        }
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (p.hitSet.has(e)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.size + p.size) {
          damageEnemy(e, p.damage);
          p.hitSet.add(e);
          if (p.type === 'needle') { p.pierce--; if (p.pierce <= 0) { projectiles.splice(i, 1); break; } }
        }
      }
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.animTime += dt;
      e.flashTimer = Math.max(0, e.flashTimer - dt);
      e.hitCooldown = Math.max(0, e.hitCooldown - dt);
      const dx2 = player.x - e.x, dy2 = player.y - e.y;
      const dist = Math.hypot(dx2, dy2);
      if (dist > 1) { e.x += (dx2 / dist) * e.speed * dt; e.y += (dy2 / dist) * e.speed * dt; }
      if (dist < e.size + 6 && e.hitCooldown <= 0 && player.iframe <= 0) {
        player.hp -= e.damage;
        player.iframe = CFG.PLAYER.invincibilityAfterHit;
        e.hitCooldown = 0.5;
        screenShake = 6;
        sfx.hurt();
        e.x -= (dx2 / dist) * 12; e.y -= (dy2 / dist) * 12;
        if (player.hp <= 0) { player.hp = 0; state = 'gameover'; showGameOver(); return; }
      }
    }
    if (player.iframe > 0) player.iframe = Math.max(0, player.iframe - dt);
    if (player.passives.regen > 0) player.hp = Math.min(player.maxHp, player.hp + player.passives.regen * 0.5 * dt);

    const magnet = getMagnetRange();
    for (let i = pickups.length - 1; i >= 0; i--) {
      const pk = pickups[i];
      pk.age += dt;
      const d = Math.hypot(player.x - pk.x, player.y - pk.y);
      if (d < magnet) pk.magnet = true;
      if (pk.magnet) {
        const ang = Math.atan2(player.y - pk.y, player.x - pk.x);
        const spd = 100 + (magnet - d) * 2;
        pk.x += Math.cos(ang) * spd * dt; pk.y += Math.sin(ang) * spd * dt;
      } else {
        pk.x += pk.vx * dt; pk.y += pk.vy * dt;
        pk.vx *= Math.pow(0.05, dt); pk.vy *= Math.pow(0.05, dt);
      }
      if (d < 10) {
        player.xp += pk.xp;
        pickups.splice(i, 1);
        sfx.pickup();
        while (player.xp >= player.xpNext) {
          player.xp -= player.xpNext;
          player.level++;
          player.xpNext = Math.floor(CFG.XP.baseNext + player.level * CFG.XP.levelScale + Math.pow(player.level, CFG.XP.powerCurve));
          talentPoints++;
          updateTalentHud();
        }
      }
    }

    spawnTimer -= dt;
    const spawnRate = Math.max(CFG.SPAWN.minRate, CFG.SPAWN.baseRate - gameTime / CFG.SPAWN.rateRampDuration);
    if (spawnTimer <= 0) {
      const count = 1 + Math.floor(gameTime / CFG.SPAWN.countRamp);
      for (let i = 0; i < count; i++) spawnEnemy(pickEnemyType());
      spawnTimer = spawnRate;
    }
    if (gameTime >= nextBossTime && gameTime < CFG.BOSS_FINAL_AT) {
      spawnEnemy('boss');
      nextBossTime += CFG.BOSS_INTERVAL;
      screenShake = 10;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { particles.splice(i, 1); continue; }
      if (pt.type === 'hit') {
        pt.x += pt.vx * dt; pt.y += pt.vy * dt;
        pt.vx *= Math.pow(0.2, dt); pt.vy *= Math.pow(0.2, dt);
      }
    }
    for (const d of dust) {
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y < -10) { d.y = viewH + 10; d.x = Math.random() * viewW; }
      if (d.x < -10) d.x = viewW + 10;
      if (d.x > viewW + 10) d.x = -10;
    }
    for (let i = damageNumbers.length - 1; i >= 0; i--) {
      const dn = damageNumbers[i];
      dn.y -= 20 * dt; dn.life -= dt;
      if (dn.life <= 0) damageNumbers.splice(i, 1);
    }
    screenShake = Math.max(0, screenShake - dt * 25);
    updateHUD();
  }

  // ==================== RENDER ====================
  function render(t) {
    const left = camera.x - viewW / 2, right = camera.x + viewW / 2;
    const top = camera.y - viewH / 2, bottom = camera.y + viewH / 2;

    ctx.fillStyle = CFG.COLORS.sand;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    let shx = 0, shy = 0;
    if (screenShake > 0) { shx = (Math.random() - 0.5) * screenShake; shy = (Math.random() - 0.5) * screenShake; }
    ctx.translate(-camera.x + viewW / 2 + shx, -camera.y + viewH / 2 + shy);

    drawGround(left, right, top, bottom);
    drawDecor(left, right, top, bottom);
    drawPickups();
    drawEnemies(t);
    drawPlayer(t);
    drawProjectiles(t);
    drawParticles();
    drawDamageNumbers();

    ctx.restore();

    drawDust();
    drawJoystick();
    drawVignette();
  }

  function drawGround(left, right, top, bottom) {
    const tile = 24;
    const sx = Math.floor((left - 20) / tile) * tile;
    const sy = Math.floor((top - 20) / tile) * tile;
    for (let ty = sy; ty < bottom + 20; ty += tile) {
      for (let tx = sx; tx < right + 20; tx += tile) {
        const h = Math.abs((Math.floor(tx) * 73856093) ^ (Math.floor(ty) * 19349663)) % 5;
        if (h === 0) { ctx.fillStyle = CFG.COLORS.sandDark; ctx.fillRect(tx + 3, ty + 4, 2, 2); ctx.fillRect(tx + 14, ty + 16, 2, 2); }
        else if (h === 1) { ctx.fillStyle = CFG.COLORS.sandLight; ctx.fillRect(tx + 8, ty + 10, 2, 2); }
        else if (h === 2) { ctx.fillStyle = CFG.COLORS.sandDark; ctx.fillRect(tx + 5, ty + 18, 1, 1); ctx.fillRect(tx + 12, ty + 6, 2, 2); }
        else if (h === 3) { ctx.fillStyle = '#b09070'; ctx.fillRect(tx + 16, ty + 12, 2, 1); }
      }
    }
  }

  // ============ PATCH 4 : DÉCORS — applique SRC_SCALE ============
  function drawDecor(left, right, top, bottom) {
    const grid = CFG.WORLD.decorGridSize;
    const sx = Math.floor((left - grid) / grid) * grid;
    const sy = Math.floor((top - grid) / grid) * grid;
    const decoTypes = ['decor_grass', 'decor_grass', 'decor_pebbles', 'decor_rock', 'decor_flower', 'decor_cactus_small', 'decor_bones', 'decor_dead_bush'];

    for (let ty = sy; ty < bottom + grid; ty += grid) {
      for (let tx = sx; tx < right + grid; tx += grid) {
        const h = Math.abs((Math.floor(tx) * 92837111) ^ (Math.floor(ty) * 689287499));
        const typeIdx = h % 12;
        if (typeIdx >= decoTypes.length) continue;
        const offX = (h >> 4) % 30 - 15;
        const offY = (h >> 12) % 30 - 15;
        const x = tx + grid / 2 + offX;
        const y = ty + grid / 2 + offY;
        const key = decoTypes[typeIdx];
        const spr = getSprite(key);
        if (!spr) continue;
        // ⭐ Multiplié par SRC_SCALE → décor 2× plus grand en source mais même taille à l'écran
        const w = spr.img ? spr.img.width * SRC_SCALE : (spr.fallback ? spr.fallback.w : 8);
        const hh = spr.img ? spr.img.height * SRC_SCALE : (spr.fallback ? spr.fallback.h : 8);
        drawSprite(spr, Math.round(x - w / 2), Math.round(y - hh / 2), w, hh);
      }
    }
  }

  // ============ PATCH 3 : PICKUPS — applique SRC_SCALE ============
  function drawPickups() {
    for (const pk of pickups) {
      const pulse = 0.85 + 0.15 * Math.sin(pk.age * 5);
      ctx.fillStyle = pk.color;
      ctx.globalAlpha = 0.3;
      ctx.beginPath(); ctx.arc(pk.x, pk.y, pk.size * 1.8 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      const spr = getSprite(pk.key);
      // ⭐ Multiplié par SRC_SCALE
      const w = spr && spr.img ? spr.img.width * SRC_SCALE : pk.size * 2;
      const h = spr && spr.img ? spr.img.height * SRC_SCALE : pk.size * 2;
      drawSprite(spr, pk.x - w / 2, pk.y - h / 2, w, h);
    }
  }

  // ============ PATCH 2 : ENNEMIS — applique SRC_SCALE ============
  function drawEnemies(t) {
    const left = camera.x - viewW / 2 - 30, right = camera.x + viewW / 2 + 30;
    const top = camera.y - viewH / 2 - 30, bottom = camera.y + viewH / 2 + 30;
    for (const e of enemies) {
      if (e.x < left || e.x > right || e.y < top || e.y > bottom) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(e.x, e.y + e.size * 0.7, e.size * 0.9, e.size * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      const frame = Math.floor(e.animTime * 5) % 2;
      const key = `enemy_${e.type}_${frame}`;
      const spr = getSprite(key);
      // ⭐ Multiplié par SRC_SCALE
      const w = spr && spr.img ? spr.img.width * SRC_SCALE : (spr && spr.fallback ? spr.fallback.w : e.size * 2);
      const h = spr && spr.img ? spr.img.height * SRC_SCALE : (spr && spr.fallback ? spr.fallback.h : e.size * 2);
      if (e.flashTimer > 0) {
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(e.x - w / 2, e.y - h / 2, w, h);
        ctx.restore();
      } else {
        drawSprite(spr, Math.round(e.x - w / 2), Math.round(e.y - h / 2), w, h);
      }
    }
  }

  // ============ PATCH 1 : JOUEUR — applique SRC_SCALE ============
  function drawPlayer(t) {
    if (!player) return;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(player.x, player.y + 10, 10, 4, 0, 0, Math.PI * 2); ctx.fill();

    if (player.auraRadius) {
      const pulse = 0.7 + 0.3 * Math.sin(t * 4);
      ctx.strokeStyle = `rgba(122,184,90,${0.4 * pulse})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.auraRadius, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(122,184,90,${0.12 * pulse})`;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.auraRadius, 0, Math.PI * 2); ctx.fill();
    }

    if (player.iframe > 0 && Math.floor(player.iframe * 20) % 2 === 0) return;

    const frame = player.walkTime > 0 ? Math.floor(player.walkTime * 10) % 2 : 0;
    const spr = getPlayerSprite(player.character, player.facing, frame);
    // ⭐ Multiplié par SRC_SCALE
    const w = spr && spr.img ? spr.img.width * SRC_SCALE : 20;
    const h = spr && spr.img ? spr.img.height * SRC_SCALE : 24;
    const bob = player.walkTime > 0 ? Math.round(Math.sin(player.walkTime * 15)) : 0;
    drawSprite(spr, Math.round(player.x - w / 2), Math.round(player.y - h / 2 + bob), w, h);
  }

  function drawProjectiles(t) {
    for (const p of projectiles) {
      if (p.type === 'needle') {
        ctx.fillStyle = 'rgba(247,207,76,0.4)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size + 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f7cf4c';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fffbe0';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2); ctx.fill();
      } else if (p.type === 'boomerang') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin);
        ctx.fillStyle = '#4a7c3a'; ctx.fillRect(-p.size, -2, p.size * 2, 4);
        ctx.fillStyle = '#f7cf4c'; ctx.fillRect(-p.size - 1, -1, 2, 2); ctx.fillRect(p.size - 1, -1, 2, 2);
        ctx.restore();
      }
    }
  }

  function drawParticles() {
    for (const pt of particles) {
      if (pt.type === 'lightning') continue;
      ctx.globalAlpha = pt.life / pt.maxLife;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      ctx.globalAlpha = 1;
    }
    for (const pt of particles) {
      if (pt.type !== 'lightning') continue;
      const a = pt.life / pt.maxLife;
      ctx.strokeStyle = `rgba(247,207,76,${a})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y - 40); ctx.lineTo(pt.x - 2, pt.y - 25);
      ctx.lineTo(pt.x + 2, pt.y - 15); ctx.lineTo(pt.x, pt.y); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${a * 0.6})`;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 8 * (1 - a * 0.5), 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawDamageNumbers() {
    ctx.font = 'bold 5px monospace'; ctx.textAlign = 'center';
    for (const dn of damageNumbers) {
      const a = Math.min(1, dn.life / dn.maxLife * 2);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#000'; ctx.fillText(dn.value, dn.x + 0.5, dn.y + 0.5);
      ctx.fillStyle = '#f7cf4c'; ctx.fillText(dn.value, dn.x, dn.y);
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'left';
  }

  function drawDust() {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const d of dust) {
      ctx.globalAlpha = d.alpha;
      ctx.fillStyle = '#fff8e0';
      ctx.fillRect(d.x, d.y, d.size, d.size);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawJoystick() {
    if (!joystick.active) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = 'rgba(247,207,76,0.4)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(joystick.sx, joystick.sy, joystick.maxR, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(247,207,76,0.12)';
    ctx.beginPath(); ctx.arc(joystick.sx, joystick.sy, joystick.maxR, 0, Math.PI * 2); ctx.fill();
    const hx = joystick.sx + joystick.dx, hy = joystick.sy + joystick.dy;
    ctx.fillStyle = 'rgba(247,207,76,0.7)';
    ctx.beginPath(); ctx.arc(hx, hy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hx, hy, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawVignette() {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const cx = canvas.width / 2, cy = canvas.height / 2;
    const r = Math.max(canvas.width, canvas.height) * 0.7;
    const grad = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  // ==================== HUD ====================
  function updateHUD() {
    if (!player) return;
    document.getElementById('hp-fill').style.width = Math.max(0, (player.hp / player.maxHp) * 100) + '%';
    document.getElementById('hp-label').textContent = Math.ceil(player.hp) + ' / ' + player.maxHp;
    document.getElementById('xp-fill').style.width = Math.min(100, (player.xp / player.xpNext) * 100) + '%';
    document.getElementById('xp-label').textContent = 'Nv ' + player.level;
    document.getElementById('timer').textContent = formatTime(gameTime);
    document.getElementById('kills').textContent = kills;

    const bossBar = document.getElementById('boss-bar');
    if (boss) {
      bossBar.classList.remove('hidden');
      document.getElementById('boss-bar-fill').style.width = (boss.hp / boss.maxHp * 100) + '%';
    } else {
      bossBar.classList.add('hidden');
    }
  }

  function updateWeaponList() {
    const el = document.getElementById('weapons');
    el.innerHTML = '';
    for (const w of player.weapons) {
      const def = WEAPON_DEFS[w.id];
      const slot = document.createElement('div');
      slot.className = 'wslot';
      slot.innerHTML = `${def.icon}<span class="lv">${w.level}</span>`;
      el.appendChild(slot);
    }
  }

  function formatTime(s) {
    const m = Math.floor(s / 60), sec = Math.floor(s % 60);
    return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
  }

  // ==================== GAME OVER / VICTORY ====================
  function showGameOver() {
    document.getElementById('gameover-title').textContent = 'GAME OVER';
    document.getElementById('gameover-stats').innerHTML =
      `Tu as survécu <strong>${formatTime(gameTime)}</strong><br>Ennemis éliminés : <strong>${kills}</strong><br>Niveau atteint : <strong>${player.level}</strong>`;
    document.getElementById('gameover-modal').classList.remove('hidden');
    sfx.death();
  }

  function showVictory() {
    document.getElementById('victory-stats').innerHTML =
      `Tu as survécu <strong>20 minutes</strong> dans le désert !<br>Ennemis éliminés : <strong>${kills}</strong><br>Niveau atteint : <strong>${player.level}</strong>`;
    document.getElementById('victory-modal').classList.remove('hidden');
    sfx.victory();
  }

  // ==================== START ====================
  function startGame(character) {
    try {
      if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    } catch (e) {}
    ensureAudio();
    player = createPlayer(character);
    enemies = []; projectiles = []; pickups = []; particles = []; damageNumbers = [];
    state = 'playing';
    gameTime = 0; kills = 0; screenShake = 0;
    talentPoints = 1;
    unlockedTalents.clear();
    spawnTimer = 0; nextBossTime = CFG.BOSS_INTERVAL; boss = null;
    camera.x = 0; camera.y = 0;
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('victory-modal').classList.add('hidden');
    document.getElementById('talents-modal').classList.add('hidden');
    document.getElementById('hud').classList.add('is-visible');
    updateWeaponList();
    updateHUD();
    updateTalentHud();
  }

  // ==================== PREVIEWS ====================
  function drawPreviews() {
    document.querySelectorAll('.char-btn canvas').forEach((cv) => {
      const id = cv.id.replace('prev-', '');
      const c = cv.getContext('2d');
      c.imageSmoothingEnabled = false;
      c.fillStyle = '#1a0f08'; c.fillRect(0, 0, cv.width, cv.height);
      c.fillStyle = CFG.COLORS.sand; c.fillRect(0, cv.height - 16, cv.width, 16);
      const img = images['player_' + id + '_down_0'];
      if (img) {
        const scale = Math.min(cv.width / img.width, cv.height / img.height) * 0.8;
        const w = img.width * scale, h = img.height * scale;
        c.drawImage(img, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
      } else {
        c.fillStyle = id === 'drcactus' ? '#4a7c3a' : '#6b7d3a';
        c.fillRect(cv.width / 2 - 12, cv.height / 2 - 16, 24, 32);
      }
    });
  }

  // ==================== INPUT ====================
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();

    if (e.code === 'Escape') {
      e.preventDefault();
      if (state === 'playing') {
        state = 'paused';
        TalentsUI.open();
      } else if (state === 'paused') {
        TalentsUI.close();
      }
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  function screenToCanvas(cx, cy) {
    const r = canvas.getBoundingClientRect();
    return { x: (cx - r.left) * (canvas.width / r.width), y: (cy - r.top) * (canvas.height / r.height) };
  }
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (!joystick.active) {
        const pos = screenToCanvas(t.clientX, t.clientY);
        joystick.active = true; joystick.touchId = t.identifier;
        joystick.sx = pos.x; joystick.sy = pos.y; joystick.dx = 0; joystick.dy = 0;
        joystick.maxR = Math.min(canvas.width, canvas.height) * 0.11;
        ensureAudio();
      }
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === joystick.touchId) {
        const pos = screenToCanvas(t.clientX, t.clientY);
        const dx = pos.x - joystick.sx, dy = pos.y - joystick.sy;
        const dist = Math.hypot(dx, dy);
        if (dist > joystick.maxR) { joystick.dx = dx / dist * joystick.maxR; joystick.dy = dy / dist * joystick.maxR; }
        else { joystick.dx = dx; joystick.dy = dy; }
      }
    }
  }, { passive: false });
  canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === joystick.touchId) { joystick.active = false; joystick.touchId = null; joystick.dx = 0; joystick.dy = 0; }
    }
  }, { passive: false });
  canvas.addEventListener('touchcancel', () => { joystick.active = false; joystick.touchId = null; joystick.dx = 0; joystick.dy = 0; }, { passive: false });

  document.querySelectorAll('.char-btn').forEach(btn => btn.addEventListener('click', function () { startGame(this.dataset.char); }));
  document.getElementById('restart-btn').addEventListener('click', () => {
    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('start-screen').classList.remove('hidden');
    document.getElementById('hud').classList.remove('is-visible');
    state = 'menu';
  });
  document.getElementById('victory-restart-btn').addEventListener('click', () => {
    document.getElementById('victory-modal').classList.add('hidden');
    document.getElementById('start-screen').classList.remove('hidden');
    document.getElementById('hud').classList.remove('is-visible');
    state = 'menu';
  });

  const talentBtn = document.getElementById('hud-talent-btn');
  if (talentBtn) {
    talentBtn.addEventListener('click', function () {
      if (state === 'playing') {
        state = 'paused';
        TalentsUI.open();
      }
    });
  }

  TalentsUI.init({
    getPlayer: function () { return player; },
    getTalentPoints: function () { return talentPoints; },
    isUnlocked: isTalentUnlocked,
    spendPoint: function (talent) { buyTalent(talent); },
    onClose: function () {
      if (state === 'paused') state = 'playing';
    },
    onBlocked: function (msg) {
      const cv = document.getElementById('talents-canvas');
      if (cv) {
        cv.style.boxShadow = 'inset 0 0 40px rgba(255, 0, 0, 0.5)';
        setTimeout(function () { cv.style.boxShadow = ''; }, 200);
      }
    },
  });

  // ==================== RESIZE ====================
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(240, Math.round(window.innerWidth * dpr / 2));
    canvas.height = Math.max(160, Math.round(window.innerHeight * dpr / 2));
    viewW = canvas.width; viewH = canvas.height;
    dust = [];
    for (let i = 0; i < CFG.WORLD.dustParticleCount; i++) {
      dust.push({ x: Math.random() * viewW, y: Math.random() * viewH, vx: (Math.random() - 0.5) * 8, vy: -2 - Math.random() * 4, size: Math.random() < 0.6 ? 1 : 2, alpha: 0.15 + Math.random() * 0.25 });
    }
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 150));

  // ==================== LOOP ====================
  let lastTime = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (!lastTime) lastTime = now;
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (dt > 0.1) dt = 0.1;
    if (state === 'playing') update(dt);
    render(now / 1000);
  }

  // ==================== INIT ====================
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  resize();
  loadAllImages().then(() => {
    drawPreviews();
    updateTalentHud();
    requestAnimationFrame(loop);
  });
})();