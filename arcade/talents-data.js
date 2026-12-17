window.CACTULAND_DATA = (function() {
  const MAX_POINTS = 50;

  const SVG_ICONS = {
    seed: '<path d="M12 21V11M12 11C12 6.8 8.8 4 4.5 4c0 4.2 3.2 7 7.5 7zm0 2c0-4.2 3.2-7 7.5-7 0 4.2-3.2 7-7.5 7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    desert: '<path d="M12 21V6a2 2 0 1 0-4 0M12 11h3a2 2 0 0 0 2-2V7M12 15H9a2 2 0 0 1-2-2v-2M7 21h10" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    tropical: '<path d="M12 21v-9m0 0C10 7 6 5 3 7c3 1 5 3 6 5m3 0c2-5 6-7 9-5-3 1-5 3-6 5m-3 0c-1-4 1-8 4-9-1 3-2 6-1 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    foret: '<path d="M12 3l-5 7h3l-4 6h12l-4-6h3l-5-7zM12 16v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    legumes: '<path d="M15 9l-8 8c-1.5 1.5-3 0-2-2l8-8m2 2l3-3m-3 3l-3-3m5-1l2-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 4c0 2-1 3-1 3s1-1 3-1M18 8c-2 0-3-1-3-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    fruitiers: '<path d="M12 8c-3 0-6 2.5-6 6.5 0 3.8 2.5 6.5 6 6.5s6-2.7 6-6.5C18 10.5 15 8 12 8zM12 8V5m0 0c1-2 3-2 4-1-1 1-2.5 1.5-4 1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    link: '<circle cx="8" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 12h2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    crown: '<path d="M4 18L2 7l6 4 4-6 4 6 6-4-2 11H4zm0 2h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
  };

  const KIND_TEXT = {
    center: 'Origine',
    gateway: 'Spécialisation',
    small: 'Talent mineur',
    notable: 'Talent notable',
    keystone: 'Clé de voûte',
    link: 'Liaison d’anneau'
  };

  const SPECS = [
    {
      id: 'desert', name: 'Désert', icon: 'desert', color: '#C97B4A', angle: -90,
      branches: [
        { name: 'Aridité', talents: [
          { name: 'Peau de cactus', niv: 2, desc: '-15% eau consommée', effect: { water: 15 } },
          { name: 'Racines profondes', niv: 12, desc: '+1 emplacement désert', effect: { slots: 1 } },
          { name: 'Cœur sec', niv: 28, desc: 'Immunisé contre la sécheresse', effect: { water: 25 } }
        ]},
        { name: 'Épines', talents: [
          { name: 'Épine acérée', niv: 3, desc: 'Protège 1 plante', effect: { def: 15 } },
          { name: 'Bouclier épineux', niv: 14, desc: 'Protège la parcelle', effect: { def: 30 } },
          { name: 'Forteresse', niv: 30, desc: 'Nuisibles bloqués', effect: { def: 45 } }
        ]},
        { name: 'Floraison', talents: [
          { name: 'Fleur de jour', niv: 5, desc: '+25% floraison', effect: { bloom: 25 } },
          { name: 'Fleur de minuit', niv: 18, desc: 'Floraison nocturne', effect: { bloom: 30 } },
          { name: 'Reine du désert', niv: 35, desc: 'Cactus légendaires', effect: { bloom: 40, beauty: 25 } }
        ]}
      ],
      sideTalent: { name: 'Réserve de sève', niv: 9, angleOffset: 10, r: 355, desc: '+10% eau et +10% floraison', effect: { water: 10, bloom: 10 } }
    },
    {
      id: 'tropical', name: 'Tropicales', icon: 'tropical', color: '#4A7C4E', angle: -18,
      branches: [
        { name: 'Humidité', talents: [
          { name: 'Brumisateur', niv: 2, desc: '+10% croissance', effect: { growth: 10 } },
          { name: 'Rosée matinale', niv: 12, desc: 'Bonus matinal', effect: { growth: 15, water: 10 } },
          { name: 'Forêt de pluie', niv: 28, desc: 'Ne fanent plus', effect: { growth: 25 } }
        ]},
        { name: 'Croissance', talents: [
          { name: 'Sève vive', niv: 3, desc: '+20% vitesse', effect: { growth: 20 } },
          { name: 'Liane rapide', niv: 14, desc: '+1 emplacement', effect: { slots: 1 } },
          { name: 'Jungle perso', niv: 30, desc: 'Plantes géantes', effect: { growth: 35 } }
        ]},
        { name: 'Feuillage', talents: [
          { name: 'Grande feuille', niv: 5, desc: '3 décors', effect: { beauty: 20 } },
          { name: 'Canopée', niv: 18, desc: '+50% esthétique', effect: { beauty: 50 } },
          { name: 'Monstera royale', niv: 35, desc: 'Feuillages légendaires', effect: { beauty: 40 } }
        ]}
      ],
      sideTalent: { name: 'Brume nourricière', niv: 9, angleOffset: -10, r: 355, desc: '+15% croissance tropicale', effect: { growth: 15 } }
    },
    {
      id: 'foret', name: 'Forêt', icon: 'foret', color: '#2E4A32', angle: 54,
      branches: [
        { name: 'Saisons', talents: [
          { name: 'Résistance au gel', niv: 2, desc: '-30% dégâts hiver', effect: { def: 20 } },
          { name: 'Cycle des saisons', niv: 12, desc: '+1 récolte/saison', effect: { yield: 15 } },
          { name: 'Équinoxe', niv: 28, desc: 'Gains doublés', effect: { yield: 30 } }
        ]},
        { name: 'Racines', talents: [
          { name: 'Symbiose', niv: 3, desc: '+10% XP arbres', effect: { growth: 10, yield: 10 } },
          { name: 'Réseau mycélien', niv: 14, desc: 'Entraide voisins', effect: { yield: 20 } },
          { name: 'Vieille souche', niv: 30, desc: 'Arbres centenaires', effect: { yield: 30, beauty: 20 } }
        ]},
        { name: 'Sous-bois', talents: [
          { name: 'Mousse douce', niv: 5, desc: '3 décors', effect: { beauty: 20 } },
          { name: 'Fougères', niv: 18, desc: '+50% biodiversité', effect: { beauty: 35, bloom: 15 } },
          { name: 'Clairière', niv: 35, desc: 'Clairière enchantée', effect: { beauty: 45 } }
        ]}
      ],
      sideTalent: { name: 'Écorce protectrice', niv: 9, angleOffset: 10, r: 355, desc: '+20% résistance météo', effect: { def: 20 } }
    },
    {
      id: 'legumes', name: 'Légumes', icon: 'legumes', color: '#7FAE72', angle: 126,
      branches: [
        { name: 'Potager', talents: [
          { name: 'Terre riche', niv: 2, desc: '+15% rendement', effect: { yield: 15 } },
          { name: 'Rotation cultures', niv: 12, desc: '+1 emplacement', effect: { slots: 1 } },
          { name: 'Sol vivant', niv: 28, desc: 'Repousse seul', effect: { yield: 25, growth: 15 } }
        ]},
        { name: 'Rendement', talents: [
          { name: 'Récolte précoce', niv: 3, desc: '-20% temps', effect: { growth: 20 } },
          { name: 'Double récolte', niv: 14, desc: '2 récoltes/cycle', effect: { yield: 25 } },
          { name: 'Potager abondance', niv: 30, desc: 'Récolte ×3', effect: { yield: 40 } }
        ]},
        { name: 'Compagnonnage', talents: [
          { name: 'Association', niv: 5, desc: 'Tomate+basilic', effect: { yield: 15 } },
          { name: 'Trio fertile', niv: 18, desc: 'Bonus ×2', effect: { yield: 25 } },
          { name: 'Jardin synergique', niv: 35, desc: 'Toute la parcelle', effect: { yield: 35, growth: 15 } }
        ]}
      ],
      sideTalent: { name: 'Compost doré', niv: 9, angleOffset: -10, r: 355, desc: '+15% rendement potager', effect: { yield: 15 } }
    },
    {
      id: 'fruitiers', name: 'Fruitiers', icon: 'fruitiers', color: '#E0A020', angle: 198,
      branches: [
        { name: 'Greffe', talents: [
          { name: 'Greffe simple', niv: 2, desc: 'Hybride de 2 arbres', effect: { yield: 10 } },
          { name: 'Greffe multiple', niv: 12, desc: '3 variétés', effect: { yield: 20 } },
          { name: 'Arbre unique', niv: 28, desc: 'Hybrides légendaires', effect: { yield: 30, beauty: 20 } }
        ]},
        { name: 'Récolte', talents: [
          { name: 'Cueillette', niv: 3, desc: '+20% fruits', effect: { yield: 20 } },
          { name: 'Saison des fruits', niv: 14, desc: '+1 récolte/an', effect: { yield: 20, slots: 1 } },
          { name: "Arbre de l'année", niv: 30, desc: 'Récolte ×3', effect: { yield: 40 } }
        ]},
        { name: 'Verger', talents: [
          { name: 'Taille douce', niv: 5, desc: '+10% croissance', effect: { growth: 10 } },
          { name: 'Pollinisation', niv: 18, desc: '+2 emplacements', effect: { slots: 2, bloom: 15 } },
          { name: 'Grand verger', niv: 35, desc: 'Arbres géants', effect: { slots: 2, yield: 25 } }
        ]}
      ],
      sideTalent: { name: 'Miel de verger', niv: 9, angleOffset: 10, r: 355, desc: '+15% floraison et fruits', effect: { bloom: 15, yield: 10 } }
    }
  ];

  const RING_LINKS = [
    { id: 'lnk_0', angle: -54, name: 'Oasis Tropicale', desc: 'Relie Désert et Tropicales (+15% eau & croissance)', color: '#8A8C4B', effect: { water: 15, growth: 15 } },
    { id: 'lnk_1', angle: 18,  name: 'Voûte Humide',    desc: 'Relie Tropicales et Forêt (+15% croissance & esthétique)', color: '#3B6340', effect: { growth: 15, beauty: 15 } },
    { id: 'lnk_2', angle: 90,  name: 'Sol Forestier',   desc: 'Relie Forêt et Légumes (+20% rendement)', color: '#567D52', effect: { yield: 20 } },
    { id: 'lnk_3', angle: 162, name: 'Verger Maraîcher', desc: 'Relie Légumes et Fruitiers (+15% rendement & floraison)', color: '#B09549', effect: { yield: 15, bloom: 15 } },
    { id: 'lnk_4', angle: -126,name: 'Vergers du Soleil',desc: 'Relie Fruitiers et Désert (+20% floraison & beauté)', color: '#D48E30', effect: { bloom: 20, beauty: 20 } }
  ];

  function computeTotals(allocatedIds, nodes) {
    const totals = { yield: 0, growth: 0, water: 0, bloom: 0, beauty: 0, def: 0, slots: 0 };
    allocatedIds.forEach(id => {
      const eff = nodes[id] && nodes[id].effect;
      if (!eff) return;
      Object.entries(eff).forEach(([k, v]) => {
        totals[k] = (totals[k] || 0) + v;
      });
    });
    return totals;
  }

  return {
    MAX_POINTS,
    SVG_ICONS,
    KIND_TEXT,
    SPECS,
    RING_LINKS,
    computeTotals
  };
})();
