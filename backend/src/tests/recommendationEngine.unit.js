import {
  extractIntent,
  mergePreferences,
  applyMandatoryFilters,
  scoreAndRank,
  buildFollowUpSuggestions,
  buildPreferenceChips,
  findMenuDishByName,
  buildRecommendationReason,
} from '../services/recommendationEngine.js';

const categoryMap = new Map([
  ['grill', { _id: 'grill', name: 'On the Grills', slug: 'on-the-grills' }],
  ['rice', { _id: 'rice', name: 'Rice Pot', slug: 'rice-pot' }],
  ['dessert', { _id: 'dessert', name: 'Desserts', slug: 'desserts' }],
  ['salad', { _id: 'salad', name: 'Salads', slug: 'sulta-salads' }],
]);

const items = [
  {
    _id: { toString: () => 'mandi' },
    name: 'Chicken Mandi',
    isVeg: false,
    isActive: true,
    isAvailable: true,
    price: 480,
    categoryId: { toString: () => 'rice' },
    flavours: ['mild'],
    preparationMethods: ['slow-cooked'],
    characteristics: ['rich', 'filling'],
    ingredients: ['chicken', 'rice'],
    badges: ['chef_choice'],
    tags: [],
    mealRole: 'main',
    description: 'Slow-cooked Arabic rice',
    totalRatings: 4,
    averageRating: 4.6,
  },
  {
    _id: { toString: () => 'kebab' },
    name: 'Lamb Kebab',
    isVeg: false,
    isActive: true,
    isAvailable: true,
    price: 320,
    categoryId: { toString: () => 'grill' },
    flavours: ['spicy', 'smoky'],
    preparationMethods: ['grilled'],
    characteristics: ['filling'],
    ingredients: ['lamb'],
    badges: ['popular'],
    tags: ['kebab'],
    mealRole: 'main',
    description: 'Charcoal grilled kebab',
    totalRatings: 0,
    averageRating: 0,
  },
  {
    _id: { toString: () => 'taouk' },
    name: 'Chicken Taouk',
    isVeg: false,
    isActive: true,
    isAvailable: true,
    price: 340,
    categoryId: { toString: () => 'grill' },
    flavours: ['spicy'],
    preparationMethods: ['grilled'],
    characteristics: ['filling'],
    ingredients: ['chicken'],
    badges: ['chef_choice'],
    tags: [],
    mealRole: 'main',
    description: 'Grilled chicken taouk',
    totalRatings: 2,
    averageRating: 4.2,
  },
  {
    _id: { toString: () => 'fattoush' },
    name: 'Fattoush Salad',
    isVeg: true,
    isActive: true,
    isAvailable: true,
    price: 280,
    categoryId: { toString: () => 'salad' },
    flavours: ['tangy'],
    preparationMethods: [],
    characteristics: ['light', 'healthy'],
    ingredients: ['vegetables'],
    badges: [],
    tags: ['light'],
    mealRole: 'starter',
    description: 'Light fresh salad',
    totalRatings: 0,
    averageRating: 0,
  },
  {
    _id: { toString: () => 'baklava' },
    name: 'Baklava',
    isVeg: true,
    isActive: true,
    isAvailable: true,
    price: 220,
    categoryId: { toString: () => 'dessert' },
    flavours: ['sweet'],
    preparationMethods: ['baked'],
    characteristics: ['rich'],
    ingredients: ['nuts', 'pastry'],
    badges: ['special'],
    tags: [],
    mealRole: 'dessert',
    description: 'Sweet pastry',
    allergens: ['nuts'],
    totalRatings: 1,
    averageRating: 5,
  },
  {
    _id: { toString: () => 'unavailable' },
    name: 'Hidden Grill',
    isVeg: false,
    isActive: true,
    isAvailable: false,
    price: 200,
    categoryId: { toString: () => 'grill' },
    flavours: ['spicy'],
    preparationMethods: ['grilled'],
    characteristics: [],
    ingredients: ['chicken'],
    badges: ['chef_choice'],
    tags: [],
    mealRole: 'main',
    description: '',
  },
];

let passed = 0;
let failed = 0;

const assert = (condition, title, details = '') => {
  if (condition) {
    passed += 1;
    console.log(`✅ ${title}`);
  } else {
    failed += 1;
    console.error(`❌ ${title}${details ? ` — ${details}` : ''}`);
  }
};

const similar = extractIntent('Recommend something similar to Chicken Mandi.', {}, [], items);
assert(similar.kind === 'similar' && similar.referenceDish?.name === 'Chicken Mandi', 'Intent: similar to Chicken Mandi');

const grilled = extractIntent('Show me grilled meat specials and kebabs.', {}, [], items);
assert(grilled.kind === 'grilled' && grilled.preparationMethods.includes('grilled'), 'Intent: grilled meat and kebabs');
assert(grilled.kind !== 'chef', 'Grilled request is not classified as chef recommendations');

const chef = extractIntent("What are the chef's top recommendations?", {}, [], items);
assert(chef.kind === 'chef', 'Intent: chef recommendations');

const spicy = extractIntent('I want something spicy.', {}, [], items);
assert(spicy.kind === 'spicy' && spicy.flavours.includes('spicy'), 'Intent: spicy discovery');

const vegBudget = extractIntent('Show me vegetarian dishes under ₹350.', {}, [], items);
assert(vegBudget.foodType === 'veg' && vegBudget.maxPrice === 350, 'Intent: vegetarian under 350');

const lightSpicy = extractIntent('I want something light but spicy.', {}, [], items);
assert(lightSpicy.flavours.includes('spicy') && lightSpicy.characteristics.includes('light'), 'Intent: light and spicy together');

const likeNotSimilar = extractIntent('I would like spicy food.', {}, [], items);
assert(likeNotSimilar.kind !== 'similar', '"I would like" is not treated as a similar-dish request');

const pairing = extractIntent('What goes well with Chicken Mandi?', {}, [], items);
assert(pairing.kind === 'pairing' && pairing.referenceDish?.name === 'Chicken Mandi', 'Intent: pairing with Chicken Mandi');

const compare = extractIntent('Compare Chicken Mandi and Baklava', {}, [], items);
assert(compare.kind === 'compare' && compare.compareDishNames.length === 2, 'Intent: dish comparison');

const cheaper = extractIntent('Anything cheaper?', {}, [], items);
assert(cheaper.lowerBudgetFactor === 0.8, 'Intent: cheaper follow-up');

const missing = findMenuDishByName('Butter Chicken', items);
assert(!missing.match && missing.closest.length >= 0, 'Unknown dish is not invented as a menu match');

let prefs = mergePreferences({}, extractIntent('Show me grilled dishes.', {}, [], items));
prefs = mergePreferences(prefs, extractIntent('Make it spicy.', {}, [], items));
prefs = mergePreferences(prefs, extractIntent('Under ₹350.', {}, [], items));
assert(
  prefs.preparationMethods.includes('grilled') && prefs.flavours.includes('spicy') && prefs.maxPrice === 350,
  'Multi-preference merge keeps grilled + spicy + budget'
);

prefs = mergePreferences(prefs, extractIntent('Make it Veg.', {}, [], items));
assert(prefs.foodType === 'veg' && prefs.flavours.includes('spicy') && prefs.maxPrice === 350, 'Changing diet does not clear other preferences');

const filtered = applyMandatoryFilters(items, prefs, categoryMap);
assert(
  filtered.every((i) => i.isVeg && i.price <= 350 && i.isAvailable !== false),
  'Hard filters: veg, budget, availability',
  filtered.map((i) => i.name).join(', ')
);
assert(
  filtered.every((i) => i.isAvailable !== false),
  'Unavailable dishes are excluded'
);

const grillPrefs = mergePreferences({}, grilled);
const grillFiltered = applyMandatoryFilters(items, grillPrefs, categoryMap);
assert(
  grillFiltered.length > 0 && grillFiltered.every((i) => (i.preparationMethods || []).includes('grilled')),
  'Grilled intent returns grilled dishes only',
  grillFiltered.map((i) => i.name).join(', ')
);

const chefPrefs = mergePreferences({}, chef);
const chefScored = scoreAndRank(
  items.filter((i) => i.isAvailable !== false && i.badges?.includes('chef_choice')),
  chefPrefs,
  null,
  categoryMap,
  'chef'
);
assert(
  chefScored.every((s) => s.item.badges.includes('chef_choice')),
  'Chef scoring uses chef_choice badges only'
);

const similarScored = scoreAndRank(
  items.filter((i) => i.name !== 'Chicken Mandi' && i.isAvailable !== false),
  { kind: 'similar' },
  items[0],
  categoryMap,
  'similar'
);
similarScored.sort((a, b) => b.score - a.score);
assert(similarScored[0].matchReason.toLowerCase().includes('similar'), 'Similar dishes include an explanation');

const chips = buildPreferenceChips(prefs);
assert(chips.some((c) => c.label.includes('350')) && chips.some((c) => /spicy/i.test(c.label)), 'Preference chips are generated');

const followGrilled = buildFollowUpSuggestions({
  kind: 'grilled',
  preferences: { preparationMethods: ['grilled'] },
  hasMore: true,
  dishes: [{ _id: 1 }, { _id: 2 }],
});
assert(
  followGrilled.includes('More grilled options') && followGrilled.includes('Compare these dishes') && !followGrilled.includes('More desserts'),
  'Grilled follow-ups are relevant'
);

const followDessert = buildFollowUpSuggestions({
  kind: 'dessert',
  preferences: { categories: ['desserts'] },
  hasMore: true,
  dishes: [{ _id: 1 }],
});
assert(followDessert.includes('More desserts') && !followDessert.includes('Extra spicy'), 'Dessert follow-ups are relevant');

const reason = buildRecommendationReason({
  item: items[1],
  preferences: { preparationMethods: ['grilled'], flavours: ['spicy'] },
  kind: 'grilled',
  categoryMap,
});
assert(/grilled/i.test(reason) && /spicy/i.test(reason), 'Recommendation reason uses verified preferences');

console.log(`\nUnit tests: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
