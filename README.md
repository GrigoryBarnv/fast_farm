# Fast Farming

A browser farm game where nothing takes long: the slowest crop is ready in one minute. Plant, harvest, raise animals, process goods, sell them, level up, and buy the land around the farm.

**Play it:** [https://grigorybarnv.github.io/fast_farm/](https://grigorybarnv.github.io/fast_farm/)

Three.js, vanilla JavaScript, viewed from above. No install and no account. Progress is saved in this browser. **New game** asks you to confirm, then starts over.

## How to play locally

1. Open this folder.
2. Double-click `index.html`.
3. Read the short help screen and click **Start farming**.

Three.js is already included in `lib/three.min.js` (r128, MIT). The page does not need a server.

## Controls

| Input | Action |
| --- | --- |
| Left click | Plant, harvest, feed, collect, open a building, place a building, select land for sale |
| Right-drag, or middle-drag | Move the camera |
| WASD or arrow keys | Move the camera |
| Mouse wheel | Zoom |
| 1–5 | Pick wheat, carrot, corn, potato, pumpkin |
| B | Build menu |
| M | Market |
| H | Help |
| Esc | Cancel placement, or close a panel |

The bottom bar shows the selected crop, how long it grows, the seed price, and the sell price. Locked crops show which level they need.

## What you start with

- **40 coins**
- **Ben** and **Mia**, the two workers
- A **farmhouse**, a **market stall**, and a **silo** (these are already built and cannot be moved)
- **6 field plots**
- **Auto-replant** and **Auto-produce** switched on
- The center of the map. Eight zones around it are for sale

The barn on the left lists everything you are holding. Coins, level, and the XP bar are in the top bar.

Markers above a plot or pen:

- **Yellow** — crop is ready, or animal goods are ready to collect
- **Orange** — animals are hungry
- **Pale** — a worker is already on the way

## What is in the game

### Crops

Click an empty plot to plant the selected crop. A worker walks over and plants it (half a second of work, plus the walk). Click a plot with a yellow marker to harvest. With auto-replant on, the same crop is sown again if you can pay for the seeds.

| Crop | Unlocks | Grows | Seed | Sells for | Profit per harvest |
| --- | --- | --- | --- | --- | --- |
| Wheat | Level 1 | 5 s | 2 | 4 | 2 |
| Carrot | Level 1 | 10 s | 4 | 10 | 6 |
| Corn | Level 2 | 20 s | 8 | 22 | 14 |
| Potato | Level 3 | 35 s | 14 | 40 | 26 |
| Pumpkin | Level 5 | 60 s | 24 | 72 | 48 |

Profit per harvest is the sell price minus the seed you pay to replant. Longer crops pay more per worker trip. Wheat is only the right crop when you are short on coins, or when a bakery or chickens need it.

### Workers

Only **Ben** and **Mia** work the farm. They plant, harvest, carry feed, and build. They share one queue, so only two jobs happen at once. A third construction site, harvest, or feeding waits.

Walking is most of the delay. Buying faster shoes speeds **both** workers.

| Upgrade | Cost | Walk speed |
| --- | --- | --- |
| Bare feet (start) | — | 6 |
| Running shoes | 70 | 8 |
| Work boots | 180 | 10 |
| Speed skates | 400 | 12.5 |

Crop growth, animal production, and workshop crafting do **not** use a worker. Only planting, harvesting, feeding, and building do.

### Animals

Build a pen, buy animals, then feed them crops you grew. One feeding covers every animal in that pen. When the timer ends, each animal leaves one product. Click the pen (or **Collect**) to put it in the barn.

| Animal | Pen | Pen cost | Holds | Animal cost | Feed | Makes | Time | Sells for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Chicken | Chicken coop (level 1) | 45 | 4 | 15 | 2 wheat | Egg | 7 s | 9 |
| Cow | Cow barn (level 2) | 90 | 3 | 45 | 2 corn | Milk | 14 s | 42 |
| Sheep | Sheep pen (level 4) | 110 | 3 | 60 | 3 carrots | Wool | 18 s | 34 |
| Pig | Pigsty (level 4) | 130 | 3 | 55 | 2 potatoes | Truffle | 12 s | 62 |
| Goat | Goat pen (level 6) | 150 | 3 | 65 | 2 carrots | Goat milk | 10 s | 52 |

Feed is per animal. A full coop of 4 chickens needs 8 wheat. A full goat pen needs 6 carrots.

### Workshops

Workshops run by themselves. They do not take Ben or Mia after the building is finished. **Auto-produce** starts a batch only when a spare batch of ingredients is still in the barn (you need twice the recipe). You can also press **Start** as soon as you have one batch.

| Workshop | Unlocks | Cost | Build time | Recipe | Sells for |
| --- | --- | --- | --- | --- | --- |
| Bakery | Level 1 | 80 | 8 s | 3 wheat → bread | 20 |
| Kitchen | Level 2 | 100 | 8 s | 3 eggs → omelette | 34 |
| Popcorn cart | Level 3 | 120 | 9 s | 3 corn → popcorn | 76 |
| Dairy | Level 4 | 200 | 11 s | 2 milk → cheese | 118 |
| Loom | Level 5 | 220 | 11 s | 2 wool → sweater | 96 |

Field plots cost **12** coins and take **2 seconds** to build.

### Market

Open the stall in the world, or press **M**.

- **Sell goods** — sell 1, or sell all, at the prices above.
- **Orders** — three orders are always up. Deliver the goods for about **1.6×** the normal price, plus 5 XP. A new order replaces the one you deliver.

Orders are drawn from goods the farm has already "seen". At the start that includes every crop, even ones you have not unlocked yet. Animal goods and crafted goods join the list the first time you obtain them.

**Golden market** doubles normal sales. It does not change order rewards. During those 15 seconds, selling is better than delivering (2× beats 1.6×). The rest of the time, fill orders you can actually make.

### Land

The ring around the starter farm is for sale. Click the grass or the sign, then **Buy this land**. You cannot build on it before that. The outer edge of the map is scenery and is not for sale.

| Zone | Price | Space |
| --- | --- | --- |
| North meadow | 60 | 32 cells |
| South meadow | 80 | 32 cells |
| West field | 100 | 32 cells |
| East field | 120 | 32 cells |
| North-west corner | 140 | 16 cells |
| North-east corner | 160 | 16 cells |
| South-west corner | 180 | 16 cells |
| South-east corner | 200 | 16 cells |

Buying every zone costs **1040** coins. Buy the cheapest one that touches your farm, and only when the land you already own is full of plots and buildings.

### Levels and abilities

Everything you do gives XP. The bar to the next level is `30 + 25 × your current level` (55 XP to reach level 2, then 80, 105, 130, 155, …).

| Action | XP |
| --- | --- |
| Plant a crop | 1 |
| Harvest, feed, or collect | 2 |
| Finish a workshop batch | 3 |
| Deliver an order | 5 |
| Finish a building | 8 |

| Ability | Unlocks | Cooldown | Effect |
| --- | --- | --- | --- |
| Rush | Level 2 | 60 s | Workers move and work twice as fast for 10 s |
| Rain | Level 3 | 90 s | Every growing crop is ready immediately |
| Fertilizer | Level 4 | 90 s | Each harvest gives one extra crop for 20 s |
| Golden market | Level 5 | 120 s | Everything you sell is worth double for 15 s |

Press **Use** on the Abilities card. A locked ability shows the level it needs.

## Strategy

The limit is the two workers, not the clock. Growth and crafting happen while Ben and Mia are busy. Coins per harvest matter more than coins per second once you have more plots than they can visit.

### Opening (level 1, 40 coins)

1. Leave **Auto-replant** on.
2. Select **carrot** (key 2) and plant all 6 plots. That costs 24 coins and leaves 16. Carrots pay 6 coins per harvest. Wheat pays 2, so use wheat only when you cannot afford carrot seeds, or when the bakery needs it.
3. When a yellow marker appears, click it. Sell carrots, or deliver an order that asks for carrots or wheat. Ignore orders for corn, potato, or pumpkin until you unlock them. You cannot cancel an order, but the other two slots still pay.
4. Spend the first coins on **more plots** (12 each), close to the plots you already have, so walks stay short. One plot is also 8 XP, which helps you level.
5. Do not start a long building while a row of crops is ready. Jobs run in the order you clicked them. If both workers are hammering, ripe crops sit there earning nothing.
6. Buy the **bakery** (80) once you have a wheat plot feeding it. Three wheat sell for 12. One bread sells for 20. The oven works without a worker.
7. Buy **running shoes** (70) early. A shorter walk is worth more than another animal at this stage.

A good first layout is four carrot plots and two wheat plots: carrots for coins, wheat for bread.

### Level 2–3

- **Rush** (level 2) is the ability to press whenever the queue is long. The cooldown is only a minute.
- Unlock **corn** and switch most plots to it (14 coins profit per harvest). Keep a little wheat for the bakery.
- Build a **cow barn** and, as soon as you can, the **dairy**. Two corn sold raw are 44 coins, and one milk is only 42, so raw milk loses money. Two milk (four corn, worth 88) become **cheese** worth 118. That is the first strong production chain: corn → cows → dairy → cheese.
- The **kitchen** is weaker than it looks. Six wheat become two bread (40 coins) or, via chickens and the kitchen, one omelette (34). Eggs themselves are almost a wash: two wheat sell for 8, one egg sells for 9. Chickens are fine for orders that ask for eggs. They are a poor coin engine.
- **Popcorn** is a small bump: three corn sell for 66, popcorn sells for 76. Corn is better fed to cows. Build the cart only when an order wants popcorn.
- **Rain** (level 3) finishes every crop at once. Use it when many plots are mid-growth, then harvest the wave.
- Buy **North meadow** (60) when the starter grass is full. Then South, West, and East, in that price order.

### Level 4–5

- **Fertilizer** then **Rain** is the best combo. Fertilizer adds one extra item to every harvest for 20 seconds, and Rain makes the whole field ready so both workers can collect the bonus before it ends. Press **Rush** during that burst.
- **Potatoes** (level 3) and then **pumpkins** (level 5) are the best raw crops. A pumpkin harvest is 48 coins after the seed. Fill most plots with the best crop you have unlocked.
- **Sheep → loom** is worth it. Three carrots become wool at only +4 coins, but two wool (six carrots, worth 60) become a **sweater** worth 96. Sell sweaters, not raw wool, unless an order asks for wool.
- **Pigs are a trap** if you sell truffles at the stall. Two potatoes sell for 80. One truffle sells for 62. Feed pigs only when an order pays the 1.6× bonus (about 99 coins), which finally beats the potatoes.
- **Golden market** (level 5): stop selling for a while. Pile up cheese, pumpkins, sweaters, and goat milk. Press the ability and sell the pile. Do not deliver orders during those 15 seconds. Selling pays double. Orders pay 1.6×.

### Level 6 and the full farm

- **Goats** are the best animals. Two carrots sell for 20. Goat milk sells for 52, in 10 seconds, and there is no workshop you are waiting on. A full pen of three is the priority once the goat pen unlocks. Keep carrot plots just for them.
- Keep one wheat plot (or a small patch) for the bakery. Keep corn for the cheese chain. Put everyone else on pumpkins.
- Workshops should stay on **Auto-produce** so a spare batch remains for orders.
- Buy the four corners only after the meadows and fields are planted. Empty land does not earn coins.
- Speed skates (400) are the last upgrade to rush. Buy them before the expensive corners if workers are still spending their time walking.
- Place new buildings while crops are growing, not while yellow markers are up.

### What to sell, in short

| Goods | What to do |
| --- | --- |
| Carrots, corn, potatoes, pumpkins | Sell, or deliver if the order is ready. Keep carrots for goats and corn for cows |
| Wheat | Turn into bread, then sell the bread |
| Eggs | Fill an order, or skip chickens |
| Milk | Turn into cheese. Do not sell raw milk |
| Wool | Turn into sweaters |
| Truffles | Only for orders |
| Goat milk, cheese, bread, sweaters, pumpkins | Best things to hold for Golden market |
| Any order you can fill, outside Golden market | Deliver it. The bonus is about 60% |

## Files

- `index.html` — page and layout
- `style.css` — interface
- `js/data.js` — crops, prices, animals, buildings, land, abilities
- `js/game.js` — rules, workers, saving
- `js/models.js` — 3D models
- `js/world.js` — ground, trees, pond, clouds
- `js/ui.js` — panels, market, help
- `js/main.js` — camera, mouse, keyboard, save loop
- `lib/three.min.js` — Three.js r128 (MIT)
