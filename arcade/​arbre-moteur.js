(function() {
  const { MAX_POINTS, ICONS, TIER_LABEL, SPECS, BRIDGES, computeSummary } = window.CACTULAND_DATA;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CX = 700, CY = 700;

  const nodes = {};
  const edges = [];

  function polar(angleDeg, r) {
    const rad = angleDeg * Math.PI / 180;
    return { x: CX + Math.cos(rad) * r, y: CY + Math.sin(rad) * r };
  }

  nodes.center = {
    id: 'center', x: CX, y: CY, r: 40,
    type: 'center', name: 'Cœur du Jardin', icon: 'seed',
    color: '#2E4A32',
    desc: 'Point de départ de tout jardinier. Choisis ta première spécialisation parmi les 5 biomes.'
  };

  SPECS.forEach(spec => {
    const gwPos = polar(spec.angle, 155);
    const gwId = 'gw_' + spec.id;
    nodes[gwId] = {
      id: gwId, x: gwPos.x, y: gwPos.y, r: 28,
      type: 'gateway', name: spec.name, icon: spec.icon,
      desc: 'Spécialisation ' + spec.name + ' — ouvre 3 lignées d’évolution.',
      color: spec.color, specId: spec.id
    };
    edges.push({ from: 'center', to: gwId, curve: 0 });

    spec.branches.forEach((branch, bi) => {
      const branchAngle = spec.angle + (bi - 1) * 20;
      const radii = [285, 415, 545];
      const types = ['small', 'notable', 'keystone'];
      const rsizes = [16, 22, 27];
      let prevId = gwId;

      branch.talents.forEach((talent, ti) => {
        const pos = polar(branchAngle, radii[ti]);
        const id = spec.id + '_b' + bi + '_' + ti;
        nodes[id] = {
          id, x: pos.x, y: pos.y, r: rsizes[ti],
          type: types[ti], name: talent.name,
          desc: talent.desc,
          niv: talent.niv,
          stats: talent.stats,
          icon: branch.icon,
          color: spec.color,
          branch: branch.name,
          specId: spec.id
        };
        edges.push({ from: prevId, to: id, curve: 0 });
        prevId = id;
      });
    });

    edges.push({ from: spec.id + '_b0_1', to: spec.id + '_b1_1', curve: -18 });
    edges.push({ from: spec.id + '_b1_1', to: spec.id + '_b2_1', curve: -18 });
  });

  BRIDGES.forEach(b => {
    const pos = polar(b.angle, b.r);
    nodes[b.id] = {
      id: b.id, x: pos.x, y: pos.y, r: 21,
      type: 'bridge', name: b.name, icon: 'synergy',
      color: b.color, desc: b.desc, stats: b.stats
    };
    edges.push({ from: b.fromNode, to: b.id, curve: 22, bridge: true });
    edges.push({ from: b.id, to: b.toNode, curve: 22, bridge: true });
  });

  const allocated = new Set(['center']);
  let pointsSpent = 0;

  function getNeighbors(id) {
    return edges
      .filter(e => e.from === id || e.to === id)
      .map(e => e.from === id ? e.to : e.from);
  }

  function canAllocate(id) {
    if (id === 'center' || allocated.has(id) || pointsSpent >= MAX_POINTS) return false;
    return getNeighbors(id).some(n => allocated.has(n));
  }

  function canDeallocate(id) {
    if (id === 'center' || !allocated.has(id)) return false;
    const remaining = new Set(allocated);
    remaining.delete(id);
    const visited = new Set(['center']);
    const queue = ['center'];
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const next of getNeighbors(curr)) {
        if (remaining.has(next) && !visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    return visited.size === remaining.size;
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

  function makeEdgePath(a, b, curve) {
    if (!curve) return `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    return `M ${a.x} ${a.y} Q ${mx + nx * curve} ${my + ny * curve} ${b.x} ${b.y}`;
  }

  const edgesGroup = document.getElementById('edges');
  const nodesGroup = document.getElementById('nodes');

  edges.forEach((e, idx) => {
    const a = nodes[e.from], b = nodes[e.to];
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', makeEdgePath(a, b, e.curve));
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', e.bridge ? '#7FAE72' : '#A85D3A');
    path.setAttribute('stroke-width', e.bridge ? '2.5' : '3');
    path.setAttribute('stroke-linecap', 'round');
    if (e.bridge) path.setAttribute('stroke-dasharray', '6 6');
    path.setAttribute('class', 'edge');
    path.id = 'edge_' + idx;
    edgesGroup.appendChild(path);
  });

  Object.values(nodes).forEach(n => {
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'node');
    g.setAttribute('data-id', n.id);

    if (n.type === 'keystone') {
      const diamond = document.createElementNS(SVG_NS, 'rect');
      const s = (n.r + 7) * 1.42;
      diamond.setAttribute('x', n.x - s / 2);
      diamond.setAttribute('y', n.y - s / 2);
      diamond.setAttribute('width', s);
      diamond.setAttribute('height', s);
      diamond.setAttribute('rx', '4');
      diamond.setAttribute('transform', `rotate(45 ${n.x} ${n.y})`);
      diamond.setAttribute('fill', 'none');
      diamond.setAttribute('stroke', '#F5B841');
      diamond.setAttribute('stroke-width', '2.5');
      diamond.setAttribute('class', 'ring');
      g.appendChild(diamond);
    } else {
      const ring = document.createElementNS(SVG_NS, 'circle');
      ring.setAttribute('cx', n.x);
      ring.setAttribute('cy', n.y);
      ring.setAttribute('r', n.r + 6);
      ring.setAttribute('fill', 'none');
      ring.setAttribute('stroke', '#F5B841');
      ring.setAttribute('stroke-width', n.type === 'center' ? '3' : '2');
      if (n.type === 'bridge') ring.setAttribute('stroke-dasharray', '4 4');
      ring.setAttribute('class', 'ring');
      g.appendChild(ring);
    }

    let main;
    if (n.type === 'keystone') {
      main = document.createElementNS(SVG_NS, 'rect');
      const s = n.r * 1.48;
      main.setAttribute('x', n.x - s / 2);
      main.setAttribute('y', n.y - s / 2);
      main.setAttribute('width', s);
      main.setAttribute('height', s);
      main.setAttribute('rx', '5');
      main.setAttribute('transform', `rotate(45 ${n.x} ${n.y})`);
    } else {
      main = document.createElementNS(SVG_NS, 'circle');
      main.setAttribute('cx', n.x);
      main.setAttribute('cy', n.y);
      main.setAttribute('r', n.r);
    }
    main.setAttribute('fill', n.type === 'center' ? 'url(#coreGrad)' : n.color);
    main.setAttribute('stroke', '#2C1810');
    main.setAttribute('stroke-width', '3');
    main.setAttribute('class', 'main');
    g.appendChild(main);

    const iconSize = n.type === 'center' ? 32 : (n.type === 'gateway' ? 24 : (n.type === 'small' ? 16 : 20));
    const iconG = document.createElementNS(SVG_NS, 'g');
    iconG.setAttribute('transform', `translate(${n.x - iconSize / 2}, ${n.y - iconSize / 2}) scale(${iconSize / 24})`);
    iconG.setAttribute('color', '#FFF8E7');
    iconG.setAttribute('pointer-events', 'none');
    iconG.innerHTML = ICONS[n.icon] || ICONS.seed;
    g.appendChild(iconG);

    if (n.type === 'gateway') {
      const label = document.createElementNS(SVG_NS, 'text');
      label.setAttribute('x', n.x);
      label.setAttribute('y', n.y - n.r - 12);
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('font-family', 'Press Start 2P, monospace');
      label.setAttribute('font-size', '9');
      label.setAttribute('fill', '#2C1810');
      label.setAttribute('stroke', '#F4E4C1');
      label.setAttribute('stroke-width', '3');
      label.setAttribute('paint-order', 'stroke');
      label.textContent = n.name.toUpperCase();
      g.appendChild(label);
    }

    nodesGroup.appendChild(g);
  });

  function renderStatsPanel() {
    const s = computeSummary(allocated, nodes);
    const list = document.getElementById('stats-list');
    if (!list) return;

    const rows = [
      ['Rendement', `+${s.yield}%`],
      ['Vitesse pousse', `+${s.growth}%`],
      ['Économie eau', `+${s.waterSave}%`],
      ['Floraison', `+${s.bloom}%`],
      ['Esthétique', `+${s.beauty}%`],
      ['Protection', `+${s.defense}%`],
      ['Emplacements', `+${s.slots}`],
      ['Greffes / Hybrides', `+${s.hybrids}`],
      ['Clés / Ponts', `${s.keystones} / ${s.bridges}`]
    ];

    list.innerHTML = rows.map(([label, val]) =>
      `<div class="stat-item"><span>${label}</span><strong>${val}</strong></div>`
    ).join('');
  }

  function update() {
    Object.values(nodes).forEach(n => {
      const g = nodesGroup.querySelector('[data-id="' + n.id + '"]');
      if (!g) return;
      const main = g.querySelector('.main');
      const ring = g.querySelector('.ring');
      const isAlloc = allocated.has(n.id);
      const isAvail = canAllocate(n.id);

      g.classList.toggle('allocated', isAlloc);
      g.classList.toggle('available', isAvail);
      g.classList.toggle('locked', !isAlloc && !isAvail && n.id !== 'center');

      if (isAlloc) {
        main.setAttribute('stroke', '#F5B841');
        main.setAttribute('stroke-width', '4');
        main.setAttribute('opacity', '1');
        main.setAttribute('filter', 'url(#glow)');
        ring.setAttribute('opacity', '0.95');
        ring.setAttribute('stroke', '#F5B841');
      } else if (isAvail) {
        main.setAttribute('stroke', '#F5B841');
        main.setAttribute('stroke-width', '3.5');
        main.setAttribute('opacity', '0.95');
        main.removeAttribute('filter');
        ring.setAttribute('opacity', '0.8');
        ring.setAttribute('stroke', '#F5B841');
      } else {
        main.setAttribute('stroke', '#2C1810');
        main.setAttribute('stroke-width', '2.5');
        main.setAttribute('opacity', '0.48');
        main.removeAttribute('filter');
        ring.setAttribute('opacity', '0.12');
      }
    });

    edges.forEach((e, idx) => {
      const path = document.getElementById('edge_' + idx);
      if (!path) return;
      const both = allocated.has(e.from) && allocated.has(e.to);
      const one = allocated.has(e.from) || allocated.has(e.to);
      if (both) {
        path.setAttribute('stroke', '#F5B841');
        path.setAttribute('stroke-width', '5');
        path.setAttribute('opacity', '1');
        path.setAttribute('filter', 'url(#glow)');
      } else if (one) {
        path.setAttribute('stroke', e.bridge ? '#7FAE72' : '#C97B4A');
        path.setAttribute('stroke-width', '3.5');
        path.setAttribute('opacity', '0.9');
        path.removeAttribute('filter');
      } else {
        path.setAttribute('stroke', e.bridge ? '#7FAE72' : '#A85D3A');
        path.setAttribute('stroke-width', e.bridge ? '2' : '2.5');
        path.setAttribute('opacity', '0.45');
        path.removeAttribute('filter');
      }
    });

    document.getElementById('points').innerHTML =
      'Points : <span class="points-num">' + pointsSpent + ' / ' + MAX_POINTS + '</span>';
    renderStatsPanel();
  }

  nodesGroup.addEventListener('click', e => {
    const g = e.target.closest('.node');
    if (!g) return;
    allocate(g.getAttribute('data-id'));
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
    const metaParts = [];
    if (n.branch) metaParts.push('Branche : ' + n.branch);
    if (n.niv) metaParts.push('Niv. ' + n.niv);
    if (allocated.has(n.id) && canDeallocate(n.id)) metaParts.push('Clic droit : retirer');
    const meta = metaParts.length ? '<div class="tt-meta">' + metaParts.join(' · ') + '</div>' : '';
    tooltip.innerHTML =
      '<div class="tt-tier">' + (TIER_LABEL[n.type] || '') + '</div>' +
      '<strong>' + n.name + '</strong>' +
      '<div class="tt-desc">' + n.desc + '</div>' + meta;

    const tx = Math.min(e.clientX + 18, window.innerWidth - 290);
    const ty = Math.min(e.clientY + 18, window.innerHeight - 150);
    tooltip.style.left = tx + 'px';
    tooltip.style.top = ty + 'px';
  });

  nodesGroup.addEventListener('pointerleave', () => { tooltip.style.display = 'none'; });

  document.getElementById('reset').addEventListener('click', () => {
    allocated.clear();
    allocated.add('center');
    pointsSpent = 0;
    update();
  });

  const panel = document.getElementById('stats-panel');
  const toggleBtn = document.getElementById('toggle-stats');
  if (toggleBtn && panel) {
    toggleBtn.addEventListener('click', () => {
      panel.classList.toggle('collapsed');
    });
  }

  const viewport = document.getElementById('viewport');
  const wrap = document.getElementById('wrap');
  let scale = 1, panX = 0, panY = 0, dragging = false, startX = 0, startY = 0;

  function applyTransform() {
    viewport.setAttribute('transform', `translate(${panX}, ${panY}) translate(${CX}, ${CY}) scale(${scale}) translate(${-CX}, ${-CY})`);
  }

  wrap.addEventListener('wheel', e => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.12 : 0.89;
    scale = Math.min(2.6, Math.max(0.55, scale * delta));
    applyTransform();
  }, { passive: false });

  wrap.addEventListener('pointerdown', e => {
    if (e.target.closest('.node')) return;
    dragging = true;
    startX = e.clientX - panX;
    startY = e.clientY - panY;
  });

  window.addEventListener('pointermove', e => {
    if (!dragging) return;
    panX = e.clientX - startX;
    panY = e.clientY - startY;
    applyTransform();
  });

  window.addEventListener('pointerup', () => { dragging = false; });

  document.getElementById('zoom-in').addEventListener('click', () => {
    scale = Math.min(2.6, scale * 1.2);
    applyTransform();
  });
  document.getElementById('zoom-out').addEventListener('click', () => {
    scale = Math.max(0.55, scale / 1.2);
    applyTransform();
  });
  document.getElementById('zoom-reset').addEventListener('click', () => {
    scale = 1; panX = 0; panY = 0;
    applyTransform();
  });

  update();
})();
