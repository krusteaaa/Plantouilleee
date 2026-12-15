// ==================== CONFIGURATION ====================
// ⭐⭐⭐ C'EST ICI QUE TU CHANGES TES GRAPHISMES ⭐⭐⭐
//
// Pour remplacer une image, change juste le chemin après les ":"
// Format : 'nom_logique': 'chemin/vers/mon_image.png'
// Le nom_logique NE CHANGE PAS (le code du jeu s'en sert).
//
// Si une image est manquante → le jeu dessine une forme colorée à la place.
// Tu peux donc ajouter tes images PROGRESSIVEMENT, une par une.

window.CONFIG = {

  // ============================================================
  // GRAPHISMES — remplace les chemins par tes propres PNG
  // ============================================================
  IMAGES: {

    // --- JOUEUR : Dr-Cactus (8 images : 4 directions × 2 frames) ---
    'player_drcactus_down_0':   'assets/drcactus_down_0.png',
    'player_drcactus_down_1':   'assets/drcactus_down_1.png',
    'player_drcactus_up_0':     'assets/drcactus_up_0.png',
    'player_drcactus_up_1':     'assets/drcactus_up_1.png',
    'player_drcactus_left_0':   'assets/drcactus_left_0.png',
    'player_drcactus_left_1':   'assets/drcactus_left_1.png',
    'player_drcactus_right_0':  'assets/drcactus_right_0.png',
    'player_drcactus_right_1':  'assets/drcactus_right_1.png',

    // --- JOUEUR : Tibo-Hunter (8 images) ---
    'player_tibo_down_0':       'assets/tibo_down_0.png',
    'player_tibo_down_1':       'assets/tibo_down_1.png',
    'player_tibo_up_0':         'assets/tibo_up_0.png',
    'player_tibo_up_1':         'assets/tibo_up_1.png',
    'player_tibo_left_0':       'assets/tibo_left_0.png',
    'player_tibo_left_1':       'assets/tibo_left_1.png',
    'player_tibo_right_0':      'assets/tibo_right_0.png',
    'player_tibo_right_1':      'assets/tibo_right_1.png',

    // --- ENNEMIS (2 frames chacun : idle + marche) ---
    'enemy_scorpion_0':         'assets/scorpion_0.png',
    'enemy_scorpion_1':         'assets/scorpion_1.png',
    'enemy_tumbleweed_0':       'assets/tumbleweed_0.png',
    'enemy_tumbleweed_1':       'assets/tumbleweed_1.png',
    'enemy_snake_0':            'assets/snake_0.png',
    'enemy_snake_1':            'assets/snake_1.png',
    'enemy_lizard_0':           'assets/lizard_0.png',
    'enemy_lizard_1':           'assets/lizard_1.png',
    'enemy_boss_0':             'assets/boss_0.png',
    'enemy_boss_1':             'assets/boss_1.png',

    // --- PICKUPS ---
    'pickup_xp_small':          'assets/xp_small.png',
    'pickup_xp_medium':         'assets/xp_medium.png',
    'pickup_xp_large':          'assets/xp_large.png',
    'pickup_heart':             'assets/heart.png',
    'pickup_magnet':            'assets/magnet.png',
    'pickup_bomb':              'assets/bomb.png',

    // --- DÉCORS (sprites statiques) ---
    'decor_grass':              'assets/grass.png',
    'decor_rock':               'assets/rock.png',
    'decor_pebbles':            'assets/pebbles.png',
    'decor_cactus_small':       'assets/cactus_small.png',
    'decor_flower':             'assets/flower.png',
    'decor_bones':              'assets/bones.png',
    'decor_dead_bush':          'assets/dead_bush.png',
  },

  // ============================================================
  // CONSTANTES DE JEU (tu peux ajuster si tu veux)
  // ============================================================
  LEVEL_DURATION: 20 * 60,     // 20 minutes
  BOSS_INTERVAL:  2 * 60,      // 1 boss toutes les 2 minutes
  BOSS_FINAL_AT: 19 * 60,      // dernier boss à 19 min

  PLAYER: {
    baseHp: 100,
    baseSpeed: 80,
    drcactusSpeedMult: 1.10,
    tiboDamageMult: 1.15,
    invincibilityAfterHit: 0.7,
    magnetBaseRange: 55,
  },

  XP: {
    baseNext: 5,
    levelScale: 2,
    powerCurve: 1.4,
  },

  WORLD: {
    decorGridSize: 48,
    dustParticleCount: 40,
  },

  CAMERA: {
    followLerp: 10,
  },

  SPAWN: {
    baseRate: 1.2,
    minRate: 0.22,
    rateRampDuration: 400,
    countRamp: 45,
  },

  COLORS: {
    sand: '#c8a860',
    sandDark: '#b89860',
    sandLight: '#f0e0b8',
    xpSmall: '#7ab85a',
    xpMedium: '#5ac8fa',
    xpLarge: '#f7cf4c',
    xpEpic: '#e74c3c',
  },
};

// ==================== FALLBACKS ====================
// Utilisés si une image n'est pas chargée (pour que le jeu marche quand même).
window.SPRITE_FALLBACKS = {
  'player_drcactus_down_0':  { color: '#4a7c3a', shape: 'rect',    w: 20, h: 24 },
  'player_drcactus_down_1':  { color: '#4a7c3a', shape: 'rect',    w: 20, h: 24 },
  'player_drcactus_up_0':    { color: '#3d6234', shape: 'rect',    w: 20, h: 24 },
  'player_drcactus_up_1':    { color: '#3d6234', shape: 'rect',    w: 20, h: 24 },
  'player_drcactus_left_0':  { color: '#4a7c3a', shape: 'rect',    w: 20, h: 24 },
  'player_drcactus_left_1':  { color: '#4a7c3a', shape: 'rect',    w: 20, h: 24 },
  'player_drcactus_right_0': { color: '#4a7c3a', shape: 'rect',    w: 20, h: 24 },
  'player_drcactus_right_1': { color: '#4a7c3a', shape: 'rect',    w: 20, h: 24 },
  'player_tibo_down_0':      { color: '#6b7d3a', shape: 'rect',    w: 20, h: 24 },
  'player_tibo_down_1':      { color: '#6b7d3a', shape: 'rect',    w: 20, h: 24 },
  'player_tibo_up_0':        { color: '#5a6b30', shape: 'rect',    w: 20, h: 24 },
  'player_tibo_up_1':        { color: '#5a6b30', shape: 'rect',    w: 20, h: 24 },
  'player_tibo_left_0':      { color: '#6b7d3a', shape: 'rect',    w: 20, h: 24 },
  'player_tibo_left_1':      { color: '#6b7d3a', shape: 'rect',    w: 20, h: 24 },
  'player_tibo_right_0':     { color: '#6b7d3a', shape: 'rect',    w: 20, h: 24 },
  'player_tibo_right_1':     { color: '#6b7d3a', shape: 'rect',    w: 20, h: 24 },
  'enemy_scorpion_0':        { color: '#a0522d', shape: 'ellipse', w: 16, h: 12 },
  'enemy_scorpion_1':        { color: '#a0522d', shape: 'ellipse', w: 16, h: 12 },
  'enemy_tumbleweed_0':      { color: '#a89060', shape: 'circle',  w: 14, h: 14 },
  'enemy_tumbleweed_1':      { color: '#a89060', shape: 'circle',  w: 14, h: 14 },
  'enemy_snake_0':           { color: '#7ab85a', shape: 'capsule', w: 16, h: 8  },
  'enemy_snake_1':           { color: '#7ab85a', shape: 'capsule', w: 16, h: 8  },
  'enemy_lizard_0':          { color: '#4a7c3a', shape: 'capsule', w: 18, h: 10 },
  'enemy_lizard_1':          { color: '#4a7c3a', shape: 'capsule', w: 18, h: 10 },
  'enemy_boss_0':            { color: '#8b0000', shape: 'ellipse', w: 32, h: 28 },
  'enemy_boss_1':            { color: '#8b0000', shape: 'ellipse', w: 32, h: 28 },
  'pickup_xp_small':         { color: '#7ab85a', shape: 'diamond', w: 6,  h: 6  },
  'pickup_xp_medium':        { color: '#5ac8fa', shape: 'diamond', w: 8,  h: 8  },
  'pickup_xp_large':         { color: '#f7cf4c', shape: 'diamond', w: 10, h: 10 },
  'pickup_heart':            { color: '#ff6b6b', shape: 'circle',  w: 10, h: 10 },
  'pickup_magnet':           { color: '#ff8ad0', shape: 'circle',  w: 10, h: 10 },
  'pickup_bomb':             { color: '#f7cf4c', shape: 'circle',  w: 10, h: 10 },
  'decor_grass':             { color: '#7ab85a', shape: 'tuft',    w: 6,  h: 6  },
  'decor_rock':              { color: '#a89060', shape: 'ellipse', w: 12, h: 8  },
  'decor_pebbles':           { color: '#8a7850', shape: 'dots',    w: 8,  h: 4  },
  'decor_cactus_small':      { color: '#5a9a4a', shape: 'rect',    w: 6,  h: 12 },
  'decor_flower':            { color: '#ff6b9d', shape: 'dots',    w: 6,  h: 6  },
  'decor_bones':             { color: '#e8d8b0', shape: 'dots',    w: 8,  h: 4  },
  'decor_dead_bush':         { color: '#8b7355', shape: 'tuft',    w: 8,  h: 8  },
};
