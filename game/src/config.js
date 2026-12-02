// Wrenhollow Garden — tuning, crops and season constants.
// One clear job: every number the game balances on lives here, so a reader
// can see the economy (seed price, days to grow, sale price) in one place.
//
// DEPTH (lesson from the Ember Isle final): a thin game gets screened out,
// so this garden is countable everywhere — 12 named crops, 4 tools, 3
// upgrades, 3 named pests, 5 named weather kinds, a 28-day season.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SEASON_DAYS = 28;
export const SEASON_NAME = 'Spring';
export const GOAL_COINS = 400;
export const STAR_LINES = [150, 250, 400]; // 1, 2, 3 stars at the fair
export const START_COINS = 40;
export const PLOT_COUNT = 8;
export const PLOT_COLS = 4;
export const PLOT_ROWS = 2;

// Soil moisture 0..100. A crop only grows overnight when its bed is at or
// above its thirst line, so water genuinely carries between days.
export const MOISTURE_START = 55;
export const WATER_CAN_ADD = 60;
export const COPPER_CAN_ADD = 95;
export const WEATHER_MOISTURE = { sun: -25, cloud: -12, rain: 45, heat: -40, storm: 45 };
export const WEED_DRAIN = 15;
export const WEED_CHANCE_PER_DAWN = 0.3;
export const APHID_CHANCE_PER_DAWN = 0.25;
export const CROW_CHANCE_PER_DAWN = 0.2;
export const SLUG_CHANCE_PER_DAWN = 0.15;

// Growth stages shown on the plants: 0 sown, 1 sprout, 2 young, 3 maturing,
// 4 ready to harvest. A crop's stage is its grown days mapped onto these.
export const STAGE_COUNT = 5;

// id, name, seed price, days to mature, sale price, thirst line, colours.
// Twelve crops on deliberately different schedules: fast cash (radish),
// steady earners (lettuce, pea), mid-season (tomato, strawberry) and the
// long season-finale crops (pumpkin, sunflower) you must plant early.
export const CROPS = [
  {
    id: 'radish', name: 'Button Radish', short: 'Radish',
    seedPrice: 3, daysToGrow: 2, sellPrice: 8, thirst: 25,
    leaf: '#3f9e4d', leafDark: '#2c7a38', fruit: '#d93a4e', fruitDark: '#a82638',
    blurb: 'Fast cash. Ready in 2 days.',
  },
  {
    id: 'lettuce', name: 'Butterleaf Lettuce', short: 'Lettuce',
    seedPrice: 5, daysToGrow: 3, sellPrice: 14, thirst: 25,
    leaf: '#7cc24a', leafDark: '#5a9c33', fruit: '#a8d94e', fruitDark: '#7fb32e',
    blurb: 'Leafy and reliable.',
  },
  {
    id: 'starpetal', name: 'Starpetal Bloom', short: 'Starpetal',
    seedPrice: 4, daysToGrow: 3, sellPrice: 16, thirst: 25,
    leaf: '#4d8f5a', leafDark: '#356b40', fruit: '#b678e8', fruitDark: '#8a4fc0',
    blurb: 'A flower the bees love.',
  },
  {
    id: 'pea', name: 'Sweetpea Pod', short: 'Sweetpea',
    seedPrice: 6, daysToGrow: 3, sellPrice: 17, thirst: 25,
    leaf: '#58a34e', leafDark: '#3c7a36', fruit: '#8fd14f', fruitDark: '#5da32e',
    blurb: 'Climbs high, pods in 3 days.',
  },
  {
    id: 'onion', name: 'Moon Onion', short: 'Onion',
    seedPrice: 6, daysToGrow: 4, sellPrice: 19, thirst: 30,
    leaf: '#6fae5f', leafDark: '#4c8a44', fruit: '#f2ead8', fruitDark: '#d8cbb0',
    blurb: 'Pale bulbs, patient roots.',
  },
  {
    id: 'carrot', name: 'Ember Carrot', short: 'Carrot',
    seedPrice: 7, daysToGrow: 4, sellPrice: 20, thirst: 30,
    leaf: '#4da24f', leafDark: '#357a3a', fruit: '#f07f2e', fruitDark: '#c85f16',
    blurb: 'Sweet roots, four days.',
  },
  {
    id: 'strawberry', name: 'Wild Strawberry', short: 'Strawberry',
    seedPrice: 9, daysToGrow: 5, sellPrice: 30, thirst: 30,
    leaf: '#4d9e52', leafDark: '#35703a', fruit: '#e83a5a', fruitDark: '#b32440',
    blurb: 'Red jewels, five days.',
  },
  {
    id: 'tomato', name: 'Sunplum Tomato', short: 'Tomato',
    seedPrice: 10, daysToGrow: 5, sellPrice: 32, thirst: 40,
    leaf: '#3e8f46', leafDark: '#2b6b32', fruit: '#e8442e', fruitDark: '#b32a18',
    blurb: 'Thirsty, but pays well.',
  },
  {
    id: 'cabbage', name: 'Emerald Cabbage', short: 'Cabbage',
    seedPrice: 12, daysToGrow: 6, sellPrice: 38, thirst: 35,
    leaf: '#6fbf6a', leafDark: '#4c8f4a', fruit: '#9ed68a', fruitDark: '#6fae5c',
    blurb: 'A big green head, six days.',
  },
  {
    id: 'corn', name: 'Golden Corn', short: 'Corn',
    seedPrice: 14, daysToGrow: 7, sellPrice: 48, thirst: 35,
    leaf: '#5da24e', leafDark: '#3f7a36', fruit: '#f2c230', fruitDark: '#c99a1d',
    blurb: 'Tall stalks, golden cobs.',
  },
  {
    id: 'pumpkin', name: 'Moon Pumpkin', short: 'Pumpkin',
    seedPrice: 15, daysToGrow: 8, sellPrice: 62, thirst: 40,
    leaf: '#4c9a4f', leafDark: '#35703a', fruit: '#f2a03d', fruitDark: '#cf7d1d',
    blurb: 'The season finale. Plant early!',
  },
  {
    id: 'sunflower', name: 'Sun Giant Sunflower', short: 'Sunflower',
    seedPrice: 12, daysToGrow: 9, sellPrice: 70, thirst: 40,
    leaf: '#5a9e4c', leafDark: '#3e7a36', fruit: '#f2c230', fruitDark: '#8a5a1d',
    blurb: 'Nine days to a giant.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const START_SEEDS = {
  radish: 4, lettuce: 2, starpetal: 2, pea: 1, onion: 0, carrot: 1,
  strawberry: 0, tomato: 0, cabbage: 0, corn: 0, pumpkin: 0, sunflower: 0,
};

// Named pests, each with its own behaviour and counter.
export const PESTS = {
  aphids: { name: 'Aphids', verb: 'spray them off', blurb: 'Aphids stop growth. Spray!' },
  crow: { name: 'Crow', verb: 'scarecrow stops them', blurb: 'Crows steal ripe crops.' },
  slug: { name: 'Slug', verb: 'gone by dawn', blurb: 'Slugs eat young sprouts.' },
  weed: { name: 'Weed', verb: 'pull it out', blurb: 'Weeds drink 15 water a day.' },
};

// Named weather kinds shown on the season calendar.
export const WEATHER = {
  sun: { label: 'Sunny', icon: 'sun' },
  cloud: { label: 'Cloudy', icon: 'cloud' },
  rain: { label: 'Gentle Rain', icon: 'rain' },
  heat: { label: 'Heatwave', icon: 'heat' },
  storm: { label: 'Spring Storm', icon: 'storm' },
};

// Tools: hand plants/harvests/pulls, can waters, spray clears aphids,
// shovel clears a crop or a weed. Upgrades are bought in the shop.
export const TOOLS = [
  { id: 'hand', name: 'Hand', key: 'E', blurb: 'plant · harvest' },
  { id: 'can', name: 'Watering Can', key: 'W', blurb: 'water +60' },
  { id: 'spray', name: 'Bug Spray', key: 'R', blurb: 'clear aphids' },
  { id: 'shovel', name: 'Shovel', key: 'T', blurb: 'dig up a crop' },
];

export const UPGRADES = [
  { id: 'copperCan', name: 'Copper Can', price: 70, blurb: 'Waters +95 instead of +60' },
  { id: 'scarecrow', name: 'Scarecrow', price: 45, blurb: 'Crows never steal your crops' },
  { id: 'compost', name: 'Compost Bag', price: 8, blurb: 'A planted crop grows +1 day at once' },
];

// Layout of the garden beds inside the 1280x720 view.
export const GARDEN = {
  x: 228, y: 116, bedW: 194, bedH: 200, gapX: 16, gapY: 14,
};
export const PANEL_LEFT = { x: 12, y: 110, w: 208, h: 490 };
export const PANEL_RIGHT = { x: 1060, y: 110, w: 208, h: 490 };
export const TOOLBAR = { x: 12, y: 608, w: 1256, h: 100 };
export const CALENDAR = { x: 12, y: 60, w: 1256, h: 44 };

export const PALETTE = {
  skyTop: '#aee3f5', skyBottom: '#e8f7dd',
  skyGoldenTop: '#ffd98a', skyGoldenBottom: '#ffeec2',
  skyRainTop: '#9fb8c8', skyRainBottom: '#cfe0d8',
  grass: '#79bd58', grassDark: '#5da342', grassLight: '#93cf6e',
  soil: '#6b4a2f', soilDry: '#8a6a48', soilWet: '#4e3421',
  wood: '#8a5a33', woodDark: '#6b4423',
  panel: '#fff8e7', panelEdge: '#c9a86a',
  ink: '#3a2a18', inkSoft: '#6b543a',
  gold: '#f2b234', goldDark: '#c78d1d',
  cream: '#fffdf4',
};
