window.FF = window.FF || {};
(function (FF) {
  'use strict';

  const G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    dress: new THREE.CylinderGeometry(0.25, 0.5, 1, 12),
    cone: new THREE.ConeGeometry(0.5, 1, 10),
    pyr: new THREE.ConeGeometry(0.5, 1, 4),
    sphere: new THREE.SphereGeometry(0.5, 12, 8),
    ico: new THREE.IcosahedronGeometry(0.5, 0),
    octa: new THREE.OctahedronGeometry(0.5, 0)
  };
  G.pyr.rotateY(Math.PI / 4);

  const mats = new Map();
  function mat(color) {
    if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color }));
    return mats.get(color);
  }

  function part(parent, geo, material, x, y, z, sx, sy, sz) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  function add(parent, geo, color, x, y, z, sx, sy, sz) {
    return part(parent, geo, mat(color), x, y, z, sx, sy, sz);
  }
  function flat(parent, color, x, y, z, sx, sy, sz) {
    const m = add(parent, G.box, color, x, y, z, sx, sy, sz);
    m.castShadow = false;
    m.receiveShadow = true;
    return m;
  }

  function fenceSide(g, x0, z0, x1, z1) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 0.8));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      add(g, G.box, 0xd9b37a, x0 + (x1 - x0) * t, 0.3, z0 + (z1 - z0) * t, 0.1, 0.6, 0.1);
    }
    for (const y of [0.24, 0.46]) {
      const rail = add(g, G.box, 0xc79a62, (x0 + x1) / 2, y, (z0 + z1) / 2, len, 0.06, 0.06);
      rail.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    }
  }
  function fenceRect(g, hw, hd) {
    fenceSide(g, -hw, -hd, hw, -hd);
    fenceSide(g, -hw, hd, hw, hd);
    fenceSide(g, -hw, -hd, -hw, hd);
    fenceSide(g, hw, -hd, hw, hd);
  }

  const Models = {};

  Models.plot = function () {
    const g = new THREE.Group();
    flat(g, 0x5e3d22, 0, 0.05, 0, 1.9, 0.1, 1.9);
    flat(g, 0x7a5230, 0, 0.15, 0, 1.7, 0.2, 1.7);
    return g;
  };

  Models.crop = function (id) {
    const g = new THREE.Group();
    const leaf = new THREE.MeshLambertMaterial({ color: 0x7fb84a });
    const put = (geo, material, x, y, z, sx, sy, sz) => {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      g.add(m);
      return m;
    };
    const ripe = [];
    if (id === 'wheat') {
      g.userData = { mat: leaf, from: new THREE.Color(0x7fb84a), to: new THREE.Color(0xe8c84a), ripe };
      for (let i = 0; i < 6; i++) {
        const x = ((i % 3) - 1) * 0.5;
        const z = (Math.floor(i / 3) - 0.5) * 0.6;
        put(G.box, leaf, x, 0.4, z, 0.07, 0.8, 0.07);
        put(G.box, leaf, x, 0.88, z, 0.17, 0.26, 0.17);
      }
    } else if (id === 'carrot') {
      g.userData = { mat: leaf, from: new THREE.Color(0x9fd05a), to: new THREE.Color(0x4f9a3a), ripe };
      for (let i = 0; i < 4; i++) {
        const x = ((i % 2) - 0.5) * 0.7;
        const z = (Math.floor(i / 2) - 0.5) * 0.7;
        put(G.cone, leaf, x, 0.3, z, 0.34, 0.6, 0.34);
        ripe.push(put(G.cyl, mat(0xf08a24), x, 0.06, z, 0.2, 0.12, 0.2));
      }
    } else if (id === 'corn') {
      g.userData = { mat: leaf, from: new THREE.Color(0xa8d85e), to: new THREE.Color(0x5fa845), ripe };
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.55;
        put(G.cyl, leaf, x, 0.8, 0.1, 0.1, 1.6, 0.1);
        put(G.box, leaf, x + 0.2, 0.95, 0.1, 0.42, 0.06, 0.14).rotation.z = -0.5;
        put(G.box, leaf, x - 0.2, 0.7, 0.1, 0.42, 0.06, 0.14).rotation.z = 0.5;
        ripe.push(put(G.sphere, mat(0xf2d23d), x - 0.02, 0.8, 0.13, 0.2, 0.36, 0.2));
      }
    } else if (id === 'potato') {
      g.userData = { mat: leaf, from: new THREE.Color(0x9fd05a), to: new THREE.Color(0x4f8a3a), ripe };
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.5;
        put(G.sphere, leaf, x, 0.26, i % 2 ? 0.2 : -0.2, 0.62, 0.5, 0.62);
        ripe.push(put(G.sphere, mat(0xb98a55), x + 0.2, 0.07, 0.45, 0.2, 0.14, 0.16));
      }
    } else {
      g.userData = { mat: leaf, from: new THREE.Color(0x7fb84a), to: new THREE.Color(0x4f9a3a), ripe };
      put(G.box, leaf, 0, 0.05, 0, 1.5, 0.08, 1.5).castShadow = false;
      put(G.sphere, leaf, -0.5, 0.14, 0.3, 0.4, 0.2, 0.4);
      put(G.sphere, leaf, 0.5, 0.14, -0.4, 0.4, 0.2, 0.4);
      ripe.push(put(G.sphere, mat(0xf2762a), 0.1, 0.36, 0.05, 0.78, 0.66, 0.78));
      ripe.push(put(G.cyl, mat(0x5f7a2a), 0.1, 0.72, 0.05, 0.08, 0.14, 0.08));
    }
    for (const m of ripe) m.visible = false;
    return g;
  };

  Models.site = function (w, d) {
    const g = new THREE.Group();
    flat(g, 0xa8875a, 0, 0.04, 0, w - 0.2, 0.08, d - 0.2);
    const hw = w / 2 - 0.25;
    const hd = d / 2 - 0.25;
    for (const s of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, G.box, 0xd9b37a, s[0] * hw, 0.7, s[1] * hd, 0.14, 1.4, 0.14);
    add(g, G.box, 0xd9b37a, 0, 1.3, -hd, w - 0.5, 0.1, 0.1);
    add(g, G.box, 0xd9b37a, -hw, 0.8, 0, 0.1, 0.1, d - 0.5);
    add(g, G.box, 0xc0392b, hw * 0.5, 0.26, hd * 0.4, 0.5, 0.36, 0.32);
    add(g, G.box, 0x8a6a3a, -hw * 0.4, 0.3, hd * 0.5, 0.9, 0.12, 0.3, 0.4).rotation.y = 0.4;
    return g;
  };

  Models.house = function () {
    const g = new THREE.Group();
    add(g, G.box, 0xf3e6c8, 0, 1.1, 0, 3.4, 2.2, 3.0);
    add(g, G.pyr, 0xc94b3c, 0, 2.95, 0, 4.0, 1.5, 3.6);
    add(g, G.box, 0x7a4a2a, 0, 0.75, 1.52, 0.7, 1.5, 0.1);
    add(g, G.box, 0x9ad7f0, -1.1, 1.35, 1.52, 0.7, 0.6, 0.08);
    add(g, G.box, 0x9ad7f0, 1.1, 1.35, 1.52, 0.7, 0.6, 0.08);
    add(g, G.box, 0xb0633a, 1.15, 3.5, -0.5, 0.5, 1.4, 0.5);
    return g;
  };

  Models.market = function () {
    const g = new THREE.Group();
    add(g, G.box, 0x9c6b3c, 0, 0.45, 0.3, 3.0, 0.9, 1.1);
    for (const s of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, G.box, 0x7a4f2a, s[0] * 1.4, 1.1, s[1] * 0.9, 0.14, 2.2, 0.14);
    for (let i = 0; i < 5; i++) add(g, G.box, i % 2 ? 0xffffff : 0xe74c3c, (i - 2) * 0.62, 2.25, 0, 0.62, 0.1, 2.2);
    const crate = (x, color) => {
      add(g, G.box, 0xb98a55, x, 0.22, 1.35, 0.6, 0.44, 0.5);
      add(g, G.box, color, x, 0.46, 1.35, 0.46, 0.06, 0.36);
    };
    crate(-0.9, 0xe8c84a);
    crate(0, 0xf08a24);
    crate(0.9, 0xf2762a);
    return g;
  };

  Models.silo = function () {
    const g = new THREE.Group();
    add(g, G.box, 0xb9bec6, 0, 0.2, 0, 2.6, 0.4, 2.6);
    add(g, G.cyl, 0xd9dde3, 0, 1.5, 0, 2.0, 3.0, 2.0);
    add(g, G.cone, 0xc94b3c, 0, 3.45, 0, 2.3, 0.9, 2.3);
    add(g, G.box, 0x7a4a2a, 0, 0.75, 1.02, 0.6, 1.1, 0.08);
    return g;
  };

  Models.coop = function () {
    const g = new THREE.Group();
    add(g, G.box, 0xa5672f, 0, 0.7, -1.1, 2.6, 1.4, 1.4);
    add(g, G.pyr, 0xd14b3a, 0, 1.85, -1.1, 3.0, 0.9, 1.8);
    add(g, G.box, 0x3d2814, 0, 0.5, -0.39, 0.6, 1.0, 0.08);
    add(g, G.box, 0xc9955a, 0, 0.22, 0.05, 0.7, 0.06, 0.9).rotation.x = 0.35;
    add(g, G.box, 0xd9b35a, 1.2, 0.14, 1.3, 0.6, 0.2, 0.5);
    fenceSide(g, -1.8, 1.75, 1.8, 1.75);
    fenceSide(g, -1.8, 0.1, -1.8, 1.75);
    fenceSide(g, 1.8, 0.1, 1.8, 1.75);
    g.userData.yard = { x0: -1.5, x1: 0.8, z0: 0.25, z1: 1.5 };
    return g;
  };

  Models.barn = function () {
    const g = new THREE.Group();
    add(g, G.box, 0xf4f1ea, 0, 0.95, -1.0, 3.2, 1.9, 1.6);
    add(g, G.pyr, 0xc93b2e, 0, 2.5, -1.0, 3.6, 1.2, 2.0);
    add(g, G.box, 0x8e2f24, 0, 0.8, -0.19, 1.2, 1.6, 0.08);
    add(g, G.box, 0xd9b35a, 0, 0.16, 1.4, 2.0, 0.24, 0.55);
    fenceSide(g, -1.8, 1.8, 1.8, 1.8);
    fenceSide(g, -1.8, 0.0, -1.8, 1.8);
    fenceSide(g, 1.8, 0.0, 1.8, 1.8);
    g.userData.yard = { x0: -1.3, x1: 1.3, z0: 0.1, z1: 0.9 };
    return g;
  };

  Models.sheepPen = function () {
    const g = new THREE.Group();
    add(g, G.box, 0x9c6b3c, -1.1, 0.5, -1.2, 1.3, 1.0, 1.1);
    add(g, G.pyr, 0x6e4a2a, -1.1, 1.3, -1.2, 1.6, 0.6, 1.4);
    add(g, G.box, 0xe2c25a, 0.9, 0.2, -1.3, 0.9, 0.4, 0.7);
    fenceRect(g, 1.8, 1.8);
    g.userData.yard = { x0: 0.1, x1: 1.4, z0: -0.6, z1: 1.5 };
    return g;
  };

  Models.pigsty = function () {
    const g = new THREE.Group();
    add(g, G.box, 0xc98f8a, 0, 0.7, -1.1, 2.6, 1.4, 1.4);
    add(g, G.pyr, 0x8a5a4a, 0, 1.85, -1.1, 3.0, 0.9, 1.8);
    add(g, G.box, 0x3d2814, 0, 0.5, -0.39, 0.6, 1.0, 0.08);
    add(g, G.cyl, 0x6e5238, 0.6, 0.08, 1.0, 2.0, 0.16, 2.0);
    fenceSide(g, -1.8, 1.75, 1.8, 1.75);
    fenceSide(g, -1.8, 0.1, -1.8, 1.75);
    fenceSide(g, 1.8, 0.1, 1.8, 1.75);
    g.userData.yard = { x0: -1.5, x1: 1.5, z0: 0.2, z1: 1.5 };
    return g;
  };

  Models.goatPen = function () {
    const g = new THREE.Group();
    add(g, G.box, 0xe8dcc0, -1.1, 0.5, -1.2, 1.3, 1.0, 1.1);
    add(g, G.pyr, 0x7d8a5a, -1.1, 1.3, -1.2, 1.6, 0.6, 1.4);
    add(g, G.box, 0xe2c25a, 0.9, 0.2, -1.3, 0.9, 0.4, 0.7);
    fenceRect(g, 1.8, 1.8);
    g.userData.yard = { x0: 0.1, x1: 1.4, z0: -0.6, z1: 1.5 };
    return g;
  };

  function factory(body, roof, opts) {
    const g = new THREE.Group();
    add(g, G.box, body, 0, 0.9, -0.3, 3.0, 1.8, 2.4);
    add(g, G.pyr, roof, 0, 2.35, -0.3, 3.4, 1.1, 2.8);
    add(g, G.box, 0x3d2814, 0, 0.7, 0.91, 0.8, 1.4, 0.08);
    if (opts.chimney) add(g, G.cyl, opts.chimney, 1.1, 2.6, -0.9, 0.5, 1.6, 0.5);
    if (opts.silo) {
      add(g, G.cyl, opts.silo, 1.35, 1.2, -1.0, 0.9, 2.4, 0.9);
      add(g, G.cone, roof, 1.35, 2.65, -1.0, 1.1, 0.6, 1.1);
    }
    if (opts.prop) opts.prop(g);
    return g;
  }

  Models.bakery = () => factory(0xf6e2b8, 0xa9683a, {
    chimney: 0xa8553a,
    prop: (g) => add(g, G.box, 0xc98a4b, -1.0, 0.32, 1.2, 0.8, 0.4, 0.55)
  });
  Models.popcorn = () => factory(0xd8342a, 0xf4f4f4, {
    prop: (g) => {
      for (let i = 0; i < 3; i++) add(g, G.box, 0xffffff, (i - 1) * 1.0, 0.9, 0.92, 0.3, 1.8, 0.04);
      add(g, G.box, 0xffffff, -1.0, 1.1, 1.2, 0.5, 0.8, 0.5);
      add(g, G.box, 0xd8342a, -1.0, 1.1, 1.2, 0.54, 0.2, 0.54);
      add(g, G.box, 0xd8342a, -1.0, 0.85, 1.2, 0.54, 0.1, 0.54);
    }
  });
  Models.kitchen = () => factory(0xcfe8f5, 0xf08a24, {
    prop: (g) => add(g, G.cyl, 0x444a52, 1.0, 0.3, 1.2, 0.7, 0.6, 0.7)
  });
  Models.dairy = () => factory(0xf4f6f8, 0x3b78c9, { silo: 0xd9dde3 });
  Models.loom = () => factory(0x8a5fc0, 0x5a3a86, {
    prop: (g) => add(g, G.cyl, 0xb48be0, -1.0, 0.45, 1.2, 0.6, 0.9, 0.6)
  });

  Models.building = function (type) {
    return Models[type]();
  };

  Models.animal = function (kind) {
    const g = new THREE.Group();
    if (kind === 'chicken') {
      add(g, G.sphere, 0xffffff, 0, 0.26, 0, 0.36, 0.32, 0.42);
      add(g, G.sphere, 0xffffff, 0, 0.46, 0.17, 0.2, 0.2, 0.2);
      add(g, G.cone, 0xf5a623, 0, 0.45, 0.3, 0.07, 0.12, 0.07).rotation.x = Math.PI / 2;
      add(g, G.box, 0xe74c3c, 0, 0.58, 0.15, 0.06, 0.1, 0.1);
    } else if (kind === 'cow') {
      add(g, G.box, 0xf8f6f2, 0, 0.62, 0, 0.55, 0.5, 1.0);
      add(g, G.box, 0x2b2b2b, 0.14, 0.75, 0.1, 0.3, 0.24, 0.34);
      add(g, G.box, 0x2b2b2b, -0.12, 0.5, -0.28, 0.3, 0.2, 0.3);
      add(g, G.box, 0xf8f6f2, 0, 0.78, 0.62, 0.34, 0.32, 0.3);
      add(g, G.box, 0xf2b6c1, 0, 0.7, 0.79, 0.26, 0.14, 0.04);
      for (const s of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, G.box, 0xe8e4dc, s[0] * 0.18, 0.19, s[1] * 0.33, 0.12, 0.38, 0.12);
    } else if (kind === 'pig') {
      add(g, G.box, 0xf2a7ad, 0, 0.5, 0, 0.56, 0.5, 0.95);
      add(g, G.box, 0xf2a7ad, 0, 0.62, 0.58, 0.34, 0.32, 0.3);
      add(g, G.cyl, 0xd9808a, 0, 0.58, 0.75, 0.16, 0.06, 0.16).rotation.x = Math.PI / 2;
      for (const s of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, G.box, 0xe3949b, s[0] * 0.18, 0.14, s[1] * 0.32, 0.12, 0.28, 0.12);
    } else if (kind === 'goat') {
      add(g, G.box, 0xf4f1ea, 0, 0.58, 0, 0.46, 0.48, 0.9);
      add(g, G.box, 0xd9cdb5, 0, 0.78, 0.55, 0.24, 0.28, 0.34);
      add(g, G.cone, 0x8a7a5a, -0.08, 0.98, 0.5, 0.06, 0.2, 0.06);
      add(g, G.cone, 0x8a7a5a, 0.08, 0.98, 0.5, 0.06, 0.2, 0.06);
      for (const s of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, G.box, 0xcfc3aa, s[0] * 0.15, 0.17, s[1] * 0.3, 0.1, 0.34, 0.1);
    } else {
      add(g, G.sphere, 0xf4efe6, 0, 0.5, 0, 0.72, 0.6, 0.95);
      add(g, G.box, 0x2b2b2b, 0, 0.6, 0.55, 0.26, 0.26, 0.3);
      for (const s of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, G.box, 0x3a3a3a, s[0] * 0.17, 0.15, s[1] * 0.3, 0.1, 0.3, 0.1);
    }
    return g;
  };

  Models.worker = function (man) {
    const g = new THREE.Group();
    const skin = 0xf6cfb0;
    const legColor = man ? 0x2f4f8f : skin;
    add(g, G.box, legColor, -0.1, 0.22, 0, 0.15, 0.44, 0.16);
    add(g, G.box, legColor, 0.1, 0.22, 0, 0.15, 0.44, 0.16);
    const shirt = man ? 0xf7d774 : 0xe0485a;
    if (man) {
      add(g, G.cyl, 0x3b6fd6, 0, 0.66, 0, 0.5, 0.5, 0.36);
      add(g, G.box, shirt, 0, 0.84, 0, 0.52, 0.16, 0.38);
    } else {
      add(g, G.dress, 0xe0485a, 0, 0.66, 0, 0.62, 0.5, 0.46);
    }
    const armL = add(g, G.box, shirt, -0.3, 0.66, 0, 0.12, 0.42, 0.12);
    const armR = add(g, G.box, shirt, 0.3, 0.66, 0, 0.12, 0.42, 0.12);
    add(g, G.sphere, skin, 0, 1.12, 0, 0.36, 0.36, 0.36);
    if (man) {
      add(g, G.cyl, 0xe9c46a, 0, 1.27, 0, 0.62, 0.06, 0.62);
      add(g, G.cyl, 0xd9b35a, 0, 1.34, 0, 0.34, 0.14, 0.34);
    } else {
      add(g, G.sphere, 0x6b3f23, 0, 1.18, -0.04, 0.4, 0.36, 0.4);
      add(g, G.sphere, 0x6b3f23, 0, 1.02, -0.2, 0.18, 0.3, 0.18);
    }
    g.userData.armL = armL;
    g.userData.armR = armR;
    return g;
  };

  Models.sign = function () {
    const g = new THREE.Group();
    add(g, G.box, 0x8a6a3a, 0, 0.7, 0, 0.14, 1.4, 0.14);
    add(g, G.box, 0xf5f0e0, 0, 1.45, 0.02, 1.2, 0.7, 0.1);
    add(g, G.cyl, 0xf7c948, 0, 1.45, 0.09, 0.36, 0.06, 0.36).rotation.x = Math.PI / 2;
    return g;
  };

  Models.bush = function () {
    const g = new THREE.Group();
    add(g, G.sphere, 0x4f8a3a, 0, 0.3, 0, 0.8, 0.6, 0.8);
    add(g, G.sphere, 0x62a047, 0.35, 0.24, 0.2, 0.5, 0.4, 0.5);
    return g;
  };

  Models.tree = function (kind, color) {
    const g = new THREE.Group();
    add(g, G.cyl, 0x8a6239, 0, 0.5, 0, 0.36, 1.0, 0.36);
    if (kind === 0) {
      add(g, G.cone, color, 0, 1.5, 0, 2.2, 1.5, 2.2);
      add(g, G.cone, color, 0, 2.3, 0, 1.7, 1.3, 1.7);
      add(g, G.cone, color, 0, 3.0, 0, 1.2, 1.1, 1.2);
    } else {
      add(g, G.ico, color, 0, 1.9, 0, 2.4, 2.0, 2.4);
      add(g, G.ico, color, 0.6, 2.4, 0.3, 1.4, 1.3, 1.4);
    }
    return g;
  };

  Models.rock = function () {
    const m = new THREE.Mesh(G.ico, mat(0x9aa0a6));
    m.scale.set(0.9 + Math.random() * 1.4, 0.5 + Math.random() * 0.5, 0.9 + Math.random() * 1.2);
    m.castShadow = true;
    return m;
  };

  Models.marker = function (color) {
    const m = new THREE.Mesh(G.octa, new THREE.MeshBasicMaterial({ color }));
    m.scale.setScalar(0.42);
    return m;
  };

  Models.bar = function () {
    const g = new THREE.Group();
    const bg = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: 0x2b2b2b, transparent: true, opacity: 0.55 }));
    bg.scale.set(1.8, 0.05, 0.26);
    const fill = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: 0x6fe36f }));
    fill.scale.set(1.7, 0.07, 0.18);
    g.add(bg);
    g.add(fill);
    g.userData.set = (f) => {
      fill.scale.x = Math.max(0.001, 1.7 * f);
      fill.position.x = -(1.7 - fill.scale.x) / 2;
    };
    return g;
  };

  FF.Models = Models;
  Models.addBox = (parent, color, x, y, z, sx, sy, sz) => add(parent, G.box, color, x, y, z, sx, sy, sz);
})(window.FF);
