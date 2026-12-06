(function (FF) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const goodName = (id) => FF.GOODS[id].name.toLowerCase();
  const chip = (good, qty) =>
    `<span class="chip"><i style="--c:${FF.GOODS[good].color}"></i>${esc(FF.GOODS[good].name)}${qty === undefined ? '' : ' ×' + qty}</span>`;
  const fmt = (s) => {
    s = Math.max(0, Math.ceil(s));
    return s >= 60 ? Math.floor(s / 60) + 'm ' + (s % 60) + 's' : s + 's';
  };

  const HELP = `
    <h2>Fast Farming</h2>
    <p>Everything on this farm is quick: the slowest crop takes one minute to grow.</p>
    <ol>
      <li><b>Plant.</b> Pick a crop at the bottom left, then click an empty field plot. Ben or Mia walks over and plants it.</li>
      <li><b>Harvest.</b> When a plot shows a yellow marker, click it. A worker harvests it and replants the same crop.</li>
      <li><b>Animals.</b> Build a chicken coop, cow barn or sheep pen, buy animals and feed them crops you grew. They give you eggs, milk and wool.</li>
      <li><b>Workshops.</b> A bakery, dairy, loom and more turn your goods into products that sell for more. They start on their own when they have the ingredients.</li>
      <li><b>Sell.</b> Click the market stall to sell goods, or deliver orders there for a bonus.</li>
      <li><b>Grow.</b> Spend coins on new plots, workshops, animals and locked land. Ben and Mia can only build two things at a time.</li>
      <li><b>Level up.</b> Everything you do earns experience. New levels unlock crops, buildings and four abilities: Rush, Rain, Fertilizer and Golden market. Press Use in the Abilities card.</li>
    </ol>
    <p><b>Controls:</b> WASD, arrow keys or right-drag to move the camera. Mouse wheel to zoom. Keys 1 to 5 pick a crop, B opens Build, M opens the market, Esc cancels.</p>
    <p>Your progress is saved in this browser automatically.</p>`;
  FF.HELP_TEXT = HELP;

  class UI {
    constructor(game, view) {
      this.game = game;
      this.view = view;
      this.selection = null;
      this.panelKind = null;
      this.marketTab = 'sell';
      this.timer = 0;
      this.lastHtml = '';
      this.newArmed = 0;
      this.floats = [];

      const bar = $('seedbar');
      FF.CROP_ORDER.forEach((id, i) => {
        const c = FF.CROPS[id];
        const b = document.createElement('button');
        b.className = 'seed';
        b.dataset.crop = id;
        b.innerHTML =
          `<b><span class="dot" style="--c:${FF.GOODS[id].color}"></span>${c.name}</b>` +
          `<small>Grows in ${c.time}s</small><small>Seeds ${c.seed} · sells ${c.sell}</small><small class="key">${i + 1}</small>`;
        b.addEventListener('click', () => this.selectCrop(id));
        bar.appendChild(b);
      });

      $('workers').innerHTML = game.workers
        .map(
          (w, i) =>
            `<div class="worker"><span class="avatar ${w.man ? 'man' : 'woman'}">${w.man ? 'B' : 'M'}</span>` +
            `<div><b>${w.name}</b><small id="worker-${i}">Idle</small></div></div>`
        )
        .join('');

      $('abilities').innerHTML = Object.keys(FF.ABILITIES)
        .map((id) => `<div class="ability" id="ab-${id}"><b>${FF.ABILITIES[id].name}</b><button data-ab="${id}">Use</button><small></small></div>`)
        .join('');
      $('abilities').addEventListener('click', (e) => {
        const b = e.target.closest('[data-ab]');
        if (b) game.useAbility(b.dataset.ab);
      });

      $('t-replant').addEventListener('click', () => {
        game.autoReplant = !game.autoReplant;
        game.changed();
      });
      $('t-produce').addEventListener('click', () => {
        game.autoProduce = !game.autoProduce;
        game.changed();
      });
      $('b-market').addEventListener('click', () => this.openMarket());
      $('b-build').addEventListener('click', () => this.open('shop'));
      $('b-help').addEventListener('click', () => this.showModal(HELP, 'Start farming'));
      $('b-new').addEventListener('click', () => this.newGame());
      $('modal').addEventListener('click', (e) => {
        if (e.target.id === 'modal' || e.target.dataset.act === 'modal-ok') this.hideModal();
      });

      const panel = $('panel');
      let pressed = null;
      const run = (e) => {
        const el = e.target.closest('[data-act]');
        if (!el || el.disabled) return;
        e.preventDefault();
        this.act(el.dataset.act, el.dataset.arg, el.dataset.n);
      };
      panel.addEventListener('pointerdown', (e) => {
        const el = e.target.closest('[data-act]');
        if (el) pressed = { el, t: performance.now() };
        run(e);
      });
      panel.addEventListener('click', (e) => {
        const el = e.target.closest('[data-act]');
        if (el && pressed && pressed.el === el && performance.now() - pressed.t < 700) return;
        run(e);
      });

      game.on((type, data) => this.onEvent(type, data));
      this.refresh();
    }

    selectCrop(id) {
      if (FF.CROP_LEVEL[id] > this.game.level) {
        this.toast(FF.CROPS[id].name + ' unlocks at level ' + FF.CROP_LEVEL[id], 'bad');
        return;
      }
      this.game.selectedCrop = id;
      this.game.changed();
    }

    refreshProgress() {
      const g = this.game;
      $('level').textContent = 'Level ' + g.level;
      $('xpfill').style.width = Math.min(100, (g.xp / FF.levelXp(g.level)) * 100) + '%';
      for (const id in FF.ABILITIES) {
        const a = FF.ABILITIES[id];
        const row = $('ab-' + id);
        const cd = g.cooldowns[id] || 0;
        const locked = g.level < a.level;
        row.querySelector('button').disabled = locked || cd > 0;
        row.classList.toggle('locked', locked);
        row.querySelector('small').textContent = locked
          ? 'Unlocks at level ' + a.level
          : cd > 0
            ? 'Ready in ' + Math.ceil(cd) + ' s'
            : g.boosts[id] > 0
              ? 'Active: ' + Math.ceil(g.boosts[id]) + ' s left'
              : a.desc;
      }
    }

    onEvent(type, data) {
      if (type === 'change') this.refresh();
      else if (type === 'toast') this.toast(data.text, data.kind);
      else if (type === 'select') this.select(data);
      else if (type === 'market') this.openMarket();
      else if (type === 'made') this.float(data.x, 2.6, data.z, data.text);
    }

    select(sel) {
      if (!sel) {
        if (this.panelKind !== 'shop' && this.panelKind !== 'market') this.close();
        return;
      }
      if (sel.kind === 'zone') this.open('zone', sel.zone);
      else if (sel.type === 'house' || sel.type === 'silo') this.open('info', sel);
      else if (sel.kind === 'plot') this.open('plot', sel);
      else if (sel.state === 'site') this.open('site', sel);
      else if (sel.def.pen) this.open('pen', sel);
      else if (sel.def.recipe) this.open('factory', sel);
    }

    open(kind, data) {
      this.panelKind = kind;
      this.selection = data || null;
      this.lastHtml = '';
      $('panel').classList.remove('hidden');
      this.view.cancelPlacing();
      this.renderPanel();
    }

    openMarket() {
      this.open('market');
    }

    close() {
      this.panelKind = null;
      this.selection = null;
      $('panel').classList.add('hidden');
    }

    closeAll() {
      this.close();
      this.hideModal();
    }

    act(name, arg, n) {
      const g = this.game;
      if (name === 'close') this.close();
      else if (name === 'buy-animal') g.buyAnimal(this.selection);
      else if (name === 'feed') g.feed(this.selection);
      else if (name === 'collect') g.collect(this.selection);
      else if (name === 'start') g.startFactory(this.selection, false);
      else if (name === 'sell') g.sell(arg, n === 'all' ? g.goods[arg] : 1);
      else if (name === 'deliver') g.deliver(Number(arg));
      else if (name === 'buy-zone') {
        const z = arg ? this.game.zones.find((x) => x.id === arg) : this.selection.zone || this.selection;
        if (z) g.buyZone(z, false);
      }
      else if (name === 'place') {
        this.view.startPlacing(arg);
        this.close();
        this.renderPanel();
      } else if (name === 'boots') g.buyBoots();
      else if (name === 'tab') {
        this.marketTab = arg;
        this.lastHtml = '';
        this.renderPanel();
      }
    }

    toast(text, kind) {
      const box = $('toasts');
      const el = document.createElement('div');
      el.className = 'toast ' + (kind === 'bad' ? 'bad' : kind === 'good' ? 'good' : '');
      el.textContent = text;
      box.appendChild(el);
      while (box.children.length > 4) box.removeChild(box.firstChild);
      setTimeout(() => el.remove(), 2900);
    }

    float(x, y, z, text) {
      const el = document.createElement('div');
      el.className = 'float';
      el.textContent = text;
      $('floats').appendChild(el);
      this.floats.push({ el, x, y, z, life: 1.4 });
      this.placeFloat(this.floats[this.floats.length - 1]);
    }

    placeFloat(f) {
      const s = this.view.project(f.x, f.y, f.z);
      f.el.style.left = s.x + 'px';
      f.el.style.top = s.y + 'px';
    }

    showModal(html, okLabel) {
      $('modal').innerHTML = `<div class="box">${html}<br /><button data-act="modal-ok">${esc(okLabel)}</button></div>`;
      $('modal').classList.remove('hidden');
    }

    hideModal() {
      $('modal').classList.add('hidden');
    }

    newGame() {
      const now = performance.now();
      if (now - this.newArmed > 4000) {
        this.newArmed = now;
        $('b-new').textContent = 'Really start over?';
        setTimeout(() => {
          if (performance.now() - this.newArmed >= 3900) $('b-new').textContent = 'New game';
        }, 4000);
        return;
      }
      this.newArmed = 0;
      $('b-new').textContent = 'New game';
      this.closeAll();
      this.view.newGame();
    }

    refresh() {
      const g = this.game;
      $('coins').textContent = g.coins;
      const chips = FF.GOOD_ORDER.filter((id) => g.goods[id] > 0).map((id) => chip(id, g.goods[id]));
      $('barn').innerHTML = chips.length ? chips.join('') : '<p class="empty">Nothing stored yet.</p>';
      for (const b of $('seedbar').children) {
        const id = b.dataset.crop;
        b.classList.toggle('sel', id === g.selectedCrop);
        b.classList.toggle('poor', g.coins < FF.CROPS[id].seed);
        b.classList.toggle('locked', FF.CROP_LEVEL[id] > g.level);
      }
      $('t-replant').classList.toggle('on', g.autoReplant);
      $('t-produce').classList.toggle('on', g.autoProduce);
      this.refreshProgress();
      this.refreshWorkers();
      this.renderPanel();
    }

    refreshWorkers() {
      this.game.workers.forEach((w, i) => {
        $('worker-' + i).textContent = this.game.workerStatus(w);
      });
    }

    tick(dt) {
      this.timer += dt;
      if (this.timer > 0.2) {
        this.timer = 0;
        this.refreshProgress();
        this.refreshWorkers();
        this.renderPanel();
      }
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.life -= dt;
        if (f.life <= 0) {
          f.el.remove();
          this.floats.splice(i, 1);
        } else {
          this.placeFloat(f);
        }
      }
    }

    hint() {
      const placing = this.view.placing();
      if (placing) return `Click a free spot on your land to place the ${FF.BUILDINGS[placing].name.toLowerCase()}. Right-click to cancel.`;
      return 'Click an empty plot to plant. Click the market stall to sell, or Build to grow your farm.';
    }

    renderPanel() {
      const el = $('panel');
      $('hint').textContent = this.hint();
      if (!this.panelKind) return;
      let html = '';
      if (this.panelKind === 'shop') html = this.shopHtml();
      else if (this.panelKind === 'market') html = this.marketHtml();
      else {
        const s = this.selection;
        if (!s || (s.kind !== 'zone' && !this.game.buildings.includes(s))) {
          this.close();
          return;
        }
        if (this.panelKind === 'zone') html = this.zoneHtml(s);
        else if (this.panelKind === 'pen') html = this.penHtml(s);
        else if (this.panelKind === 'factory') html = this.factoryHtml(s);
        else if (this.panelKind === 'plot') html = this.plotHtml(s);
        else if (this.panelKind === 'site') html = this.siteHtml(s);
        else html = this.infoHtml(s);
      }
      if (html !== this.lastHtml) {
        this.lastHtml = html;
        el.innerHTML = html;
      }
    }

    zoneHtml(sel) {
      const z = sel.zone || sel;
      const ok = this.game.coins >= z.price;
      return (
        `<button class="close" data-act="close">×</button><h2>Land for sale</h2>` +
        `<p class="desc">${esc(z.name)}. Buy it to place plots and buildings there.</p>` +
        `<div class="row"><span>Price: ${z.price}</span><button class="primary" data-act="buy-zone" ${ok ? '' : 'disabled'}>Buy this land</button></div>` +
        (ok ? '' : '<p class="status">You need more coins. Sell goods at the market.</p>')
      );
    }

    penHtml(b) {
      const g = this.game;
      const a = FF.ANIMALS[b.def.pen];
      const need = a.feedQty * b.animals;
      const have = g.goods[a.feed];
      let status;
      if (b.animals === 0) status = `Buy ${a.plural} to get started.`;
      else if (b.products > 0) status = `Ready to collect. Click the pen or the Collect button.`;
      else if (b.fed) status = `The ${a.plural} are producing ${goodName(a.product)}. ${fmt(b.fedAt + a.time - g.time)} left.`;
      else if (b.pending) status = 'A worker is bringing the feed.';
      else status = `The ${a.plural} are hungry. Grow ${goodName(a.feed)} to feed them.`;
      return (
        `<button class="close" data-act="close">×</button><h2>${b.def.name}</h2><p class="desc">${b.def.desc}</p>` +
        `<div class="row"><span>${cap(a.plural)}: ${b.animals} / ${b.def.capacity}</span>` +
        `<button class="primary" data-act="buy-animal" ${b.animals >= b.def.capacity || g.coins < a.cost ? 'disabled' : ''}>Buy ${a.name.toLowerCase()} · ${a.cost}</button></div>` +
        `<div class="row"><span>${chip(a.feed, have)} <span class="price">needed ${need}</span></span>` +
        `<button class="primary" data-act="feed" ${b.fed || b.products > 0 || b.animals === 0 || have < need || b.pending ? 'disabled' : ''}>Feed</button></div>` +
        (b.products > 0
          ? `<div class="row"><span>${chip(a.product, b.products)}</span><button class="primary" data-act="collect">Collect</button></div>`
          : '') +
        `<p class="status">${status}</p>`
      );
    }

    factoryHtml(b) {
      const g = this.game;
      const r = b.def.recipe;
      const ins = Object.keys(r.input).map((k) => chip(k, r.input[k])).join(' + ');
      const can = Object.keys(r.input).every((k) => g.goods[k] >= r.input[k]);
      const status = b.job
        ? `Working. ${fmt(b.job.left)} left.`
        : can
          ? g.autoProduce
            ? 'Starting now.'
            : 'Ready. Press Start.'
          : g.autoProduce
            ? 'Waiting for ingredients. It starts on its own once a spare batch is in the barn.'
            : 'Waiting for ingredients. Make or collect them first.';
      return (
        `<button class="close" data-act="close">×</button><h2>${b.def.name}</h2><p class="desc">${b.def.desc}</p>` +
        `<div class="row"><span>${ins} &rarr; ${chip(r.output, 1)}</span></div>` +
        `<div class="row"><span>Takes ${r.time} seconds</span>` +
        `<button class="primary" data-act="start" ${b.job || !can ? 'disabled' : ''}>Start</button></div>` +
        `<p class="status">${status}</p>`
      );
    }

    plotHtml(p) {
      const g = this.game;
      const c = FF.CROPS[p.crop];
      const left = fmt((1 - g.growth(p)) * c.time);
      return (
        `<button class="close" data-act="close">×</button><h2>Field plot</h2>` +
        `<p class="status">${chip(p.crop, 1)} is growing. Ready in ${left}. It sells for ${c.sell}.</p>`
      );
    }

    siteHtml(b) {
      const w = this.game.workers.find((x) => x.job && x.job.target === b);
      const status = w
        ? `${w.name} is building it. ${Math.round(b.progress * 100)}% done.`
        : 'Waiting for a free worker. Ben and Mia can build two things at a time.';
      return `<button class="close" data-act="close">×</button><h2>${b.def.name}</h2><p class="desc">${b.def.desc}</p><p class="status">${status}</p>`;
    }

    infoHtml(b) {
      const text =
        b.type === 'house'
          ? 'Your farmhouse. Ben and Mia live here.'
          : 'Your silo. Everything you harvest is stored in the barn.';
      return `<button class="close" data-act="close">×</button><h2>${b.def.name}</h2><p class="status">${text}</p>`;
    }

    shopHtml() {
      const g = this.game;
      const cards = FF.SHOP_ORDER.map((id) => {
        const d = FF.BUILDINGS[id];
        const need = FF.BUILDING_LEVEL[id] || 1;
        const locked = need > g.level;
        return (
          `<div class="item"><div class="row"><b>${d.name}</b>` +
          `<button class="primary" data-act="place" data-arg="${id}" ${locked || g.coins < d.cost ? 'disabled' : ''}>${locked ? 'Level ' + need : d.cost}</button></div>` +
          `<p class="desc">${d.desc}</p></div>`
        );
      });
      const next = FF.BOOTS[g.bootsLevel];      const boots = next
        ? `<div class="item"><div class="row"><b>${next.name}</b><button class="primary" data-act="boots" ${g.coins < next.cost ? 'disabled' : ''}>${next.cost}</button></div>` +
          `<p class="desc">Both workers walk faster (level ${g.bootsLevel + 1} of ${FF.BOOTS.length}).</p></div>`
        : '<div class="item"><p class="desc">Your workers are as fast as they can get.</p></div>';
      return (
        `<button class="close" data-act="close">×</button><h2>Build</h2>` +
        `<p class="desc">Pick something, then click a free spot on your land. Ben and Mia can build two things at a time.</p>` +
        cards.join('') +
        `<h3>Upgrades</h3>${boots}`
      );
    }

    marketHtml() {
      const g = this.game;
      const tabs =
        '<div class="tabs"><button data-act="tab" data-arg="sell" class="' +
        (this.marketTab === 'sell' ? 'on' : '') +
        '">Sell goods</button><button data-act="tab" data-arg="orders" class="' +
        (this.marketTab === 'orders' ? 'on' : '') +
        '">Orders</button></div>';
      const head = '<button class="close" data-act="close">×</button><h2>Market</h2>' + tabs;
      if (this.marketTab === 'sell') {
        const rows = FF.GOOD_ORDER.filter((id) => g.seen.has(id))
          .map(
            (id) =>
              `<div class="row"><span>${chip(id, g.goods[id])}<span class="price">${FF.GOODS[id].price} each</span></span>` +
              `<span class="pair"><button data-act="sell" data-arg="${id}" data-n="1" ${g.goods[id] < 1 ? 'disabled' : ''}>Sell 1</button>` +
              `<button data-act="sell" data-arg="${id}" data-n="all" ${g.goods[id] < 1 ? 'disabled' : ''}>Sell all</button></span></div>`
          )
          .join('');
        return head + rows;
      }
      const orders = g.orders
        .map((o, i) => {
          const lines = o.lines
            .map((l) => chip(l.good, l.qty) + (g.goods[l.good] >= l.qty ? '' : ` <span class="lack">you have ${g.goods[l.good]}</span>`))
            .join('');
          return (
            `<div class="item"><div>${lines}</div><div class="row"><b>Reward: ${o.reward}</b>` +
            `<button class="primary" data-act="deliver" data-arg="${i}" ${g.canDeliver(o) ? '' : 'disabled'}>Deliver</button></div></div>`
          );
        })
        .join('');
      return head + '<p class="desc">Deliver these goods for a bonus over the normal price.</p>' + orders;
    }
  }

  FF.UI = UI;
})(window.FF);
