/* ==========================================================================
   Casca de Esfera — Edição Black Cyberpunk (Cálculo B • UFPel)
   Sequência guiada pelas Etapas 1–11 (Profª Cristiane) + Aplicações
   ========================================================================== */
'use strict';

const SLIDE_TITLES = [
  'Capa Oficial (Desenvolvimento do Caderno + Aplicações)',
  '1º Passo (1/5): Pitágoras e Função Geradora y = √(R²−x²)',
  '1º Passo (2/5): Rotação 360° (Eixo z) e Área A(x)',
  '1º Passo (3/5): Comprimento 2R, Cilindro ΔVᵢ e Somatório Σ',
  '1º Passo (4/5): Riemann (n→∞), Integral Definida e Primitiva',
  '1º Passo (5/5): TFC, MMC e Prova V_R = (4/3)πR³',
  '2º Passo: Esfera Interna / Miolo (Raio r) e V_r',
  '3º Passo: Casca V_R − V_r e Discos vs. Arruelas',
  '4º Passo (1/2): Exemplo no GeoGebra (R=5, r=3) e Validação',
  '4º Passo (2/2): Plotagem Oficial no GeoGebra (R=5, r=3)',
  'APLICAÇÕES: Problema 1 — Bola de Chocolate (ENEM)',
  'APLICAÇÕES: Problema 1 — Resolução, SI e Massa',
  'APLICAÇÕES: Problema 2 — Reservatório e Pitágoras',
  'APLICAÇÕES: Problema 2 — Integral Externa (R=2,5 m)',
  'APLICAÇÕES: Problema 2 — Integral Interna e Concreto',
  'APLICAÇÕES: Viabilidade e Limitações do Modelo',
  'APLICAÇÕES: Reservatório no GeoGebra (2×2)',
  'Encerramento: Resumo das Etapas e Arguição'
];

const $ = id => document.getElementById(id);
const slides = document.querySelectorAll('.slide');
const stages = {};
let current = 0;

/* ==========================================================================
   NAVEGAÇÃO
   ========================================================================== */

function goToSlide(i) {
  if (i < 0 || i >= slides.length) return;
  current = i;
  slides.forEach((s, k) => s.classList.toggle('active', k === i));
  document.querySelectorAll('.nav-sections [data-target]')
    .forEach(t => t.classList.toggle('active', +t.dataset.target === i));
  document.body.classList.toggle('on-cover', i === 0);

  const last = i === slides.length - 1;
  $('btn-prev').disabled = i === 0;
  $('btn-next').disabled = last;
  $('btn-next').innerHTML = last ? 'Concluir &check;' : 'Próximo &rarr;';
  $('progress-fill').style.width = `${((i + 1) / slides.length) * 100}%`;
  $('progress-label').textContent = `Slide ${i + 1} de ${slides.length} (${SLIDE_TITLES[i]})`;

  setTimeout(() => activateScene(i), 60);
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.documentElement.requestFullscreen().catch(() => {});
}

const KEYS = {
  ArrowRight: () => goToSlide(current + 1),
  PageDown: () => goToSlide(current + 1),
  ' ': () => goToSlide(current + 1),
  ArrowLeft: () => goToSlide(current - 1),
  PageUp: () => goToSlide(current - 1),
  Home: () => goToSlide(0),
  End: () => goToSlide(slides.length - 1),
  f: toggleFullscreen,
  F: toggleFullscreen
};

/* ==========================================================================
   INTERAÇÕES
   ========================================================================== */

function setActive(btn, on) {
  btn.classList.toggle('active', on);
  if (btn.dataset.off) {
    btn.dataset.on ??= btn.textContent.trim();
    btn.textContent = on ? btn.dataset.on : btn.dataset.off;
  }
}

function toggleStage(btn) {
  const st = stages[[...slides].indexOf(btn.closest('.slide'))];
  if (!st) return;
  const key = btn.dataset.toggle;
  st.state[key] = !st.state[key];
  setActive(btn, st.state[key]);
  if (key === 'spin' && st.controls) st.controls.autoRotate = st.state.spin;
  st.apply?.();
}

let whyYMode = 'semi';
let innerMode = 'compare';
let shellR3Mode = 'sub';

const ACTIONS = {
  fullscreen: toggleFullscreen,
  'revolve-single': () => toggleRev('single'),
  'revolve-single-reset': () => resetRevolution('single'),
  revolve: () => toggleRev('shell'),
  'revolve-reset': () => resetRevolution('shell'),
  layer: setTankLayer,
  'why-y-mode': btn => {
    whyYMode = btn.dataset.mode;
    document.querySelectorAll('[data-action="why-y-mode"]').forEach(b => b.classList.toggle('active', b === btn));
    drawWhyIsolateY();
  },
  'inner-mode': btn => {
    innerMode = btn.dataset.mode;
    document.querySelectorAll('[data-action="inner-mode"]').forEach(b => b.classList.toggle('active', b === btn));
    drawInnerCompare();
  },
  'shell-r3-mode': btn => {
    shellR3Mode = btn.dataset.mode;
    document.querySelectorAll('[data-action="shell-r3-mode"]').forEach(b => b.classList.toggle('active', b === btn));
    drawShellR3();
  }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-target], [data-toggle], [data-action]');
  if (!el) return;
  if (el.dataset.target !== undefined) goToSlide(+el.dataset.target);
  else if (el.dataset.toggle) toggleStage(el);
  else ACTIONS[el.dataset.action]?.(el);
});

/* ==========================================================================
   CANVAS 2D E CENAS 3D (BLACK CYBERPUNK)
   ========================================================================== */

const CYBER_BG = '#06080f';
const CYBER_BG_HEX = 0x06080f;
const CYAN = '#00f0ff';
const MAGENTA = '#ff2a85';
const GREEN = '#00ff9f';
const AMBER = '#ffb800';

const std = opts => new THREE.MeshStandardMaterial(opts);
const ball = (r, material, seg = 48) =>
  new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), material);
const fmt = (n, dec = 1) => n.toFixed(dec).replace('.', ',');

function sizeOf(el) {
  const { width, height } = el.getBoundingClientRect();
  return [width > 20 ? width : 500, height > 20 ? height : 320];
}

function setupCanvas(canvas) {
  const [width, height] = sizeOf(canvas);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = CYBER_BG;
  ctx.fillRect(0, 0, width, height);
  return { ctx, width, height };
}

const cLine = (ctx, x1, y1, x2, y2, dash = []) => {
  ctx.save(); ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.restore();
};
const cDot = (ctx, x, y, r, color) => {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
};
const cPillText = (ctx, text, x, y, color, align = 'left', font = 'bold 12px Inter, sans-serif') => {
  ctx.save(); ctx.font = font; ctx.textAlign = align;
  const w = ctx.measureText(text).width + 12;
  const rx = align === 'right' ? x - w + 6 : align === 'center' ? x - w / 2 : x - 6;
  ctx.fillStyle = 'rgba(4, 5, 10, 0.92)';
  ctx.fillRect(rx, y - 12, w, 17);
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(rx, y - 12, w, 17);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
};
const drawTextAt = (ctx, x, y, text, color = '#f8fafc', size = 12.5) => {
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = `600 ${size}px Inter, sans-serif`;
  ctx.fillStyle = color; ctx.fillText(text, x, y);
  ctx.restore();
};

function drawFooterBanner(ctx, width, height, text, borderColor = 'rgba(0, 240, 255, 0.45)') {
  const bx = 18, by = height - 50, bw = width - 36, bh = 38;
  ctx.save();
  ctx.fillStyle = 'rgba(11, 14, 23, 0.92)';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(text, width / 2, by + 23, bw - 16);
  ctx.restore();
}

function createStage(slide, containerId, { cam = [0, 3, 9], ambient = 0.65, light = 1.15, autoRotate = 0.8, clipping = false } = {}) {
  const el = $(containerId);
  const [w, h] = sizeOf(el);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(CYBER_BG_HEX);

  const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  camera.position.set(...cam);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.localClippingEnabled = clipping;
  el.appendChild(renderer.domElement);

  const controls = THREE.OrbitControls ? new THREE.OrbitControls(camera, renderer.domElement) : null;
  if (controls) Object.assign(controls, { enableDamping: true, autoRotate: autoRotate > 0, autoRotateSpeed: autoRotate });

  const sun = new THREE.DirectionalLight(0xffffff, light);
  sun.position.set(8, 12, 10);
  const rim = new THREE.PointLight(0xff2a85, 0.45, 25);
  rim.position.set(-8, -6, -6);
  scene.add(new THREE.AmbientLight(0xffffff, ambient), sun, rim);

  const stage = { el, scene, camera, renderer, controls, state: {}, onFrame: null, apply: null };
  (function loop() {
    requestAnimationFrame(loop);
    if (current !== slide) return;
    stage.onFrame?.();
    controls?.update();
    renderer.render(scene, camera);
  })();
  return stage;
}

function resizeStage(st) {
  if (!st) return;
  const [w, h] = sizeOf(st.el);
  st.camera.aspect = w / h;
  st.camera.updateProjectionMatrix();
  st.renderer.setSize(w, h);
}

const SCENES = {
  2: slide => buildRevolution(slide, 'container-3d-single-rev', 'single'),
  3: buildDisks,
  7: buildShellCut,
  8: slide => buildRevolution(slide, 'container-3d-s1', 'shell'),
  10: buildFloat,
  11: buildFloatSlider,
  12: buildTank,
  15: buildTankLayers
};

function activateScene(i) {
  const now = performance.now();
  if (i === 1) drawWhyIsolateY(now);
  if (i === 2) {
    drawRegion2D('canvas-2d-sphere-rev', false, now);
    resetRevolution('single', false);
  }
  if (i === 4) drawRiemann2D(now);
  if (i === 6) drawInnerCompare(now);
  if (i === 8) {
    drawRegion2D('canvas-2d-s1', true, now);
    resetRevolution('shell', false);
  }
  if (!SCENES[i] || typeof THREE === 'undefined') return;
  if (stages[i]) resizeStage(stages[i]);
  else stages[i] = SCENES[i](i);
}

/* ==========================================================================
   SLIDE 1 — 1º PASSO (1/5): SEMICÍRCULO VIA PITÁGORAS (LOOP AUTOMÁTICO)
   ========================================================================== */

function drawWhyIsolateY(now = performance.now()) {
  const canvas = $('canvas-why-y');
  if (!canvas) return;
  const { ctx, width, height } = setupCanvas(canvas);
  const compact = width < 430;
  const ox = width * 0.5, oy = height * 0.68;
  const rad = Math.min(width * 0.37, height * 0.48);

  ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)'; ctx.lineWidth = 1;
  for (let g = -3; g <= 3; g++) {
    cLine(ctx, ox + g * rad * 0.4, 14, ox + g * rad * 0.4, height - 18);
    cLine(ctx, 14, oy + g * rad * 0.4, width - 14, oy + g * rad * 0.4);
  }

  ctx.strokeStyle = CYAN; ctx.lineWidth = 1.6;
  cLine(ctx, ox - rad - 24, oy, ox + rad + 24, oy);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)'; ctx.lineWidth = 1.2;
  cLine(ctx, ox, oy + 26, ox, oy - rad - 22);

  const grad = ctx.createLinearGradient(0, oy - rad, 0, oy);
  grad.addColorStop(0, 'rgba(0, 240, 255, 0.34)');
  grad.addColorStop(1, 'rgba(0, 240, 255, 0.04)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(ox, oy, rad, Math.PI, 0); ctx.closePath(); ctx.fill();

  ctx.strokeStyle = 'rgba(255, 42, 133, 0.32)'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI); ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = CYAN; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.arc(ox, oy, rad, Math.PI, 0); ctx.stroke();

  // Movimento suave de P(x, y) no semicírculo (loop automático contínuo)
  const ang = Math.PI * (0.5 - 0.36 * Math.sin(now * 0.0014));
  const px = ox + rad * Math.cos(ang), py = oy - rad * Math.sin(ang);
  const sq = Math.sign(Math.cos(ang) || 1) * 7;

  ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.2; cLine(ctx, ox, oy, px, oy);
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2.4; cLine(ctx, px, oy, px, py);
  ctx.strokeStyle = AMBER; ctx.lineWidth = 1.2; ctx.strokeRect(px - sq, oy - 7, sq, 7);
  ctx.strokeStyle = GREEN; ctx.lineWidth = 2.6; cLine(ctx, ox, oy, px, py);
  cDot(ctx, px, py, 4.5, CYAN);

  drawTextAt(ctx, (ox + px) / 2, oy + 14, 'x', '#f8fafc', 11.5);
  cPillText(ctx, 'y', px + (px >= ox ? 10 : -18), (oy + py) / 2 + 4, AMBER, 'left');
  cPillText(ctx, 'R', (ox + px) / 2 - (px >= ox ? 10 : -10), (oy + py) / 2 - 6, GREEN, 'center');
  cPillText(ctx, '(x, y)', Math.min(width - 42, Math.max(42, px + (px >= ox ? 10 : -36))), Math.max(36, py - 10), CYAN, 'center');

  cDot(ctx, ox, oy, 3.8, '#ffffff');
  cPillText(ctx, '(0,0)', ox, oy + 15, '#e2e8f0', 'center', 'bold 10px Inter, sans-serif');
  cPillText(ctx, '-R', ox - rad - 4, oy + 15, '#e2e8f0', 'center', 'bold 10.5px Inter, sans-serif');
  cPillText(ctx, '+R', ox + rad + 4, oy + 15, '#e2e8f0', 'center', 'bold 10.5px Inter, sans-serif');
  cPillText(ctx, 'R² = x² + y²  ⇒  y = √(R² − x²)', ox, Math.max(18, oy - rad - 18), CYAN, 'center', compact ? 'bold 10.5px Inter, sans-serif' : 'bold 11.5px Inter, sans-serif');
  cPillText(ctx, 'y < 0 (metade inferior descartada)', ox, Math.min(height - 14, oy + rad * 0.42), '#ff7ab8', 'center', 'bold 10px Inter, sans-serif');
}

/* ==========================================================================
   SLIDES 2 & 7 — SEMICÍRCULO / REGIÃO ℛ (2D) E REVOLUÇÃO 360° (3D)
   ========================================================================== */

function drawRegion2D(canvasId = 'canvas-2d-s1', showInner = true, now = performance.now()) {
  const canvas = $(canvasId);
  if (!canvas) return;
  const { ctx, width, height } = setupCanvas(canvas);
  const compact = width < 430;
  const ox = width / 2, oy = height - (showInner ? (compact ? 42 : 48) : (compact ? 30 : 38));
  const s = Math.min(width / (compact ? 12.2 : 14.0), (height - (showInner ? 56 : 46)) / 5.4);
  const R = 5, r = 3;
  const arc = rad => { ctx.beginPath(); ctx.arc(ox, oy, rad * s, Math.PI, 0); ctx.stroke(); };

  ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)'; ctx.lineWidth = 1;
  for (let x = -5; x <= 5; x++) cLine(ctx, ox + x * s, 10, ox + x * s, oy + 6);
  for (let y = 0; y <= 5; y++) cLine(ctx, 12, oy - y * s, width - 12, oy - y * s);

  ctx.strokeStyle = CYAN; ctx.lineWidth = 1.6; cLine(ctx, 12, oy, width - 12, oy);
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2; cLine(ctx, ox, oy + 6, ox, 12);

  ctx.beginPath();
  ctx.arc(ox, oy, R * s, Math.PI, 0);
  if (showInner) {
    ctx.lineTo(ox + r * s, oy);
    ctx.arc(ox, oy, r * s, 0, Math.PI, true);
  } else {
    ctx.lineTo(ox - R * s, oy);
  }
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, oy - R * s, 0, oy);
  grad.addColorStop(0, 'rgba(0, 240, 255, 0.42)');
  grad.addColorStop(1, 'rgba(0, 240, 255, 0.08)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = CYAN; ctx.lineWidth = 2.5; arc(R);
  if (showInner) {
    ctx.strokeStyle = MAGENTA; ctx.lineWidth = 2.2; arc(r);
  }

  // Varredura automática do raio vertical y(x) formando a fatia circular A(x) = πy²
  const xSweep = 3.7 * Math.sin(now * 0.0014);
  const yExt = Math.sqrt(Math.max(0, R * R - xSweep * xSweep));
  const sx = ox + xSweep * s, sy = oy - yExt * s;
  if (!showInner) {
    ctx.strokeStyle = 'rgba(255, 184, 0, 0.78)'; ctx.lineWidth = 1.6;
    ctx.fillStyle = 'rgba(255, 184, 0, 0.22)';
    ctx.beginPath(); ctx.ellipse(sx, oy, Math.max(7, s * 0.45), yExt * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2.6; cLine(ctx, sx, oy, sx, sy);
    cDot(ctx, sx, sy, 4, AMBER);
    cPillText(ctx, 'y = raio', Math.min(width - 34, Math.max(34, sx + 8)), Math.max(24, (oy + sy) / 2), AMBER, 'center', 'bold 10px Inter, sans-serif');
  } else {
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2.2; cLine(ctx, sx, oy, sx, sy, [4, 3]);
    cDot(ctx, sx, sy, 4, AMBER);
    drawTextAt(ctx, ox - 2.4 * s, oy - 3.3 * s, 'ℛ', '#ffffff', 12);
    const ar = 140 * Math.PI / 180;
    const irx = ox + r * s * Math.cos(ar), iry = oy - r * s * Math.sin(ar);
    ctx.strokeStyle = '#ff70ae'; ctx.lineWidth = 2; cLine(ctx, ox, oy, irx, iry);
    cDot(ctx, irx, iry, 3.6, MAGENTA);
  }

  cDot(ctx, ox, oy, 3.5, '#ffffff');
  ctx.save(); ctx.textAlign = 'center'; ctx.font = compact ? '600 9.5px Inter, sans-serif' : '600 11px Inter, sans-serif';
  const ticks = showInner
    ? [[-R, '-5', CYAN], [-r, '-3', '#ff70ae'], [0, '0', '#cbd5e1'], [r, '3', '#ff70ae'], [R, '5', CYAN]]
    : [[-R, '-R', CYAN], [0, '0', '#cbd5e1'], [R, 'R', CYAN]];
  ticks.forEach(([val, lbl, col]) => {
    const px = ox + val * s;
    cDot(ctx, px, oy, 2.8, col);
    ctx.fillStyle = col;
    ctx.fillText(lbl, px, oy + 13);
  });

  const drawInterval = (rad, yBar, color, label) => {
    const x1 = ox - rad * s, x2 = ox + rad * s;
    ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    cLine(ctx, x1, yBar, x2, yBar);
    cLine(ctx, x1, yBar - 3, x1, yBar + 3);
    cLine(ctx, x2, yBar - 3, x2, yBar + 3);
    ctx.fillStyle = CYBER_BG;
    ctx.fillRect(ox - 20, yBar - 6, 40, 12);
    ctx.fillStyle = color;
    ctx.font = 'bold 9.5px Fira Code, monospace';
    ctx.fillText(label, ox, yBar + 3);
  };
  if (showInner) {
    drawInterval(r, oy + 23, MAGENTA, '[-r, r]');
    drawInterval(R, oy + 35, CYAN, '[-R, R]');
  } else {
    drawInterval(R, oy + 24, CYAN, '[-R, R]');
  }
  ctx.restore();
}

const revStates = {
  single: { slide: 2, rotating: true, angle: 0.01, hold: 0, r: 0, btnId: 'btn-single-rotate', statusId: 'single-rev-status', doneMsg: 'Esfera no ℝ³ (Eixos x, y, z)' },
  shell:  { slide: 8, rotating: true, angle: 0.01, hold: 0, r: 2.2, btnId: 'btn-s1-rotate', statusId: 's1-status-desc', doneMsg: 'Casca Gerada no ℝ³!' }
};

function toggleRev(key) {
  const rv = revStates[key];
  rv.rotating = !rv.rotating;
  if ($(rv.btnId)) $(rv.btnId).textContent = rv.rotating ? '⏸ Pausar' : '▶ Retomar';
}

function resetRevolution(key, restartAngle = true) {
  const rv = revStates[key];
  rv.rotating = true;
  rv.hold = 0;
  if (restartAngle) {
    rv.angle = 0.01;
    stages[rv.slide]?.setAngle(0.01);
  }
  if ($(rv.btnId)) $(rv.btnId).textContent = '⏸ Pausar';
}

function buildRevolution(slide, containerId, key) {
  const rv = revStates[key];
  const st = createStage(slide, containerId, { cam: [0, 6, 13], ambient: 0.65, light: 0.95 });
  const R = 3.8, r = rv.r;

  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 16, 16), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  axis.rotation.z = Math.PI / 2;
  const yAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 11, 12), new THREE.MeshBasicMaterial({ color: 0x00ff9f, transparent: true, opacity: 0.6 }));
  const zAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 11, 12), new THREE.MeshBasicMaterial({ color: 0xff2a85, transparent: true, opacity: 0.72 }));
  zAxis.rotation.x = Math.PI / 2;

  const shape = new THREE.Shape();
  shape.absarc(0, 0, R, 0, Math.PI, false);
  if (r > 0) {
    shape.lineTo(-r, 0);
    shape.absarc(0, 0, r, Math.PI, 0, true);
  } else {
    shape.lineTo(0, 0);
  }
  shape.lineTo(R, 0);
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32),
    std({ color: 0x00f0ff, emissive: 0x0088aa, emissiveIntensity: 0.4, side: THREE.DoubleSide }));

  const outer = new THREE.Mesh(undefined, new THREE.MeshPhysicalMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.42, roughness: 0.18, side: THREE.DoubleSide }));
  const inner = r > 0 ? new THREE.Mesh(undefined, std({ color: 0xff2a85, emissive: 0x8a0f46, emissiveIntensity: 0.35, transparent: true, opacity: 0.68, side: THREE.DoubleSide })) : null;
  st.scene.add(axis, yAxis, zAxis, plate, outer);
  if (inner) st.scene.add(inner);

  const sweep = (mesh, rad, phi) => {
    mesh.geometry.dispose();
    mesh.geometry = new THREE.SphereGeometry(rad, 36, 20, 0, phi, 0, Math.PI).rotateZ(Math.PI / 2);
  };
  st.setAngle = phi => {
    plate.rotation.x = phi;
    sweep(outer, R, phi);
    if (inner) sweep(inner, r, phi);
  };
  st.setAngle(0.01);

  st.onFrame = () => {
    if (!rv.rotating) return;
    if (rv.angle < Math.PI * 2) {
      rv.angle = Math.min(rv.angle + 0.035, Math.PI * 2);
      st.setAngle(rv.angle);
    }
    const statusEl = $(rv.statusId);
    if (rv.angle >= Math.PI * 2) {
      if (statusEl) statusEl.innerHTML = `Rotação Concluída (360&deg;): <strong class="c-green">${rv.doneMsg}</strong>`;
      rv.hold += 1;
      if (rv.hold >= 55) {
        rv.hold = 0;
        rv.angle = 0.01;
        st.setAngle(0.01);
      }
    } else if (statusEl) {
      statusEl.innerHTML = `Ângulo de Rotação: <strong class="c-cyan">${Math.round((rv.angle / (Math.PI * 2)) * 360)}&deg;</strong>`;
    }
  };
  return st;
}

/* ==========================================================================
   SLIDE 3 — SOMA DE RIEMANN 2D E FATIA CILÍNDRICA 3D
   ========================================================================== */

function drawRiemann2D(now = performance.now()) {
  const canvas = $('canvas-riemann');
  if (!canvas) return;

  const seq = [4, 8, 12, 18, 28, 42, 60, 60];
  const n = seq[Math.floor((now / 950) % seq.length)];

  const { ctx, width, height } = setupCanvas(canvas);
  const R = 5;
  const compact = width < 430;
  const s = Math.min((width - (compact ? 36 : 60)) / 10.8, (height - (compact ? 48 : 64)) / 5.4);
  const ox = width / 2;
  const oy = (height + 4.4 * s) / 2;
  const topY = Math.max(16, oy - 5.2 * s);

  ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)'; ctx.lineWidth = 1;
  for (let x = -5; x <= 5; x++) cLine(ctx, ox + x * s, topY, ox + x * s, oy + 10);
  for (let y = 0; y <= 5; y++) cLine(ctx, ox - 5.2 * s, oy - y * s, ox + 5.2 * s, oy - y * s);

  const dx = (2 * R) / n;
  const sampleIdx = Math.floor(n * 0.65);
  let sumVol = 0;

  for (let i = 0; i < n; i++) {
    const x0 = -R + i * dx;
    const xMid = x0 + dx / 2;
    const yMid = Math.sqrt(Math.max(0, R * R - xMid * xMid));
    sumVol += Math.PI * (R * R - xMid * xMid) * dx;

    const px = ox + x0 * s, pw = dx * s, ph = yMid * s;
    const isSample = i === sampleIdx;
    ctx.fillStyle = isSample ? 'rgba(255, 184, 0, 0.42)' : 'rgba(0, 240, 255, 0.22)';
    ctx.strokeStyle = isSample ? AMBER : 'rgba(0, 240, 255, 0.78)';
    ctx.lineWidth = isSample ? 1.8 : 0.9;
    ctx.fillRect(px, oy - ph, pw, ph);
    ctx.strokeRect(px, oy - ph, pw, ph);

    if (isSample) cDot(ctx, ox + xMid * s, oy - ph, 3.2, AMBER);
  }

  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.4;
  cLine(ctx, Math.max(14, ox - 5.4 * s), oy, Math.min(width - 14, ox + 5.4 * s), oy);
  cLine(ctx, ox, oy + 8, ox, topY);

  ctx.strokeStyle = CYAN; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(ox, oy, R * s, Math.PI, 0); ctx.stroke();

  ctx.font = compact ? 'bold 10.5px Inter, sans-serif' : 'bold 13px Inter, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('-R', ox - R * s - 6, oy + 14);
  ctx.fillText('0', ox - 3, oy + 14);
  ctx.fillText('R', ox + R * s - 4, oy + 14);

  cPillText(ctx, `n = ${n}   •   Δx = 2R/${n} = ${fmt(dx, 2)} → 0`, ox, Math.max(14, topY - 2), n >= 42 ? GREEN : CYAN, 'center', 'bold 10.5px Inter, sans-serif');

  const exact = (4 / 3) * Math.PI * Math.pow(R, 3);
  if ($('riemann-status')) {
    $('riemann-status').innerHTML =
      `n = <strong class="c-cyan">${n}</strong> | Δx = <strong class="c-amber">${fmt(dx, 2)}</strong> | Vₙ ≈ <strong class="c-amber">${fmt(sumVol, 1)}</strong> (Exato: <strong class="c-green">${fmt(exact, 1)}</strong>)`;
  }
}

function buildDisks(slide) {
  const st = createStage(slide, 'container-3d-s2-disks', { cam: [0, 3.2, 9.5], ambient: 0.65, clipping: true });
  st.state = { anim: true, cut: false, spin: true };
  const R = 2.6;
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);

  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 7, 16),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.65 }));
  axis.rotation.z = Math.PI / 2;

  const outer = ball(R, new THREE.MeshPhysicalMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.32, roughness: 0.12, transmission: 0.6, side: THREE.DoubleSide }));

  const slab = h => new THREE.CylinderGeometry(1, 1, h, 48).rotateZ(Math.PI / 2);
  const disk = new THREE.Mesh(slab(0.05), std({ color: 0xffb800, emissive: 0xcc7700, emissiveIntensity: 0.5, transparent: true, opacity: 0.9, roughness: 0.2 }));

  const circle = new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: 65 }, (_, k) => new THREE.Vector3(0, Math.cos(k * Math.PI / 32), Math.sin(k * Math.PI / 32))));
  const rimOuter = new THREE.Line(circle, new THREE.LineBasicMaterial({ color: 0x00ff9f }));

  st.scene.add(axis, outer, disk, rimOuter, new THREE.PointLight(0x00f0ff, 1.0, 6));

  st.apply = () => {
    const { cut } = st.state;
    Object.assign(outer.material, { opacity: cut ? 0.85 : 0.32, roughness: cut ? 0.25 : 0.12, clippingPlanes: cut ? [clip] : [] });
    outer.material.needsUpdate = true;
  };

  const posText = $('s2-disk-pos-text');
  const areaText = $('s2-disk-area-text');
  let t = 0;
  st.onFrame = () => {
    if (!st.state.anim) return;
    t += 0.022;
    const x = 2.45 * Math.sin(t);
    const ro = Math.sqrt(Math.max(0.01, R * R - x * x));

    [disk, rimOuter].forEach(m => { m.position.x = x; m.scale.set(1, ro, ro); });

    const X = (x / R) * 5;
    if (posText) posText.textContent = `x = ${fmt(X)}`;
    const areaExt = Math.PI * (25 - X * X);
    if (areaText) areaText.textContent = `π(R² − x²) ≈ ${fmt(areaExt)}`;
  };
  return st;
}

/* ==========================================================================
   SLIDE 6 — 2º PASSO: ESFERA INTERNA / MIOLO (RAIO r) — LOOP AUTOMÁTICO
   ========================================================================== */

function drawInnerCompare(now = performance.now()) {
  const canvas = $('canvas-inner-compare');
  if (!canvas) return;
  const { ctx, width, height } = setupCanvas(canvas);
  const compact = width < 430;

  ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)'; ctx.lineWidth = 1;
  for (let gx = 20; gx < width; gx += 36) cLine(ctx, gx, 14, gx, height - 14);
  for (let gy = 20; gy < height - 14; gy += 36) cLine(ctx, 14, gy, width - 14, gy);

  const cx = width * 0.5, cy = height * 0.46;
  const radR = Math.min(width * 0.34, height * 0.30);
  const radr = radR * 0.6;

  // Animação suave: exibe esfera externa R, cavidade interna r e fatia pulsante
  const phase = Math.sin(now * 0.0015);
  const sliceX = phase * (radR * 0.85);
  const hExt = Math.sqrt(Math.max(2, radR * radR - sliceX * sliceX));
  const insideCore = Math.abs(sliceX) < radr;
  const hInt = insideCore ? Math.sqrt(Math.max(2, radr * radr - sliceX * sliceX)) : 0;

  ctx.fillStyle = 'rgba(0, 240, 255, 0.14)';
  ctx.strokeStyle = CYAN; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, radR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.fillStyle = 'rgba(255, 42, 133, 0.24)';
  ctx.strokeStyle = MAGENTA; ctx.lineWidth = 2.2; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.arc(cx, cy, radr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.setLineDash([]);

  // Eixo x horizontal
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)'; ctx.lineWidth = 1.2;
  cLine(ctx, cx - radR - 18, cy, cx + radR + 18, cy);

  // Fatia transversal móvel
  ctx.fillStyle = 'rgba(255, 184, 0, 0.22)';
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(cx + sliceX, cy, 9, hExt, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (insideCore) {
    ctx.fillStyle = CYBER_BG;
    ctx.strokeStyle = MAGENTA; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(cx + sliceX, cy, 6, hInt, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  cDot(ctx, cx, cy, 3.6, '#ffffff');
  cPillText(ctx, 'R', cx + radR * 0.72, cy - radR * 0.72, CYAN, 'center');
  cPillText(ctx, 'r', cx - radr * 0.65, cy - radr * 0.65, '#ff70ae', 'center');
  cPillText(ctx, 'Externa V_R  vs  Miolo V_r', cx, Math.max(18, cy - radR - 18), GREEN, 'center', compact ? 'bold 10px Inter, sans-serif' : 'bold 11.5px Inter, sans-serif');
  cPillText(
    ctx,
    insideCore ? 'Em [-r, r]: existe miolo interno r' : 'Nas pontas [-R, -r] e [r, R]: apenas esfera R',
    cx,
    Math.min(height - 16, cy + radR + 22),
    insideCore ? '#ff70ae' : AMBER,
    'center',
    compact ? 'bold 10px Inter, sans-serif' : 'bold 11px Inter, sans-serif'
  );

  if ($('inner-compare-status')) {
    $('inner-compare-status').innerHTML = insideCore
      ? 'Miolo <strong class="c-magenta">[-r, r]</strong>: A(x) = &pi;(r&sup2;&minus;x&sup2;) &rarr; <strong class="c-magenta">V_r = (4/3)&pi;r&sup3;</strong>'
      : 'Pontas <strong class="c-cyan">[-R, -r] &cup; [r, R]</strong>: apenas disco externo (<strong class="c-cyan">R</strong>)';
  }
}

/* ==========================================================================
   SLIDE 6 — CASCA CONCÊNTRICA NO ℝ³
   ========================================================================== */

function drawShellR3() {
  const canvas = $('canvas-shell-r3');
  if (!canvas) return;
  const { ctx, width, height } = setupCanvas(canvas);

  if ($('shell-r3-status')) {
    const msgs = {
      sub: 'Com <strong class="c-cyan">R = 5</strong> e <strong class="c-magenta">r = 3</strong>: resta parede sólida de espessura <strong class="c-amber">e = 2</strong>',
      base: '<strong class="c-cyan">Do 2D para o 3D:</strong> no plano é x&sup2; + y&sup2;; em 3D vira <strong class="c-amber">dist&sup2; = x&sup2; + y&sup2; + z&sup2;</strong>',
      shell: '<strong class="c-green">Casca no &Ropf;&sup3;:</strong> a distância x&sup2; + y&sup2; + z&sup2; fica entre <strong class="c-magenta">r&sup2; = 9</strong> e <strong class="c-cyan">R&sup2; = 25</strong>'
    };
    $('shell-r3-status').innerHTML = msgs[shellR3Mode] || msgs.sub;
  }

  if (shellR3Mode === 'sub') {
    const cy = height * 0.48;
    const radExt = Math.min(width * 0.115, height * 0.32);
    const radInt = radExt * 0.6;
    const x1 = width * 0.17, x2 = width * 0.49, x3 = width * 0.82;

    ctx.fillStyle = 'rgba(0, 240, 255, 0.22)'; ctx.strokeStyle = CYAN; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x1, cy, radExt, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    cLine(ctx, x1, cy, x1 + radExt, cy); cDot(ctx, x1, cy, 4, '#ffffff');
    cPillText(ctx, '1. Esfera Cheia', x1, cy - radExt - 16, CYAN, 'center', 'bold 11px Inter, sans-serif');
    drawTextAt(ctx, x1 + radExt * 0.45, cy - 8, 'R', '#ffffff', 12);
    cPillText(ctx, 'Volume V_R', x1, cy + radExt + 22, '#cbd5e1', 'center', 'bold 11px Inter, sans-serif');

    drawTextAt(ctx, (x1 + x2) / 2, cy + 9, '−', MAGENTA, 26);

    ctx.fillStyle = 'rgba(255, 42, 133, 0.22)'; ctx.strokeStyle = MAGENTA; ctx.lineWidth = 2.4; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(x2, cy, radInt, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    cLine(ctx, x2, cy, x2 + radInt, cy); cDot(ctx, x2, cy, 3.8, MAGENTA);
    cPillText(ctx, '2. Miolo Retirado', x2, cy - radExt - 16, '#ff70ae', 'center', 'bold 11px Inter, sans-serif');
    drawTextAt(ctx, x2 + radInt * 0.45, cy - 8, 'r', '#ff70ae', 12);
    cPillText(ctx, 'Volume V_r', x2, cy + radExt + 22, '#ff70ae', 'center', 'bold 11px Inter, sans-serif');

    drawTextAt(ctx, (x2 + x3) / 2, cy + 9, '=', GREEN, 26);

    ctx.fillStyle = 'rgba(0, 240, 255, 0.3)'; ctx.strokeStyle = CYAN; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x3, cy, radExt, 0, Math.PI * 2, false); ctx.arc(x3, cy, radInt, 0, Math.PI * 2, true); ctx.fill('evenodd');
    ctx.beginPath(); ctx.arc(x3, cy, radExt, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = CYBER_BG; ctx.strokeStyle = MAGENTA; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(x3, cy, radInt, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = AMBER; ctx.lineWidth = 3.2; cLine(ctx, x3 + radInt, cy, x3 + radExt, cy);
    cDot(ctx, x3, cy, 3.8, '#ffffff');
    cPillText(ctx, '3. Casca Esférica', x3, cy - radExt - 16, GREEN, 'center', 'bold 11px Inter, sans-serif');
    drawTextAt(ctx, x3 + (radInt + radExt) / 2, cy - 9, 'e', AMBER, 12);
    cPillText(ctx, 'V = V_R − V_r', x3, cy + radExt + 22, GREEN, 'center', 'bold 11px Inter, sans-serif');
    return;
  }

  const cx = width * 0.48, cy = height * 0.46;
  const rad = Math.min(width * 0.36, height * 0.34);
  const R = 5, r = 3, rPx = rad * (r / R);
  const showShell = shellR3Mode === 'shell';

  ctx.fillStyle = showShell ? 'rgba(0, 240, 255, 0.12)' : 'rgba(0, 240, 255, 0.04)';
  ctx.strokeStyle = showShell ? CYAN : 'rgba(0, 240, 255, 0.35)';
  ctx.lineWidth = showShell ? 2.4 : 1.4;
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.fillStyle = CYBER_BG;
  ctx.strokeStyle = showShell ? MAGENTA : 'rgba(255, 42, 133, 0.4)';
  ctx.lineWidth = showShell ? 2.2 : 1.3; ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.arc(cx, cy, rPx, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.setLineDash([]);

  const proj = (x, y, z) => [cx + (y - x * 0.52) * (rad / R), cy + (x * 0.34 - z) * (rad / R)];
  const [xEndX, xEndY] = proj(5.6, 0, 0), [yEndX, yEndY] = proj(0, 5.8, 0), [zEndX, zEndY] = proj(0, 0, 5.5);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)'; ctx.lineWidth = 1.3;
  cLine(ctx, cx, cy, xEndX, xEndY); cLine(ctx, cx, cy, yEndX, yEndY); cLine(ctx, cx, cy, zEndX, zEndY);
  ctx.font = 'bold 12px Inter, sans-serif'; ctx.fillStyle = '#94a3b8';
  ctx.fillText('x', xEndX - 10, xEndY + 12); ctx.fillText('y', yEndX + 6, yEndY + 4); ctx.fillText('z', zEndX - 4, zEndY - 8);

  const [ax, ay] = proj(2.4, 0, 0), [bx, by] = proj(2.4, 2.2, 0), [px2d, py2d] = proj(2.4, 2.2, 2.35);
  ctx.globalAlpha = showShell ? 0.35 : 1;
  ctx.strokeStyle = CYAN; ctx.lineWidth = 2.4; cLine(ctx, cx, cy, ax, ay);
  ctx.strokeStyle = GREEN; ctx.lineWidth = 2.4; cLine(ctx, ax, ay, bx, by);
  ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.1; cLine(ctx, cx, cy, bx, by, [4, 3]);
  ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2.5; cLine(ctx, bx, by, px2d, py2d);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = AMBER; ctx.lineWidth = 3.2; cLine(ctx, cx, cy, px2d, py2d);
  cPillText(ctx, 'dist² = x² + y² + z²', (cx + px2d) / 2 - 8, (cy + py2d) / 2 - 12, AMBER, 'right');
  cDot(ctx, cx, cy, 4, '#ffffff'); cDot(ctx, px2d, py2d, 5, AMBER);
  ctx.fillStyle = '#ffffff'; ctx.fillText('P(x, y, z)', px2d + 8, py2d - 4);

  const barW = Math.min(width - 60, 420), bx0 = (width - barW) / 2, barY = height - 26;
  const rStop = bx0 + barW * (r / R), dStop = bx0 + barW * (4 / R);
  ctx.strokeStyle = 'rgba(255, 42, 133, 0.55)'; ctx.lineWidth = 4; cLine(ctx, bx0, barY, rStop, barY);
  ctx.strokeStyle = CYAN; ctx.lineWidth = 6; cLine(ctx, rStop, barY, bx0 + barW, barY);
  cDot(ctx, bx0, barY, 3.5, '#94a3b8'); cDot(ctx, rStop, barY, 4.5, MAGENTA);
  cDot(ctx, dStop, barY, 5, AMBER); cDot(ctx, bx0 + barW, barY, 4.5, CYAN);
  drawTextAt(ctx, bx0, barY + 15, '0', '#94a3b8', 11);
  drawTextAt(ctx, rStop, barY + 15, 'r² = 9', '#ff70ae', 11);
  drawTextAt(ctx, dStop, barY - 10, 'x²+y²+z² (casca)', AMBER, 11);
  drawTextAt(ctx, bx0 + barW, barY + 15, 'R² = 25', CYAN, 11);
}

/* ==========================================================================
   MODELOS 3D COM CORTE (Slides 9, 10, 11, 12, 15)
   ========================================================================== */

function buildCutaway(slide, containerId, cfg) {
  const st = createStage(slide, containerId, { cam: cfg.cam, ambient: 0.6, light: 1.25, clipping: true });
  st.state = { cut: true, xray: false, explode: false, spin: true };

  const planes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)];
  const group = new THREE.Group();
  st.scene.add(group);

  const layers = cfg.layers.map(({ r, mat, back = false, xray = 0.35, explode = 0 }) => {
    const mesh = ball(r, std({ ...mat, clipIntersection: true, side: back ? THREE.BackSide : THREE.DoubleSide }), 64);
    group.add(mesh);
    return { mesh, xray, explode, base: { transparent: !!mat.transparent, opacity: mat.opacity ?? 1 } };
  });

  const [rIn, rOut] = cfg.ring;
  const rings = [[new THREE.Vector3(1, 0, 0), 0], [new THREE.Vector3(0, 0, 1), Math.PI / 2]].map(([normal, rotY]) => {
    const face = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 64).rotateY(rotY), std({
      color: 0xffb800, emissive: 0xb45309, emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.28,
      side: THREE.DoubleSide, clippingPlanes: [new THREE.Plane(normal, 0)]
    }));
    group.add(face);
    return face;
  });

  group.add(new THREE.PointLight(...cfg.glow));
  cfg.extras?.(st.scene, group);

  st.apply = () => {
    const { cut, xray } = st.state;
    const clip = cut && !xray;
    layers.forEach(({ mesh, xray: opacity, base }) => {
      Object.assign(mesh.material, xray ? { transparent: true, opacity } : base, { clippingPlanes: clip ? planes : [] });
      mesh.material.needsUpdate = true;
    });
    rings.forEach(face => { face.visible = clip; });
    if (cfg.status) $(cfg.status.id).innerHTML = cfg.status[xray ? 'xray' : cut ? 'cut' : 'closed'];
  };

  let k = 0;
  st.onFrame = () => {
    k += ((st.state.explode ? 1 : 0) - k) * 0.08;
    layers.forEach(L => L.mesh.scale.setScalar(1 + L.explode * k));
    rings.forEach(face => face.scale.setScalar(1 + layers[0].explode * k));
    cfg.onFrame?.(group);
  };

  st.apply();
  return st;
}

function buildShellCut(slide) {
  return buildCutaway(slide, 'container-3d-s2-final', {
    cam: [0, 3.2, 9.2],
    layers: [
      { r: 2.8, mat: { color: 0x00f0ff, metalness: 0.2, roughness: 0.25, transparent: true, opacity: 0.85 } },
      { r: 1.68, back: true, xray: 1, mat: { color: 0x26081a, roughness: 0.45 } }
    ],
    ring: [1.68, 2.8],
    glow: [0x00f0ff, 1.0, 5]
  });
}

function buildFloat(slide) {
  let t = 0;
  return buildCutaway(slide, 'container-3d-s3-intro', {
    cam: [0, 2.8, 8.5],
    layers: [
      { r: 2.5, explode: 0.25, mat: { color: 0x6d3b20, roughness: 0.42, metalness: 0.08 } },
      { r: 2.25, back: true, xray: 1, mat: { color: 0x1c0f08, roughness: 0.55 } }
    ],
    ring: [2.25, 2.5],
    glow: [0xffb800, 1.3, 5],
    onFrame: group => { t += 0.02; group.position.y = Math.sin(t * 1.8) * 0.08; },
    status: {
      id: 's3-intro-status',
      cut: 'Estado: <strong class="c-amber">Corte 90° Ativo &bull; Casca de 1 cm</strong>',
      xray: 'Estado: <strong class="c-cyan">Modo Raio-X &bull; Interior Oco (r = 9 cm)</strong>',
      closed: 'Estado: <strong class="c-white">Bola de Chocolate Fechada (R = 10 cm)</strong>'
    }
  });
}

function buildTank(slide) {
  return buildCutaway(slide, 'container-3d-s4-intro', {
    cam: [0, 3.2, 9.8],
    layers: [
      { r: 2.55, explode: 0.25, mat: { color: 0x94a3b8, roughness: 0.85, metalness: 0.1 } },
      { r: 2.04, xray: 0.85, mat: { color: 0x00f0ff, emissive: 0x006688, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.2 } }
    ],
    ring: [2.04, 2.55],
    glow: [0x00f0ff, 1.8, 6],
    extras: (scene, group) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 0.6, 32), std({ color: 0x1e293b, roughness: 0.85 }));
      base.position.y = -2.75;
      scene.add(base);
      const pipe = std({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.2, 16), pipe);
      top.position.set(0, 2.45, 0);
      const side = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 16), pipe);
      side.position.set(1.6, 1.4, 0);
      side.rotation.z = Math.PI / 3;
      group.add(top, side);
    },
    status: {
      id: 's4-intro-status',
      cut: 'Visualização: <strong class="c-amber">Corte Técnico 90° &bull; Parede e Núcleo de Água</strong>',
      xray: 'Visualização: <strong class="c-cyan">Raio-X &bull; Câmara de Água (r = 2,0 m)</strong>',
      closed: 'Visualização: <strong class="c-white">Reservatório Fechado (R = 2,5 m)</strong>'
    }
  });
}

let floatSlicePlane = null;
const sliceZ = percent => 2.8 - (percent / 100) * 5.6;

function buildFloatSlider(slide) {
  const st = createStage(slide, 'container-3d-s3-interactive', { cam: [4.2, 2.8, 9.2], ambient: 0.65, light: 1.25, clipping: true });
  floatSlicePlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), sliceZ(+$('slider-s3-cut').value));
  const clip = [floatSlicePlane];
  st.scene.add(
    ball(2.7, std({ color: 0x6d3b20, roughness: 0.42, metalness: 0.08, side: THREE.DoubleSide, clippingPlanes: clip })),
    ball(2.43, std({ color: 0x1c0f08, side: THREE.BackSide, clippingPlanes: clip }), 36)
  );
  return st;
}

const TANK_MODES = {
  outer: { opacity: 1, show: [], text: '1. Concreto Externo Totalmente Opaco' },
  perlite: { opacity: 0.25, show: ['perlite', 'inner'], text: '2. Parede e Câmara de Água (Concreto = 31,94 m³)' },
  limits: { opacity: 0.2, show: ['perlite', 'inner', 'pipes'], text: '3. Limitações: Canos e tampa perfurando a casca' }
};
let tankMode = 'outer';

function setTankLayer(btn) {
  tankMode = btn.dataset.layer;
  document.querySelectorAll('[data-layer]').forEach(b => b.classList.toggle('active', b === btn));
  $('s4-state-text').textContent = TANK_MODES[tankMode].text;
  $('s4-pipe-legend').hidden = tankMode !== 'limits';
  stages[15]?.applyLayer();
}

function buildTankLayers(slide) {
  const st = createStage(slide, 'container-3d-s4-interactive', { cam: [0, 4, 11], ambient: 0.55, light: 0.95 });
  const R = 3.1, r = 2.48;
  const outer = ball(R, std({ color: 0x94a3b8, metalness: 0.1, roughness: 0.85, side: THREE.DoubleSide }));
  const parts = {
    perlite: ball((R + r) / 2, std({ color: 0xfde047, transparent: true, opacity: 0.55, roughness: 0.75, side: THREE.DoubleSide }), 40),
    inner: ball(r, new THREE.MeshPhysicalMaterial({ color: 0x00f0ff, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide }), 36),
    pipes: new THREE.Group()
  };
  const pipeMat = std({ color: 0xff2a85, metalness: 0.7 });
  [[0.22, 4.0, [0, 2.5, 0], 0], [0.12, 3.5, [2.4, 0, 0], Math.PI / 2], [0.14, 3.6, [0, -2.4, 0], 0]]
    .forEach(([rad, len, pos, rotZ]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 16), pipeMat);
      p.position.set(...pos);
      p.rotation.z = rotZ;
      parts.pipes.add(p);
    });
  st.scene.add(outer, ...Object.values(parts));

  st.applyLayer = () => {
    const mode = TANK_MODES[tankMode];
    Object.assign(outer.material, { transparent: mode.opacity < 1, opacity: mode.opacity });
    outer.material.needsUpdate = true;
    Object.entries(parts).forEach(([name, obj]) => { obj.visible = mode.show.includes(name); });
  };
  st.applyLayer();
  return st;
}

/* ==========================================================================
   INICIALIZAÇÃO
   ========================================================================== */

function renderMath(attempt = 1) {
  if (typeof renderMathInElement !== 'function') {
    if (attempt < 15) setTimeout(() => renderMath(attempt + 1), 200);
    return;
  }
  renderMathInElement(document.body, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '$', right: '$', display: false }
    ],
    ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option', 'svg'],
    throwOnError: false
  });
}

function tick2DLoop(now) {
  requestAnimationFrame(tick2DLoop);
  if (current === 1) drawWhyIsolateY(now);
  else if (current === 2) drawRegion2D('canvas-2d-sphere-rev', false, now);
  else if (current === 4) drawRiemann2D(now);
  else if (current === 6) drawInnerCompare(now);
  else if (current === 8) drawRegion2D('canvas-2d-s1', true, now);
}

document.addEventListener('DOMContentLoaded', () => {
  $('btn-prev').addEventListener('click', () => goToSlide(current - 1));
  $('btn-next').addEventListener('click', () => goToSlide(current + 1));

  $('slider-s3-cut')?.addEventListener('input', e => {
    $('slider-s3-val').textContent = `${e.target.value}%`;
    if (floatSlicePlane) floatSlicePlane.constant = sliceZ(+e.target.value);
  });

  window.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea') || !KEYS[e.key]) return;
    e.preventDefault();
    KEYS[e.key]();
  });

  window.addEventListener('resize', () => {
    const now = performance.now();
    if (current === 1) drawWhyIsolateY(now);
    if (current === 2) drawRegion2D('canvas-2d-sphere-rev', false, now);
    if (current === 4) drawRiemann2D(now);
    if (current === 6) drawInnerCompare(now);
    if (current === 8) drawRegion2D('canvas-2d-s1', true, now);
    resizeStage(stages[current]);
  });

  renderMath();
  goToSlide(0);
  requestAnimationFrame(tick2DLoop);
});
