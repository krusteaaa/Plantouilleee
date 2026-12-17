window.CACTULAND_DATA = (function() {
  const MAX_POINTS = 50;

  const ICONS = {
    seed: '<path d="M12 21V11M12 11C12 6.8 8.8 4 4.5 4c0 4.2 3.2 7 7.5 7zm0 2c0-4.2 3.2-7 7.5-7 0 4.2-3.2 7-7.5 7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    desert: '<path d="M12 21V6a2 2 0 1 0-4 0M12 11h3a2 2 0 0 0 2-2V7M12 15H9a2 2 0 0 1-2-2v-2M7 21h10" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    tropical: '<path d="M12 21v-9m0 0C10 7 6 5 3 7c3 1 5 3 6 5m3 0c2-5 6-7 9-5-3 1-5 3-6 5m-3 0c-1-4 1-8 4-9-1 3-2 6-1 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    foret: '<path d="M12 3l-5 7h3l-4 6h12l-4-6h3l-5-7zM12 16v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    legumes: '<path d="M15 9l-8 8c-1.5 1.5-3 0-2-2l8-8m2 2l3-3m-3 3l-3-3m5-1l2-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 4c0 2-1 3-1 3s1-1 3-1M18 8c-2 0-3-1-3-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    fruitiers: '<path d="M12 8c-3 0-6 2.5-6 6.5 0 3.8 2.5 6.5 6 6.5s6-2.7 6-6.5C18 10.5 15 8 12 8zM12 8V5m0 0c1-2 3-2 4-1-1 1-2.5 1.5-4 1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    graft: '<path d="M12 20v-7m0 0l-5-5m5 5l5-5M9 5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    bridge: '<path d="M4 16c3-7 13-7 16 0M7 12v4m5-5v5m5-4v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    keystone: '<path d="M12 2l9 10-9 10L3 12 12 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>'
  };

  const ROLE_LABELS = {
    center: 'Graine Fondatrice',
    gateway: 'Famille botanique',
    minor: 'Savoir mineur',
    notable: 'Savoir notable',
    keystone: 'Clé de maîtrise',
    bridge: 'Passerelle de greffe & synergie'
  };

  const ACTIVE_GESTURES = {
    greffe_express: {
      id: 'greffe_express',
      name: 'Greffe Express (Pereskiopsis)',
      cooldown: 12,
      effectLabel: '+28% croissance & reprise des semis/greffes pendant un cycle',
      growthBoost: 28,
      hydrationBoost: 0,
      yieldBoost: 10,
      defenseBoost: 0
    },
    ondée_brume: {
      id: 'ondée_brume',
      name: 'Ondée & Brume',
      cooldown: 10,
      effectLabel: '+35% hydratation et +12% croissance sur les parcelles',
      growthBoost: 12,
      hydrationBoost: 35,
      yieldBoost: 0,
      defenseBoost: 5
    },
    rempart_vegetal: {
      id: 'rempart_vegetal',
      name: 'Rempart Végétal',
      cooldown: 14,
      effectLabel: '+40% protection contre nuisibles/gel et +10% rendement',
      growthBoost: 5,
      hydrationBoost: 5,
      yieldBoost: 10,
      defenseBoost: 40
    },
    recolte_fertile: {
      id: 'recolte_fertile',
      name: 'Récolte Fertile',
      cooldown: 12,
      effectLabel: '+30% rendement immédiat sur cultures et vergers',
      growthBoost: 8,
      hydrationBoost: 5,
      yieldBoost: 30,
      defenseBoost: 0
    }
  };

  const BIOMES = [
    {
      id: 'desert',
      name: 'Désert',
      icon: 'desert',
      color: '#C97B4A',
      angle: -90,
      paths: [
        {
          id: 'trichocereus',
          title: 'Greffe & Vigueur Trichocereus',
          offset: -22,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Fût colonnaire', niv: 2, rFactor: 1.0,
              savoir: 'Sélectionner des sujets Trichocereus sains et vigoureux.',
              desc: 'Stabilise les cactées colonnes et réduit la perte d’eau de 15%.',
              bonus: { water: 15, def: 5 }
            },
            {
              code: 'n1', role: 'notable', name: 'Porte-greffe Trichocereus', niv: 12, rFactor: 1.48,
              savoir: 'Greffer un scion de cactus lent sur un porte-greffe Trichocereus établi.',
              desc: 'Débloque la greffe sur Trichocereus (+22% croissance, +1 emplacement désert).',
              bonus: { growth: 22, slots: 1, trichocereusGraft: true }
            },
            {
              code: 'k1', role: 'keystone', name: 'Floraison nocturne', niv: 28, rFactor: 1.98,
              savoir: 'Synchroniser l’arrosage et la lumière pour déclencher les boutons floraux nocturnes.',
              desc: 'Clé : ouvre les floraisons nocturnes à forte valeur (+35% floraison, +25% beauté).',
              bonus: { bloom: 35, beauty: 25, nightBloom: true, unlockGesture: 'recolte_fertile' }
            }
          ]
        },
        {
          id: 'aridite',
          title: 'Sobriété Hydrique',
          offset: 0,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Peau cireuse', niv: 3, rFactor: 1.0,
              savoir: 'Limiter l’évaporation par cuticule épaisse et arrosage au pied.',
              desc: '-15% eau consommée et +10% défense contre la chaleur.',
              bonus: { water: 15, def: 10 }
            },
            {
              code: 'n1', role: 'notable', name: 'Racines profondes', niv: 14, rFactor: 1.48,
              savoir: 'Favoriser un système racinaire profond par arrosages espacés et francs.',
              desc: '+1 emplacement désert et +20% économie d’eau ; débloque Ondée & Brume.',
              bonus: { water: 20, slots: 1, unlockGesture: 'ondée_brume' }
            },
            {
              code: 'k1', role: 'keystone', name: 'Cœur sec', niv: 30, rFactor: 1.98,
              savoir: 'Acclimater les cactées aux périodes sèches prolongées sans stress.',
              desc: 'Clé : immunité aux coups de sec et +25% rétention d’eau.',
              bonus: { water: 25, droughtImmunity: true }
            }
          ]
        },
        {
          id: 'epines',
          title: 'Défense & Compost',
          offset: 22,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Épine acérée', niv: 5, rFactor: 1.0,
              savoir: 'Maintenir une barrière épineuse dense autour des plantes sensibles.',
              desc: '+20% protection contre les nuisibles de surface.',
              bonus: { def: 20 }
            },
            {
              code: 'n1', role: 'notable', name: 'Bouclier épineux', niv: 18, rFactor: 1.48,
              savoir: 'Organiser les espèces épineuses en haie protectrice de parcelle.',
              desc: '+30% défense et +10% rendement protégé ; débloque Rempart Végétal.',
              bonus: { def: 30, yield: 10, unlockGesture: 'rempart_vegetal' }
            },
            {
              code: 'k1', role: 'keystone', name: 'Forteresse aride', niv: 35, rFactor: 1.98,
              savoir: 'Recycler les résidus organiques et nuisibles écartés en amendement.',
              desc: 'Clé : convertit les nuisibles bloqués en compost (+25% rendement, +20% défense).',
              bonus: { def: 20, yield: 25, pestCompost: true }
            }
          ]
        }
      ],
      crossLinks: [
        ['trichocereus_m1', 'aridite_m1', -14],
        ['aridite_m1', 'epines_m1', -14],
        ['trichocereus_n1', 'aridite_n1', 16],
        ['aridite_n1', 'epines_n1', 16]
      ]
    },
    {
      id: 'tropical',
      name: 'Tropicales',
      icon: 'tropical',
      color: '#4A7C4E',
      angle: -18,
      paths: [
        {
          id: 'pereskiopsis',
          title: 'Greffe Pereskiopsis',
          offset: -22,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Bouture feuillue', niv: 2, rFactor: 1.0,
              savoir: 'Prélever des tiges jeunes de Pereskiopsis riches en sève.',
              desc: '+15% vitesse de reprise et +10% croissance.',
              bonus: { growth: 10, water: 10 }
            },
            {
              code: 'n1', role: 'notable', name: 'Greffe Pereskiopsis', niv: 12, rFactor: 1.48,
              savoir: 'Greffer un jeune semis ou cactus lent sur Pereskiopsis pour booster sa pousse.',
              desc: 'Débloque la greffe accélérée sur Pereskiopsis (+25% croissance, +1 emplacement).',
              bonus: { growth: 25, slots: 1, pereskiopsisGraft: true, unlockGesture: 'greffe_express' }
            },
            {
              code: 'k1', role: 'keystone', name: 'Sève nourricière', niv: 28, rFactor: 1.98,
              savoir: 'Maintenir une forte activité photosynthétique des feuilles du porte-greffe.',
              desc: 'Clé : les greffes sur Pereskiopsis poussent sans flétrir (+30% croissance).',
              bonus: { growth: 30, noWiltGraft: true }
            }
          ]
        },
        {
          id: 'humidite',
          title: 'Humidité & Brume',
          offset: 0,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Brumisateur', niv: 3, rFactor: 1.0,
              savoir: 'Créer une fine brume pour éviter le dessèchement du feuillage.',
              desc: '+15% croissance et +10% économie d’eau.',
              bonus: { growth: 15, water: 10 }
            },
            {
              code: 'n1', role: 'notable', name: 'Rosée matinale', niv: 14, rFactor: 1.48,
              savoir: 'Profiter de l’humidité fraîche du matin pour limiter les pertes.',
              desc: '+15% eau, +15% croissance et +1 emplacement tropical.',
              bonus: { water: 15, growth: 15, slots: 1 }
            },
            {
              code: 'k1', role: 'keystone', name: 'Forêt de pluie', niv: 30, rFactor: 1.98,
              savoir: 'Entretenir un microclimat humide stable autour des plantes.',
              desc: 'Clé : les plantes tropicales ne fanent plus (+25% croissance, +20% esthétique).',
              bonus: { growth: 25, beauty: 20, antiWilt: true }
            }
          ]
        },
        {
          id: 'canopee',
          title: 'Canopée & Éclat',
          offset: 22,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Grande feuille', niv: 5, rFactor: 1.0,
              savoir: 'Disposer de larges feuillages pour structurer les volumes du jardin.',
              desc: '+20% esthétique et 3 décors tropicaux débloqués.',
              bonus: { beauty: 20 }
            },
            {
              code: 'n1', role: 'notable', name: 'Voûte feuillue', niv: 18, rFactor: 1.48,
              savoir: 'Superposer les hauteurs de feuillage pour ombrager le sol.',
              desc: '+35% esthétique et +10% défense contre la surchauffe.',
              bonus: { beauty: 35, def: 10 }
            },
            {
              code: 'k1', role: 'keystone', name: 'Monstera royale', niv: 35, rFactor: 1.98,
              savoir: 'Sélectionner et entretenir les variétés à feuillage panaché rare.',
              desc: 'Clé : débloque les feuillages légendaires (+45% esthétique, +20% floraison).',
              bonus: { beauty: 45, bloom: 20, rareFoliage: true }
            }
          ]
        }
      ],
      crossLinks: [
        ['pereskiopsis_m1', 'humidite_m1', -14],
        ['humidite_m1', 'canopee_m1', -14],
        ['pereskiopsis_n1', 'humidite_n1', 16],
        ['humidite_n1', 'canopee_n1', 16]
      ]
    },
    {
      id: 'foret',
      name: 'Forêt',
      icon: 'foret',
      color: '#2E4A32',
      angle: 54,
      paths: [
        {
          id: 'saisons',
          title: 'Cycles Saisonniers',
          offset: -22,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Résistance au gel', niv: 2, rFactor: 1.0,
              savoir: 'Protéger les collets et bourgeons sensibles aux nuits froides.',
              desc: '-25% dégâts hivernaux et +10% défense.',
              bonus: { def: 20 }
            },
            {
              code: 'n1', role: 'notable', name: 'Cycle des saisons', niv: 12, rFactor: 1.48,
              savoir: 'Adapter les soins et récoltes au rythme des quatre saisons.',
              desc: '+15% rendement et +10% croissance saisonnière.',
              bonus: { yield: 15, growth: 10 }
            },
            {
              code: 'k1', role: 'keystone', name: 'Équinoxe', niv: 28, rFactor: 1.98,
              savoir: 'Synchroniser les tailles et récoltes majeures avec les équinoxes.',
              desc: 'Clé : gains doublés aux équinoxes (+30% rendement, +15% floraison).',
              bonus: { yield: 30, bloom: 15, equinoxBoost: true }
            }
          ]
        },
        {
          id: 'racines',
          title: 'Réseau Racinaire',
          offset: 0,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Symbiose', niv: 3, rFactor: 1.0,
              savoir: 'Favoriser les associations racinaires saines autour des arbres.',
              desc: '+15% croissance et +10% rendement.',
              bonus: { growth: 15, yield: 10 }
            },
            {
              code: 'n1', role: 'notable', name: 'Réseau mycélien', niv: 14, rFactor: 1.48,
              savoir: 'Préserver la vie du sol et le réseau mycélien entre plantes voisines.',
              desc: '+20% rendement et +15% eau partagée entre parcelles voisines.',
              bonus: { yield: 20, water: 15, myceliumLink: true }
            },
            {
              code: 'k1', role: 'keystone', name: 'Vieille souche', niv: 30, rFactor: 1.98,
              savoir: 'Entretenir les arbres anciens comme piliers stables du jardin.',
              desc: 'Clé : débloque les arbres centenaires (+25% rendement, +25% esthétique).',
              bonus: { yield: 25, beauty: 25, ancientTree: true }
            }
          ]
        },
        {
          id: 'sousbois',
          title: 'Sous-Bois & Humus',
          offset: 22,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Paillis de mousse', niv: 5, rFactor: 1.0,
              savoir: 'Couvrir la terre d’une couche de mousse et de feuilles mortes.',
              desc: '+15% eau et +15% esthétique de sous-bois.',
              bonus: { water: 15, beauty: 15 }
            },
            {
              code: 'n1', role: 'notable', name: 'Fougères & faune', niv: 18, rFactor: 1.48,
              savoir: 'Attirer les auxiliaires utiles en diversifiant les strates végétales.',
              desc: '+30% esthétique, +15% floraison et +10% défense.',
              bonus: { beauty: 30, bloom: 15, def: 10 }
            },
            {
              code: 'k1', role: 'keystone', name: 'Clairière sacrée', niv: 35, rFactor: 1.98,
              savoir: 'Aménager une clairière équilibrée au cœur des plantations.',
              desc: 'Clé : aura de régénération sur les parcelles (+40% esthétique, +20% croissance).',
              bonus: { beauty: 40, growth: 20, sacredGlade: true }
            }
          ]
        }
      ],
      crossLinks: [
        ['saisons_m1', 'racines_m1', -14],
        ['racines_m1', 'sousbois_m1', -14],
        ['saisons_n1', 'racines_n1', 16],
        ['racines_n1', 'sousbois_n1', 16]
      ]
    },
    {
      id: 'legumes',
      name: 'Légumes',
      icon: 'legumes',
      color: '#7FAE72',
      angle: 126,
      paths: [
        {
          id: 'potager',
          title: 'Sol & Rotation',
          offset: -22,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Terre ameublie', niv: 2, rFactor: 1.0,
              savoir: 'Aérer et enrichir la terre du potager avant chaque semis.',
              desc: '+15% rendement sur les cultures potagères.',
              bonus: { yield: 15 }
            },
            {
              code: 'n1', role: 'notable', name: 'Rotation des cultures', niv: 12, rFactor: 1.48,
              savoir: 'Alterner les familles de légumes pour préserver la fertilité.',
              desc: '+1 emplacement potager et +15% rendement.',
              bonus: { slots: 1, yield: 15 }
            },
            {
              code: 'k1', role: 'keystone', name: 'Sol vivant', niv: 28, rFactor: 1.98,
              savoir: 'Maintenir un sol actif riche en micro-organismes sans le retourner à nu.',
              desc: 'Clé : repousse continue sur certaines cultures (+25% rendement, +15% croissance).',
              bonus: { yield: 25, growth: 15, livingSoil: true }
            }
          ]
        },
        {
          id: 'rendement',
          title: 'Cycles de Récolte',
          offset: 0,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Récolte précoce', niv: 3, rFactor: 1.0,
              savoir: 'Récolter au bon stade de maturité pour relancer la production.',
              desc: '+20% vitesse de maturation des cultures.',
              bonus: { growth: 20 }
            },
            {
              code: 'n1', role: 'notable', name: 'Double récolte', niv: 14, rFactor: 1.48,
              savoir: 'Tailler et entretenir les pieds productifs pour prolonger la récolte.',
              desc: '+25% rendement et débloque Récolte Fertile.',
              bonus: { yield: 25, unlockGesture: 'recolte_fertile' }
            },
            {
              code: 'k1', role: 'keystone', name: 'Potager abondance', niv: 30, rFactor: 1.98,
              savoir: 'Optimiser l’arrosage et l’apport nutritif aux moments clés.',
              desc: 'Clé : récoltes ×3 sur les cycles optimaux (+40% rendement).',
              bonus: { yield: 40, tripleHarvest: true }
            }
          ]
        },
        {
          id: 'compagnonnage',
          title: 'Compagnonnage',
          offset: 22,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Tomate & Basilic', niv: 5, rFactor: 1.0,
              savoir: 'Associer plantes aromatiques et cultures voisines pour limiter les bioagresseurs.',
              desc: '+15% rendement et +10% défense des parcelles.',
              bonus: { yield: 15, def: 10 }
            },
            {
              code: 'n1', role: 'notable', name: 'Trio fertile', niv: 18, rFactor: 1.48,
              savoir: 'Composer des associations complémentaires à trois plantes.',
              desc: '+20% rendement et +20% floraison/pollinisation.',
              bonus: { yield: 20, bloom: 20 }
            },
            {
              code: 'k1', role: 'keystone', name: 'Jardin synergique', niv: 35, rFactor: 1.98,
              savoir: 'Coordonner l’ensemble du potager en réseau d’entraide végétale.',
              desc: 'Clé : propage les bonus voisins à toute la parcelle (+30% rendement, +15% croissance).',
              bonus: { yield: 30, growth: 15, fullSynergy: true }
            }
          ]
        }
      ],
      crossLinks: [
        ['potager_m1', 'rendement_m1', -14],
        ['rendement_m1', 'compagnonnage_m1', -14],
        ['potager_n1', 'rendement_n1', 16],
        ['rendement_n1', 'compagnonnage_n1', 16]
      ]
    },
    {
      id: 'fruitiers',
      name: 'Fruitiers',
      icon: 'fruitiers',
      color: '#E0A020',
      angle: 198,
      paths: [
        {
          id: 'greffe',
          title: 'Greffe Fruitière',
          offset: -22,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Greffe en fente', niv: 2, rFactor: 1.0,
              savoir: 'Aligner précisément le cambium du greffon et du porte-greffe.',
              desc: 'Débloque la greffe de base (+15% rendement, +10% floraison).',
              bonus: { yield: 15, bloom: 10, fruitGraft: true }
            },
            {
              code: 'n1', role: 'notable', name: 'Greffe multi-variétés', niv: 12, rFactor: 1.48,
              savoir: 'Installer plusieurs variétés compatibles sur un même arbre fruitier.',
              desc: '+20% rendement et +1 emplacement de verger.',
              bonus: { yield: 20, slots: 1 }
            },
            {
              code: 'k1', role: 'keystone', name: 'Arbre unique', niv: 28, rFactor: 1.98,
              savoir: 'Maîtriser l’équilibre de sève d’un arbre portant plusieurs variétés.',
              desc: 'Clé : hybrides fruitiers légendaires (+30% rendement, +20% esthétique).',
              bonus: { yield: 30, beauty: 20, hybridTree: true }
            }
          ]
        },
        {
          id: 'recolte',
          title: 'Cueillette & Fruits',
          offset: 0,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Cueillette soignée', niv: 3, rFactor: 1.0,
              savoir: 'Cueillir sans arracher les bourgeons à fruits de l’année suivante.',
              desc: '+20% récolte de fruits.',
              bonus: { yield: 20 }
            },
            {
              code: 'n1', role: 'notable', name: 'Saison des fruits', niv: 14, rFactor: 1.48,
              savoir: 'Échelonner les variétés précoces, de saison et tardives.',
              desc: '+20% rendement et +1 emplacement fruitier.',
              bonus: { yield: 20, slots: 1 }
            },
            {
              code: 'k1', role: 'keystone', name: "Arbre de l'année", niv: 30, rFactor: 1.98,
              savoir: 'Concentrer les soins et la taille sur un sujet vedette.',
              desc: 'Clé : récolte ×3 sur l’arbre vedette (+35% rendement, +15% floraison).',
              bonus: { yield: 35, bloom: 15, starTree: true }
            }
          ]
        },
        {
          id: 'verger',
          title: 'Taille & Verger',
          offset: 22,
          nodes: [
            {
              code: 'm1', role: 'minor', name: 'Taille douce', niv: 5, rFactor: 1.0,
              savoir: 'Aérer le centre de la ramure pour laisser passer lumière et air.',
              desc: '+15% croissance et +10% esthétique.',
              bonus: { growth: 15, beauty: 10 }
            },
            {
              code: 'n1', role: 'notable', name: 'Pollinisation active', niv: 18, rFactor: 1.48,
              savoir: 'Planter des fleurs mellifères à proximité des arbres fruitiers.',
              desc: '+25% floraison, +15% rendement et +1 emplacement.',
              bonus: { bloom: 25, yield: 15, slots: 1 }
            },
            {
              code: 'k1', role: 'keystone', name: 'Grand verger', niv: 35, rFactor: 1.98,
              savoir: 'Structurer un verger durable et productif sur plusieurs parcelles.',
              desc: 'Clé : +2 emplacements, +25% rendement et +20% esthétique.',
              bonus: { slots: 2, yield: 25, beauty: 20, grandOrchard: true }
            }
          ]
        }
      ],
      crossLinks: [
        ['greffe_m1', 'recolte_m1', -14],
        ['recolte_m1', 'verger_m1', -14],
        ['greffe_n1', 'recolte_n1', 16],
        ['recolte_n1', 'verger_n1', 16]
      ]
    }
  ];

  // Passerelle clé Désert <-> Tropicales (Pereskiopsis <-> Trichocereus) + passerelles entre biomes
  const BRIDGES = [
    {
      id: 'br_pereskiopsis_trichocereus',
      angle: -54,
      r: 410,
      name: 'Relais Pereskiopsis ↔ Trichocereus',
      color: '#8D8F4B',
      from: 'desert_trichocereus_n1',
      to: 'tropical_pereskiopsis_n1',
      savoir: 'Lancer une greffe rapide sur Pereskiopsis puis la transférer ou l’associer à un Trichocereus robuste.',
      desc: 'Passerelle Désert ↔ Tropicales : combine la vigueur de pousse sur Pereskiopsis et la robustesse Trichocereus (+20% croissance, +15% eau, +1 emplacement).',
      bonus: { growth: 20, water: 15, slots: 1, relayGraft: true, unlockGesture: 'greffe_express' }
    },
    {
      id: 'br_tropical_foret',
      angle: 18,
      r: 410,
      name: 'Canopée & Sous-Bois',
      color: '#3B6340',
      from: 'tropical_humidite_n1',
      to: 'foret_saisons_n1',
      savoir: 'Relier l’humidité de la serre/canopée aux protections saisonnières du sol forestier.',
      desc: 'Passerelle Tropicales ↔ Forêt : +15% croissance, +15% défense et +15% esthétique.',
      bonus: { growth: 15, def: 15, beauty: 15 }
    },
    {
      id: 'br_foret_legumes',
      angle: 90,
      r: 410,
      name: 'Humus & Potager Vivant',
      color: '#567D52',
      from: 'foret_racines_n1',
      to: 'legumes_potager_n1',
      savoir: 'Apporter l’humus forestier et le réseau racinaire aux planches de légumes.',
      desc: 'Passerelle Forêt ↔ Légumes : +20% rendement, +10% eau et +10% défense.',
      bonus: { yield: 20, water: 10, def: 10 }
    },
    {
      id: 'br_legumes_fruitiers',
      angle: 162,
      r: 410,
      name: 'Compagnonnage & Verger',
      color: '#B09549',
      from: 'legumes_compagnonnage_n1',
      to: 'fruitiers_greffe_n1',
      savoir: 'Associer plantes compagnes et pollinisatrices au pied des arbres greffés.',
      desc: 'Passerelle Légumes ↔ Fruitiers : +15% rendement, +20% floraison et +1 emplacement.',
      bonus: { yield: 15, bloom: 20, slots: 1 }
    },
    {
      id: 'br_fruitiers_desert',
      angle: -126,
      r: 410,
      name: 'Soleil d’Oasis & Verger',
      color: '#D48E30',
      from: 'fruitiers_recolte_n1',
      to: 'desert_aridite_n1',
      savoir: 'Exploiter l’ensoleillement et la gestion sobre de l’eau pour concentrer la qualité des récoltes.',
      desc: 'Passerelle Fruitiers ↔ Désert : +15% rendement, +20% floraison et +15% esthétique.',
      bonus: { yield: 15, bloom: 20, beauty: 15 }
    }
  ];

  function evaluateTree(allocatedIds, nodes) {
    const stats = {
      yield: 0,
      growth: 0,
      water: 0,
      bloom: 0,
      beauty: 0,
      def: 0,
      slots: 0
    };
    const knowHow = [];
    const unlockedGestures = new Set();

    allocatedIds.forEach(id => {
      const n = nodes[id];
      if (!n) return;
      if (n.savoir) {
        knowHow.push({ name: n.name, savoir: n.savoir, role: n.role });
      }
      if (!n.bonus) return;
      Object.entries(n.bonus).forEach(([k, v]) => {
        if (k === 'unlockGesture' && v) {
          unlockedGestures.add(v);
        } else if (typeof v === 'number') {
          stats[k] = (stats[k] || 0) + v;
        }
      });
    });

    return {
      stats,
      knowHow,
      unlockedGestures: Array.from(unlockedGestures).map(gid => ACTIVE_GESTURES[gid]).filter(Boolean)
    };
  }

  return {
    MAX_POINTS,
    ICONS,
    ROLE_LABELS,
    ACTIVE_GESTURES,
    BIOMES,
    BRIDGES,
    evaluateTree
  };
})();