(function() {
  const { MAX_POINTS, SVG_ICONS, KIND_TEXT, SPECS, RING_LINKS, computeTotals } = window.CACTULAND_DATA;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CX = 750, CY = 750;

  const nodes = {};
  const edges = [];

  function polar(angleDeg, r) {
    const rad = angleDeg * Math.PI / 180;
    return { x: CX + Math.cos(rad) * r, y: CY + Math.sin(rad) * r };
  }

  nodes.center = {
    id: 'center', x: CX, y: CY, r: 42,
    type: 'center', name: 'Départ', icon: 'seed',
    color: '#2E4A32',
    desc: 'Le point de départ de tous les jardiniers'
  };

  SPECS.forEach(spec => {
    const gwPos = polar(spec.angle, 165);
    const gwId = 'gw_' + spec.id;
    nodes[gwId] = {
      id: gwId, x: gwPos.x, y: gwPos.y, r: 28,
      type: 'gateway', name: spec.name, icon: spec.icon,
      desc: spec.name + ' — spécialisation',
      color: spec.color, specId: spec.id
    };
    edges.push({ from: 'center', to: gwId, curve: 14 });

    spec.branches.forEach((branch, bi) => {
      const branchAngle = spec.angle + (bi - 1) * 18;
      const radii = [305, 445, 575];
      const types = ['small', 'notable', 'keystone'];
      const rsizes = [16, 22, 27];
      let prevId = gwId;

      branch.talents.forEach((talent, ti) => {
        const pos = polar(branchAngle, radii[ti]);
        const id = spec.id + '_b' + bi + '_' + ti;
        nodes[id] = {
          id, x: pos.x, y: pos.y, r: rsizes[ti],
          type: types[ti], name: talent.name,
          desc: talent.desc, niv: talent.niv,
          effect: talent.effect,
          icon: types[ti] === 'keystone' ? 'crown' : spec.icon,
          color: spec.color, branch: branch.name, specId: spec.id
        };
        edges.push({ from: prevId, to: id, curve: (bi - 1) * 8 });
        prevId = id;
      });

      if (bi === 1 && spec.sideTalent) {
        const st = spec.sideTalent;
        const stPos = polar(spec.angle + st.angleOffset, st.r);
        const stId = spec.id + '_side';
        nodes[stId] = {
          id: stId, x: stPos.x, y: stPos.y, r: 17,
          type: 'notable', name: st.name,
          desc: st.desc, niv: st.niv, effect: st.effect,
          icon: spec.icon, color: spec.color,
          branch: 'Synergie locale', specId: spec.id
        };
        edges.push({ from: spec.id + '_b1_1', to: stId, curve: -12 });
      }
    });

    edges.push({ from: spec.id + '_b0_1', to: spec.id + '_b1_1', curve: -16 });
    edges.push({ from: spec.id + '_b1_1', to: spec.id + '_b2_1', curve: -16 });
  });

  RING_LINKS.forEach((lnk, i) => {
    const pos = polar(lnk.angle, 575);
    nodes[lnk.id] = {
      id: lnk.id, x: pos.x, y: pos.y, r: 19,
      type: 'link', name: lnk.name, desc: lnk.desc,
      effect: lnk.effect, icon: 'link', color: lnk.color
    };
    const prevSpec = SPECS[i];
    const nextSpec = SPECS[(i + 1) % SPECS.length];
    edges.push({ from: prevSpec.id + '_b2_2', to: lnk.id, curve: 28, ring: true });
    edges.push({ from: lnk.id, to: nextSpec.id + '_b2_2', curve: 28, ring: true });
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
    const rem = new Set(allocated);
    rem.delete(id);
    const seen = new Set(['center']);
    const q = ['center'];
    while (q.length) {
      const curr = q.shift();
      for (const nxt of getNeighbors(curr)) {
        if (rem.has(nxt) && !seen.has(nxt)) {
          seen.add(nxt);
          q.push(nxt);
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

  function pathBetween(a, b, curve) {
    if (!curve) return `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x, dy = b.y - a.y;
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
    p.setAttribute('d', pathBetween(a, b, e.curve));
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', e.ring ? '#4A7C4E' : '#A85D3A');
    p.setAttribute('stroke-width', e.ring ? '2.5' : '3.5');
    p.setAttribute('stroke-linecap', 'round');
    if (e.ring) p.setAttribute('stroke-dasharray', '7 6');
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
    halo.setAttribute('stroke-width', n.type === 'keystone' ? '3' : '2');
    if (n.type === 'link') halo.setAttribute('stroke-dasharray', '4 3');
    halo.setAttribute('class', 'halo');
    g.appendChild(halo);

    let shape;
    if (n.type === 'keystone') {
      const s = n.r * 1.45;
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
    shape.setAttribute('stroke-width', '3');
    shape.setAttribute('class', 'shape');
    g.appendChild(shape);

    const sz = n.type === 'center' ? 30 : (n.type === 'gateway' ? 23 : (n.type === 'small' ? 15 : 19));
    const ic = document.createElementNS(SVG_NS, 'g');
    ic.setAttribute('transform', `translate(${n.x - sz / 2}, ${n.y - sz / 2}) scale(${sz / 24})`);
    ic.setAttribute('color', '#FFF8E7');
    ic.setAttribute('pointer-events', 'none');
    ic.innerHTML = SVG_ICONS[n.icon] || SVG_ICONS.seed;
    g.appendChild(ic);

    if (n.type === 'gateway') {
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

  function renderSummary() {
    const totals = computeTotals(allocated, nodes);
    const items = [
      ['Rendement', `+${totals.yield}%`],
      ['Croissance', `+${totals.growth}%`],
      ['Eau', `+${totals.water}%`],
      ['Floraison', `+${totals.bloom}%`],
      ['Esthétique', `+${totals.beauty}%`],
      ['Défense', `+${totals.def}%`],
      ['Emplacements', `+${totals.slots}`]
    ];

    document.getElementById('bonus-summary').innerHTML = items.map(([k, v]) =>
      `<div class="bonus-line"><span>${k}</span><strong>${v}</strong></div>`
    ).join('');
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
        halo.setAttribute('opacity', '0.9');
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
        p.setAttribute('stroke', e.ring ? '#4A7C4E' : '#A85D3A');
        p.setAttribute('stroke-width', e.ring ? '2.5' : '3');
        p.setAttribute('opacity', '0.45');
        p.removeAttribute('filter');
      }
    });

    document.getElementById('points').textContent = 'Points : ' + pointsSpent + ' / ' + MAX_POINTS;
    renderSummary();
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
    const info = [];
    if (n.branch) info.push(n.branch);
    if (n.niv) info.push('Niv. ' + n.niv);
    tooltip.innerHTML =
      '<div class="kind">' + (KIND_TEXT[n.type] || '') + '</div>' +
      '<strong>' + n.name + '</strong>' +
      n.desc +
      (info.length ? '<em>' + info.join(' · ') + '</em>' : '');

    tooltip.style.left = Math.min(e.clientX + 18, window.innerWidth - 290) + 'px';
    tooltip.style.top = Math.min(e.clientY + 18, window.innerHeight - 140) + 'px';
  });
  nodesGroup.addEventListener('pointerleave', () => { tooltip.style.display = 'none'; });

  document.getElementById('reset').addEventListener('click', () => {
    allocated.clear();
    allocated.add('center');
    pointsSpent = 0;
    update();
  });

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
