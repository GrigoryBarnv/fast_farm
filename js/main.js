(function () {
  'use strict';

  const CELL = FF.CELL;
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 400);
  const world = FF.createWorld(scene);
  const game = new FF.Game(scene);
  FF.game = game;
  FF.camera = camera;

  const cam = { x: 0, z: 3, dist: 27, want: 27 };
  const camTmp = new THREE.Vector3();
  let savedTimer = 0;

  function applyCamera() {
    cam.dist += (cam.want - cam.dist) * 0.12;
    cam.x = Math.max(-30, Math.min(30, cam.x));
    cam.z = Math.max(-30, Math.min(30, cam.z));
    camera.position.set(cam.x, cam.dist * 0.94, cam.z + cam.dist * 0.62);
    camera.lookAt(cam.x, 0, cam.z);
  }

  function project(x, y, z) {
    camTmp.set(x, y, z).project(camera);
    return { x: (camTmp.x * 0.5 + 0.5) * window.innerWidth, y: (-camTmp.y * 0.5 + 0.5) * window.innerHeight };
  }

  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  const ndc = new THREE.Vector2();

  function pickCell(e) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    if (!raycaster.ray.intersectPlane(groundPlane, hit)) return null;
    return FF.worldToCell(hit.x, hit.z);
  }

  const hover = new THREE.Mesh(
    new THREE.BoxGeometry(CELL - 0.1, 0.06, CELL - 0.1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false })
  );
  hover.visible = false;
  scene.add(hover);
  let ghost = null;

  function clearGhost() {
    if (ghost) {
      scene.remove(ghost);
      ghost.geometry.dispose();
      ghost.material.dispose();
      ghost = null;
    }
  }

  let placing = null;
  function startPlacing(type) {
    placing = type;
    clearGhost();
  }
  function cancelPlacing() {
    placing = null;
    clearGhost();
    hover.visible = false;
  }

  function placingOrigin(cell) {
    const def = FF.BUILDINGS[placing];
    return { c: cell.c - Math.floor((def.w - 1) / 2), r: cell.r - Math.floor((def.h - 1) / 2) };
  }

  function updateHover(e) {
    const cell = pickCell(e);
    if (placing) {
      hover.visible = false;
      clearGhost();
      if (!cell) return;
      const o = placingOrigin(cell);
      const def = FF.BUILDINGS[placing];
      const ok = !game.canPlace(placing, o.c, o.r);
      ghost = new THREE.Mesh(
        new THREE.BoxGeometry(def.w * CELL - 0.15, 0.3, def.h * CELL - 0.15),
        new THREE.MeshBasicMaterial({ color: ok ? 0x6fe36f : 0xe74c3c, transparent: true, opacity: 0.45, depthWrite: false })
      );
      ghost.position.set((o.c - FF.GRID / 2 + def.w / 2) * CELL, 0.25, (o.r - FF.GRID / 2 + def.h / 2) * CELL);
      scene.add(ghost);
      return;
    }
    const show = cell && FF.inGrid(cell.c, cell.r) && game.isUnlocked(cell.c, cell.r);
    hover.visible = !!show;
    if (show) hover.position.set(FF.cellX(cell.c), 0.14, FF.cellZ(cell.r));
  }

  const ui = new FF.UI(game, {
    project,
    startPlacing,
    cancelPlacing,
    placing: () => placing,
    newGame: () => {
      game.reset();
      try {
        localStorage.removeItem(FF.SAVE_KEY);
      } catch (e) {
        /* storage unavailable */
      }
    }
  });

  function save() {
    try {
      localStorage.setItem(FF.SAVE_KEY, JSON.stringify(game.serialize()));
    } catch (e) {
      /* storage unavailable */
    }
  }

  game.on((type) => {
    if (type === 'change') savedTimer = 0.6;
  });

  let dragging = false;
  let dragMoved = 0;
  let last = null;

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 0) {
      const cell = pickCell(e);
      if (placing) {
        if (cell) {
          const o = placingOrigin(cell);
          if (game.place(placing, o.c, o.r)) cancelPlacing();
        } else {
          cancelPlacing();
          ui.renderPanel();
        }
      } else if (cell) {
        game.clickCell(cell.c, cell.r);
      }
    } else if (e.button === 2 || e.button === 1) {
      dragging = true;
      dragMoved = 0;
      last = { x: e.clientX, y: e.clientY };
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging && last) {
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      dragMoved += Math.abs(dx) + Math.abs(dy);
      const k = (0.77 * cam.dist) / window.innerHeight;
      cam.x -= dx * k;
      cam.z -= dy * k * 1.2;
      last = { x: e.clientX, y: e.clientY };
    }
    updateHover(e);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.button === 2 || e.button === 1) {
      dragging = false;
      if (dragMoved < 6) {
        if (placing) cancelPlacing();
        else ui.closeAll();
      }
    }
  });
  canvas.addEventListener('pointerleave', () => {
    hover.visible = false;
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const step = Math.max(-0.5, Math.min(0.5, e.deltaY * 0.0012));
      cam.want = Math.max(15, Math.min(50, cam.want * (1 + step)));
    },
    { passive: false }
  );

  const keys = Object.create(null);
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Escape') {
      if (placing) cancelPlacing();
      else ui.closeAll();
    } else if (e.code === 'KeyB') ui.open('shop');
    else if (e.code === 'KeyM') ui.openMarket();
    else if (e.code === 'KeyH') ui.showModal(FF.HELP_TEXT, 'Back to the farm');
    else if (/^Digit[1-5]$/.test(e.code)) ui.selectCrop(FF.CROP_ORDER[Number(e.code.slice(5)) - 1]);
    if (e.code.startsWith('Arrow')) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });
  window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
  });

  function panKeys(dt) {
    const s = cam.dist * 0.8 * dt;
    if (keys.KeyA || keys.ArrowLeft) cam.x -= s;
    if (keys.KeyD || keys.ArrowRight) cam.x += s;
    if (keys.KeyW || keys.ArrowUp) cam.z -= s;
    if (keys.KeyS || keys.ArrowDown) cam.z += s;
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  let loaded = false;
  try {
    const raw = localStorage.getItem(FF.SAVE_KEY);
    if (raw) loaded = game.restore(JSON.parse(raw));
  } catch (e) {
    loaded = false;
  }
  if (!loaded) ui.showModal(FF.HELP_TEXT, 'Start farming');

  let lastTime = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    game.update(dt);
    world.update(dt);
    panKeys(dt);
    applyCamera();
    ui.tick(dt);
    if (savedTimer > 0) {
      savedTimer -= dt;
      if (savedTimer <= 0) save();
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
})();
