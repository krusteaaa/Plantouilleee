window.CACTULAND_DATA = (function() {
  const MAX_POINTS = 50;

  const ICONS = {
    seed: '<path d="M12 21V11M12 11C12 7 9 4 5 4c0 4 3 7 7 7zm0 2c0-4 3-7 7-7 0 4-3 7-7 7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    desert: '<path d="M12 21V6a2 2 0 1 0-4 0M12 11h3a2 2 0 0 0 2-2V7M12 15H9a2 2 0 0 1-2-2v-2M7 21h10" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    tropical: '<path d="M12 21v-9m0 0C10 7 6 5 3 7c3 1 5 3 6 5m3 0c2-5 6-7 9-5-3 1-5 3-6 5m-3 0c-1-4 1-8 4-9-1 3-2 6-1 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    foret: '<path d="M12 3l-5 7h3l-4 6h12l-4-6h3l-5-7zM12 16v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    legumes: '<path d="M15 9l-8 8c-1.5 1.5-3 0-2-2l8-8m2 2l3-3m-3 3l-3-3m5-1l2-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 4c0 2-1 3-1 3s1-1 3-1M18 8c-2 0-3-1-3-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    fruitiers: '<path d="M12 8c-3 0-6 2.5-6 6.5 0 3.8 2.5 6.5 6 6.5s6-2.7 6-6.5C18 10.5 15 8 12 8zM12 8V5m0 0c1-2 3-2 4-1-1 1-2.5 1.5-4 1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    synergy: '<path d="M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6l2.1 2.1m0-12.8l-2.1 2.1M7.7 16.3l-2.1 2.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    drop: '<path d="M12 4s-6 6.5-6 10.5a6 6 0 1 0 12 0C18 10.5 12 4 12 4z" fill="none" stroke="currentColor" stroke-width="2"/>',
    shield: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    flower: '<circle cx="12" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4.5a2.5 2.5 0 0 1 2.5 2.5c0 1.4-1.1 2.5-2.5 2.5S9.5 8.4 9.5 7A2.5 2.5 0 0 1 12 4.5zm0 10a2.5 2.5 0 0 1 2.5 2.5A2.5 2.5 0 0 1 12 19.5 2.5 2.5 0 0 1 9.5 17a2.5 2.5 0 0 1 2.5-2.5zM4.5 12A2.5 2.5 0 0 1 7 9.5c1.4 0 2.5 1.1 2.5 2.5S8.4 14.5 7 14.5A2.5 2.5 0 0 1 4.5 12zm10 0a2.5 2.5 0 0 1 2.5-2.5 2.5 2.5 0 0 1 2.5 2.5 2.5 2.5 0 0 1-2.5 2.5 2.5 2.5 0 0 1-2.5-2.5z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    sun: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9l2.1 2.1m10 10l2.1 2.1m0-14.2L17 7M7 17l-2.1 2.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    star: '<path d="M12 3l2.6 5.3L20 9.1l-4 3.9.9 5.5L12 15.8 7.1 18.5 8 13l-4-3.9 5.4-.8L12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    root: '<path d="M12 3v8m0 0c-3 2-4 5-6 9m6-9c3 2 4 5 6 9m-6-9v9m-3-4c-2 0-3 1-4 3m9-3c2 0 3 1 4 3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>'
  };

  const TIER_LABEL = {
    center: 'Origine',
    gateway: 'Spécialisation',
    small: 'Talent mineur',
    notable: 'Talent notable',
    keystone: 'Clé de voûte',
    bridge: 'Pont de synergie'
  };

  const SPECS = [
    {
      id: 'desert', name: 'Désert', icon: 'desert', color: '#C97B4A', angle: -90,
      branches: [
        { name: 'Aridité', icon: 'drop', talents: [
          { name: 'Peau de cactus', niv: 2, desc: '-15% eau consommée sur les parcelles sèches.', stats: { waterSave: 15 } },
          { name: 'Racines profondes', niv: 10, desc: '+1 emplacement désert et stockage d’eau doublé.', stats: { slots: 1, waterSave: 10 } },
          { name: 'Cœur sec', niv: 26, desc: 'Immunisé contre la sécheresse et les canicules.', stats: { waterSave: 25, growth: 10 } }
        ]},
        { name: 'Épines', icon: 'shield', talents: [
          { name: 'Épine acérée', niv: 3, desc: 'Protège 1 plante des nuisibles mineurs.', stats: { defense: 15 } },
          { name: 'Bouclier épineux', niv: 14, desc: 'Protège toute la parcelle des rongeurs.', stats: { defense: 35 } },
          { name: 'Forteresse', niv: 30, desc: 'Nuisibles bloqués et convertis en compost.', stats: { defense: 50, yield: 15 } }
        ]},
        { name: 'Floraison', icon: 'flower', talents: [
          { name: 'Fleur de jour', niv: 5, desc: '+25% vitesse de floraison en plein soleil.', stats: { bloom: 25 } },
          { name: 'Fleur de minuit', niv: 18, desc: 'Débloque la floraison nocturne rare.', stats: { bloom: 25, beauty: 15 } },
          { name: 'Reine du désert', niv: 35, desc: 'Chance d’obtenir des cactus légendaires.', stats: { bloom: 40, beauty: 35 } }
        ]}
      ]
    },
    {
      id: 'tropical', name: 'Tropicales', icon: 'tropical', color: '#4A7C4E', angle: -18,
      branches: [
        { name: 'Humidité', icon: 'drop', talents: [
          { name: 'Brumisateur', niv: 2, desc: '+10% croissance dans les serres humides.', stats: { growth: 10 } },
          { name: 'Rosée matinale', niv: 10, desc: 'Arrosage automatique partiel chaque matin.', stats: { waterSave: 15, growth: 10 } },
          { name: 'Forêt de pluie', niv: 26, desc: 'Les plantes tropicales ne fanent plus.', stats: { growth: 25, waterSave: 20 } }
        ]},
        { name: 'Croissance', icon: 'sun', talents: [
          { name: 'Sève vive', niv: 3, desc: '+20% vitesse de pousse globale.', stats: { growth: 20 } },
          { name: 'Liane rapide', niv: 14, desc: '+1 emplacement vertical par parcelle.', stats: { slots: 1, growth: 10 } },
          { name: 'Jungle perso', niv: 30, desc: 'Débloque les spécimens géants.', stats: { growth: 35, yield: 20 } }
        ]},
        { name: 'Feuillage', icon: 'flower', talents: [
          { name: 'Grande feuille', niv: 5, desc: 'Débloque 3 décors tropicaux.', stats: { beauty: 20 } },
          { name: 'Canopée', niv: 18, desc: '+50% esthétique et valeur du jardin.', stats: { beauty: 50 } },
          { name: 'Monstera royale', niv: 35, desc: 'Débloque les feuillages panachés légendaires.', stats: { beauty: 45, yield: 15 } }
        ]}
      ]
    },
    {
      id: 'foret', name: 'Forêt', icon: 'foret', color: '#2E4A32', angle: 54,
      branches: [
        { name: 'Saisons', icon: 'sun', talents: [
          { name: 'Résistance au gel', niv: 2, desc: '-30% dégâts hivernaux sur le jardin.', stats: { defense: 20 } },
          { name: 'Cycle des saisons', niv: 10, desc: '+1 récolte bonus à chaque changement de saison.', stats: { yield: 15 } },
          { name: 'Équinoxe', niv: 26, desc: 'Gains et XP doublés au printemps et en automne.', stats: { yield: 30, growth: 20 } }
        ]},
        { name: 'Racines', icon: 'root', talents: [
          { name: 'Symbiose', niv: 3, desc: '+10% XP générée par les arbres.', stats: { growth: 10, yield: 10 } },
          { name: 'Réseau mycélien', niv: 14, desc: 'Les plantes voisines partagent leurs nutriments.', stats: { yield: 20, waterSave: 10 } },
          { name: 'Vieille souche', niv: 30, desc: 'Débloque les arbres centenaires à forte aura.', stats: { yield: 30, beauty: 25 } }
        ]},
        { name: 'Sous-bois', icon: 'flower', talents: [
          { name: 'Mousse douce', niv: 5, desc: 'Débloque 3 décors forestiers.', stats: { beauty: 20 } },
          { name: 'Fougères', niv: 18, desc: '+50% biodiversité et attraction d’insectes utiles.', stats: { beauty: 30, bloom: 20 } },
          { name: 'Clairière', niv: 35, desc: 'Crée une clairière enchantée au cœur du jardin.', stats: { beauty: 50, bloom: 25 } }
        ]}
      ]
    },
    {
      id: 'legumes', name: 'Légumes', icon: 'legumes', color: '#7FAE72', angle: 126,
      branches: [
        { name: 'Potager', icon: 'root', talents: [
          { name: 'Terre riche', niv: 2, desc: '+15% rendement sur les légumes racines.', stats: { yield: 15 } },
          { name: 'Rotation cultures', niv: 10, desc: '+1 emplacement potager et sol régénéré.', stats: { slots: 1, yield: 10 } },
          { name: 'Sol vivant', niv: 26, desc: 'Les cultures repoussent naturellement sans replanter.', stats: { yield: 25, growth: 15 } }
        ]},
        { name: 'Rendement', icon: 'star', talents: [
          { name: 'Récolte précoce', niv: 3, desc: '-20% temps de maturation des légumes.', stats: { growth: 20 } },
          { name: 'Double récolte', niv: 14, desc: 'Chance d’obtenir 2 récoltes par cycle.', stats: { yield: 25 } },
          { name: 'Potager abondance', niv: 30, desc: 'Récoltes ×3 lors des cycles parfaits.', stats: { yield: 45 } }
        ]},
        { name: 'Compagnonnage', icon: 'synergy', talents: [
          { name: 'Association', niv: 5, desc: 'Bonus tomate + basilic activé.', stats: { yield: 15, growth: 10 } },
          { name: 'Trio fertile', niv: 18, desc: 'Bonus de compagnonnage ×2.', stats: { yield: 25, bloom: 15 } },
          { name: 'Jardin synergique', niv: 35, desc: 'Les bonus s’étendent à toute la parcelle.', stats: { yield: 35, growth: 20, beauty: 15 } }
        ]}
      ]
    },
    {
      id: 'fruitiers', name: 'Fruitiers', icon: 'fruitiers', color: '#E0A020', angle: 198,
      branches: [
        { name: 'Greffe', icon: 'synergy', talents: [
          { name: 'Greffe simple', niv: 2, desc: 'Permet d’hybrider 2 arbres fruitiers.', stats: { hybrids: 1 } },
          { name: 'Greffe multiple', niv: 10, desc: 'Jusqu’à 3 variétés sur un même tronc.', stats: { hybrids: 1, yield: 15 } },
          { name: 'Arbre unique', niv: 26, desc: 'Débloque les hybrides fruitiers légendaires.', stats: { hybrids: 2, beauty: 25 } }
        ]},
        { name: 'Récolte', icon: 'star', talents: [
          { name: 'Cueillette', niv: 3, desc: '+20% fruits récoltés à chaque saison.', stats: { yield: 20 } },
          { name: 'Saison des fruits', niv: 14, desc: '+1 récolte de fruits par année en jeu.', stats: { yield: 20, slots: 1 } },
          { name: "Arbre de l'année", niv: 30, desc: 'Récolte ×3 sur votre arbre favori.', stats: { yield: 40 } }
        ]},
        { name: 'Verger', icon: 'sun', talents: [
          { name: 'Taille douce', niv: 5, desc: '+10% croissance des jeunes pousses.', stats: { growth: 10 } },
          { name: 'Pollinisation', niv: 18, desc: '+2 emplacements et bonus abeilles.', stats: { slots: 2, bloom: 20 } },
          { name: 'Grand verger', niv: 35, desc: 'Débloque les vergers monumentaux.', stats: { slots: 2, yield: 25, beauty: 30 } }
        ]}
      ]
    }
  ];

  const BRIDGES = [
    {
      id: 'br_desert_tropical', angle: -54, r: 340,
      fromNode: 'desert_b2_0', toNode: 'tropical_b0_0',
      name: 'Serre Aride', color: '#8F9B58',
      desc: 'Synergie Désert + Tropicales : écarts thermiques stimulant la floraison et la croissance.',
      stats: { bloom: 25, growth: 10 }
    },
    {
      id: 'br_tropical_foret', angle: 18, r: 340,
      fromNode: 'tropical_b2_0', toNode: 'foret_b0_0',
      name: 'Canopée Tempérée', color: '#3C6340',
      desc: 'Synergie Tropicales + Forêt : l’ombre limite l’évaporation et protège les pousses.',
      stats: { waterSave: 30, defense: 15 }
    },
    {
      id: 'br_foret_legumes', angle: 90, r: 340,
      fromNode: 'foret_b2_0', toNode: 'legumes_b0_0',
      name: 'Permaculture Humus', color: '#588255',
      desc: 'Synergie Forêt + Légumes : le paillage forestier enrichit fortement le potager.',
      stats: { yield: 20, waterSave: 10 }
    },
    {
      id: 'br_legumes_fruitiers', angle: 162, r: 340,
      fromNode: 'legumes_b2_0', toNode: 'fruitiers_b0_0',
      name: 'Jardin-Forêt', color: '#B29648',
      desc: 'Synergie Légumes + Fruitiers : les pollinisateurs boostent rendement et hybrides.',
      stats: { yield: 20, hybrids: 1 }
    },
    {
      id: 'br_fruitiers_desert', angle: -126, r: 340,
      fromNode: 'fruitiers_b2_0', toNode: 'desert_b0_0',
      name: 'Oasis Sucrée', color: '#D68D35',
      desc: 'Synergie Fruitiers + Désert : le plein soleil concentre les arômes et la valeur.',
      stats: { yield: 15, beauty: 25, bloom: 15 }
    }
  ];

  function computeSummary(allocatedIds, nodes) {
    const summary = {
      yield: 0,
      growth: 0,
      waterSave: 0,
      bloom: 0,
      beauty: 0,
      defense: 0,
      slots: 0,
      hybrids: 0,
      keystones: 0,
      bridges: 0
    };

    allocatedIds.forEach(id => {
      const n = nodes[id];
      if (!n) return;
      if (n.type === 'keystone') summary.keystones++;
      if (n.type === 'bridge') summary.bridges++;
      if (!n.stats) return;
      Object.entries(n.stats).forEach(([k, v]) => {
        summary[k] = (summary[k] || 0) + v;
      });
    });

    return summary;
  }

  return {
    MAX_POINTS,
    ICONS,
    TIER_LABEL,
    SPECS,
    BRIDGES,
    computeSummary
  };
})();
