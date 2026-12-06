window.FF = window.FF || {};
(function (FF) {
  'use strict';

  const GRID = FF.GRID;
  const CELL = FF.CELL;
  const MARKER_COLOR = { queued: 0x9fb4c8, ready: 0xffd23d, hungry: 0xf58a3c, products: 0xffd23d };

  FF.cellX = (c) => (c - GRID / 2 + 0.5) * CELL;
  FF.cellZ = (r) => (r - GRID / 2 + 0.5) * CELL;
  FF.worldToCell = (x, z) => ({
    c: Math.floor(x / CELL + GRID / 2),
    r: Math.floor(z / CELL + GRID / 2)
  });
  FF.inGrid = (c, r) => c >= 0 && r >= 0 && c < GRID && r < GRID;

  class Game {
    constructor(scene) {
      this.scene = scene;
      this.listeners = [];
      this.workers = [
        { man: true, name: 'Ben', x: 0, z: 0, state: 'idle', job: null, workLeft: 0, group: null, heading: 0, phase: 0 },
        { man: false, name: 'Mia', x: 0, z: 0, state: 'idle', job: null, workLeft: 0, group: null, heading: 0, phase: 2 }
      ];
      this.reset();
    }

    on(fn) {
      this.listeners.push(fn);
    }

    emit(type, data) {
      for (const f of this.listeners) f(type, data);
    }

    changed() {
      this.emit('change');
    }

    toast(text, kind) {
      this.emit('toast', { text, kind: kind || 'info' });
    }

    reset() {
      if (this.root) this.scene.remove(this.root);
      this.root = new THREE.Group();
      this.scene.add(this.root);
      this.time = 0;
      this.coins = FF.START_COINS;
      this.goods = {};
      for (const id in FF.GOODS) this.goods[id] = 0;
      this.seen = new Set(FF.CROP_ORDER);
      this.selectedCrop = 'wheat';
      this.autoReplant = true;
      this.autoProduce = true;
      this.bootsLevel = 0;
      this.speed = FF.BASE_SPEED;
      this.xp = 0;
      this.level = 1;
      this.boosts = { rush: 0, fertilizer: 0, midas: 0 };
      this.cooldowns = {};
      this.grid = new Array(GRID * GRID).fill(null);
      this.buildings = [];
      this.jobs = [];
      this.orders = [];
      this.markers = [];
      this.nextId = 1;
      this.zones = FF.ZONES.map((z) => Object.assign({}, z, { unlocked: false, overlay: null }));
      for (const z of this.zones) this.buildZoneOverlay(z);

      this.addBuilding('house', FF.START_LAYOUT.house[0], FF.START_LAYOUT.house[1], true, false);
      this.addBuilding('market', FF.START_LAYOUT.market[0], FF.START_LAYOUT.market[1], true, false);
      this.addBuilding('silo', FF.START_LAYOUT.silo[0], FF.START_LAYOUT.silo[1], true, false);
      for (const s of FF.START_LAYOUT.plots) this.addBuilding('plot', s[0], s[1], true, false);

      this.workers.forEach((w, i) => {
        w.group = FF.Models.worker(w.man);
        w.x = FF.cellX(7) + (i ? 0.9 : -0.5);
        w.z = FF.cellZ(8) + i * 0.7;
        w.state = 'idle';
        w.job = null;
        w.heading = Math.PI;
        w.group.position.set(w.x, 0, w.z);
        w.group.rotation.y = Math.PI;
        this.root.add(w.group);
      });

      this.refillOrders();
      this.changed();
    }

    buildZoneOverlay(z) {
      const w = (z.col1 - z.col0 + 1) * CELL;
      const d = (z.row1 - z.row0 + 1) * CELL;
      const g = new THREE.Group();
      g.position.set((z.col0 - GRID / 2) * CELL + w / 2, 0, (z.row0 - GRID / 2) * CELL + d / 2);
      const shade = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.05, d - 0.2), new THREE.MeshLambertMaterial({ color: 0x3f6d33, transparent: true, opacity: 0.5 }));
      shade.receiveShadow = true;
      g.add(shade);
      const sign = FF.Models.sign();
      g.add(sign);
      const n = Math.max(3, Math.round((w * d) / 28));
      for (let i = 0; i < n; i++) {
        const bush = FF.Models.bush();
        bush.position.set((Math.random() - 0.5) * (w - 2.4), 0, (Math.random() - 0.5) * (d - 2.4));
        if (Math.hypot(bush.position.x, bush.position.z) < 1.4) bush.position.x += 1.8;
        const k = 0.7 + Math.random() * 0.6;
        bush.scale.setScalar(k);
        g.add(bush);
      }
      z.overlay = g;
      this.root.add(g);
    }

    zoneAt(c, r) {
      if (c >= FF.START_ZONE.col0 && c <= FF.START_ZONE.col1 && r >= FF.START_ZONE.row0 && r <= FF.START_ZONE.row1) return null;
      for (const z of this.zones) {
        if (c >= z.col0 && c <= z.col1 && r >= z.row0 && r <= z.row1) return z;
      }
      return FF.BORDER;
    }

    isUnlocked(c, r) {
      const z = this.zoneAt(c, r);
      return z === null || (z !== FF.BORDER && z.unlocked);
    }

    buyZone(z, silent) {
      if (z.unlocked) return true;
      if (!silent) {
        if (this.coins < z.price) {
          this.toast('Not enough coins to buy this land', 'bad');
          return false;
        }
        this.coins -= z.price;
      }
      z.unlocked = true;
      if (z.overlay) {
        this.root.remove(z.overlay);
        z.overlay = null;
      }
      if (!silent) {
        this.toast(z.name + ' is now yours', 'good');
        this.emit('select', null);
        this.changed();
      }
      return true;
    }

    addBuilding(type, c, r, done, pop) {
      const def = FF.BUILDINGS[type];
      const b = {
        id: this.nextId++,
        type,
        def,
        kind: type === 'plot' ? 'plot' : 'building',
        c,
        r,
        w: def.w,
        h: def.h,
        state: done ? 'done' : 'site',
        progress: 0,
        pending: false,
        pop: 0,
        group: new THREE.Group(),
        mesh: null,
        crop: null,
        plantedAt: 0,
        cropGroup: null,
        marker: null,
        markerKind: null,
        bar: null,
        animals: 0,
        fed: false,
        fedAt: 0,
        products: 0,
        animalMeshes: [],
        job: null
      };
      b.x = (c - GRID / 2 + def.w / 2) * CELL;
      b.z = (r - GRID / 2 + def.h / 2) * CELL;
      b.group.position.set(b.x, 0, b.z);
      this.root.add(b.group);
      this.buildings.push(b);
      for (let rr = r; rr < r + def.h; rr++) {
        for (let cc = c; cc < c + def.w; cc++) this.grid[rr * GRID + cc] = b;
      }
      if (done) {
        this.finishMesh(b, pop);
      } else {
        b.mesh = FF.Models.site(def.w * CELL, def.h * CELL);
        b.group.add(b.mesh);
      }
      return b;
    }

    finishMesh(b, pop) {
      if (b.mesh) b.group.remove(b.mesh);
      b.mesh = b.kind === 'plot' ? FF.Models.plot() : FF.Models.building(b.type);
      b.group.add(b.mesh);
      b.state = 'done';
      this.clearBar(b);
      if (pop) {
        b.pop = 0.4;
        b.mesh.scale.setScalar(0.6);
      }
    }

    removeBuilding(b) {
      this.setMarker(b, null);
      this.clearBar(b);
      this.root.remove(b.group);
      for (let rr = b.r; rr < b.r + b.h; rr++) {
        for (let cc = b.c; cc < b.c + b.w; cc++) {
          if (this.grid[rr * GRID + cc] === b) this.grid[rr * GRID + cc] = null;
        }
      }
      const i = this.buildings.indexOf(b);
      if (i >= 0) this.buildings.splice(i, 1);
    }

    canPlace(type, c, r) {
      const def = FF.BUILDINGS[type];
      if (!def || def.fixed) return 'You cannot build that';
      if (this.coins < def.cost) return 'Not enough coins';
      if ((FF.BUILDING_LEVEL[type] || 1) > this.level) return 'Unlocks at level ' + FF.BUILDING_LEVEL[type];
      for (let rr = r; rr < r + def.h; rr++) {
        for (let cc = c; cc < c + def.w; cc++) {
          if (!FF.inGrid(cc, rr)) return 'That is outside the farm';
          if (!this.isUnlocked(cc, rr)) return 'This land is locked';
          if (this.grid[rr * GRID + cc]) return 'This spot is already taken';
        }
      }
      return null;
    }

    place(type, c, r) {
      const err = this.canPlace(type, c, r);
      if (err) {
        this.toast(err, 'bad');
        return null;
      }
      this.coins -= FF.BUILDINGS[type].cost;
      const b = this.addBuilding(type, c, r, false, true);
      this.enqueue({ type: 'build', target: b, duration: FF.BUILDINGS[type].build });
      return b;
    }

    clickCell(c, r) {
      if (!FF.inGrid(c, r)) {
        this.emit('select', null);
        return;
      }
      const z = this.zoneAt(c, r);
      if (z && z !== FF.BORDER && !z.unlocked) {
        this.emit('select', { kind: 'zone', zone: z });
        return;
      }
      const b = this.grid[r * GRID + c];
      if (!b) {
        this.emit('select', null);
        return;
      }
      if (b.type === 'market') {
        this.emit('market');
        return;
      }
      if (b.kind === 'plot') {
        this.clickPlot(b);
        if (b.crop && !b.pending) this.emit('select', b);
      } else {
        if (b.def.pen && b.state === 'done') {
          if (b.products > 0) this.collect(b);
          else if (!b.fed && b.animals > 0) this.feed(b);
        }
        this.emit('select', b);
      }
    }

    clickPlot(p) {
      if (p.state !== 'done' || p.pending) return;
      if (p.crop === null) {
        const crop = FF.CROPS[this.selectedCrop];
        if (FF.CROP_LEVEL[this.selectedCrop] > this.level) {
          this.toast(crop.name + ' unlocks at level ' + FF.CROP_LEVEL[this.selectedCrop], 'bad');
          return;
        }
        if (this.coins < crop.seed) {
          this.toast('Not enough coins for ' + crop.name.toLowerCase() + ' seeds', 'bad');
          return;
        }
        this.coins -= crop.seed;
        this.enqueue({ type: 'plant', target: p, crop: this.selectedCrop, duration: FF.WORK.plant, refund: { coins: crop.seed } });
      } else if (this.growth(p) >= 1) {
        const again = this.autoReplant && this.coins >= FF.CROPS[p.crop].seed;
        this.enqueue({ type: 'harvest', target: p, duration: FF.WORK.harvest + (again ? FF.WORK.plant : 0) });
      }
    }

    growth(p) {
      return (this.time - p.plantedAt) / FF.CROPS[p.crop].time;
    }

    enqueue(job) {
      const t = job.target;
      job.x = t.x + 0.2;
      job.z = t.z + (t.h * CELL) / 2 + 0.6;
      t.pending = true;
      this.jobs.push(job);
      this.refreshMarker(t);
      this.changed();
    }

    jobValid(j) {
      const t = j.target;
      if (j.type === 'plant') return t.state === 'done' && t.crop === null;
      if (j.type === 'harvest') return t.crop !== null && this.growth(t) >= 1;
      if (j.type === 'feed') return t.state === 'done' && !t.fed && t.animals > 0;
      if (j.type === 'build') return t.state === 'site';
      return false;
    }

    assignJobs() {
      for (const w of this.workers) {
        if (w.state !== 'idle') continue;
        for (;;) {
          const j = this.jobs.shift();
          if (!j) return;
          if (!this.jobValid(j)) {
            this.refund(j);
            j.target.pending = false;
            this.refreshMarker(j.target);
            continue;
          }
          w.job = j;
          w.state = 'walk';
          this.refreshMarker(j.target);
          break;
        }
      }
    }

    refund(j) {
      if (!j.refund) return;
      if (j.refund.coins) this.coins += j.refund.coins;
      if (j.refund.good) this.goods[j.refund.good] += j.refund.qty;
    }

    finishJob(w) {
      const j = w.job;
      const t = j.target;
      if (j.type === 'plant') {
        if (this.jobValid(j)) {
          this.setCrop(t, j.crop);
          this.addXp(1);
        }
        else this.refund(j);
      } else if (j.type === 'harvest') {
        if (this.jobValid(j)) {
          const id = t.crop;
          const def = FF.CROPS[id];
          this.addGoods(id, 1 + (this.boosts.fertilizer > 0 ? 1 : 0));
          this.addXp(2);
          if (this.autoReplant && this.coins >= def.seed) {
            this.coins -= def.seed;
            this.setCrop(t, id);
          } else {
            this.setCrop(t, null);
          }
        }
      } else if (j.type === 'feed') {
        if (this.jobValid(j)) {
          t.fed = true;
          t.fedAt = this.time;
          this.addXp(2);
        } else {
          this.refund(j);
        }
      } else if (j.type === 'build' && t.state === 'site') {
        this.finishMesh(t, true);
        this.addXp(8);
        this.toast(t.def.name + ' is finished', 'good');
      }
      w.job = null;
      w.state = 'idle';
      t.pending = false;
      this.changed();
    }

    updateWorker(w, dt) {
      if (w.state === 'walk') {
        const j = w.job;
        const dx = j.x - w.x;
        const dz = j.z - w.z;
        const d = Math.hypot(dx, dz);
        const step = this.speed * (this.boosts.rush > 0 ? 2 : 1) * dt;
        if (d <= step) {
          w.x = j.x;
          w.z = j.z;
          w.state = 'work';
          w.workLeft = j.duration;
          w.heading = Math.atan2(j.target.x - w.x, j.target.z - w.z);
        } else {
          w.x += (dx / d) * step;
          w.z += (dz / d) * step;
          w.heading = Math.atan2(dx, dz);
        }
        w.phase += dt * 12;
      } else if (w.state === 'work') {
        w.workLeft -= dt * (this.boosts.rush > 0 ? 2 : 1);
        w.phase += dt * 16;
        if (w.job.type === 'build') w.job.target.progress = Math.min(1, 1 - w.workLeft / w.job.duration);
        if (w.workLeft <= 0) this.finishJob(w);
      } else {
        w.phase += dt * 2;
      }
      const g = w.group;
      g.position.set(w.x, w.state === 'idle' ? 0 : Math.abs(Math.sin(w.phase)) * 0.07, w.z);
      let diff = w.heading - g.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      g.rotation.y += diff * Math.min(1, dt * 12);
      const swing = w.state === 'work' ? Math.sin(w.phase) * 0.7 : w.state === 'walk' ? Math.sin(w.phase) * 0.5 : 0;
      g.userData.armL.rotation.x = swing;
      g.userData.armR.rotation.x = -swing;
    }

    workerStatus(w) {
      if (w.state === 'idle') return 'Idle';
      const j = w.job;
      const going = w.state === 'walk';
      if (j.type === 'plant') return (going ? 'Going to plant ' : 'Planting ') + FF.CROPS[j.crop].name.toLowerCase();
      if (j.type === 'harvest') return (going ? 'Going to harvest ' : 'Harvesting ') + FF.CROPS[j.target.crop].name.toLowerCase();
      if (j.type === 'feed') return (going ? 'Going to feed the ' : 'Feeding the ') + FF.ANIMALS[j.target.def.pen].plural;
      return (going ? 'Going to build the ' : 'Building the ') + j.target.def.name;
    }

    setCrop(p, id) {
      if (p.cropGroup) {
        p.group.remove(p.cropGroup);
        p.cropGroup = null;
      }
      p.crop = id;
      p.plantedAt = id ? this.time : 0;
      if (id) {
        p.cropGroup = FF.Models.crop(id);
        p.cropGroup.position.y = 0.2;
        p.group.add(p.cropGroup);
        this.updateCrop(p);
      }
    }

    updateCrop(p) {
      const g = Math.min(1, this.growth(p));
      const cg = p.cropGroup;
      cg.scale.setScalar(0.3 + 0.7 * g);
      const u = cg.userData;
      if (u.mat) u.mat.color.copy(u.from).lerp(u.to, g);
      if (g >= 0.55) {
        for (const m of u.ripe) m.visible = true;
      }
    }

    addGoods(id, n) {
      this.goods[id] += n;
      this.seen.add(id);
    }

    buyAnimal(b) {
      const a = FF.ANIMALS[b.def.pen];
      if (b.state !== 'done') return;
      if (b.animals >= b.def.capacity) {
        this.toast('The ' + b.def.name.toLowerCase() + ' is full', 'bad');
        return;
      }
      if (this.coins < a.cost) {
        this.toast('Not enough coins', 'bad');
        return;
      }
      this.coins -= a.cost;
      b.animals++;
      this.syncAnimals(b);
      this.refreshMarker(b);
      this.changed();
    }

    syncAnimals(b) {
      const yard = (b.mesh && b.mesh.userData.yard) || { x0: -1, x1: 1, z0: 0, z1: 1 };
      while (b.animalMeshes.length < b.animals) {
        const m = FF.Models.animal(b.def.pen);
        m.position.set(yard.x0 + Math.random() * (yard.x1 - yard.x0), 0, yard.z0 + Math.random() * (yard.z1 - yard.z0));
        m.rotation.y = Math.random() * 6;
        m.userData = { t: Math.random() * 2, tx: m.position.x, tz: m.position.z, move: false };
        b.group.add(m);
        b.animalMeshes.push(m);
      }
    }

    feed(b) {
      if (b.state !== 'done' || b.fed || b.animals === 0 || b.pending) return;
      const a = FF.ANIMALS[b.def.pen];
      const need = a.feedQty * b.animals;
      if (this.goods[a.feed] < need) {
        this.toast('You need ' + need + ' ' + FF.GOODS[a.feed].name.toLowerCase() + ' to feed the ' + a.plural, 'bad');
        return;
      }
      this.goods[a.feed] -= need;
      this.enqueue({ type: 'feed', target: b, duration: FF.WORK.feed, refund: { good: a.feed, qty: need } });
    }

    collect(b) {
      if (b.products <= 0) return;
      const a = FF.ANIMALS[b.def.pen];
      this.addGoods(a.product, b.products);
      this.addXp(2);
      this.toast('+' + b.products + ' ' + FF.GOODS[a.product].name.toLowerCase(), 'good');
      b.products = 0;
      this.refreshMarker(b);
      this.changed();
    }

    startFactory(b, silent) {
      if (b.state !== 'done' || b.job) return false;
      const r = b.def.recipe;
      for (const g in r.input) {
        if (this.goods[g] < r.input[g] + (silent ? r.input[g] : 0)) {
          if (!silent) this.toast('You need ' + r.input[g] + ' ' + FF.GOODS[g].name.toLowerCase(), 'bad');
          return false;
        }
      }
      for (const g in r.input) this.goods[g] -= r.input[g];
      b.job = { left: r.time };
      this.ensureBar(b);
      this.changed();
      return true;
    }

    sell(good, qty) {
      qty = Math.min(qty, this.goods[good]);
      if (qty <= 0) return;
      this.goods[good] -= qty;
      const value = FF.GOODS[good].price * qty * (this.boosts.midas > 0 ? 2 : 1);
      this.coins += value;
      this.toast('Sold ' + qty + ' ' + FF.GOODS[good].name.toLowerCase() + ' for ' + value + ' coins', 'good');
      this.changed();
    }

    makeOrder() {
      const pool = [...this.seen];
      const lines = [];
      const count = pool.length > 4 && Math.random() < 0.45 ? 2 : 1;
      const picks = [];
      for (let i = 0; i < count; i++) {
        let g;
        do {
          g = pool[Math.floor(Math.random() * pool.length)];
        } while (picks.includes(g));
        picks.push(g);
      }
      let value = 0;
      for (const g of picks) {
        const price = FF.GOODS[g].price;
        const qty = Math.max(1, Math.round((12 + Math.random() * 14) / price));
        lines.push({ good: g, qty });
        value += price * qty;
      }
      return { lines, reward: Math.round(value * 1.6) };
    }

    refillOrders() {
      while (this.orders.length < 3) this.orders.push(this.makeOrder());
    }

    canDeliver(o) {
      return o.lines.every((l) => this.goods[l.good] >= l.qty);
    }

    deliver(i) {
      const o = this.orders[i];
      if (!o || !this.canDeliver(o)) return false;
      for (const l of o.lines) this.goods[l.good] -= l.qty;
      this.coins += o.reward;
      this.addXp(5);
      this.orders.splice(i, 1);
      this.refillOrders();
      this.toast('Order delivered: +' + o.reward + ' coins', 'good');
      this.changed();
      return true;
    }

    buyBoots() {
      const next = FF.BOOTS[this.bootsLevel];
      if (!next) return;
      if (this.coins < next.cost) {
        this.toast('Not enough coins', 'bad');
        return;
      }
      this.coins -= next.cost;
      this.bootsLevel++;
      this.speed = next.speed;
      this.toast(next.name + ' bought: your workers are faster', 'good');
      this.changed();
    }

    addXp(n) {
      this.xp += n;
      let up = false;
      while (this.xp >= FF.levelXp(this.level)) {
        this.xp -= FF.levelXp(this.level);
        this.level++;
        up = true;
      }
      if (up) this.toast('Level ' + this.level + ' reached! New things are unlocked.', 'good');
    }

    useAbility(id) {
      const a = FF.ABILITIES[id];
      if (this.level < a.level || (this.cooldowns[id] || 0) > 0) return false;
      this.cooldowns[id] = a.cd;
      if (a.dur) this.boosts[id] = a.dur;
      if (id === 'rain') {
        for (const b of this.buildings) {
          if (b.kind === 'plot' && b.crop) b.plantedAt = this.time - FF.CROPS[b.crop].time;
        }
      }
      this.toast(a.name + ' activated', 'good');
      this.changed();
      return true;
    }

    setMarker(t, kind) {
      if (t.marker) {
        const i = this.markers.indexOf(t.marker.userData.entry);
        if (i >= 0) this.markers.splice(i, 1);
        t.group.remove(t.marker);
        t.marker = null;
      }
      t.markerKind = kind;
      if (!kind) return;
      const m = FF.Models.marker(MARKER_COLOR[kind]);
      const base = t.kind === 'plot' ? 1.7 : 3.7;
      m.position.y = base;
      if (kind === 'products') m.scale.setScalar(0.62);
      const entry = { mesh: m, base, phase: Math.random() * 6 };
      m.userData.entry = entry;
      t.group.add(m);
      t.marker = m;
      this.markers.push(entry);
    }

    refreshMarker(t) {
      let kind = null;
      if (t.pending) {
        kind = 'queued';
      } else if (t.kind === 'plot') {
        if (t.crop && this.growth(t) >= 1) kind = 'ready';
      } else if (t.state === 'done' && t.def.pen && t.animals > 0) {
        if (t.products > 0) kind = 'products';
        else if (!t.fed) kind = 'hungry';
      }
      if (t.markerKind !== kind) this.setMarker(t, kind);
    }

    ensureBar(t) {
      if (t.bar) return t.bar;
      t.bar = FF.Models.bar();
      t.bar.position.y = t.kind === 'plot' ? 1.9 : 3.3;
      t.group.add(t.bar);
      return t.bar;
    }

    setBar(t, f) {
      this.ensureBar(t).userData.set(f);
    }

    clearBar(t) {
      if (t.bar) {
        t.group.remove(t.bar);
        t.bar = null;
      }
    }

    updateAnimals(b, dt) {
      const yard = (b.mesh && b.mesh.userData.yard) || { x0: -1, x1: 1, z0: 0, z1: 1 };
      b.animalMeshes.forEach((a, i) => {
        const u = a.userData;
        u.t -= dt;
        if (u.t <= 0) {
          u.t = 1.2 + Math.random() * 3;
          u.tx = yard.x0 + Math.random() * (yard.x1 - yard.x0);
          u.tz = yard.z0 + Math.random() * (yard.z1 - yard.z0);
          u.move = Math.random() < 0.6;
        }
        if (!u.move) return;
        const dx = u.tx - a.position.x;
        const dz = u.tz - a.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.05) {
          const step = Math.min(d, 0.7 * dt);
          a.position.x += (dx / d) * step;
          a.position.z += (dz / d) * step;
          a.rotation.y = Math.atan2(dx, dz);
          a.position.y = Math.abs(Math.sin(this.time * 10 + i)) * 0.03;
        }
      });
    }

    update(dt) {
      this.time += dt;
      for (const k in this.boosts) {
        if (this.boosts[k] > 0) this.boosts[k] = Math.max(0, this.boosts[k] - dt);
      }
      for (const k in this.cooldowns) {
        if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
      }
      for (const w of this.workers) this.updateWorker(w, dt);
      this.assignJobs();
      for (const b of this.buildings) {
        if (b.pop > 0) {
          b.pop -= dt;
          const k = 1 - Math.max(0, b.pop) / 0.4;
          b.mesh.scale.setScalar(0.6 + 0.4 * k * (2 - k));
        }
        if (b.kind === 'plot') {
          if (b.crop) this.updateCrop(b);
        } else if (b.state === 'site') {
          if (b.pending && b.progress > 0) this.setBar(b, b.progress);
        } else if (b.def.pen) {
          this.updateAnimals(b, dt);
          if (b.fed) {
            const a = FF.ANIMALS[b.def.pen];
            const left = b.fedAt + a.time - this.time;
            if (left <= 0) {
              b.fed = false;
              b.products = b.animals;
              this.clearBar(b);
              this.changed();
            } else {
              this.setBar(b, 1 - left / a.time);
            }
          }
        } else if (b.def.recipe) {
          if (b.job) {
            b.job.left -= dt;
            this.setBar(b, 1 - b.job.left / b.def.recipe.time);
            if (b.job.left <= 0) {
              const out = b.def.recipe.output;
              b.job = null;
              this.clearBar(b);
              this.addGoods(out, 1);
              this.addXp(3);
              this.emit('made', { x: b.x, z: b.z, text: '+1 ' + FF.GOODS[out].name.toLowerCase() });
              this.changed();
            }
          } else if (this.autoProduce) {
            this.startFactory(b, true);
          }
        }
        this.refreshMarker(b);
      }
      for (const m of this.markers) {
        m.mesh.position.y = m.base + Math.sin(this.time * 4 + m.phase) * 0.12;
        m.mesh.rotation.y += dt * 2.5;
      }
    }

    serialize() {
      return {
        v: 1,
        coins: this.coins,
        xp: this.xp,
        level: this.level,
        boosts: this.boosts,
        cooldowns: this.cooldowns,
        goods: this.goods,
        seen: [...this.seen],
        selectedCrop: this.selectedCrop,
        autoReplant: this.autoReplant,
        autoProduce: this.autoProduce,
        bootsLevel: this.bootsLevel,
        orders: this.orders,
        zones: this.zones.map((z) => z.unlocked),
        buildings: this.buildings
          .filter((b) => !b.def.fixed)
          .map((b) => ({
            type: b.type,
            c: b.c,
            r: b.r,
            site: b.state === 'site' ? Math.round(b.progress * 100) / 100 : -1,
            crop: b.crop,
            grown: b.crop ? Math.min(1, Math.round(this.growth(b) * 1000) / 1000) : 0,
            animals: b.animals,
            fedLeft: b.fed ? Math.max(0, Math.round((b.fedAt + FF.ANIMALS[b.def.pen].time - this.time) * 10) / 10) : 0,
            products: b.products,
            jobLeft: b.job ? Math.max(0, Math.round(b.job.left * 10) / 10) : -1
          }))
      };
    }

    restore(data) {
      if (!data || data.v !== 1) return false;
      this.reset();
      for (const b of this.buildings.slice()) if (!b.def.fixed) this.removeBuilding(b);
      this.coins = data.coins;
      this.xp = data.xp || 0;
      this.level = data.level || 1;
      this.boosts = Object.assign({ rush: 0, fertilizer: 0, midas: 0 }, data.boosts);
      this.cooldowns = data.cooldowns || {};
      Object.assign(this.goods, data.goods);
      this.seen = new Set(data.seen);
      this.selectedCrop = FF.CROPS[data.selectedCrop] ? data.selectedCrop : 'wheat';
      this.autoReplant = !!data.autoReplant;
      this.autoProduce = !!data.autoProduce;
      this.bootsLevel = Math.min(data.bootsLevel || 0, FF.BOOTS.length);
      this.speed = this.bootsLevel ? FF.BOOTS[this.bootsLevel - 1].speed : FF.BASE_SPEED;
      (data.zones || []).forEach((u, i) => {
        if (u && this.zones[i]) this.buyZone(this.zones[i], true);
      });
      for (const d of data.buildings || []) {
        const def = FF.BUILDINGS[d.type];
        if (!def || def.fixed) continue;
        let free = true;
        for (let rr = d.r; rr < d.r + def.h && free; rr++) {
          for (let cc = d.c; cc < d.c + def.w; cc++) {
            if (!FF.inGrid(cc, rr) || !this.isUnlocked(cc, rr) || this.grid[rr * GRID + cc]) {
              free = false;
              break;
            }
          }
        }
        if (!free) continue;
        const b = this.addBuilding(d.type, d.c, d.r, d.site < 0, false);
        if (d.site >= 0) {
          b.progress = d.site;
          this.enqueue({ type: 'build', target: b, duration: def.build * (1 - d.site) });
        }
        if (def.pen) {
          b.animals = Math.max(0, Math.min(d.animals || 0, def.capacity));
          this.syncAnimals(b);
          b.products = d.products || 0;
          if (d.fedLeft > 0) {
            b.fed = true;
            b.fedAt = this.time + d.fedLeft - FF.ANIMALS[def.pen].time;
          }
        }
        if (def.recipe && d.jobLeft >= 0) {
          b.job = { left: d.jobLeft };
          this.ensureBar(b);
        }
        if (b.kind === 'plot' && d.crop && FF.CROPS[d.crop]) {
          this.setCrop(b, d.crop);
          b.plantedAt = this.time - d.grown * FF.CROPS[d.crop].time;
          this.updateCrop(b);
        }
      }
      if (Array.isArray(data.orders) && data.orders.length) this.orders = data.orders;
      this.refillOrders();
      this.changed();
      return true;
    }
  }

  FF.BORDER = { border: true };
  FF.Game = Game;
})(window.FF);
