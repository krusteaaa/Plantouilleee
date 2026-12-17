(function() {
  const { MAX_POINTS, ICONS, ROLE_LABELS, BIOMES, BRIDGES, evaluateTree } = window.CACTULAND_DATA;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CX = 800, CY = 800;
  const RADII = [295, 435, 575];
  const BASE_R = 13;

  const nodes = {};
  const edges = [];

  function polar(angleDeg, r) {
    const rad = angleDeg * Math.PI / 180;
    return { x: CX + Math.cos(rad) * r, y: CY + Math.sin(rad) * r };
  }

  nodes.center = {
    id: 'center',
    x: CX,
    y: CY,
    r: 42,
    role: 'center',
    name: 'Graine Fondatrice',
    icon: 'seed',
    color: '#2E4A32',
    savoir: 'Observer le sol, la lumière et les besoins de chaque plante avant d’agir.',
    desc: 'Racine commune du jardin : choisis ta première famille botanique.'
  };

  BIOMES.forEach(biome => {
    const gwPos = polar(biome.angle, 165);
    const gwId = 'gw_' + biome.id;

    nodes[gwId] = {
      id: gwId,
      x: gwPos.x,
      y: gwPos.y,
      r: 28,
      role: 'gateway',
      name: biome.name,
      icon: biome.icon,
      color: biome.color,
      biomeId: biome.id,
      desc: 'Famille ' + biome.name + ' : ouvre 3 sous-spécialités et clés de maîtrise.'
    };
    edges.push({ from: 'center', to: gwId, curve: 10 });

    biome.paths.forEach((pathObj, pi) => {
      let prevId = gwId;
      pathObj.nodes.forEach((t, ti) => {
        const spread = pathObj.offset * (ti === 0 ? 0.85 : (ti === 1 ? 1.15 : 1.0));
        const pos = polar(biome.angle + spread, RADII[ti]);
        const id = `${biome.id}_${pathObj.id}_${t.code}`;

        nodes[id] = {
          id,
          x: pos.x,
          y: pos.y,
          r: Math.round(BASE_R * t.rFactor),
          role: t.role,
          name: t.name,
          niv: t.niv,
          savoir: t.savoir,
          desc: t.desc,
          bonus: t.bonus,
          icon: t.role === 'keystone' ? 'keystone' : biome.icon,
          color: biome.color,
          pathTitle: pathObj.title,
          biomeId: biome.id
        };

        edges.push({ from: prevId, to: id, curve: (pi - 1) * 9 });
        prevId = id;
      });
    });

    (biome.crossLinks || []).forEach(([aCode, bCode, curve]) => {
      const aId = `${biome.id}_${aCode}`;
      const bId = `${biome.id}_${bCode}`;
      if (nodes[aId] && nodes[bId]) {
        edges.push({ from: aId, to: bId, curve, cross: true });
      }
    });
  });

  BRIDGES.forEach(br => {
    const pos = polar(br.angle, br.r);
    nodes[br.id] = {
      id: br.id,
      x: pos.x,
      y: pos.y,
      r: 21,
      role: 'bridge',
      name: br.name,
      icon: br.id === 'br_pereskiopsis_trichocereus' ? 'graft' : 'bridge',
      color: br.color,
      savoir: br.savoir,
      desc: br.desc,
      bonus: br.bonus
    };
    edges.push({ from: br.from, to: br.id, curve: 24, bridge: true });
    edges.push({ from: br.id, to: br.to, curve: 24, bridge: true });
  });

  const allocated = new Set(['center']);
  let pointsSpent = 0;

  // État simulé du jardin & gestes actifs
  const gardenState = {
    hydration: 75,
    growthProgress: 20,
    harvests: 0,
    activeBuffs: { growth: 0, hydration: 0, yield: 0, defense: 0 },
    gestureCooldowns: {}
  };

  function neighborsOf(id) {
    return edges
      .filter(e => e.from === id || e.to === id)
      .map(e => (e.from === id ? e.to : e.from));
  }

  function canAllocate(id) {
    if (id === 'center' || allocated.has(id) || pointsSpent >= MAX_POINTS) return false;
    return neighborsOf(id).some(n => allocated.has(n));
  }

  function canDeallocate(id) {
    if (id === 'center' || !allocated.has(id)) return false;
    const rem = new Set(allocated);
    rem.delete(id);
    const seen = new Set(['center']);
    const queue = ['center'];
    while (queue.length) {
      const curr = queue.shift();
      for (const nxt of neighborsOf(curr)) {
        if (rem.has(nxt) && !seen.has(nxt)) {
          seen.add(nxt);
          queue.push(nxt);
        }
      }
    }
    return seen.size === rem.size;
  }

  function allocate(id) {
    if (!canAllocate(id)) return;
    allocated.add(id);
    pointsSpent++;
    update();
  }

  function deallocate(id) {
    if (!canDeallocate(id)) return;
    allocated.delete(id);
    pointsSpent--;
    update();
  }

  function bezierPath(a, b, curve) {
    if (!curve) return `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const cx = mx + (-dy / len) * curve;
    const cy = my + (dx / len) * curve;
    return `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
  }

  const edgesGroup = document.getElementById('edges');
  const nodesGroup = document.getElementById('nodes');

  edges.forEach((e, idx) => {
    const a = nodes[e.from], b = nodes[e.to];
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', bezierPath(a, b, e.curve));
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', e.bridge ? '#4A7C4E' : (e.cross ? '#C97B4A' : '#A85D3A'));
    p.setAttribute('stroke-width', e.bridge ? '2.6' : (e.cross ? '2.2' : '3.5'));
    p.setAttribute('stroke-linecap', 'round');
    if (e.bridge || e.cross) p.setAttribute('stroke-dasharray', '6 6');
    p.setAttribute('class', 'edge');
    p.id = 'edge_' + idx;
    edgesGroup.appendChild(p);
  });

  Object.values(nodes).forEach(n => {
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'node');
    g.setAttribute('data-id', n.id);

    const halo = document.createElementNS(SVG_NS, 'circle');
    halo.setAttribute('cx', n.x);
    halo.setAttribute('cy', n.y);
    halo.setAttribute('r', n.r + 6);
    halo.setAttribute('fill', 'none');
    halo.setAttribute('stroke', '#F5B841');
    halo.setAttribute('stroke-width', n.role === 'keystone' || n.role === 'notable' ? '2.6' : '1.8');
    if (n.role === 'bridge') halo.setAttribute('stroke-dasharray', '4 3');
    halo.setAttribute('class', 'halo');
    g.appendChild(halo);

    let shape;
    if (n.role === 'keystone') {
      const s = n.r * 1.42;
      shape = document.createElementNS(SVG_NS, 'rect');
      shape.setAttribute('x', n.x - s / 2);
      shape.setAttribute('y', n.y - s / 2);
      shape.setAttribute('width', s);
      shape.setAttribute('height', s);
      shape.setAttribute('rx', '5');
      shape.setAttribute('transform', `rotate(45 ${n.x} ${n.y})`);
    } else {
      shape = document.createElementNS(SVG_NS, 'circle');
      shape.setAttribute('cx', n.x);
      shape.setAttribute('cy', n.y);
      shape.setAttribute('r', n.r);
    }
    shape.setAttribute('fill', n.color || '#F4E4C1');
    shape.setAttribute('stroke', '#2C1810');
    shape.setAttribute('stroke-width', n.role === 'notable' ? '3.6' : '3');
    shape.setAttribute('class', 'shape');
    g.appendChild(shape);

    const iconPx = n.role === 'center' ? 30 : (n.role === 'gateway' ? 23 : (n.role === 'minor' ? 14 : 18));
    const ic = document.createElementNS(SVG_NS, 'g');
    ic.setAttribute('transform', `translate(${n.x - iconPx / 2}, ${n.y - iconPx / 2}) scale(${iconPx / 24})`);
    ic.setAttribute('color', '#FFF8E7');
    ic.setAttribute('pointer-events', 'none');
    ic.innerHTML = ICONS[n.icon] || ICONS.seed;
    g.appendChild(ic);

    if (n.role === 'gateway') {
      const lbl = document.createElementNS(SVG_NS, 'text');
      lbl.setAttribute('x', n.x);
      lbl.setAttribute('y', n.y - n.r - 12);
      lbl.setAttribute('text-anchor', 'middle');
      lbl.setAttribute('font-family', 'Press Start 2P, monospace');
      lbl.setAttribute('font-size', '9');
      lbl.setAttribute('fill', '#2C1810');
      lbl.setAttribute('stroke', '#F4E4C1');
      lbl.setAttribute('stroke-width', '3');
      lbl.setAttribute('paint-order', 'stroke');
      lbl.textContent = n.name.toUpperCase();
      g.appendChild(lbl);
    } else if (n.niv) {
      const badge = document.createElementNS(SVG_NS, 'text');
      badge.setAttribute('x', n.x);
      badge.setAttribute('y', n.y + n.r + 14);
      badge.setAttribute('text-anchor', 'middle');
      badge.setAttribute('font-family', 'Trebuchet MS, sans-serif');
      badge.setAttribute('font-size', '10');
      badge.setAttribute('font-weight', '700');
      badge.setAttribute('fill', '#2C1810');
      badge.setAttribute('stroke', '#F4E4C1');
      badge.setAttribute('stroke-width', '2.5');
      badge.setAttribute('paint-order', 'stroke');
      badge.textContent = 'Niv.' + n.niv;
      g.appendChild(badge);
    }

    nodesGroup.appendChild(g);
  });

  function triggerGesture(gesture) {
    if ((gardenState.gestureCooldowns[gesture.id] || 0) > 0) return;

    gardenState.gestureCooldowns[gesture.id] = gesture.cooldown;
    gardenState.hydration = Math.min(100, gardenState.hydration + (gesture.hydrationBoost || 0));

    const evaluation = evaluateTree(allocated, nodes);
    const totalGrowth = evaluation.stats.growth + (gesture.growthBoost || 0);
    const totalYield = evaluation.stats.yield + (gesture.yieldBoost || 0);

    gardenState.growthProgress += 25 + Math.floor(totalGrowth / 6);
    if (gardenState.growthProgress >= 100) {
      const cycles = Math.floor(gardenState.growthProgress / 100);
      gardenState.growthProgress %= 100;
      const gain = Math.max(1, Math.round(cycles * (1 + totalYield / 100)));
      gardenState.harvests += gain;
    }

    update();
  }

  function advanceGardenCycle() {
    const evaluation = evaluateTree(allocated, nodes);
    const s = evaluation.stats;

    // Décrément des temps de recharge des gestes actifs
    Object.keys(gardenState.gestureCooldowns).forEach(k => {
      if (gardenState.gestureCooldowns[k] > 0) {
        gardenState.gestureCooldowns[k]--;
      }
    });

    // Consommation d'eau atténuée par l'économie d'eau
    const waterLoss = Math.max(4, 16 - Math.floor(s.water / 5));
    gardenState.hydration = Math.max(0, Math.min(100, gardenState.hydration - waterLoss + (s.water >= 40 ? 4 : 0)));

    const growthStep = 15 + Math.floor(s.growth / 4) + (gardenState.hydration >= 40 ? 6 : 0);
    gardenState.growthProgress += growthStep;

    if (gardenState.growthProgress >= 100) {
      const cycles = Math.floor(gardenState.growthProgress / 100);
      gardenState.growthProgress %= 100;
      const bonusYield = Math.max(1, Math.round(cycles * (1 + s.yield / 100)));
      gardenState.harvests += bonusYield;
    }

    update();
  }

  function renderGardenPanel() {
    const evaluation = evaluateTree(allocated, nodes);
    const s = evaluation.stats;

    const statsRows = [
      ['Rendement', `+${s.yield}%`],
      ['Croissance', `+${s.growth}%`],
      ['Économie eau', `+${s.water}%`],
      ['Floraison', `+${s.bloom}%`],
      ['Esthétique', `+${s.beauty}%`],
      ['Défense', `+${s.def}%`],
      ['Emplacements', `+${s.slots}`],
      ['Récoltes', `${gardenState.harvests}`]
    ];

    document.getElementById('bonus-summary').innerHTML = statsRows
      .map(([k, v]) => `<div class="bonus-line"><span>${k}</span><strong>${v}</strong></div>`)
      .join('');

    const barsEl = document.getElementById('garden-bars');
    if (barsEl) {
      barsEl.innerHTML = `
        <div class="bar-block">
          <div class="bar-label"><span>Eau / Humidité</span><strong>${gardenState.hydration}%</strong></div>
          <div class="bar-track"><div class="bar-fill water" style="width:${gardenState.hydration}%"></div></div>
        </div>
        <div class="bar-block">
          <div class="bar-label"><span>Pousse / Maturation</span><strong>${gardenState.growthProgress}%</strong></div>
          <div class="bar-track"><div class="bar-fill growth" style="width:${gardenState.growthProgress}%"></div></div>
        </div>
      `;
    }

    const gesturesEl = document.getElementById('gestures-list');
    if (gesturesEl) {
      if (!evaluation.unlockedGestures.length) {
        gesturesEl.innerHTML = '<div class="empty-note">Débloque un savoir notable, une clé ou une passerelle pour activer un geste.</div>';
      } else {
        gesturesEl.innerHTML = '';
        evaluation.unlockedGestures.forEach(g => {
          const cd = gardenState.gestureCooldowns[g.id] || 0;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'gesture-btn' + (cd > 0 ? ' cooling' : '');
          btn.disabled = cd > 0;
          btn.title = g.effectLabel;
          btn.innerHTML = `<span>${g.name}</span><strong>${cd > 0 ? cd + 't' : 'ACTIVER'}</strong>`;
          btn.addEventListener('click', () => triggerGesture(g));
          gesturesEl.appendChild(btn);
        });
      }
    }

    const knowHowEl = document.getElementById('knowhow-list');
    if (knowHowEl) {
      const recent = evaluation.knowHow.slice(-4).reverse();
      if (!recent.length) {
        knowHowEl.innerHTML = '<div class="empty-note">Aucun savoir débloqué pour l’instant.</div>';
      } else {
        knowHowEl.innerHTML = recent
          .map(item => `<div class="knowhow-item"><strong>${item.name}</strong><span>${item.savoir}</span></div>`)
          .join('');
      }
    }
  }

  function update() {
    Object.values(nodes).forEach(n => {
      const g = nodesGroup.querySelector('[data-id="' + n.id + '"]');
      if (!g) return;
      const shape = g.querySelector('.shape');
      const halo = g.querySelector('.halo');
      const isAlloc = allocated.has(n.id);
      const isAvail = canAllocate(n.id);

      g.classList.toggle('allocated', isAlloc);
      g.classList.toggle('available', isAvail);
      g.classList.toggle('locked', !isAlloc && !isAvail && n.id !== 'center');

      if (isAlloc) {
        shape.setAttribute('stroke', '#F5B841');
        shape.setAttribute('stroke-width', '4');
        shape.setAttribute('opacity', '1');
        shape.setAttribute('filter', 'url(#glow)');
        halo.setAttribute('opacity', '0.92');
      } else if (isAvail) {
        shape.setAttribute('stroke', '#F5B841');
        shape.setAttribute('stroke-width', '3.5');
        shape.setAttribute('opacity', '0.96');
        shape.removeAttribute('filter');
        halo.setAttribute('opacity', '0.75');
      } else {
        shape.setAttribute('stroke', '#2C1810');
        shape.setAttribute('stroke-width', '2.5');
        shape.setAttribute('opacity', '0.5');
        shape.removeAttribute('filter');
        halo.setAttribute('opacity', '0.12');
      }
    });

    edges.forEach((e, idx) => {
      const p = document.getElementById('edge_' + idx);
      if (!p) return;
      const both = allocated.has(e.from) && allocated.has(e.to);
      const one = allocated.has(e.from) || allocated.has(e.to);
      if (both) {
        p.setAttribute('stroke', '#F5B841');
        p.setAttribute('stroke-width', '5');
        p.setAttribute('opacity', '1');
        p.setAttribute('filter', 'url(#glow)');
      } else if (one) {
        p.setAttribute('stroke', '#C97B4A');
        p.setAttribute('stroke-width', '3.5');
        p.setAttribute('opacity', '0.9');
        p.removeAttribute('filter');
      } else {
        p.setAttribute('stroke', e.bridge ? '#4A7C4E' : (e.cross ? '#C97B4A' : '#A85D3A'));
        p.setAttribute('stroke-width', e.bridge ? '2.5' : (e.cross ? '2.2' : '3.2'));
        p.setAttribute('opacity', '0.45');
        p.removeAttribute('filter');
      }
    });

    document.getElementById('points').textContent = 'Points : ' + pointsSpent + ' / ' + MAX_POINTS;
    renderGardenPanel();
  }

  nodesGroup.addEventListener('click', e => {
    const g = e.target.closest('.node');
    if (g) allocate(g.getAttribute('data-id'));
  });

  nodesGroup.addEventListener('contextmenu', e => {
    const g = e.target.closest('.node');
    if (!g) return;
    e.preventDefault();
    deallocate(g.getAttribute('data-id'));
  });

  const tooltip = document.getElementById('tooltip');
  nodesGroup.addEventListener('pointermove', e => {
    const g = e.target.closest('.node');
    if (!g) { tooltip.style.display = 'none'; return; }
    const n = nodes[g.getAttribute('data-id')];
    if (!n) return;
    tooltip.style.display = 'block';
    const meta = [];
    if (n.pathTitle) meta.push(n.pathTitle);
    if (n.niv) meta.push('Niv. ' + n.niv);
    const savoirHtml = n.savoir ? `<div class="tt-savoir">Savoir : ${n.savoir}</div>` : '';
    tooltip.innerHTML =
      '<div class="kind">' + (ROLE_LABELS[n.role] || '') + '</div>' +
      '<strong>' + n.name + '</strong>' +
      savoirHtml +
      '<div>' + n.desc + '</div>' +
      (meta.length ? '<em>' + meta.join(' · ') + '</em>' : '');

    tooltip.style.left = Math.min(e.clientX + 18, window.innerWidth - 300) + 'px';
    tooltip.style.top = Math.min(e.clientY + 18, window.innerHeight - 170) + 'px';
  });
  nodesGroup.addEventListener('pointerleave', () => { tooltip.style.display = 'none'; });

  document.getElementById('reset').addEventListener('click', () => {
    allocated.clear();
    allocated.add('center');
    pointsSpent = 0;
    gardenState.hydration = 75;
    gardenState.growthProgress = 20;
    gardenState.harvests = 0;
    gardenState.gestureCooldowns = {};
    update();
  });

  const stepBtn = document.getElementById('step-cycle');
  if (stepBtn) {
    stepBtn.addEventListener('click', advanceGardenCycle);
  }

  const viewport = document.getElementById('viewport');
  const wrap = document.getElementById('wrap');
  let scale = 1, panX = 0, panY = 0, dragging = false, sx = 0, sy = 0;

  function applyView() {
    viewport.setAttribute('transform', `translate(${panX}, ${panY}) translate(${CX}, ${CY}) scale(${scale}) translate(${-CX}, ${-CY})`);
  }

  wrap.addEventListener('wheel', e => {
    e.preventDefault();
    scale = Math.min(2.6, Math.max(0.55, scale * (e.deltaY < 0 ? 1.12 : 0.89)));
    applyView();
  }, { passive: false });

  wrap.addEventListener('pointerdown', e => {
    if (e.target.closest('.node')) return;
    dragging = true;
    sx = e.clientX - panX;
    sy = e.clientY - panY;
  });

  window.addEventListener('pointermove', e => {
    if (!dragging) return;
    panX = e.clientX - sx;
    panY = e.clientY - sy;
    applyView();
  });

  window.addEventListener('pointerup', () => { dragging = false; });

  document.getElementById('zoom-in').addEventListener('click', () => { scale = Math.min(2.6, scale * 1.2); applyView(); });
  document.getElementById('zoom-out').addEventListener('click', () => { scale = Math.max(0.55, scale / 1.2); applyView(); });
  document.getElementById('zoom-reset').addEventListener('click', () => { scale = 1; panX = 0; panY = 0; applyView(); });

  update();
})();