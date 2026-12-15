// ==================== UI DE L'ARBRE DE TALENTS ====================
// Dessine l'arbre sur un canvas + gère les clics.
// Expose : TalentsUI.open(), TalentsUI.close(), TalentsUI.render()

window.TalentsUI = (function () {
  'use strict';

  let canvas = null;
  let ctx = null;
  let modal = null;
  let pointsEl = null;
  let closeBtn = null;
  let nodeCoords = [];   // positions calculées des nœuds pour la détection de clic
  let callbacks = null;  // { getPlayer, getTalentPoints, spendPoint, isUnlocked, onTalentBought }

  const NODE_RADIUS = 26;
  const LINE_WIDTH = 3;

  // ==================== INIT ====================
  function init(cb) {
    callbacks = cb;
    modal = document.getElementById('talents-modal');
    canvas = document.getElementById('talents-canvas');
    pointsEl = document.getElementById('talent-points');
    closeBtn = document.getElementById('talents-close-btn');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    closeBtn.addEventListener('click', close);
    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('touchstart', handleTouch, { passive: false });
    window.addEventListener('resize', function () { if (isOpen()) render(); });
  }

  // ==================== OPEN / CLOSE ====================
  function open() {
    if (!modal) return;
    modal.classList.remove('hidden');
    resizeCanvas();
    render();
    callbacks.onOpen && callbacks.onOpen();
  }

  function close() {
    if (!modal) return;
    modal.classList.add('hidden');
    callbacks.onClose && callbacks.onClose();
  }

  function isOpen() {
    return modal && !modal.classList.contains('hidden');
  }

  // ==================== CANVAS SIZE ====================
  function resizeCanvas() {
    if (!canvas || !modal) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
  }

  // ==================== RENDER ====================
  function render() {
    if (!ctx || !canvas) return;
    const W = canvas.width;
    const H = canvas.height;
    const dpr = window.devicePixelRatio || 1;

    ctx.save();
    ctx.scale(dpr, dpr);
    const cssW = W / dpr;
    const cssH = H / dpr;

    // Fond
    ctx.fillStyle = 'rgba(26, 15, 8, 0.95)';
    ctx.fillRect(0, 0, cssW, cssH);

    // Points
    const points = callbacks.getTalentPoints();
    if (pointsEl) pointsEl.textContent = String(points);

    // Positions des nœuds
    nodeCoords = [];
    const topPad = 60;
    const bottomPad = 40;
    const usableH = cssH - topPad - bottomPad;
    const tierCount = 5;
    const tierStep = usableH / (tierCount - 1);

    for (const talent of window.TALENTS) {
      const branch = window.TALENT_BRANCHES.find(function (b) { return b.id === talent.branch; });
      const x = cssW * branch.x;
      const y = topPad + talent.tier * tierStep;
      nodeCoords.push({ talent, x, y, branch });
    }

    // Titres des branches
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const branch of window.TALENT_BRANCHES) {
      const x = cssW * branch.x;
      ctx.fillStyle = branch.color;
      ctx.fillText(branch.name.toUpperCase(), x, 24);
      // Ligne décorative sous le titre
      ctx.strokeStyle = branch.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 30, 36);
      ctx.lineTo(x + 30, 36);
      ctx.stroke();
    }

    // ============ LIGNES DE CONNEXION ============
    // Pour chaque talent avec prérequis, dessine une ligne entre le prérequis et lui
    for (const nc of nodeCoords) {
      for (const reqId of nc.talent.requires) {
        const reqNode = nodeCoords.find(function (n) { return n.talent.id === reqId; });
        if (!reqNode) continue;
        const reqBought = callbacks.isUnlocked(reqId);
        const thisBought = callbacks.isUnlocked(nc.talent.id);
        const canBuy = reqBought && !thisBought && points >= nc.talent.cost;

        let color;
        if (thisBought) color = '#f7cf4c';        // or (chemin acheté)
        else if (reqBought && canBuy) color = '#b8860b'; // bronze (déblocable)
        else if (reqBought) color = '#8a6030';     // bronze terne
        else color = 'rgba(255,255,255,0.15)';     // gris

        ctx.strokeStyle = color;
        ctx.lineWidth = LINE_WIDTH;
        ctx.beginPath();
        ctx.moveTo(reqNode.x, reqNode.y + NODE_RADIUS);
        ctx.lineTo(nc.x, nc.y - NODE_RADIUS);
        ctx.stroke();
      }
    }

    // ============ NŒUDS ============
    for (const nc of nodeCoords) {
      const bought = callbacks.isUnlocked(nc.talent.id);
      const reqsMet = nc.talent.requires.every(function (r) { return callbacks.isUnlocked(r); });
      const canBuy = reqsMet && !bought && points >= nc.talent.cost;

      // Halo si achetable
      if (canBuy) {
        ctx.fillStyle = 'rgba(247, 207, 76, 0.25)';
        ctx.beginPath();
        ctx.arc(nc.x, nc.y, NODE_RADIUS + 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cercle fond
      let bgColor;
      if (bought) bgColor = '#b8860b';
      else if (canBuy) bgColor = '#4a3820';
      else if (reqsMet) bgColor = '#2a1a10';
      else bgColor = '#1a0f08';
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.arc(nc.x, nc.y, NODE_RADIUS, 0, Math.PI * 2);
      ctx.fill();

      // Bordure
      let borderColor;
      if (bought) borderColor = '#f7cf4c';
      else if (canBuy) borderColor = '#f7cf4c';
      else if (reqsMet) borderColor = nc.branch.color;
      else borderColor = 'rgba(255,255,255,0.2)';
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = bought ? 3 : 2;
      ctx.beginPath();
      ctx.arc(nc.x, nc.y, NODE_RADIUS, 0, Math.PI * 2);
      ctx.stroke();

      // Icône (emoji)
      ctx.font = bought ? '26px sans-serif' : '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = bought ? 1 : (reqsMet ? 0.85 : 0.4);
      ctx.fillText(nc.talent.icon, nc.x, nc.y + 1);
      ctx.globalAlpha = 1;

      // Coût (si > 1 et pas acheté)
      if (!bought && nc.talent.cost > 1) {
        ctx.fillStyle = '#1a0f08';
        ctx.beginPath();
        ctx.arc(nc.x + NODE_RADIUS - 4, nc.y - NODE_RADIUS + 4, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f7cf4c';
        ctx.font = 'bold 11px "Courier New", monospace';
        ctx.fillText(String(nc.talent.cost), nc.x + NODE_RADIUS - 4, nc.y - NODE_RADIUS + 4);
      }

      // Nom en dessous
      ctx.fillStyle = bought ? '#f7cf4c' : (reqsMet ? '#faf8f2' : 'rgba(255,255,255,0.4)');
      ctx.font = 'bold 9px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(nc.talent.name, nc.x, nc.y + NODE_RADIUS + 4);
    }

    ctx.restore();
  }

  // ==================== CLICK / TAP ====================
  function handleClick(e) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const x = (e.clientX - rect.left);
    const y = (e.clientY - rect.top);
    tryBuyNode(x, y);
  }

  function handleTouch(e) {
    e.preventDefault();
    if (e.changedTouches.length === 0) return;
    const t = e.changedTouches[0];
    const rect = canvas.getBoundingClientRect();
    const x = t.clientX - rect.left;
    const y = t.clientY - rect.top;
    tryBuyNode(x, y);
  }

  function tryBuyNode(x, y) {
    for (const nc of nodeCoords) {
      const dx = x - nc.x, dy = y - nc.y;
      if (dx * dx + dy * dy <= NODE_RADIUS * NODE_RADIUS) {
        const bought = callbacks.isUnlocked(nc.talent.id);
        const reqsMet = nc.talent.requires.every(function (r) { return callbacks.isUnlocked(r); });
        const points = callbacks.getTalentPoints();
        if (bought) return; // déjà acheté
        if (!reqsMet) { callbacks.onBlocked && callbacks.onBlocked('Prérequis manquant'); return; }
        if (points < nc.talent.cost) { callbacks.onBlocked && callbacks.onBlocked('Pas assez de points'); return; }
        callbacks.spendPoint(nc.talent);
        render();
        return;
      }
    }
  }

  return {
    init: init,
    open: open,
    close: close,
    isOpen: isOpen,
    render: render,
  };
})();