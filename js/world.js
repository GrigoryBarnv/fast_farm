window.FF = window.FF || {};
(function (FF) {
  'use strict';

  const HALF = (FF.GRID / 2 - 2) * FF.CELL;

  FF.createWorld = function (scene) {
    scene.background = new THREE.Color(0xa6dcf7);
    scene.fog = new THREE.Fog(0xa6dcf7, 90, 230);

    scene.add(new THREE.HemisphereLight(0xdff3ff, 0x4f7f3a, 0.5));
    const sun = new THREE.DirectionalLight(0xfff4de, 0.88);
    sun.position.set(28, 46, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -40;
    sc.right = 40;
    sc.top = 40;
    sc.bottom = -40;
    sc.near = 1;
    sc.far = 140;
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    scene.add(sun.target);

    const lam = (color) => new THREE.MeshLambertMaterial({ color });
    const flat = (color, x, y, z, w, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), lam(color));
      m.position.set(x, y, z);
      m.receiveShadow = true;
      scene.add(m);
      return m;
    };

    flat(0x69a84f, 0, -0.02, 0, 240, 240);
    flat(0x7cbb58, 0, 0.0, 0, HALF * 2, HALF * 2);
    flat(0xd9c08f, 6, 0.02, -HALF - 34, 2.8, 70);
    flat(0xd9c08f, 3.2, 0.02, -5.0, 5.6, 1.2);
    flat(0xd9c08f, 5.8, 0.02, -4.2, 1.2, 2.8);

    const pond = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.4, 0.05, 24), lam(0xe6d7a8));
    pond.position.set(30, 0.01, 24);
    scene.add(pond);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 0.06, 24), lam(0x4fa8d8));
    water.position.set(30, 0.02, 24);
    scene.add(water);

    for (const h of [
      [-62, -70, 52, 40, 15],
      [72, -62, 46, 36, 17],
      [4, -112, 76, 42, 20]
    ]) {
      const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), lam(0x5f9e4a));
      hill.scale.set(h[2], h[4], h[3]);
      hill.position.set(h[0], -1.5, h[1]);
      scene.add(hill);
    }

    const fence = new THREE.Group();
    const side = (x0, z0, x1, z1, gap) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.round(len / 2);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = x0 + (x1 - x0) * t;
        const z = z0 + (z1 - z0) * t;
        if (gap && x > gap[0] && x < gap[1]) continue;
        FF.Models.addBox(fence, 0xc79a62, x, 0.32, z, 0.16, 0.64, 0.16);
      }
      for (const y of [0.26, 0.5]) {
        const rail = (xa, xb) =>
          FF.Models.addBox(fence, 0xe0bb84, (xa + xb) / 2, y, (z0 + z1) / 2, Math.abs(xb - xa), 0.07, 0.07).rotation.y = -Math.atan2(z1 - z0, x1 - x0);
        if (gap) {
          rail(x0, gap[0]);
          rail(gap[1], x1);
        } else {
          rail(x0, x1);
        }
      }
    };
    const E = HALF + 0.5;
    side(-E, -E, E, -E, [4.4, 7.6]);
    side(-E, E, E, E);
    side(-E, -E, -E, E);
    side(E, -E, E, E);
    scene.add(fence);

    const greens = [0x3f8f3f, 0x4c9c45, 0x2f7a3a, 0x58a04a];
    const decor = new THREE.Group();
    scene.add(decor);
    const taken = [];
    const freeSpot = (minR, maxR) => {
      for (let tries = 0; tries < 40; tries++) {
        const a = Math.random() * Math.PI * 2;
        const r = minR + Math.random() * (maxR - minR);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (Math.abs(x) < 19.5 && Math.abs(z) < 19.5) continue;
        if (Math.abs(x - 6) < 3.2 && z < -14) continue;
        if (Math.hypot(x - 30, z - 24) < 10) continue;
        if (z > 18 && z < 36 && Math.abs(x) < 26) continue;
        if (taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < 3.2)) continue;
        taken.push([x, z]);
        return [x, z];
      }
      return null;
    };
    for (let i = 0; i < 120; i++) {
      const s = freeSpot(24, 108);
      if (!s) continue;
      const tree = FF.Models.tree(Math.random() < 0.55 ? 0 : 1, greens[Math.floor(Math.random() * greens.length)]);
      tree.position.set(s[0], 0, s[1]);
      const k = 0.8 + Math.random() * 0.7;
      tree.scale.setScalar(k);
      tree.rotation.y = Math.random() * 6;
      decor.add(tree);
    }
    for (let i = 0; i < 22; i++) {
      const s = freeSpot(24, 100);
      if (!s) continue;
      const rock = FF.Models.rock();
      rock.position.set(s[0], 0.1, s[1]);
      rock.rotation.y = Math.random() * 6;
      decor.add(rock);
    }
    const flowerColors = [0xffffff, 0xf7d774, 0xf28ab2, 0xf08a24, 0xb48be0];
    for (let i = 0; i < 150; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 20 + Math.random() * 85;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x - 6) < 1.8 && z < -14) continue;
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), lam(flowerColors[Math.floor(Math.random() * flowerColors.length)]));
      f.position.set(x, 0.08, z);
      decor.add(f);
    }

    const clouds = [];
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Group();
      const n = 3 + Math.floor(Math.random() * 3);
      for (let j = 0; j < n; j++) {
        FF.Models.addBox(c, 0xffffff, (j - n / 2) * 2.2, Math.random() * 0.6, Math.random() * 1.6, 3 + Math.random() * 2, 1.2, 2.2 + Math.random()).castShadow = false;
      }
      c.position.set(-110 + Math.random() * 220, 30 + Math.random() * 8, -80 + Math.random() * 160);
      scene.add(c);
      clouds.push(c);
    }

    return {
      update(dt) {
        for (const c of clouds) {
          c.position.x += dt * 0.9;
          if (c.position.x > 120) c.position.x = -120;
        }
      }
    };
  };
})(window.FF);
