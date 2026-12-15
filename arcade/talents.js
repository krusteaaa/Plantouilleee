// ==================== ARBRE DE TALENTS ====================
// Structure de données des talents.
// Chaque talent a : id, name, icon, desc, branch, tier, cost, requires, effect

window.TALENT_BRANCHES = [
  { id: 'weapons',  name: 'Armes',   color: '#5a9a4a', x: 0.12 },
  { id: 'damage',   name: 'Dégâts',  color: '#d97b3a', x: 0.37 },
  { id: 'defense',  name: 'Défense', color: '#c0392b', x: 0.63 },
  { id: 'speed',    name: 'Vitesse', color: '#4a90c2', x: 0.88 },
];

window.TALENTS = [

  // ============ BRANCHE ARMES ============
  { id: 'needle_1',    name: 'Aiguilles',     icon: '🌵', branch: 'weapons', tier: 0, cost: 1, requires: [],
    desc: 'Débloque l\'arme Aiguilles niv 1',
    effect: { type: 'weapon', id: 'needle', level: 1 } },
  { id: 'aura_1',      name: 'Aura d\'Épines', icon: '✨', branch: 'weapons', tier: 1, cost: 1, requires: ['needle_1'],
    desc: 'Débloque l\'Aura d\'Épines niv 1',
    effect: { type: 'weapon', id: 'aura', level: 1 } },
  { id: 'boomerang_1', name: 'Boomerang',     icon: '🌱', branch: 'weapons', tier: 2, cost: 1, requires: ['aura_1'],
    desc: 'Débloque le Cactus Boomerang niv 1',
    effect: { type: 'weapon', id: 'boomerang', level: 1 } },
  { id: 'lightning_1', name: 'Foudre',        icon: '⚡', branch: 'weapons', tier: 3, cost: 1, requires: ['boomerang_1'],
    desc: 'Débloque la Foudre niv 1',
    effect: { type: 'weapon', id: 'lightning', level: 1 } },
  { id: 'mastery_1',   name: 'Maîtrise',      icon: '👑', branch: 'weapons', tier: 4, cost: 2, requires: ['lightning_1'],
    desc: 'TOUTES les armes gagnent +1 niveau',
    effect: { type: 'weapon_all', amount: 1 } },

  // ============ BRANCHE DÉGÂTS ============
  { id: 'force_1',     name: 'Force I',       icon: '💪', branch: 'damage', tier: 0, cost: 1, requires: [],
    desc: '+15% dégâts de toutes les armes',
    effect: { type: 'stat', stat: 'damage', value: 1 } },
  { id: 'force_2',     name: 'Force II',      icon: '💪', branch: 'damage', tier: 1, cost: 1, requires: ['force_1'],
    desc: '+15% dégâts',
    effect: { type: 'stat', stat: 'damage', value: 1 } },
  { id: 'force_3',     name: 'Force III',     icon: '💪', branch: 'damage', tier: 2, cost: 1, requires: ['force_2'],
    desc: '+15% dégâts',
    effect: { type: 'stat', stat: 'damage', value: 1 } },
  { id: 'force_4',     name: 'Force IV',      icon: '💪', branch: 'damage', tier: 3, cost: 1, requires: ['force_3'],
    desc: '+20% dégâts',
    effect: { type: 'stat', stat: 'damage', value: 2 } },
  { id: 'force_5',     name: 'Force V',       icon: '💪', branch: 'damage', tier: 4, cost: 2, requires: ['force_4'],
    desc: '+30% dégâts',
    effect: { type: 'stat', stat: 'damage', value: 3 } },

  // ============ BRANCHE DÉFENSE ============
  { id: 'robust_1',    name: 'Robustesse I',  icon: '❤️', branch: 'defense', tier: 0, cost: 1, requires: [],
    desc: '+20 PV maximum',
    effect: { type: 'stat', stat: 'maxHp', value: 20 } },
  { id: 'robust_2',    name: 'Robustesse II', icon: '❤️', branch: 'defense', tier: 1, cost: 1, requires: ['robust_1'],
    desc: '+20 PV maximum',
    effect: { type: 'stat', stat: 'maxHp', value: 20 } },
  { id: 'regen_1',     name: 'Régénération',  icon: '🌿', branch: 'defense', tier: 2, cost: 1, requires: ['robust_2'],
    desc: '+0.5 PV par seconde',
    effect: { type: 'stat', stat: 'regen', value: 1 } },
  { id: 'regen_2',     name: 'Régénération II', icon: '🌿', branch: 'defense', tier: 3, cost: 1, requires: ['regen_1'],
    desc: '+0.5 PV/s',
    effect: { type: 'stat', stat: 'regen', value: 1 } },
  { id: 'shield_1',    name: 'Bouclier',      icon: '🛡️', branch: 'defense', tier: 4, cost: 2, requires: ['regen_2'],
    desc: '+50 PV maximum',
    effect: { type: 'stat', stat: 'maxHp', value: 50 } },

  // ============ BRANCHE VITESSE ============
  { id: 'speed_1',     name: 'Vitesse I',     icon: '💨', branch: 'speed', tier: 0, cost: 1, requires: [],
    desc: '+12% vitesse de déplacement',
    effect: { type: 'stat', stat: 'speed', value: 1 } },
  { id: 'speed_2',     name: 'Vitesse II',    icon: '💨', branch: 'speed', tier: 1, cost: 1, requires: ['speed_1'],
    desc: '+12% vitesse',
    effect: { type: 'stat', stat: 'speed', value: 1 } },
  { id: 'agility_1',   name: 'Agilité',       icon: '⚡', branch: 'speed', tier: 2, cost: 1, requires: ['speed_2'],
    desc: '-10% temps de recharge',
    effect: { type: 'stat', stat: 'cooldown', value: 1 } },
  { id: 'agility_2',   name: 'Agilité II',    icon: '⚡', branch: 'speed', tier: 3, cost: 1, requires: ['agility_1'],
    desc: '-10% temps de recharge',
    effect: { type: 'stat', stat: 'cooldown', value: 1 } },
  { id: 'magnet_1',    name: 'Aimant',        icon: '🧲', branch: 'speed', tier: 4, cost: 2, requires: ['agility_2'],
    desc: '+30% portée d\'aimant',
    effect: { type: 'stat', stat: 'magnet', value: 1 } },
];

// ==================== APPLICATION D'UN TALENT ====================
// Modifie le joueur selon l'effet du talent acheté.
window.applyTalentEffect = function (player, talent) {
  const e = talent.effect;
  if (!e) return;

  if (e.type === 'weapon') {
    const owned = player.weapons.find(function (w) { return w.id === e.id; });
    if (owned) owned.level = Math.max(owned.level, e.level);
    else player.weapons.push({ id: e.id, level: e.level, timer: 0 });
  } else if (e.type === 'weapon_all') {
    for (const w of player.weapons) w.level += e.amount;
  } else if (e.type === 'stat') {
    if (e.stat === 'damage')   player.passives.damage   = (player.passives.damage   || 0) + e.value;
    if (e.stat === 'speed')    player.passives.speed    = (player.passives.speed    || 0) + e.value;
    if (e.stat === 'cooldown') player.passives.cooldown = (player.passives.cooldown || 0) + e.value;
    if (e.stat === 'magnet')   player.passives.magnet   = (player.passives.magnet   || 0) + e.value;
    if (e.stat === 'regen')    player.passives.regen    = (player.passives.regen    || 0) + e.value;
    if (e.stat === 'maxHp') {
      player.maxHp += e.value;
      player.hp = Math.min(player.maxHp, player.hp + e.value);
    }
  }
};