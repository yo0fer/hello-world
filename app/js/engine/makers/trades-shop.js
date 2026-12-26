// Learners: this folder describes how invented clients are put together. Reading on would spoil them for you.
//
// Trades that live from people who come back. Everything here is what anybody could learn from their window.
export const SHOPS = {
  coffee: {
    industry: 'Coffee roaster', names: ['{last} Coffee', 'Slow Bell Coffee', 'Water Street Roasters', 'Third Shift Coffee', 'Paper Crane Coffee'], prop: 'bike', search: 'good coffee', customers: 'customers', seniorRole: 'Roaster', item: 'a pound of the dark one', often: 'every two or three weeks', arrival: 'Guatemala roast', arrivalEs: 'el café nuevo de Guatemala', group: 'the farmers market', event: 'tasting', shelf: 'beans', costLine: 'Green coffee and packaging',
    order: { median: 34, sigma: 0.42 }, every: { median: 24, sigma: 0.4 }, margin: 0.52, count: 2300, fresh: 74,
  },
  garden: {
    industry: 'Garden center', names: ['{last} Gardens', 'Blue Shed Nursery', 'Early Frost Garden Center', 'Two Trowels', 'Hollyhock Nursery'], prop: 'plant', search: 'a garden center', customers: 'customers', seniorRole: 'Head of the greenhouse', item: 'three trays of something that blooms', often: 'every month, from March to November', arrival: 'climbing rose', arrivalEs: 'el rosal trepador nuevo', group: 'the garden club', event: 'pruning class', shelf: 'plants', costLine: 'Plants and supplies',
    order: { median: 61, sigma: 0.45 }, every: { median: 34, sigma: 0.4 }, margin: 0.44, count: 2300, fresh: 64,
  },
  yarn: {
    industry: 'Yarn shop', names: ['{last} Yarns', 'The Loose Thread', 'Cast On', 'Knit Happens', 'Warm Hands Yarn Shop'], prop: 'bench', search: 'a yarn shop', customers: 'customers', seniorRole: 'Teaches the classes', item: 'wool for the next sweater', often: 'about once a month', arrival: 'sock yarn', arrivalEs: 'el hilo nuevo para calcetines', group: 'the library', event: 'Thursday circle', shelf: 'yarn', costLine: 'Yarn and supplies',
    order: { median: 47, sigma: 0.45 }, every: { median: 32, sigma: 0.4 }, margin: 0.48, count: 2400, fresh: 66,
  },
  cheese: {
    industry: 'Cheese shop', names: ['{last}’s Cheese', 'The Rind', 'Cellar Door Cheese', 'Milk & Mortar', 'Good Wedge'], prop: 'bread', search: 'a cheese shop', customers: 'customers', seniorRole: 'Behind the counter the longest', item: 'the sharp cheddar and a baguette', often: 'every other Friday', arrival: 'alpine cheese', arrivalEs: 'el queso nuevo de montaña', group: 'the wine bar next door', event: 'tasting', shelf: 'cheese', costLine: 'Cheese and packaging',
    order: { median: 43, sigma: 0.45 }, every: { median: 25, sigma: 0.4 }, margin: 0.42, count: 2300, fresh: 72,
  },
  books: {
    industry: 'Bookshop', names: ['{last} Books', 'The Dog-Eared Page', 'Second Story Books', 'Marginalia', 'Rainy Day Books'], prop: 'bench', search: 'a bookshop', customers: 'customers', seniorRole: 'Bookseller', item: 'a crime novel, never the first one of a series', often: 'every month', arrival: 'mystery by the author from down the street', arrivalEs: 'la novela nueva del autor del barrio', group: 'the high school', event: 'reading', shelf: 'books', costLine: 'Books and gifts',
    order: { median: 38, sigma: 0.5 }, every: { median: 28, sigma: 0.42 }, margin: 0.42, count: 2700, fresh: 78,
  },
  hobby: {
    industry: 'Hobby shop', names: ['{last}’s Hobby Shop', 'Lucky Dice', 'The Paint Rack', 'Meeple Street', 'Small Scale Hobbies'], prop: 'keys', search: 'a hobby shop', customers: 'customers', seniorRole: 'Runs the game nights', item: 'paint, glue and one more model than planned', often: 'every three or four weeks', arrival: 'train set', arrivalEs: 'el tren nuevo', group: 'the community center', event: 'game night', shelf: 'models and games', costLine: 'Games, models and paint',
    order: { median: 45, sigma: 0.5 }, every: { median: 27, sigma: 0.42 }, margin: 0.42, count: 2300, fresh: 68,
  },
};
