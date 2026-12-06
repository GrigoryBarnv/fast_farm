window.FF = window.FF || {};
(function (FF) {
  'use strict';

  FF.GRID = 20;
  FF.CELL = 2;
  FF.SAVE_KEY = 'fast-farming-save-v1';

  FF.CROPS = {
    wheat: { name: 'Wheat', seed: 2, time: 5, sell: 4 },
    carrot: { name: 'Carrot', seed: 4, time: 10, sell: 10 },
    corn: { name: 'Corn', seed: 8, time: 20, sell: 22 },
    potato: { name: 'Potato', seed: 14, time: 35, sell: 40 },
    pumpkin: { name: 'Pumpkin', seed: 24, time: 60, sell: 72 }
  };
  FF.CROP_ORDER = ['wheat', 'carrot', 'corn', 'potato', 'pumpkin'];

  FF.GOODS = {
    wheat: { name: 'Wheat', price: 4, color: '#e8c84a' },
    carrot: { name: 'Carrot', price: 10, color: '#f08a24' },
    corn: { name: 'Corn', price: 22, color: '#f2d23d' },
    potato: { name: 'Potato', price: 40, color: '#c9a66b' },
    pumpkin: { name: 'Pumpkin', price: 72, color: '#f2762a' },
    egg: { name: 'Egg', price: 9, color: '#fff6e5' },
    milk: { name: 'Milk', price: 42, color: '#f4fbff' },
    wool: { name: 'Wool', price: 34, color: '#ece8df' },
    bread: { name: 'Bread', price: 20, color: '#c98a4b' },
    popcorn: { name: 'Popcorn', price: 76, color: '#fbe9b7' },
    omelette: { name: 'Omelette', price: 34, color: '#ffd34d' },
    cheese: { name: 'Cheese', price: 118, color: '#f7c948' },
    sweater: { name: 'Sweater', price: 96, color: '#b48be0' }
  };
  FF.GOOD_ORDER = [
    'wheat', 'carrot', 'corn', 'potato', 'pumpkin',
    'egg', 'milk', 'wool',
    'bread', 'popcorn', 'omelette', 'cheese', 'sweater'
  ];

  FF.ANIMALS = {
    chicken: { name: 'Chicken', plural: 'chickens', cost: 15, feed: 'wheat', feedQty: 2, product: 'egg', time: 7 },
    cow: { name: 'Cow', plural: 'cows', cost: 45, feed: 'corn', feedQty: 2, product: 'milk', time: 14 },
    sheep: { name: 'Sheep', plural: 'sheep', cost: 60, feed: 'carrot', feedQty: 3, product: 'wool', time: 18 }
  };

  FF.BUILDINGS = {
    house: { name: 'Farmhouse', fixed: true, w: 2, h: 2 },
    market: { name: 'Market', fixed: true, w: 2, h: 2 },
    silo: { name: 'Silo', fixed: true, w: 2, h: 2 },

    plot: { name: 'Field plot', cost: 12, w: 1, h: 1, build: 2, desc: 'A square of soil for growing any crop.' },
    coop: {
      name: 'Chicken coop', cost: 45, w: 2, h: 2, build: 6, pen: 'chicken', capacity: 4,
      desc: 'Holds up to 4 chickens. Feed them wheat and they lay eggs.'
    },
    barn: {
      name: 'Cow barn', cost: 90, w: 2, h: 2, build: 9, pen: 'cow', capacity: 3,
      desc: 'Holds up to 3 cows. Feed them corn and they give milk.'
    },
    sheepPen: {
      name: 'Sheep pen', cost: 110, w: 2, h: 2, build: 8, pen: 'sheep', capacity: 3,
      desc: 'Holds up to 3 sheep. Feed them carrots and they grow wool.'
    },
    bakery: {
      name: 'Bakery', cost: 80, w: 2, h: 2, build: 8,
      recipe: { input: { wheat: 3 }, output: 'bread', time: 8 }, desc: 'Turns 3 wheat into bread worth more.'
    },
    popcorn: {
      name: 'Popcorn cart', cost: 120, w: 2, h: 2, build: 9,
      recipe: { input: { corn: 3 }, output: 'popcorn', time: 10 }, desc: 'Turns 3 corn into popcorn.'
    },
    kitchen: {
      name: 'Kitchen', cost: 100, w: 2, h: 2, build: 8,
      recipe: { input: { egg: 3 }, output: 'omelette', time: 7 }, desc: 'Turns 3 eggs into an omelette.'
    },
    dairy: {
      name: 'Dairy', cost: 200, w: 2, h: 2, build: 11,
      recipe: { input: { milk: 2 }, output: 'cheese', time: 15 }, desc: 'Turns 2 milk into cheese.'
    },
    loom: {
      name: 'Loom', cost: 220, w: 2, h: 2, build: 11,
      recipe: { input: { wool: 2 }, output: 'sweater', time: 16 }, desc: 'Turns 2 wool into a sweater.'
    }
  };
  FF.SHOP_ORDER = ['plot', 'coop', 'barn', 'sheepPen', 'bakery', 'popcorn', 'kitchen', 'dairy', 'loom'];

  FF.BASE_SPEED = 6;
  FF.BOOTS = [
    { name: 'Running shoes', cost: 70, speed: 8 },
    { name: 'Work boots', cost: 180, speed: 10 },
    { name: 'Speed skates', cost: 400, speed: 12.5 }
  ];

  FF.WORK = { plant: 0.5, harvest: 0.5, feed: 0.6 };

  FF.START_ZONE = { col0: 6, row0: 6, col1: 13, row1: 13 };

  FF.ZONES = [
    { id: 'N', name: 'North meadow', col0: 6, row0: 2, col1: 13, row1: 5, price: 60 },
    { id: 'S', name: 'South meadow', col0: 6, row0: 14, col1: 13, row1: 17, price: 80 },
    { id: 'W', name: 'West field', col0: 2, row0: 6, col1: 5, row1: 13, price: 100 },
    { id: 'E', name: 'East field', col0: 14, row0: 6, col1: 17, row1: 13, price: 120 },
    { id: 'NW', name: 'North-west corner', col0: 2, row0: 2, col1: 5, row1: 5, price: 140 },
    { id: 'NE', name: 'North-east corner', col0: 14, row0: 2, col1: 17, row1: 5, price: 160 },
    { id: 'SW', name: 'South-west corner', col0: 2, row0: 14, col1: 5, row1: 17, price: 180 },
    { id: 'SE', name: 'South-east corner', col0: 14, row0: 14, col1: 17, row1: 17, price: 200 }
  ];

  FF.ANIMALS.pig = { name: 'Pig', plural: 'pigs', cost: 55, feed: 'potato', feedQty: 2, product: 'truffle', time: 12 };
  FF.ANIMALS.goat = { name: 'Goat', plural: 'goats', cost: 65, feed: 'carrot', feedQty: 2, product: 'goatMilk', time: 10 };
  FF.GOODS.truffle = { name: 'Truffle', price: 62, color: '#6b4a2e' };
  FF.GOODS.goatMilk = { name: 'Goat milk', price: 52, color: '#eef4ff' };
  FF.GOOD_ORDER.push('truffle', 'goatMilk');
  FF.BUILDINGS.pigsty = {
    name: 'Pigsty', cost: 130, w: 2, h: 2, build: 9, pen: 'pig', capacity: 3,
    desc: 'Holds up to 3 pigs. Feed them potatoes and they find truffles.'
  };
  FF.BUILDINGS.goatPen = {
    name: 'Goat pen', cost: 150, w: 2, h: 2, build: 9, pen: 'goat', capacity: 3,
    desc: 'Holds up to 3 goats. Feed them carrots and they give goat milk.'
  };
  FF.SHOP_ORDER.push('pigsty', 'goatPen');

  FF.CROP_LEVEL = { wheat: 1, carrot: 1, corn: 2, potato: 3, pumpkin: 5 };
  FF.BUILDING_LEVEL = { plot: 1, coop: 1, bakery: 1, barn: 2, kitchen: 2, popcorn: 3, sheepPen: 4, dairy: 4, pigsty: 4, loom: 5, goatPen: 6 };
  FF.levelXp = (level) => 30 + level * 25;

  FF.ABILITIES = {
    rush: { name: 'Rush', level: 2, cd: 60, dur: 10, desc: 'Workers move and work twice as fast for 10 s.' },
    rain: { name: 'Rain', level: 3, cd: 90, dur: 0, desc: 'All growing crops are ready right away.' },
    fertilizer: { name: 'Fertilizer', level: 4, cd: 90, dur: 20, desc: 'Harvests give one extra crop for 20 s.' },
    midas: { name: 'Golden market', level: 5, cd: 120, dur: 15, desc: 'Everything sells for double for 15 s.' }
  };

  FF.START_COINS = 40;
  FF.START_LAYOUT = {
    house: [6, 6],
    market: [12, 6],
    silo: [12, 12],
    plots: [[8, 9], [9, 9], [10, 9], [8, 10], [9, 10], [10, 10]]
  };
})(window.FF);
