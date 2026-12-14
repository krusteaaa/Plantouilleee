// ==================== CACTUS-DASH X — MOTEUR COMPLET (JOUR, TIR, BONUS, BOOST, TREMPLIN RETOURNÉ) ====================
(function () {
  'use strict';

  var TOP3_KEY = 'plantouille_hunterx_top3_v1';
  var SOUND_KEY = 'plantouille_hunterx_sound_v1';

  var DEFAULT_TOP3 = [
    { score: 1450, pct: 84, meters: 320 },
    { score: 820, pct: 52, meters: 195 },
    { score: 390, pct: 28, meters: 98 }
  ];

  // ---------- DOM ----------
  var hudScoreEl = document.getElementById('hudScore');
  var hudProgressEl = document.getElementById('hudProgress');
  var hudDistanceEl = document.getElementById('hudDistance');
  var hudGemsEl = document.getElementById('hudGems');
  var hudHeartsEl = document.getElementById('hudHearts');
  var hudBoostEl = document.getElementById('hudBoost');
  var arcadeScoresListEl = document.getElementById('arcadeScoresList');

  var playTopBtn = document.getElementById('playTopBtn');
  var fireBtn = document.getElementById('fireBtn');
  var fullscreenBtn = document.getElementById('fullscreenBtn');
  var soundBtn = document.getElementById('soundBtn');

  var gameStage = document.getElementById('gameStage');
  var canvas = document.getElementById('dashCanvas');
  var ctx = canvas ? canvas.getContext('2d') : null;

  var overlayEl = document.getElementById('gameOverlay');
  var overlayTitleEl = document.getElementById('overlayTitle');
  var overlayDescEl = document.getElementById('overlayDesc');
  var overlayFinalScoreEl = document.getElementById('overlayFinalScore');
  var overlayPlayBtn = document.getElementById('overlayPlayBtn');

  // ==================== AUDIO ====================
  var STEP_MS = 109;
  var MELODY = [
    659.25, 0, 783.99, 987.77, 1318.51, 0, 1174.66, 987.77,
    880.00, 0, 1046.50, 1174.66, 1318.51, 1046.50, 880.00, 783.99,
    783.99, 0, 987.77, 1174.66, 1567.98, 0, 1318.51, 1174.66,
    987.77, 880.00, 783.99, 659.25, 783.99, 0, 659.25, 0,
    659.25, 0, 880.00, 1046.50, 1318.51, 1567.98, 1318.51, 1046.50,
    987.77, 0, 1174.66, 1318.51, 1479.98, 1318.51, 1174.66, 987.77,
    880.00, 0, 1046.50, 1318.51, 1174.66, 987.77, 880.00, 783.99,
    659.25, 783.99, 987.77, 783.99, 659.25, 0, 659.25, 0
  ];
  var BASS = [
    164.81, 164.81, 329.63, 164.81, 196.00, 196.00, 392.00, 196.00,
    220.00, 220.00, 440.00, 220.00, 196.00, 196.00, 392.00, 196.00,
    196.00, 196.00, 392.00, 196.00, 246.94, 246.94, 493.88, 246.94,
    164.81, 164.81, 329.63, 164.81, 146.83, 146.83, 293.66, 146.83,
    164.81, 164.81, 329.63, 164.81, 220.00, 220.00, 440.00, 220.00,
    246.94, 246.94, 493.88, 246.94, 293.66, 293.66, 587.33, 293.66,
    220.00, 220.00, 440.00, 220.00, 196.00, 196.00, 392.00, 196.00,
    164.81, 164.81, 329.63, 164.81, 164.81, 0, 164.81, 0
  ];
  var ARP = [
    329.63, 392.00, 493.88, 659.25,
    349.23, 440.00, 523.25, 698.46,
    392.00, 493.88, 587.33, 783.99,
    329.63, 392.00, 493.88, 659.25
  ];

  var audioCtx = null;
  var noiseBuffer = null;
  var soundEnabled = true;
  var musicTimer = null;
  var musicStep = 0;
  var phase = 'idle'; // 'idle' | 'playing' | 'gameover'

  function loadSoundPref() {
    try {
      var v = localStorage.getItem(SOUND_KEY);
      if (v === '0' || v === 'false') return false;
      return true;
    } catch (e) { return true; }
  }
  function saveSoundPref() {
    try { localStorage.setItem(SOUND_KEY, soundEnabled ? '1' : '0'); } catch (e) {}
  }
  function syncSoundBtn() {
    if (!soundBtn) return;
    soundBtn.textContent = soundEnabled ? 'Son : Activé' : 'Son : Coupé';
    soundBtn.setAttribute('aria-pressed', soundEnabled ? 'false' : 'true');
    soundBtn.classList.toggle('is-muted', !soundEnabled);
  }
  function ensureAudio() {
    if (!soundEnabled) return null;
    try {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      if (!audioCtx) audioCtx = new Ctor();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
      if (!noiseBuffer && audioCtx) {
        var len = Math.floor(audioCtx.sampleRate * 0.2);
        noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        var data = noiseBuffer.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      return audioCtx;
    } catch (e) { return null; }
  }
  function playNote(freq, dur, type, vol, sweepTo) {
    if (!soundEnabled || !freq || freq <= 0) return;
    var ac = ensureAudio();
    if (!ac) return;
    try {
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, now);
      if (sweepTo && sweepTo > 0) osc.frequency.exponentialRampToValueAtTime(sweepTo, now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.02, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }
  function playPercussion(stepIdx) {
    if (!soundEnabled) return;
    var ac = ensureAudio();
    if (!ac) return;
    try {
      var now = ac.currentTime;
      if (stepIdx % 4 === 0) {
        var kick = ac.createOscillator();
        var kg = ac.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(145, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.08);
        kg.gain.setValueAtTime(0.045, now);
        kg.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
        kick.connect(kg); kg.connect(ac.destination);
        kick.start(now); kick.stop(now + 0.09);
      }
      if (stepIdx % 8 === 4 && noiseBuffer) {
        var sn = ac.createBufferSource();
        sn.buffer = noiseBuffer;
        var bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1950, now);
        var sg = ac.createGain();
        sg.gain.setValueAtTime(0.02, now);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        sn.connect(bp); bp.connect(sg); sg.connect(ac.destination);
        sn.start(now); sn.stop(now + 0.065);
      }
      if (stepIdx % 2 === 0 && noiseBuffer) {
        var hh = ac.createBufferSource();
        hh.buffer = noiseBuffer;
        var hp = ac.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(7400, now);
        var hg = ac.createGain();
        hg.gain.setValueAtTime(0.009, now);
        hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
        hh.connect(hp); hh.connect(hg); hg.connect(ac.destination);
        hh.start(now); hh.stop(now + 0.03);
      }
    } catch (e) {}
  }
  function stopMusic() {
    if (musicTimer !== null) { clearTimeout(musicTimer); musicTimer = null; }
  }
  function tickMusic() {
    stopMusic();
    if (!soundEnabled || phase !== 'playing') return;
    var idx = musicStep % MELODY.length;
    var note = MELODY[idx], bass = BASS[idx], arp = ARP[idx % ARP.length];
    var gate = (STEP_MS / 1000) * 0.85;
    if (note > 0) playNote(note, gate, 'square', 0.015, 0);
    if (bass > 0) playNote(bass, gate * 1.15, 'triangle', 0.026, 0);
    if (idx % 2 === 1 && arp > 0) playNote(arp, gate * 0.65, 'triangle', 0.009, 0);
    playPercussion(idx);
    musicStep++;
    musicTimer = setTimeout(tickMusic, STEP_MS);
  }
  function startMusic() {
    if (!soundEnabled || phase !== 'playing') return;
    ensureAudio();
    musicStep = 0;
    tickMusic();
  }
  function sfxJump(isAir) {
    if (isAir) playNote(587.33, 0.085, 'square', 0.022, 987.77);
    else playNote(440, 0.09, 'square', 0.024, 783.99);
  }
  function sfxSpring() { playNote(523.25, 0.14, 'triangle', 0.03, 1318.51); }
  function sfxPollen() { playNote(987.77, 0.07, 'square', 0.02, 1318.51); }
  function sfxShoot() { playNote(880, 0.05, 'square', 0.018, 1320); }
  function sfxBoost() {
    playNote(220, 0.06, 'sawtooth', 0.03, 880);
    setTimeout(function () { playNote(440, 0.08, 'sawtooth', 0.028, 1760); }, 50);
  }
  function sfxHeart() { playNote(659.25, 0.1, 'triangle', 0.025, 0); setTimeout(function () { playNote(880, 0.1, 'triangle', 0.025, 0); }, 70); }
  function sfxStar() { playNote(1318.51, 0.09, 'square', 0.025, 1975); setTimeout(function () { playNote(1567.98, 0.09, 'square', 0.025, 2093); }, 60); }
  function sfxShield() { playNote(523.25, 0.08, 'triangle', 0.03, 1046.5); setTimeout(function () { playNote(1046.5, 0.1, 'triangle', 0.03, 1568); }, 60); }
  function sfxMagnet() { playNote(440, 0.07, 'sine', 0.025, 880); setTimeout(function () { playNote(660, 0.09, 'sine', 0.025, 1320); }, 50); }
  function sfxTrampoline() {
    playNote(660, 0.1, 'triangle', 0.03, 220);
    setTimeout(function () { playNote(880, 0.15, 'triangle', 0.03, 1760); }, 60);
  }
  function sfxHitEnemy() { playNote(220, 0.08, 'square', 0.028, 110); setTimeout(function () { playNote(110, 0.1, 'square', 0.02, 55); }, 40); }
  function sfxCrash() {
    stopMusic();
    playNote(240, 0.16, 'sawtooth', 0.032, 78);
    setTimeout(function () { playNote(135, 0.24, 'square', 0.028, 52); }, 75);
  }
  function sfxVictory() {
    var notes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
    for (var i = 0; i < notes.length; i++) {
      (function (f, k) {
        setTimeout(function () { playNote(f, 0.14, 'square', 0.026, 0); }, k * 90);
      })(notes[i], i);
    }
  }
  function sfxTop3Fanfare() {
    var notes = [659.25, 783.99, 987.77, 1318.51, 1567.98];
    for (var i = 0; i < notes.length; i++) {
      (function (f, k) {
        setTimeout(function () { playNote(f, 0.1, 'square', 0.024, 0); }, k * 60);
      })(notes[i], i);
    }
  }

  // ==================== TOP 3 ====================
  function loadTop3() {
    try {
      var raw = localStorage.getItem(TOP3_KEY);
      if (raw !== null) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          return parsed
            .filter(function (it) { return it && typeof it.score === 'number' && isFinite(it.score); })
            .sort(function (a, b) { return b.score - a.score; })
            .slice(0, 3);
        }
      }
      localStorage.setItem(TOP3_KEY, JSON.stringify(DEFAULT_TOP3));
      return DEFAULT_TOP3.slice();
    } catch (e) { return DEFAULT_TOP3.slice(); }
  }
  function saveTop3(list) {
    try { localStorage.setItem(TOP3_KEY, JSON.stringify(list.slice(0, 3))); } catch (e) {}
  }
  var top3 = loadTop3();

  function renderTop3() {
    if (!arcadeScoresListEl) return;
    function pad(str, len) { str = String(str); while (str.length < len) str = ' ' + str; return str; }
    var html = '<span style="color:#4f7d3e">RANK  SCORE   PCT   DIST</span>\n';
    for (var i = 0; i < 3; i++) {
      var e = top3[i];
      if (e) {
        html += '<span' + (i === 0 ? ' class="is-top"' : '') + '>#' + (i + 1) + '   ' +
          pad(Math.floor(e.score), 5) + '   ' +
          pad((e.pct || 0) + '%', 4) + '   ' +
          pad((e.meters || 0) + 'm', 5) + '</span>\n';
      } else {
        html += '<span>#' + (i + 1) + '       0     0%     0m</span>\n';
      }
    }
    arcadeScoresListEl.innerHTML = html;
  }
  function recordScore(pts, pctVal, metersVal) {
    var clean = Math.max(0, Math.floor(pts || 0));
    if (clean <= 0) return false;
    var prevThird = top3.length >= 3 ? top3[2].score : 0;
    top3.push({
      score: clean,
      pct: Math.min(100, Math.max(1, Math.floor(pctVal || 1))),
      meters: Math.max(1, Math.floor(metersVal || 1))
    });
    top3.sort(function (a, b) { return b.score - a.score; });
    top3 = top3.slice(0, 3);
    saveTop3(top3);
    renderTop3();
    return clean > prevThird;
  }

  // ==================== FULLSCREEN / SON ====================
  function getFsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }
  function syncFullscreenBtn() {
    if (!fullscreenBtn) return;
    var isFs = getFsElement() === document.documentElement;
    fullscreenBtn.textContent = isFs ? 'Quitter plein écran' : 'Plein écran';
    fullscreenBtn.setAttribute('aria-pressed', isFs ? 'true' : 'false');
  }
  function toggleFullscreen() {
    if (getFsElement() !== document.documentElement) {
      var req = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
      if (req) req.call(document.documentElement).catch(function () {});
    } else {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document).catch(function () {});
    }
  }
  if (fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', function () { syncFullscreenBtn(); resizeCanvas(); });
  document.addEventListener('webkitfullscreenchange', function () { syncFullscreenBtn(); resizeCanvas(); });

  if (soundBtn) {
    soundBtn.addEventListener('click', function () {
      soundEnabled = !soundEnabled;
      saveSoundPref();
      syncSoundBtn();
      if (soundEnabled) {
        ensureAudio();
        playNote(659.25, 0.08, 'square', 0.02, 0);
        if (phase === 'playing') tickMusic();
      } else {
        stopMusic();
      }
    });
  }

  // ==================== MONDE LOGIQUE ====================
  var VIEW_W = 420;
  var VIEW_H = 240;
  var GROUND_H = 34;
  var groundY = VIEW_H - GROUND_H;

  var RUN_LENGTH = 8400;
  var BASE_SPEED = 175;
  var BOOST_SPEED_MULT = 1.55;
  var GRAVITY = 1250;
  var JUMP_VEL = -360;
  var DOUBLE_JUMP_VEL = -318;
  var SPRING_VEL = -470;
  var TRAMPOLINE_VEL_X = -180;   // recul (en unités/s) quand on touche un tremplin retourné
  var TRAMPOLINE_VEL_Y = -520;
  var ORB_VEL = -348;

  var scaleX = 1, scaleY = 1;

  var score = 0;
  var distancePx = 0;
  var scrollSpeed = BASE_SPEED;
  var jumpHeld = false;
  var jumpBufferTimer = 0;

  var lastFrameTime = null;
  var rafId = null;

  var player = {
    x: 60, y: 0, w: 18, h: 18, vy: 0, vx: 0,
    grounded: false, airJumpsLeft: 1,
    rotation: 0, squashX: 1, squashY: 1, trail: [],
    lives: 3, maxLives: 5,
    invulnTimer: 0,   // après crash, quelques ms d'invincibilité
    shield: 0,
    magnetTimer: 0,
    boostTimer: 0,
    boostCooldown: 0,
    hue: 0
  };

  var entities = [];
  var particles = [];
  var bullets = [];
  var stars = [];
  var clouds = [];
  var dunes = [];
  var bgCacti = [];
  var bgPalm = [];
  var damageNumbers = []; // "pop" de score

  var gemsTotal = 0;
  var gemsCollected = 0;
  var LEVEL_BUILT = false;

  var screenShake = 0;
  var screenFlash = 0;
  var timeAcc = 0;

  // ==================== NIVEAU COMPLET ====================
  function buildLevel() {
    entities = [];
    gemsTotal = 0;
    gemsCollected = 0;

    function ground(kind, x, w, h) {
      entities.push({ kind: kind, x: x, y: groundY - h, w: w, h: h });
    }
    function spring(x) {
      entities.push({ kind: 'spring', x: x, y: groundY - 10, w: 18, h: 10 });
    }
    function trampoline(x, y) {
      entities.push({ kind: 'trampoline', x: x, y: groundY - y, w: 26, h: 8 });
    }
    function pot(x, y, w) {
      entities.push({ kind: 'pot', x: x, y: groundY - y, w: w, h: 16 });
    }
    function orb(x, y) {
      entities.push({ kind: 'orb', x: x, y: groundY - y, w: 14, h: 14, collected: false });
      gemsTotal++;
    }
    function heart(x, y) {
      entities.push({ kind: 'heart', x: x, y: groundY - y, w: 14, h: 14, collected: false });
    }
    function starBonus(x, y) {
      entities.push({ kind: 'star', x: x, y: groundY - y, w: 16, h: 16, collected: false });
    }
    function shield(x, y) {
      entities.push({ kind: 'shield', x: x, y: groundY - y, w: 16, h: 16, collected: false });
    }
    function magnet(x, y) {
      entities.push({ kind: 'magnet', x: x, y: groundY - y, w: 16, h: 16, collected: false });
    }
    function gem(x, y) {
      entities.push({ kind: 'gem', x: x, y: groundY - y, w: 14, h: 14, collected: false });
    }
    function booster(x) {
      entities.push({ kind: 'booster', x: x, y: groundY - 6, w: 30, h: 6 });
    }
    function orbAboveObstacle(x, obsH) { orb(x, obsH + 34); }
    function saguaro(x) { entities.push({ kind: 'saguaro', x: x, y: groundY - 40, w: 16, h: 40 }); }
    function agave(x) { entities.push({ kind: 'agave', x: x, y: groundY - 14, w: 20, h: 14 }); }
    function thorns(x) { entities.push({ kind: 'thorns', x: x, y: groundY - 10, w: 26, h: 10 }); }

    // =============================================================
    // SECTION 1 — Échauffement (0 → 1100)
    // =============================================================
    agave(280);
    orbAboveObstacle(280, 14);
    thorns(500);
    orbAboveObstacle(500, 10);
    agave(760);
    spring(740);
    orb(790, 70); orb(820, 92);
    booster(940);

    // =============================================================
    // SECTION 2 — Plateformes (1100 → 2400)
    // =============================================================
    pot(1180, 40, 70);
    orb(1215, 74);
    agave(1280);
    orbAboveObstacle(1280, 14);
    pot(1440, 30, 56);
    pot(1530, 58, 60);
    orb(1500, 92); orb(1560, 92);
    agave(1630);
    saguaro(1720);
    heart(1770, 90);
    spring(1820);
    orb(1860, 90); orb(1900, 108);
    thorns(1930);
    orbAboveObstacle(1930, 10);
    pot(2070, 44, 84);
    pot(2210, 78, 64);
    orb(2225, 110);
    agave(2300);
    orbAboveObstacle(2300, 14);

    // =============================================================
    // SECTION 3 — Aérien + tremplin retourné (2400 → 3800)
    // =============================================================
    spring(2480);
    pot(2620, 96, 68);
    orb(2650, 130); orb(2690, 130);
    thorns(2730);
    orbAboveObstacle(2730, 10);
    // Tremplin retourné : renvoie en arrière + vers le haut
    trampoline(2880, 10);
    // Bonus caché derrière le tremplin
    starBonus(2960, 110);
    gem(3000, 90);
    saguaro(3070);
    saguaro(3130);
    agave(3200);
    orb(3130, 58); orb(3200, 58);
    pot(3370, 40, 72);
    pot(3460, 40, 72);
    pot(3550, 40, 72);
    orb(3405, 74); orb(3495, 74); orb(3585, 74);
    thorns(3670);
    spring(3640);
    orb(3710, 96);
    shield(3760, 70);

    // =============================================================
    // SECTION 4 — Grand saut (3800 → 5200)
    // =============================================================
    agave(3880); agave(3920);
    orbAboveObstacle(3900, 30);
    saguaro(4010);
    spring(4140);
    pot(4300, 116, 80);
    orb(4340, 148); orb(4380, 148);
    magnet(4420, 130);
    thorns(4470);
    saguaro(4560);
    agave(4620);
    orb(4590, 62);
    pot(4760, 40, 76);
    pot(4860, 76, 76);
    orb(4900, 108);
    agave(4960);
    saguaro(5040); saguaro(5100);
    orb(5070, 70);
    booster(5120);

    // =============================================================
    // SECTION 5 — Sprint final (5200 → 6900)
    // =============================================================
    agave(5300); agave(5360); agave(5420);
    orb(5330, 58); orb(5390, 58); orb(5450, 58);
    pot(5600, 46, 88);
    pot(5740, 76, 66);
    orb(5635, 80); orb(5780, 110);
    thorns(5860);
    saguaro(5940);
    spring(6060);
    pot(6220, 110, 72);
    orb(6250, 144); orb(6290, 144);
    agave(6380);
    saguaro(6460);
    orb(6420, 62);
    trampoline(6600, 10);
    gem(6680, 100);
    starBonus(6740, 130);

    // =============================================================
    // SECTION 6 — Arrivée (6900 → 8400)
    // =============================================================
    agave(6980); agave(7040);
    thorns(7120);
    orb(7020, 58); orb(7080, 58);
    spring(7260);
    orb(7300, 100);
    pot(7420, 40, 60);
    pot(7500, 40, 60);
    orb(7450, 74); orb(7530, 74);
    agave(7600);
    saguaro(7680);
    pot(7820, 76, 70);
    orb(7855, 110);
    thorns(7920);
    agave(7980);
    orbAboveObstacle(7980, 14);
    heart(8040, 70);
    agave(8120);
    orbAboveObstacle(8120, 14);
    spring(8220);
    orb(8260, 110); orb(8300, 128);

    LEVEL_BUILT = true;
  }

  // ==================== DÉCOR (jour) ====================
  function initBackground() {
    stars = [];
    for (var i = 0; i < 8; i++) {
      stars.push({
        x: Math.random() * VIEW_W * 2,
        y: 20 + Math.random() * 40,
        size: Math.random() < 0.5 ? 2 : 3,
        twinkle: Math.random() * Math.PI * 2
      });
    }
    clouds = [];
    for (var j = 0; j < 8; j++) {
      clouds.push({
        x: Math.random() * VIEW_W * 2,
        y: 20 + Math.random() * 55,
        w: 40 + Math.random() * 40,
        h: 12 + Math.random() * 10,
        speed: 0.15 + Math.random() * 0.2,
        layer: Math.random() < 0.5 ? 0.1 : 0.22
      });
    }
    dunes = [];
    for (var k = 0; k < 6; k++) {
      dunes.push({
        x: k * 200 + Math.random() * 60,
        w: 240 + Math.random() * 80,
        h: 40 + Math.random() * 50
      });
    }
    bgCacti = [];
    for (var l = 0; l < 10; l++) {
      bgCacti.push({
        x: l * 120 + Math.random() * 40,
        h: 22 + Math.floor(Math.random() * 26),
        arms: Math.random() < 0.75,
        layer: l % 2 === 0 ? 0.35 : 0.6
      });
    }
    bgPalm = [];
    for (var m = 0; m < 4; m++) {
      bgPalm.push({
        x: m * 320 + Math.random() * 100,
        h: 60 + Math.random() * 30,
        layer: 0.45
      });
    }
  }

  // ==================== CANVAS ====================
  function resizeCanvas() {
    if (!canvas || !ctx || !gameStage) return;
    var rect = gameStage.getBoundingClientRect();
    var cssW = Math.max(300, Math.floor(rect.width));
    var cssH = Math.max(240, Math.floor(rect.height));

    canvas.width = cssW;
    canvas.height = cssH;
    ctx.imageSmoothingEnabled = false;

    scaleX = cssW / VIEW_W;
    scaleY = cssH / VIEW_H;

    player.x = 60;
    if (phase === 'idle') {
      player.y = groundY - player.h;
      player.vy = 0;
      player.grounded = true;
    } else if (player.y > groundY - player.h) {
      player.y = groundY - player.h;
      player.vy = 0;
      player.grounded = true;
    }

    if (!LEVEL_BUILT) buildLevel();
    renderGame();
  }

  // ==================== HUD ====================
  function syncHud() {
    var pct = Math.min(100, Math.floor((distancePx / RUN_LENGTH) * 100));
    var meters = Math.floor(distancePx / 10);
    if (hudScoreEl) hudScoreEl.textContent = String(Math.floor(score));
    if (hudProgressEl) hudProgressEl.textContent = pct + '%';
    if (hudDistanceEl) hudDistanceEl.textContent = meters + 'm';
    if (hudGemsEl) hudGemsEl.textContent = gemsCollected + '/' + gemsTotal;

    if (hudHeartsEl) {
      var hearts = '';
      for (var i = 0; i < player.lives; i++) hearts += '♥';
      for (var j = player.lives; j < player.maxLives; j++) hearts += '♡';
      hudHeartsEl.textContent = hearts || '☠';
    }

    if (hudBoostEl) {
      if (player.boostTimer > 0) {
        hudBoostEl.textContent = '⚡ ×2 (' + player.boostTimer.toFixed(1) + 's)';
      } else {
        hudBoostEl.textContent = '—';
      }
    }
  }

  // ==================== PARTICULES ====================
  function spawnBurst(x, y, color, count, fast) {
    for (var i = 0; i < count; i++) {
      var ang = -Math.PI * Math.random();
      var spd = (fast ? 80 : 30) + Math.random() * (fast ? 150 : 90);
      particles.push({
        x: x, y: y,
        vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 50,
        vy: Math.sin(ang) * spd - 25,
        size: Math.random() < 0.5 ? 3 : 2,
        color: color,
        life: 0.3 + Math.random() * 0.25,
        gravity: 380
      });
    }
  }
  function spawnSparkle(x, y, color) {
    for (var i = 0; i < 6; i++) {
      var a = Math.random() * Math.PI * 2;
      particles.push({
        x: x, y: y,
        vx: Math.cos(a) * (20 + Math.random() * 40),
        vy: Math.sin(a) * (20 + Math.random() * 40) - 20,
        size: 2,
        color: color,
        life: 0.4 + Math.random() * 0.3,
        gravity: 120
      });
    }
  }
  function spawnExplosion(x, y, color) {
    for (var i = 0; i < 16; i++) {
      var a = Math.random() * Math.PI * 2;
      var spd = 50 + Math.random() * 100;
      particles.push({
        x: x, y: y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        size: 3,
        color: color,
        life: 0.5 + Math.random() * 0.3,
        gravity: 200
      });
    }
  }

  // ==================== TIR ====================
  var shootCooldown = 0;
  function tryShoot() {
    if (phase !== 'playing') return;
    if (shootCooldown > 0) return;
    shootCooldown = 0.18;
    bullets.push({
      x: player.x + player.w + 2,
      y: player.y + player.h * 0.45,
      vx: 260,
      w: 6, h: 4,
      life: 1.2,
      hue: Math.random() * 360
    });
    sfxShoot();
    // recul léger
    player.vx -= 25;
  }

  // ==================== SAUT / ACTIONS ====================
  function performJump() {
    if (phase !== 'playing') return;

    for (var i = 0; i < entities.length; i++) {
      var ent = entities[i];
      if (ent.kind === 'orb' && !ent.collected) {
        var pcx = player.x + player.w * 0.5;
        var pcy = player.y + player.h * 0.5;
        var ocx = ent.x - distancePx + ent.w * 0.5;
        var ocy = ent.y + ent.h * 0.5;
        if (Math.hypot(pcx - ocx, pcy - ocy) <= 28) {
          ent.collected = true;
          gemsCollected++;
          player.vy = ORB_VEL;
          player.grounded = false;
          player.airJumpsLeft = 1;
          player.squashX = 0.82; player.squashY = 1.22;
          score += 35;
          jumpBufferTimer = 0;
          spawnBurst(ocx, ocy, '#f7cf4c', 10);
          sfxSpring();
          syncHud();
          return;
        }
      }
    }

    if (player.grounded) {
      player.vy = JUMP_VEL;
      player.grounded = false;
      player.airJumpsLeft = 1;
      player.squashX = 0.8; player.squashY = 1.24;
      jumpBufferTimer = 0;
      spawnBurst(player.x + player.w * 0.5, player.y + player.h, '#9ad17e', 6);
      sfxJump(false);
    } else if (player.airJumpsLeft > 0) {
      player.vy = DOUBLE_JUMP_VEL;
      player.airJumpsLeft--;
      player.squashX = 0.84; player.squashY = 1.18;
      jumpBufferTimer = 0;
      spawnBurst(player.x + player.w * 0.5, player.y + player.h * 0.5, '#f7cf4c', 7);
      sfxJump(true);
    }
  }

  // ==================== CRASH / VICTOIRE ====================
  function triggerCrash() {
    if (phase !== 'playing') return;

    if (player.shield > 0) {
      // bouclier absorbe
      player.shield--;
      player.invulnTimer = 1.0;
      spawnExplosion(player.x + player.w * 0.5, player.y + player.h * 0.5, '#7dcfff');
      screenShake = 12;
      sfxShield();
      syncHud();
      return;
    }

    if (player.invulnTimer > 0) return;

    player.lives--;
    screenShake = 18;
    screenFlash = 0.4;

    if (player.lives <= 0) {
      phase = 'gameover';
      sfxCrash();
      spawnBurst(player.x + player.w * 0.5, player.y + player.h * 0.5, '#b8860b', 20, true);
      renderGame();

      var finalPts = Math.floor(score);
      var pct = Math.min(100, Math.floor((distancePx / RUN_LENGTH) * 100));
      var meters = Math.floor(distancePx / 10);
      var isRecord = recordScore(finalPts, pct, meters);
      if (isRecord && soundEnabled) setTimeout(sfxTop3Fanfare, 320);

      if (overlayTitleEl) overlayTitleEl.textContent = isRecord ? 'Nouveau record !' : 'Épine touchée';
      if (overlayDescEl) overlayDescEl.textContent = 'Progression : ' + pct + '% (' + meters + 'm). Appuyez sur Espace, clic ou Rejouer pour repartir immédiatement.';
      if (overlayFinalScoreEl) {
        overlayFinalScoreEl.textContent = 'Score final : ' + finalPts + ' pts · Orbes : ' + gemsCollected + '/' + gemsTotal;
        overlayFinalScoreEl.hidden = false;
      }
      if (overlayPlayBtn) overlayPlayBtn.textContent = '▶ Rejouer';
      if (overlayEl) overlayEl.hidden = false;
      syncHud();
    } else {
      // On continue — invincibilité brève et recul
      player.invulnTimer = 1.4;
      spawnBurst(player.x + player.w * 0.5, player.y + player.h * 0.5, '#ff6b6b', 14, true);
      player.vx = -80;
      player.vy = -200;
      sfxHitEnemy();
      syncHud();
    }
  }

  function triggerVictory() {
    if (phase !== 'playing') return;
    phase = 'gameover';
    stopMusic();
    sfxVictory();
    screenFlash = 0.6;
    spawnBurst(player.x + player.w * 0.5, player.y + player.h * 0.5, '#f7cf4c', 30, true);
    renderGame();

    var finalPts = Math.floor(score + 200);
    score += 200;
    var meters = Math.floor(distancePx / 10);
    var isRecord = recordScore(finalPts, 100, meters);
    if (isRecord && soundEnabled) setTimeout(sfxTop3Fanfare, 420);

    if (overlayTitleEl) overlayTitleEl.textContent = isRecord ? '🏆 Niveau terminé — Record !' : '🏆 Niveau terminé !';
    if (overlayDescEl) overlayDescEl.textContent = 'Bravo, vous avez atteint la ligne d’arrivée. Orbes collectés : ' + gemsCollected + '/' + gemsTotal + '. Appuyez sur Espace, clic ou Rejouer pour repartir.';
    if (overlayFinalScoreEl) {
      overlayFinalScoreEl.textContent = 'Score final : ' + finalPts + ' pts (bonus +200)';
      overlayFinalScoreEl.hidden = false;
    }
    if (overlayPlayBtn) overlayPlayBtn.textContent = '▶ Rejouer';
    if (overlayEl) overlayEl.hidden = false;
    syncHud();
  }

  function startRun() {
    score = 0;
    distancePx = 0;
    scrollSpeed = BASE_SPEED;
    jumpBufferTimer = 0;
    particles = [];
    bullets = [];
    damageNumbers = [];
    shootCooldown = 0;

    if (LEVEL_BUILT) {
      for (var i = 0; i < entities.length; i++) {
        if (entities[i].collected !== undefined) entities[i].collected = false;
      }
      gemsCollected = 0;
    }

    player.x = 60;
    player.y = groundY - player.h;
    player.vy = 0;
    player.vx = 0;
    player.grounded = true;
    player.airJumpsLeft = 1;
    player.rotation = 0;
    player.squashX = 1;
    player.squashY = 1;
    player.trail = [];
    player.lives = 3;
    player.invulnTimer = 0;
    player.shield = 0;
    player.magnetTimer = 0;
    player.boostTimer = 0;
    player.boostCooldown = 0;

    screenShake = 0;
    screenFlash = 0;

    syncHud();
    phase = 'playing';
    if (overlayEl) overlayEl.hidden = true;
    startMusic();

    lastFrameTime = performance.now();
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  // ==================== SIMULATION ====================
  function updateSimulation(dt) {
    timeAcc += dt;

    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.boostTimer > 0) player.boostTimer = Math.max(0, player.boostTimer - dt);
    if (player.boostCooldown > 0) player.boostCooldown = Math.max(0, player.boostCooldown - dt);
    if (player.magnetTimer > 0) player.magnetTimer = Math.max(0, player.magnetTimer - dt);
    if (shootCooldown > 0) shootCooldown = Math.max(0, shootCooldown - dt);
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 40);
    if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - dt * 2);

    var diffRatio = Math.min(1, distancePx / RUN_LENGTH);
    var boostMult = player.boostTimer > 0 ? BOOST_SPEED_MULT : 1;
    scrollSpeed = (BASE_SPEED + diffRatio * 40) * boostMult;

    var dx = scrollSpeed * dt;
    distancePx += dx;
    score += dx * (player.boostTimer > 0 ? 0.09 : 0.045);

    if (distancePx >= RUN_LENGTH) {
      triggerVictory();
      return;
    }

    player.squashX += (1 - player.squashX) * Math.min(1, 14 * dt);
    player.squashY += (1 - player.squashY) * Math.min(1, 14 * dt);

    // Traînée arc-en-ciel pendant boost
    player.trail.push({
      x: player.x + player.w * 0.5,
      y: player.y + player.h * 0.5,
      rot: player.rotation,
      life: 0.18,
      boosted: player.boostTimer > 0
    });
    if (player.trail.length > 12) player.trail.shift();
    for (var tr = player.trail.length - 1; tr >= 0; tr--) {
      player.trail[tr].life -= dt;
      if (player.trail[tr].life <= 0) player.trail.splice(tr, 1);
    }

    if (jumpBufferTimer > 0) {
      jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);
      if (player.grounded) performJump();
    } else if (jumpHeld && player.grounded) {
      performJump();
    }

    var prevBottom = player.y + player.h;
    var wasGrounded = player.grounded;
    player.vy += GRAVITY * dt;
    player.x += player.vx * dt;
    player.vx *= Math.pow(0.15, dt); // friction horizontale rapide
    if (player.x < 30) { player.x = 30; player.vx = 0; }
    if (player.x > VIEW_W * 0.5) player.x = VIEW_W * 0.5;
    player.y += player.vy * dt;
    player.grounded = false;

    if (!wasGrounded) player.rotation += 8.2 * dt;
    player.hue = (player.hue + dt * 360) % 360;

    // Parallaxe
    for (var cIdx = 0; cIdx < clouds.length; cIdx++) {
      var cl = clouds[cIdx];
      cl.x -= (dx * cl.layer) + cl.speed * dt;
      if (cl.x + cl.w < -10) { cl.x = VIEW_W + Math.random() * 40; cl.y = 20 + Math.random() * 55; }
    }
    for (var bgIdx = 0; bgIdx < bgCacti.length; bgIdx++) {
      var bgC = bgCacti[bgIdx];
      bgC.x -= dx * bgC.layer;
      if (bgC.x < -30) {
        bgC.x = VIEW_W + 20 + Math.random() * 40;
        bgC.h = 22 + Math.floor(Math.random() * 26);
      }
    }
    for (var pIdx = 0; pIdx < bgPalm.length; pIdx++) {
      var pm = bgPalm[pIdx];
      pm.x -= dx * pm.layer;
      if (pm.x < -40) { pm.x = VIEW_W + Math.random() * 100; pm.h = 60 + Math.random() * 30; }
    }
    for (var dIdx = 0; dIdx < dunes.length; dIdx++) {
      var dn = dunes[dIdx];
      dn.x -= dx * 0.14;
      if (dn.x + dn.w < -20) {
        dn.x = VIEW_W + Math.random() * 80;
        dn.w = 240 + Math.random() * 80;
        dn.h = 40 + Math.random() * 50;
      }
    }
    for (var sIdx = 0; sIdx < stars.length; sIdx++) {
      stars[sIdx].twinkle += dt * 2;
    }

    // ---- Aimant : attire les orbes proches ----
    if (player.magnetTimer > 0) {
      var pcxm = player.x + player.w * 0.5;
      var pcym = player.y + player.h * 0.5;
      for (var mi = 0; mi < entities.length; mi++) {
        var me = entities[mi];
        if ((me.kind === 'orb' || me.kind === 'heart' || me.kind === 'gem' || me.kind === 'star' || me.kind === 'shield' || me.kind === 'magnet') && !me.collected) {
          var mx = me.x - distancePx + me.w * 0.5;
          var my = me.y + me.h * 0.5;
          var dd = Math.hypot(mx - pcxm, my - pcym);
          if (dd < 130) {
            var pull = 240 * dt;
            me.x -= pull * (mx - pcxm) / (dd || 1) * -1; // pulls toward player via x offset relative to distancePx is tricky; we instead move relative to screen by nudging distance correction
            // Simpler: pull by adjusting an internal offset via entity.pullX
            if (me.pullX === undefined) me.pullX = 0;
            me.pullX += (player.x - (me.x - distancePx)) * 0.08;
          }
        }
      }
    }

    // ---- Bullets ----
    for (var bIdx = bullets.length - 1; bIdx >= 0; bIdx--) {
      var b = bullets[bIdx];
      b.x += b.vx * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x > VIEW_W + 20) {
        bullets.splice(bIdx, 1);
        continue;
      }
      // Collision bullets / entités destructibles
      for (var e2 = 0; e2 < entities.length; e2++) {
        var ent = entities[e2];
        if (ent.destroyed) continue;
        if (ent.kind === 'agave' || ent.kind === 'thorns' || ent.kind === 'saguaro') {
          var sx = ent.x - distancePx;
          if (b.x + b.w > sx && b.x < sx + ent.w && b.y + b.h > ent.y && b.y < ent.y + ent.h) {
            ent.destroyed = true;
            score += 40;
            spawnExplosion(sx + ent.w * 0.5, ent.y + ent.h * 0.5, ent.kind === 'saguaro' ? '#4f7d3e' : ent.kind === 'agave' ? '#9ad17e' : '#b8860b');
            spawnBurst(sx + ent.w * 0.5, ent.y + ent.h * 0.5, '#f7cf4c', 8);
            sfxHitEnemy();
            bullets.splice(bIdx, 1);
            syncHud();
            break;
          }
        }
      }
    }

    // ---- Collisions entités ----
    var hitPad = 3;
    var px = player.x + hitPad;
    var py = player.y + hitPad;
    var pw = player.w - hitPad * 2;
    var ph = player.h - hitPad * 2;

    for (var i = 0; i < entities.length; i++) {
      var ent2 = entities[i];
      if (ent2.destroyed) continue;
      var sxe = ent2.x - distancePx;
      if (sxe + ent2.w < -40) continue;
      if (sxe > VIEW_W + 20) continue;

      if (ent2.kind === 'pot') {
        var landsOnTop =
          player.vy >= 0 &&
          prevBottom <= ent2.y + 6 &&
          player.y + player.h >= ent2.y &&
          player.x + player.w - 4 > sxe &&
          player.x + 4 < sxe + ent2.w;
        if (landsOnTop) {
          player.y = ent2.y - player.h;
          player.vy = 0;
          player.grounded = true;
          player.airJumpsLeft = 1;
          player.rotation = Math.round(player.rotation / (Math.PI * 0.5)) * (Math.PI * 0.5);
          if (!wasGrounded) {
            player.squashX = 1.2; player.squashY = 0.82;
            spawnBurst(player.x + player.w * 0.5, player.y + player.h, '#b8683a', 4);
          }
        } else if (rectsOverlap(px, py, pw, ph, sxe + 2, ent2.y + 2, ent2.w - 4, ent2.h - 2)) {
          triggerCrash();
          return;
        }
      } else if (ent2.kind === 'spring') {
        if (rectsOverlap(px, py, pw, ph, sxe + 1, ent2.y + 1, ent2.w - 2, ent2.h - 1)) {
          player.y = ent2.y - player.h;
          player.vy = SPRING_VEL;
          player.grounded = false;
          player.airJumpsLeft = 1;
          player.squashX = 0.76; player.squashY = 1.28;
          score += 25;
          spawnBurst(sxe + ent2.w * 0.5, ent2.y, '#f7cf4c', 9);
          sfxSpring();
          syncHud();
        }
      } else if (ent2.kind === 'trampoline') {
        // Tremplin RETOURNÉ : renvoie vers l'arrière + saut puissant
        if (rectsOverlap(px, py, pw, ph, sxe + 1, ent2.y + 1, ent2.w - 2, ent2.h - 1)) {
          player.y = ent2.y - player.h;
          player.vy = TRAMPOLINE_VEL_Y;
          player.vx = TRAMPOLINE_VEL_X;
          player.grounded = false;
          player.airJumpsLeft = 1;
          player.squashX = 0.72; player.squashY = 1.34;
          score += 50;
          spawnBurst(sxe + ent2.w * 0.5, ent2.y, '#7dcfff', 14, true);
          screenShake = 8;
          sfxTrampoline();
          syncHud();
        }
      } else if (ent2.kind === 'booster') {
        // Accélérateur au sol
        if (player.grounded && rectsOverlap(px, py, pw, ph, sxe, ent2.y, ent2.w, ent2.h + 4)) {
          if (player.boostCooldown <= 0 && player.boostTimer < 1.0) {
            player.boostTimer = 2.2;
            player.boostCooldown = 1.0;
            screenFlash = 0.35;
            screenShake = 8;
            spawnBurst(sxe + ent2.w * 0.5, ent2.y, '#7dff9a', 16, true);
            sfxBoost();
            syncHud();
          }
        }
      } else if (ent2.kind === 'orb') {
        if (!ent2.collected && rectsOverlap(player.x, player.y, player.w, player.h, sxe - 3, ent2.y - 3, ent2.w + 6, ent2.h + 6)) {
          ent2.collected = true;
          gemsCollected++;
          player.airJumpsLeft = 1;
          score += 30;
          spawnBurst(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#f7cf4c', 8);
          sfxPollen();
          syncHud();
        }
      } else if (ent2.kind === 'heart') {
        if (!ent2.collected && rectsOverlap(player.x, player.y, player.w, player.h, sxe - 3, ent2.y - 3, ent2.w + 6, ent2.h + 6)) {
          ent2.collected = true;
          if (player.lives < player.maxLives) player.lives++;
          score += 100;
          spawnBurst(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#ff6b6b', 12);
          spawnSparkle(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#ffb0b0');
          sfxHeart();
          syncHud();
        }
      } else if (ent2.kind === 'star') {
        if (!ent2.collected && rectsOverlap(player.x, player.y, player.w, player.h, sxe - 3, ent2.y - 3, ent2.w + 6, ent2.h + 6)) {
          ent2.collected = true;
          score += 150;
          spawnBurst(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#f7cf4c', 16, true);
          spawnSparkle(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#fff2a0');
          sfxStar();
          syncHud();
        }
      } else if (ent2.kind === 'shield') {
        if (!ent2.collected && rectsOverlap(player.x, player.y, player.w, player.h, sxe - 3, ent2.y - 3, ent2.w + 6, ent2.h + 6)) {
          ent2.collected = true;
          player.shield = Math.min(3, player.shield + 1);
          score += 80;
          spawnBurst(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#7dcfff', 14);
          spawnSparkle(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#cfefff');
          sfxShield();
          syncHud();
        }
      } else if (ent2.kind === 'magnet') {
        if (!ent2.collected && rectsOverlap(player.x, player.y, player.w, player.h, sxe - 3, ent2.y - 3, ent2.w + 6, ent2.h + 6)) {
          ent2.collected = true;
          player.magnetTimer = 6;
          score += 60;
          spawnBurst(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#ff8ad0', 14);
          spawnSparkle(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#ffb0e0');
          sfxMagnet();
          syncHud();
        }
      } else if (ent2.kind === 'gem') {
        if (!ent2.collected && rectsOverlap(player.x, player.y, player.w, player.h, sxe - 3, ent2.y - 3, ent2.w + 6, ent2.h + 6)) {
          ent2.collected = true;
          score += 75;
          spawnBurst(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#c77dff', 12);
          spawnSparkle(sxe + ent2.w * 0.5, ent2.y + ent2.h * 0.5, '#e0b0ff');
          sfxStar();
          syncHud();
        }
      } else if (ent2.kind === 'agave' || ent2.kind === 'thorns' || ent2.kind === 'saguaro') {
        var ox = sxe + 3;
        var oy = ent2.y + 3;
        var ow = Math.max(4, ent2.w - 6);
        var oh = Math.max(4, ent2.h - 6);
        if (rectsOverlap(px, py, pw, ph, ox, oy, ow, oh)) {
          triggerCrash();
          return;
        }
      }
    }

    // Sol
    if (player.y + player.h >= groundY) {
      player.y = groundY - player.h;
      player.vy = 0;
      player.grounded = true;
      player.airJumpsLeft = 1;
      player.rotation = Math.round(player.rotation / (Math.PI * 0.5)) * (Math.PI * 0.5);
      if (!wasGrounded) {
        player.squashX = 1.22; player.squashY = 0.8;
        spawnBurst(player.x + player.w * 0.5, groundY, '#b8860b', 5);
      }
    }

    // Particules
    for (var pIdx2 = particles.length - 1; pIdx2 >= 0; pIdx2--) {
      var pt = particles[pIdx2];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.gravity || 380) * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(pIdx2, 1);
    }

    syncHud();
  }

  // ==================== RENDU (PIXELS FINS, JOUR) ====================
  var SPR_PLAYER = [
    '..YY..YY..',
    '.YGGYYGGY.',
    'YGGHHHHGGY',
    'YGGHHHHGGY',
    'YGGGGGGGGY',
    '.YGGGGGGY.',
    '..YGGGGY..',
    '.YY.GG.YY.',
    '.Y..GG..Y.',
    '....GG....',
    '...YYYY...',
    '...Y..Y...'
  ];
  var SPR_SHIELDED = [
    '..WW..WW..',
    '.WGGWWGGW.',
    'WGGHHHHGGW',
    'WGGHHHHGGW',
    'WGGGGGGGGW',
    '.WGGGGGGW.',
    '..WGGGGW..',
    '.WW.GG.WW.',
    '.W..GG..W.',
    '....GG....',
    '...WWWW...',
    '...W..W...'
  ];

  var PIXEL_COLORS = {
    'G': '#2d4a2b', 'M': '#4f7d3e', 'H': '#9ad17e',
    'B': '#b8860b', 'Y': '#f7cf4c', 'y': '#ffe27a', 'T': '#b8683a',
    'D': '#7d4422', 'R': '#d9534f', 'K': '#101a0d', 'W': '#ffffff'
  };

  function drawSprite(grid, cx, cy, px, angle, sx, sy) {
    if (!ctx || !grid) return;
    var rows = grid.length, cols = grid[0].length;
    ctx.save();
    ctx.translate(cx, cy);
    if (angle) ctx.rotate(angle);
    if (sx || sy) ctx.scale(sx || 1, sy || 1);
    var ox = -(cols * px) / 2;
    var oy = -(rows * px) / 2;
    for (var r = 0; r < rows; r++) {
      var line = grid[r];
      for (var c = 0; c < line.length; c++) {
        var ch = line[c];
        if (ch === '.') continue;
        ctx.fillStyle = PIXEL_COLORS[ch] || '#2d4a2b';
        ctx.fillRect(Math.round(ox + c * px), Math.round(oy + r * px), px, px);
      }
    }
    ctx.restore();
  }

  function drawSkyDay() {
    // Ciel jour : bleu clair → doré à l'horizon
    var grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, '#7ec8e3');
    grad.addColorStop(0.45, '#b8e0f0');
    grad.addColorStop(0.8, '#f7e8b0');
    grad.addColorStop(1, '#f0c878');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, groundY);

    // Soleil pixel rayonnant
    var sunX = 340, sunY = 48;
    ctx.fillStyle = 'rgba(247, 207, 76, 0.15)';
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(247, 207, 76, 0.25)';
    ctx.beginPath(); ctx.arc(sunX, sunY, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath(); ctx.arc(sunX, sunY, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffbe0';
    ctx.beginPath(); ctx.arc(sunX, sunY, 11, 0, Math.PI * 2); ctx.fill();
    // rayons
    ctx.strokeStyle = 'rgba(247, 207, 76, 0.55)';
    ctx.lineWidth = 1.5;
    var t = timeAcc;
    for (var r = 0; r < 8; r++) {
      var a = (r / 8) * Math.PI * 2 + t * 0.2;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * 18, sunY + Math.sin(a) * 18);
      ctx.lineTo(sunX + Math.cos(a) * 24, sunY + Math.sin(a) * 24);
      ctx.stroke();
    }

    // Nuages pixel
    for (var i = 0; i < clouds.length; i++) {
      var cl = clouds[i];
      var cx = Math.round(cl.x);
      var cy = Math.round(cl.y);
      var w = Math.round(cl.w), h = Math.round(cl.h);
      var alpha = cl.layer < 0.15 ? 0.55 : 0.85;
      ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(2) + ')';
      ctx.fillRect(cx, cy, w, h);
      ctx.fillRect(cx + w * 0.15, cy - h * 0.5, w * 0.6, h * 0.7);
      ctx.fillRect(cx + w * 0.35, cy - h * 0.9, w * 0.35, h * 0.6);
      ctx.fillStyle = 'rgba(220,235,245,' + alpha.toFixed(2) + ')';
      ctx.fillRect(cx, cy + h - 3, w, 3);
    }

    // Dunes (parallaxe)
    for (var h = 0; h < dunes.length; h++) {
      var dn = dunes[h];
      ctx.fillStyle = '#e6c68a';
      ctx.beginPath();
      ctx.moveTo(dn.x, groundY);
      ctx.quadraticCurveTo(dn.x + dn.w * 0.5, groundY - dn.h, dn.x + dn.w, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d4b070';
      ctx.beginPath();
      ctx.moveTo(dn.x + dn.w * 0.3, groundY);
      ctx.quadraticCurveTo(dn.x + dn.w * 0.5, groundY - dn.h * 0.85, dn.x + dn.w * 0.75, groundY);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBackgroundCacti() {
    for (var b = 0; b < bgCacti.length; b++) {
      var bgC = bgCacti[b];
      var bx = Math.round(bgC.x);
      var by = groundY - bgC.h;
      var col = bgC.layer < 0.5 ? '#7ba76a' : '#8ab876';
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, 4, bgC.h);
      if (bgC.arms) {
        ctx.fillRect(bx - 3, by + 8, 3, 3);
        ctx.fillRect(bx - 3, by + 3, 2, 5);
        ctx.fillRect(bx + 4, by + 12, 3, 3);
        ctx.fillRect(bx + 6, by + 8, 2, 5);
      }
    }
    // palmiers de fond
    for (var p = 0; p < bgPalm.length; p++) {
      var pm = bgPalm[p];
      var px = Math.round(pm.x);
      var h = Math.round(pm.h);
      // tronc
      ctx.fillStyle = '#7d5a3a';
      ctx.fillRect(px, groundY - h, 3, h);
      // feuilles
      ctx.fillStyle = '#5a8a4a';
      ctx.fillRect(px - 8, groundY - h - 4, 8, 2);
      ctx.fillRect(px - 6, groundY - h - 6, 6, 2);
      ctx.fillRect(px + 3, groundY - h - 4, 8, 2);
      ctx.fillRect(px + 4, groundY - h - 6, 6, 2);
      ctx.fillRect(px - 4, groundY - h - 8, 4, 2);
      ctx.fillRect(px + 3, groundY - h - 8, 4, 2);
    }
  }

  function drawGround() {
    // Sol jour
    ctx.fillStyle = '#c8a860';
    ctx.fillRect(0, groundY, VIEW_W, GROUND_H);
    ctx.fillStyle = '#b09050';
    ctx.fillRect(0, groundY + GROUND_H * 0.55, VIEW_W, GROUND_H * 0.45);

    // Bord supérieur herbe tendre
    ctx.fillStyle = '#5a8a4a';
    ctx.fillRect(0, groundY, VIEW_W, 2);
    ctx.fillStyle = '#8ab876';
    for (var gx = -Math.floor(distancePx % 6); gx < VIEW_W; gx += 6) {
      ctx.fillRect(gx, groundY - 1, 2, 1);
    }

    // Petites herbes qui dépassent
    ctx.fillStyle = '#5a8a4a';
    for (var gx2 = -Math.floor(distancePx % 14); gx2 < VIEW_W; gx2 += 14) {
      ctx.fillRect(gx2 + 1, groundY - 3, 1, 3);
      ctx.fillRect(gx2 + 8, groundY - 2, 1, 2);
    }

    // Cailloux
    ctx.fillStyle = '#8a7850';
    for (var gx3 = -Math.floor(distancePx % 22); gx3 < VIEW_W; gx3 += 22) {
      ctx.fillRect(gx3 + 4, groundY + 8, 3, 2);
      ctx.fillRect(gx3 + 14, groundY + 14, 2, 2);
      ctx.fillRect(gx3 + 9, groundY + 22, 4, 2);
    }

    // Traits de terre
    ctx.fillStyle = '#a08a4a';
    for (var gx4 = -Math.floor(distancePx % 30); gx4 < VIEW_W; gx4 += 30) {
      ctx.fillRect(gx4 + 2, groundY + 6, 6, 1);
      ctx.fillRect(gx4 + 18, groundY + 18, 5, 1);
    }
  }

  // ---------- Entités ----------
  function drawAgave(sx, ent) {
    if (ent.destroyed) return;
    var x = Math.round(sx), y = Math.round(ent.y), w = Math.round(ent.w), h = Math.round(ent.h);
    ctx.fillStyle = '#4f7d3e';
    ctx.beginPath();
    ctx.moveTo(x + Math.round(w * 0.5), y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9ad17e';
    ctx.fillRect(x + Math.round(w * 0.5) - 1, y + 4, 2, h - 4);
    ctx.fillStyle = '#b8860b';
    ctx.fillRect(x + Math.round(w * 0.5) - 1, y - 1, 2, 2);
    ctx.fillStyle = '#7cb05f';
    ctx.fillRect(x + 3, y + 6, 1, 2);
    ctx.fillRect(x + w - 4, y + 6, 1, 2);
  }

  function drawThorns(sx, ent) {
    if (ent.destroyed) return;
    var x = Math.round(sx), y = Math.round(ent.y), w = Math.round(ent.w), h = Math.round(ent.h);
    ctx.fillStyle = '#2d4a2b';
    ctx.fillRect(x, y + 3, w, h - 3);
    ctx.fillStyle = '#b8860b';
    for (var i = x + 2; i < x + w - 1; i += 6) {
      ctx.fillRect(i, y, 2, 4);
      ctx.fillRect(i - 1, y + 2, 4, 2);
    }
    ctx.fillStyle = '#101a0d';
    ctx.fillRect(x, y + h - 1, w, 1);
  }

  function drawSaguaro(sx, ent) {
    if (ent.destroyed) return;
    var x = Math.round(sx), y = Math.round(ent.y), w = Math.round(ent.w), h = Math.round(ent.h);
    var tw = Math.max(6, Math.round(w * 0.5));
    var tx = x + Math.round((w - tw) / 2);
    ctx.fillStyle = '#2d4a2b';
    ctx.fillRect(tx, y, tw, h);
    ctx.fillStyle = '#4f7d3e';
    ctx.fillRect(tx + 1, y + 1, Math.max(2, tw - 2), h - 1);
    ctx.fillStyle = '#3d6234';
    ctx.fillRect(tx + Math.floor(tw * 0.35), y + 4, 1, h - 6);
    ctx.fillRect(tx + Math.floor(tw * 0.65), y + 4, 1, h - 6);
    ctx.fillStyle = '#2d4a2b';
    ctx.fillRect(x, y + 8, tx - x + 1, 4);
    ctx.fillRect(x, y + 2, 3, 12);
    ctx.fillRect(tx + tw - 1, y + 12, x + w - (tx + tw) + 1, 4);
    ctx.fillRect(x + w - 3, y + 6, 3, 12);
    ctx.fillStyle = '#b8860b';
    ctx.fillRect(tx + Math.floor(tw * 0.5) - 1, y - 2, 2, 2);
    ctx.fillStyle = '#f7cf4c';
    ctx.fillRect(tx + Math.floor(tw * 0.5) - 1, y - 3, 2, 1);
  }

  function drawPot(sx, ent) {
    var x = Math.round(sx), y = Math.round(ent.y), w = Math.round(ent.w), h = Math.round(ent.h);
    ctx.fillStyle = '#b8683a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#d48654';
    ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = '#7d4422';
    ctx.fillRect(x, y + h - 3, w, 3);
    ctx.fillStyle = '#b8860b';
    ctx.fillRect(x, y + 3, w, 1);
    ctx.fillStyle = '#d48654';
    for (var i = x + 4; i < x + w - 2; i += 8) {
      ctx.fillRect(i, y + 6, 2, 1);
    }
    ctx.fillStyle = '#4f7d3e';
    ctx.fillRect(x + 3, y - 1, 2, 1);
    ctx.fillRect(x + w - 6, y - 1, 2, 1);
    ctx.fillRect(x + Math.floor(w * 0.5) - 1, y - 2, 2, 2);
  }

  function drawSpring(sx, ent) {
    var x = Math.round(sx), y = Math.round(ent.y), w = Math.round(ent.w), h = Math.round(ent.h);
    ctx.fillStyle = '#4a6b3d';
    ctx.fillRect(x + Math.floor(w * 0.5) - 1, y + 4, 2, h - 4);
    ctx.fillStyle = '#d9534f';
    ctx.fillRect(x, y, w, 5);
    ctx.fillRect(x + 2, y - 1, w - 4, 2);
    ctx.fillStyle = '#f7cf4c';
    ctx.fillRect(x + 4, y + 1, 2, 2);
    ctx.fillStyle = '#ff8a5c';
    ctx.fillRect(x + w - 6, y + 1, 2, 2);
  }

  function drawTrampoline(sx, ent) {
    var x = Math.round(sx), y = Math.round(ent.y), w = Math.round(ent.w), h = Math.round(ent.h);
    // base bleu néon (tremplin retourné)
    ctx.fillStyle = '#4a90c2';
    ctx.fillRect(x, y + 2, w, h - 2);
    ctx.fillStyle = '#7dcfff';
    ctx.fillRect(x, y + 2, w, 2);
    ctx.fillStyle = '#cfefff';
    for (var i = x + 2; i < x + w - 2; i += 5) {
      ctx.fillRect(i, y + 2, 1, 2);
    }
    // flèche retournée (chevrons vers la gauche)
    ctx.fillStyle = '#ffffff';
    var t = timeAcc;
    for (var k = 0; k < 3; k++) {
      var ox = Math.floor((t * 30 + k * 6) % (w + 6)) - 6;
      ctx.fillRect(x + ox + w - 4, y + 4, 2, 1);
      ctx.fillRect(x + ox + w - 5, y + 5, 1, 2);
      ctx.fillRect(x + ox + w - 4, y + 6, 2, 1);
    }
  }

  function drawBooster(sx, ent) {
    var x = Math.round(sx), y = Math.round(ent.y), w = Math.round(ent.w), h = Math.round(ent.h);
    var t = timeAcc * 3;
    // fond vert néon
    ctx.fillStyle = 'rgba(125, 255, 154, 0.35)';
    ctx.fillRect(x, y - 4, w, h + 6);
    ctx.fillStyle = '#7dff9a';
    ctx.fillRect(x, y, w, 2);
    // chevrons animés
    for (var k = 0; k < 4; k++) {
      var ox = Math.floor((t * 20 + k * 7) % (w + 6)) - 6;
      ctx.fillRect(x + ox + 2, y - 2, 2, 1);
      ctx.fillRect(x + ox + 3, y - 1, 1, 1);
      ctx.fillRect(x + ox + 3, y + 0, 1, 1);
      ctx.fillRect(x + ox + 2, y + 1, 2, 1);
    }
    // étincelles
    ctx.fillStyle = '#c8ffd0';
    ctx.fillRect(x + 3, y - 3, 1, 1);
    ctx.fillRect(x + w - 6, y - 3, 1, 1);
  }

  function drawOrb(sx, ent, t) {
    if (ent.collected) return;
    var cx = Math.round(sx + ent.w * 0.5);
    var cy = Math.round(ent.y + ent.h * 0.5);
    var pulse = 0.7 + 0.3 * Math.sin(t * 6);
    ctx.fillStyle = 'rgba(247, 207, 76, ' + (0.15 + 0.15 * pulse).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(cx, cy, 9 + pulse * 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7cf4c';
    ctx.fillRect(cx - 4, cy - 4, 8, 8);
    ctx.fillStyle = '#ffe27a';
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2, cy - 2, 2, 2);
    ctx.fillRect(cx - 1, cy - 3, 1, 1);
  }

  function drawHeart(sx, ent, t) {
    if (ent.collected) return;
    var cx = Math.round(sx + ent.w * 0.5);
    var cy = Math.round(ent.y + ent.h * 0.5);
    var pulse = 0.85 + 0.15 * Math.sin(t * 5);
    // halo
    ctx.fillStyle = 'rgba(255, 107, 107, 0.3)';
    ctx.beginPath(); ctx.arc(cx, cy, 10 * pulse, 0, Math.PI * 2); ctx.fill();
    // coeur pixel
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(cx - 4, cy - 3, 3, 3);
    ctx.fillRect(cx + 1, cy - 3, 3, 3);
    ctx.fillRect(cx - 5, cy, 10, 3);
    ctx.fillRect(cx - 4, cy + 3, 8, 2);
    ctx.fillRect(cx - 2, cy + 5, 4, 2);
    ctx.fillRect(cx - 1, cy + 7, 2, 1);
    // reflet
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 3, cy - 2, 1, 1);
    ctx.fillRect(cx + 2, cy - 2, 1, 1);
  }

  function drawStar(sx, ent, t) {
    if (ent.collected) return;
    var cx = Math.round(sx + ent.w * 0.5);
    var cy = Math.round(ent.y + ent.h * 0.5);
    var pulse = 0.9 + 0.1 * Math.sin(t * 4);
    // halo
    ctx.fillStyle = 'rgba(247, 207, 76, 0.35)';
    ctx.beginPath(); ctx.arc(cx, cy, 12 * pulse, 0, Math.PI * 2); ctx.fill();
    // étoile pixel
    ctx.fillStyle = '#f7cf4c';
    ctx.fillRect(cx - 1, cy - 6, 2, 12);
    ctx.fillRect(cx - 6, cy - 1, 12, 2);
    ctx.fillRect(cx - 4, cy - 4, 8, 8);
    ctx.fillStyle = '#fff2a0';
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 1, cy - 1, 2, 2);
  }

  function drawShield(sx, ent, t) {
    if (ent.collected) return;
    var cx = Math.round(sx + ent.w * 0.5);
    var cy = Math.round(ent.y + ent.h * 0.5);
    var pulse = 0.85 + 0.15 * Math.sin(t * 4);
    ctx.fillStyle = 'rgba(125, 207, 255, 0.35)';
    ctx.beginPath(); ctx.arc(cx, cy, 10 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7dcfff';
    ctx.fillRect(cx - 4, cy - 4, 8, 6);
    ctx.fillRect(cx - 3, cy + 2, 6, 2);
    ctx.fillRect(cx - 2, cy + 4, 4, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2, cy - 2, 4, 3);
    ctx.fillRect(cx - 1, cy - 1, 1, 1);
  }

  function drawMagnet(sx, ent, t) {
    if (ent.collected) return;
    var cx = Math.round(sx + ent.w * 0.5);
    var cy = Math.round(ent.y + ent.h * 0.5);
    var pulse = 0.85 + 0.15 * Math.sin(t * 4);
    ctx.fillStyle = 'rgba(255, 138, 208, 0.35)';
    ctx.beginPath(); ctx.arc(cx, cy, 10 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8ad0';
    ctx.fillRect(cx - 4, cy - 5, 3, 8);
    ctx.fillRect(cx + 1, cy - 5, 3, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 4, cy - 6, 3, 2);
    ctx.fillRect(cx + 1, cy - 6, 3, 2);
    ctx.fillStyle = '#ffb0e0';
    ctx.fillRect(cx - 4, cy + 3, 8, 2);
  }

  function drawGem(sx, ent, t) {
    if (ent.collected) return;
    var cx = Math.round(sx + ent.w * 0.5);
    var cy = Math.round(ent.y + ent.h * 0.5);
    var pulse = 0.9 + 0.1 * Math.sin(t * 5);
    ctx.fillStyle = 'rgba(199, 125, 255, 0.35)';
    ctx.beginPath(); ctx.arc(cx, cy, 10 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c77dff';
    ctx.fillRect(cx - 3, cy - 5, 6, 10);
    ctx.fillRect(cx - 4, cy - 3, 8, 6);
    ctx.fillStyle = '#e0b0ff';
    ctx.fillRect(cx - 2, cy - 4, 4, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 1, cy - 2, 2, 2);
  }

  function drawGoalLine() {
    var gx = Math.round(RUN_LENGTH - distancePx);
    if (gx < -40 || gx > VIEW_W + 60) return;
    // poteau
    ctx.fillStyle = '#b8860b';
    ctx.fillRect(gx, groundY - 90, 3, 90);
    // fanion damier
    for (var r = 0; r < 8; r++) {
      for (var c = 0; c < 6; c++) {
        var color = (r + c) % 2 === 0 ? '#101a0d' : '#f7cf4c';
        ctx.fillStyle = color;
        ctx.fillRect(gx + 3 + c * 5, groundY - 90 + r * 5, 5, 5);
      }
    }
    // sol damier
    for (var sc = 0; sc < 10; sc++) {
      ctx.fillStyle = sc % 2 === 0 ? '#f7cf4c' : '#101a0d';
      ctx.fillRect(gx + sc * 4, groundY - 4, 4, 4);
    }
    // panneau GOAL
    ctx.fillStyle = '#f7cf4c';
    ctx.fillRect(gx - 22, groundY - 114, 54, 14);
    ctx.fillStyle = '#101a0d';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GOAL', gx + 5, groundY - 104);
    ctx.textAlign = 'left';
  }

  // ---------- Rendu du joueur ----------
  function drawPlayer() {
    var cx = player.x + player.w * 0.5;
    var cy = player.y + player.h * 0.5;

    // Ombre portée
    if (player.grounded) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(cx - 6, groundY - 1, 12, 2);
    } else {
      var dist = Math.max(0, (groundY - cy) / 50);
      ctx.fillStyle = 'rgba(0, 0, 0, ' + Math.max(0, 0.3 - dist * 0.15).toFixed(2) + ')';
      ctx.fillRect(cx - 5, groundY - 1, 10, 2);
    }

    // Traînée
    for (var t = 0; t < player.trail.length; t++) {
      var tr = player.trail[t];
      var lifeRatio = tr.life / 0.18;
      if (tr.boosted) {
        var hue = (t * 40 + timeAcc * 360) % 360;
        ctx.fillStyle = 'hsla(' + hue + ', 100%, 65%, ' + (0.5 * lifeRatio).toFixed(2) + ')';
      } else {
        ctx.fillStyle = 'rgba(154, 209, 126, ' + (0.28 * lifeRatio).toFixed(2) + ')';
      }
      ctx.fillRect(Math.round(tr.x) - 4, Math.round(tr.y) - 4, 8, 8);
    }

    // Bouclier (cercle lumineux)
    if (player.shield > 0) {
      var t2 = timeAcc * 3;
      var rad = 14 + Math.sin(t2) * 1.5;
      ctx.strokeStyle = 'rgba(125, 207, 255, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(125, 207, 255, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, rad + 3, 0, Math.PI * 2); ctx.stroke();
    }

    // Clignotement pendant invincibilité
    var blink = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 15) % 2 === 0;
    if (blink) return;

    // Sprite (bouclier = variante)
    var sprite = player.shield > 0 ? SPR_SHIELDED : SPR_PLAYER;
    drawSprite(sprite, cx, cy, 1.6, player.rotation, player.squashX, player.squashY);

    // Effet boost
    if (player.boostTimer > 0) {
      var bt = timeAcc * 10;
      for (var i = 0; i < 3; i++) {
        var bx = cx - 12 - i * 5;
        var by = cy + Math.sin(bt + i) * 4;
        ctx.fillStyle = 'hsla(' + ((timeAcc * 360 + i * 90) % 360) + ', 100%, 65%, 0.6)';
        ctx.fillRect(bx, by, 4, 2);
      }
    }
  }

  // ---------- Rendu global ----------
  function renderGame() {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    // Screen shake
    ctx.save();
    if (screenShake > 0) {
      var sx = (Math.random() - 0.5) * screenShake;
      var sy = (Math.random() - 0.5) * screenShake;
      ctx.translate(sx / scaleX, sy / scaleY);
    }

    ctx.save();
    ctx.scale(scaleX, scaleY);

    drawSkyDay();
    drawBackgroundCacti();
    drawGround();

    // Entités
    for (var i = 0; i < entities.length; i++) {
      var ent = entities[i];
      var sx = ent.x - distancePx;
      if (sx + ent.w < -20 || sx > VIEW_W + 20) continue;
      if (ent.kind === 'pot') drawPot(sx, ent);
      else if (ent.kind === 'agave') drawAgave(sx, ent);
      else if (ent.kind === 'thorns') drawThorns(sx, ent);
      else if (ent.kind === 'saguaro') drawSaguaro(sx, ent);
      else if (ent.kind === 'spring') drawSpring(sx, ent);
      else if (ent.kind === 'trampoline') drawTrampoline(sx, ent);
      else if (ent.kind === 'booster') drawBooster(sx, ent);
      else if (ent.kind === 'orb') drawOrb(sx, ent, timeAcc);
      else if (ent.kind === 'heart') drawHeart(sx, ent, timeAcc);
      else if (ent.kind === 'star') drawStar(sx, ent, timeAcc);
      else if (ent.kind === 'shield') drawShield(sx, ent, timeAcc);
      else if (ent.kind === 'magnet') drawMagnet(sx, ent, timeAcc);
      else if (ent.kind === 'gem') drawGem(sx, ent, timeAcc);
    }

    drawGoalLine();
    drawPlayer();

    // Bullets
    for (var b = 0; b < bullets.length; b++) {
      var bl = bullets[b];
      var hue = bl.hue;
      ctx.fillStyle = 'hsla(' + hue + ', 100%, 70%, 0.4)';
      ctx.beginPath(); ctx.arc(bl.x + 2, bl.y + 2, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f7cf4c';
      ctx.fillRect(Math.round(bl.x), Math.round(bl.y), bl.w, bl.h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(bl.x), Math.round(bl.y), 2, 1);
    }

    // Particules
    for (var p = 0; p < particles.length; p++) {
      var pt = particles[p];
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    ctx.restore();

    // Flash blanc
    if (screenFlash > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (screenFlash * 0.6).toFixed(2) + ')';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    ctx.restore();
  }

  // ==================== BOUCLE ====================
  function loop(now) {
    if (!lastFrameTime) lastFrameTime = now;
    var dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (phase === 'playing') updateSimulation(dt);
    renderGame();

    if (phase === 'playing') rafId = requestAnimationFrame(loop);
    else rafId = null;
  }

  // ==================== CONTRÔLES ====================
  function handleJumpPress() {
    if (phase === 'playing') {
      jumpHeld = true;
      jumpBufferTimer = 0.12;
      performJump();
    }
  }
  function handleJumpRelease() { jumpHeld = false; }

  function handleFirePress() {
    if (phase === 'playing') tryShoot();
  }

  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (phase === 'playing') {
        e.preventDefault();
        if (!e.repeat) handleJumpPress();
      } else if (phase === 'gameover' && !e.repeat) {
        e.preventDefault();
        startRun();
      }
    } else if (e.code === 'KeyX' || e.code === 'KeyF' || e.code === 'KeyJ') {
      if (phase === 'playing') {
        e.preventDefault();
        if (!e.repeat) handleFirePress();
      }
    }
  });
  window.addEventListener('keyup', function (e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') handleJumpRelease();
  });

  // Canvas : clic gauche = saut, clic droit = tir
  if (canvas) {
    canvas.addEventListener('pointerdown', function (e) {
      if (phase !== 'playing') return;
      e.preventDefault();
      if (e.button === 2 || e.ctrlKey || e.metaKey) {
        handleFirePress();
      } else {
        handleJumpPress();
      }
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  window.addEventListener('pointerup', handleJumpRelease);
  window.addEventListener('pointercancel', handleJumpRelease);

  // Bouton TIRER (souris + tactile)
  if (fireBtn) {
    fireBtn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      fireBtn.classList.add('is-pressed');
      handleFirePress();
    });
    fireBtn.addEventListener('pointerup', function () {
      fireBtn.classList.remove('is-pressed');
    });
    fireBtn.addEventListener('pointercancel', function () {
      fireBtn.classList.remove('is-pressed');
    });
    fireBtn.addEventListener('pointerleave', function () {
      fireBtn.classList.remove('is-pressed');
    });
  }

  if (playTopBtn) playTopBtn.addEventListener('click', startRun);
  if (overlayPlayBtn) overlayPlayBtn.addEventListener('click', startRun);

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('pagehide', stopMusic);

  // ==================== INIT ====================
  soundEnabled = loadSoundPref();
  syncSoundBtn();
  syncFullscreenBtn();
  renderTop3();
  initBackground();
  resizeCanvas();
  buildLevel();
  syncHud();
  renderGame();
})();
