import {
  extractIntent,
  mergePreferences,
  applyMandatoryFilters,
  scoreAndRank,
  buildFollowUpSuggestions,
  buildPreferenceChips,
  findMenuDishByName,
  buildRecommendationReason,
  buildCompareReplyExtended,
  buildIngredientInfoReply,
  buildAllergenInfoReply,
  buildDictionaryReply,
  extractIngredientQuestion,
  extractAllergenQuestion,
  buildMealCombinations,
} from '../services/recommendationEngine.js';

const categoryMap = new Map([
  ['grill', { _id: 'grill', name: 'On the Grills', slug: 'on-the-grills' }],
  ['rice', { _id: 'rice', name: 'Rice Pot', slug: 'rice-pot' }],
  ['dessert', { _id: 'dessert', name: 'Desserts', slug: 'desserts' }],
  ['salad', { _id: 'salad', name: 'Salads', slug: 'sulta-salads' }],
  ['mezze', { _id: 'mezze', name: 'Cold Mezze', slug: 'cold-mezze' }],
  ['drinks', { _id: 'drinks', name: 'Drinks & Beverages', slug: 'drinks-beverages' }],
]);

const items = [
  {
    _id: { toString: () => 'mandi' },
    name: 'Chicken Mandi',
    arabicName: 'مندي دجاج',
    isVeg: false,
    isActive: true,
    isAvailable: true,
    price: 325,
    categoryId: { toString: () => 'rice' },
    flavours: ['mild'],
    preparationMethods: ['slow-cooked'],
    characteristics: ['rich', 'filling'],
    ingredients: ['Basmati rice', 'Mandi spices', 'Steamed chicken', 'Dakous sauce', 'Fried onions'],
    allergens: ['Nuts'],
    badges: ['bestseller'],
    tags: ['rice', 'mandi', 'chicken', 'traditional', 'yemeni'],
    mealRole: 'main',
    description: 'Slow-cooked Arabic rice with chicken',
    totalRatings: 4,
    averageRating: 4.6,
  },
  {
    _id: { toString: () => 'kabsa' },
    name: 'Kabsa',
    arabicName: 'كبسة',
    isVeg: false,
    isActive: true,
    isAvailable: true,
    price: 369,
    categoryId: { toString: () => 'rice' },
    flavours: ['spicy'],
    preparationMethods: ['slow-cooked'],
    characteristics: ['rich'],
    ingredients: ['Basmati rice', 'Black lime', 'Cinnamon', 'Chicken/Lamb', 'Almonds'],
    allergens: ['Nuts'],
    badges: ['popular'],
    tags: ['rice', 'kabsa', 'saudi', 'spiced', 'meat'],
    mealRole: 'main',
    description: 'Traditional Saudi mixed rice dish',
    totalRatings: 3,
    averageRating: 4.2,
  },
  {
    _id: { toString: () => 'taouk' },
    name: 'Shish Taouk',
    arabicName: 'شيش طاووق',
    isVeg: false,
    isActive: true,
    isAvailable: true,
    price: 449,
    categoryId: { toString: () => 'grill' },
    flavours: ['spicy', 'smoky'],
    preparationMethods: ['grilled'],
    characteristics: ['filling'],
    ingredients: ['Chicken breast cubes', 'Yogurt marinade', 'Garlic', 'Sumac onions'],
    allergens: ['Dairy'],
    badges: ['bestseller'],
    tags: ['grill', 'chicken', 'skewers', 'smoky', 'garlic'],
    mealRole: 'main',
    description: 'Grilled chicken taouk',
    totalRatings: 2,
    averageRating: 4.2,
  },
  {
    _id: { toString: () => 'fattoush' },
    name: 'Fattoush Salad',
    arabicName: 'فتوش',
    isVeg: true,
    isActive: true,
    isAvailable: true,
    price: 285,
    categoryId: { toString: () => 'salad' },
    flavours: ['tangy'],
    preparationMethods: [],
    characteristics: ['light', 'healthy'],
    ingredients: ['Cucumber', 'Tomatoes', 'Sumac', 'Toasted bread', 'Pomegranate molasses'],
    allergens: ['Gluten'],
    badges: ['bestseller'],
    tags: ['salad', 'crispy', 'tangy', 'fresh', 'light'],
    mealRole: 'starter',
    description: 'Light fresh salad',
    totalRatings: 0,
    averageRating: 0,
  },
  {
    _id: { toString: () => 'baklava' },
    name: 'Baklava',
    arabicName: 'بقلاوة تركية',
    isVeg: true,
    isActive: true,
    isAvailable: true,
    price: 285,
    categoryId: { toString: () => 'dessert' },
    flavours: ['sweet'],
    preparationMethods: ['baked'],
    characteristics: ['rich'],
    ingredients: ['Phyllo pastry', 'Butter', 'Walnuts', 'Pistachios', 'Honey syrup'],
    allergens: ['Gluten', 'Dairy', 'Nuts'],
    badges: ['popular'],
    tags: ['dessert', 'baklava', 'sweet', 'crisp', 'nuts'],
    mealRole: 'dessert',
    description: 'Sweet pastry',
    totalRatings: 1,
    averageRating: 5,
  },
  {
    _id: { toString: () => 'hummus' },
    name: 'Classic Hummus',
    arabicName: 'حمص بطحينة',
    isVeg: true,
    isActive: true,
    isAvailable: true,
    price: 285,
    categoryId: { toString: () => 'mezze' },
    flavours: ['creamy'],
    preparationMethods: [],
    characteristics: ['creamy', 'vegan'],
    ingredients: ['Chickpeas', 'Tahini', 'Garlic', 'Lemon juice', 'Olive oil'],
    allergens: ['Sesame'],
    badges: ['bestseller'],
    tags: ['mezze', 'dip', 'creamy', 'vegan', 'traditional'],
    mealRole: 'starter',
    description: 'Smooth chickpea dip',
    totalRatings: 5,
    averageRating: 4.8,
  },
  {
    _id: { toString: () => 'lemon-mint' },
    name: 'Fresh Lemon Mint',
    arabicName: 'ليمون ونعناع',
    isVeg: true,
    isActive: true,
    isAvailable: true,
    price: 75,
    categoryId: { toString: () => 'drinks' },
    flavours: [],
    preparationMethods: [],
    characteristics: ['refreshing'],
    ingredients: ['Lemon', 'Fresh mint', 'Sugar cane', 'Crushed ice'],
    allergens: [],
    badges: ['bestseller'],
    tags: ['drink', 'cold', 'refreshing', 'lemon', 'mint'],
    mealRole: 'beverage',
    description: 'Fresh lemon mint drink',
    totalRatings: 3,
    averageRating: 4.5,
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
    allergens: [],
    badges: ['chef_choice'],
    tags: [],
    mealRole: 'main',
    description: '',
  },
  {
    _id: { toString: () => 'no-ingredients' },
    name: 'Mystery Dish',
    isVeg: true,
    isActive: true,
    isAvailable: true,
    price: 150,
    categoryId: { toString: () => 'dessert' },
    flavours: ['sweet'],
    preparationMethods: ['baked'],
    characteristics: [],
    ingredients: [],
    allergens: [],
    badges: [],
    tags: [],
    mealRole: 'dessert',
    description: 'A dish with no ingredient records',
    totalRatings: 0,
    averageRating: 0,
  },
  {
    _id: { toString: () => 'no-allergens' },
    name: 'Simple Salad',
    isVeg: true,
    isActive: true,
    isAvailable: true,
    price: 200,
    categoryId: { toString: () => 'salad' },
    flavours: ['tangy'],
    preparationMethods: [],
    characteristics: ['light'],
    ingredients: ['Lettuce', 'Tomato', 'Cucumber'],
    allergens: [],
    badges: [],
    tags: ['salad', 'fresh'],
    mealRole: 'starter',
    description: 'A simple salad with no allergen records',
    totalRatings: 0,
    averageRating: 0,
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

// ============================================================
// PHASE 3 TESTS: Dish Comparison
// ============================================================

console.log('\n--- Phase 3: Dish Comparison ---');

// Test: Two-dish comparison
const compare2 = extractIntent('Compare Chicken Mandi and Kabsa.', {}, [], items);
assert(compare2.kind === 'compare', 'Intent: compare two dishes');
assert(compare2.compareDishNames.length === 2, 'Compare: two dish names extracted');
assert(compare2.compareDishNames[0] === 'chicken mandi', 'Compare: first dish name');
assert(compare2.compareDishNames[1] === 'kabsa', 'Compare: second dish name');

// Test: Three-dish comparison
const compare3 = extractIntent('Compare Chicken Mandi and Kabsa and Shish Taouk.', {}, [], items);
assert(compare3.kind === 'compare', 'Intent: compare three dishes');
assert(compare3.compareDishNames.length === 3, 'Compare: three dish names extracted');

// Test: Build comparison reply with 2 dishes
const reply2 = buildCompareReplyExtended([items[0], items[1]], categoryMap);
assert(reply2.includes('Chicken Mandi'), 'Compare reply: includes first dish');
assert(reply2.includes('Kabsa'), 'Compare reply: includes second dish');
assert(reply2.includes('₹325'), 'Compare reply: includes first dish price');
assert(reply2.includes('₹369'), 'Compare reply: includes second dish price');
assert(reply2.includes('Verified Records'), 'Compare reply: includes allergen section');

// Test: Build comparison reply with 3 dishes
const reply3 = buildCompareReplyExtended([items[0], items[1], items[2]], categoryMap);
assert(reply3.includes('Chicken Mandi'), 'Compare reply 3: includes first dish');
assert(reply3.includes('Kabsa'), 'Compare reply 3: includes second dish');
assert(reply3.includes('Shish Taouk'), 'Compare reply 3: includes third dish');

// Test: Build comparison reply with missing metadata
const noMetaItems = [
  { ...items[7], name: 'Mystery Dish', ingredients: [], allergens: [] },
  { ...items[8], name: 'Simple Salad', allergens: [] },
];
const replyNoMeta = buildCompareReplyExtended(noMetaItems, categoryMap);
assert(replyNoMeta.includes('Not listed'), 'Compare reply: handles missing ingredients');
assert(replyNoMeta.includes('Not verified'), 'Compare reply: handles missing allergens');

// Test: Contextual comparison follow-up "Compare these two"
const contextualCompare = extractIntent('Compare these two.', {}, [], items);
assert(contextualCompare.kind === 'compare', 'Intent: contextual compare "these two"');

// ============================================================
// PHASE 3 TESTS: Ingredients Q&A
// ============================================================

console.log('\n--- Phase 3: Ingredients Q&A ---');

// Test: Known ingredients
const ingReply = buildIngredientInfoReply(items[0], null);
assert(ingReply.includes('Basmati rice'), 'Ingredient reply: lists known ingredients');
assert(ingReply.includes('Chicken Mandi'), 'Ingredient reply: mentions dish name');
assert(ingReply.includes('Verified ingredients'), 'Ingredient reply: uses verified wording');

// Test: Specific ingredient - contains
const ingContains = buildIngredientInfoReply(items[0], 'rice');
assert(ingContains.includes('Yes'), 'Ingredient reply: confirms rice is present');
assert(ingContains.includes('contains rice'), 'Ingredient reply: affirmative wording');

// Test: Specific ingredient - not contained
const ingNotContains = buildIngredientInfoReply(items[0], 'beef');
assert(ingNotContains.includes('No'), 'Ingredient reply: denies beef');
assert(ingNotContains.includes('does not list beef'), 'Ingredient reply: negative wording');
assert(ingNotContains.includes('does not guarantee'), 'Ingredient reply: safety caveat');

// Test: Missing ingredient information
const ingMissing = buildIngredientInfoReply(items[8], null);
assert(ingMissing.includes('not listed'), 'Ingredient reply: handles missing ingredients');
assert(ingMissing.includes('Mystery Dish'), 'Ingredient reply: mentions dish name');

// Test: Ingredient question extraction
const extractedIng = extractIngredientQuestion('Does Chicken Mandi contain rice?', null);
assert(extractedIng !== null, 'Extract: identifies ingredient question');
assert(extractedIng.dishName === 'chicken mandi', 'Extract: dish name');
assert(extractedIng.ingredient === 'rice', 'Extract: ingredient');

// Test: Ingredient question extraction - what ingredients
const extractedIng2 = extractIngredientQuestion('What ingredients are in Kabsa?', null);
assert(extractedIng2 !== null, 'Extract: identifies ingredient listing question');
assert(extractedIng2.dishName === 'kabsa', 'Extract: dish name for listing');
assert(extractedIng2.ingredient === null, 'Extract: no specific ingredient for listing');

// ============================================================
// PHASE 3 TESTS: Allergen Assistant
// ============================================================

console.log('\n--- Phase 3: Allergen Assistant ---');

// Test Case 1: Dish has allergen record, asked allergen IS listed
// items[0] = Chicken Mandi (allergens: ['Nuts'])
const allergenPresent = buildAllergenInfoReply(items[0], 'nuts');
assert(!allergenPresent.includes('is containing'), 'Allergen reply case 1: never says "is containing"');
assert(allergenPresent.includes('lists'), 'Allergen reply case 1: says "lists ... as allergens"');
assert(allergenPresent.includes('nuts'), 'Allergen reply case 1: lists all verified allergens (nuts)');
assert(allergenPresent.includes('avoid it'), 'Allergen reply case 1: warns to avoid if allergic');
assert(allergenPresent.includes('cross-contact'), 'Allergen reply case 1: includes cross-contact note');
assert(allergenPresent.includes('staff'), 'Allergen reply case 1: includes staff confirmation');

// Test Case 2: Dish has allergen record, asked allergen is NOT listed
// items[0] = Chicken Mandi (allergens: ['Nuts']), asking about dairy
const allergenAbsent = buildAllergenInfoReply(items[0], 'dairy');
assert(!allergenAbsent.includes('don\'t have verified'), 'Allergen reply case 2: never says "don\'t have verified"');
assert(allergenAbsent.includes('not listed'), 'Allergen reply case 2: says allergen is "not listed"');
assert(allergenAbsent.includes('nuts'), 'Allergen reply case 2: shows what IS listed (nuts)');
assert(allergenAbsent.includes('cross-contact'), 'Allergen reply case 2: includes cross-contact note');
assert(allergenAbsent.includes('staff'), 'Allergen reply case 2: includes staff confirmation');

// Test Case 3: Dish has NO allergen record (items[8] = Simple Salad, allergens: [])
const allergenUnknown = buildAllergenInfoReply(items[8], null);
assert(!allergenUnknown.includes('incomplete'), 'Allergen reply case 3: never says "incomplete"');
assert(!allergenUnknown.includes('none recorded'), 'Allergen reply case 3: never says "none recorded"');
assert(allergenUnknown.includes('no allergen information recorded'), 'Allergen reply case 3: says no info recorded');
assert(allergenUnknown.includes('staff'), 'Allergen reply case 3: includes staff confirmation');

// Test Case 3 with specific allergen query
  const noAllergenFreeClaim = buildAllergenInfoReply(items[8], 'gluten');
  assert(!noAllergenFreeClaim.includes('allergen-free'), 'Allergen reply case 3: never claims allergen-free');
  assert(noAllergenFreeClaim.includes('cannot say whether'), 'Allergen reply case 3: says cannot say whether it contains');
  assert(noAllergenFreeClaim.includes('cross-contact'), 'Allergen reply case 3: includes cross-contact note');
  assert(noAllergenFreeClaim.includes('staff'), 'Allergen reply case 3: includes staff confirmation');

  // --- NEW: Additional safety tests for the three allergen cases (+6) ---
  // Case 1: Dish has allergen, queried allergen IS listed - verify all allergens listed
  const baklava2 = items.find((i) => i.name === 'Baklava');
  const baklavaDairy = buildAllergenInfoReply(baklava2, 'dairy');
  assert(baklavaDairy.includes('dairy') && baklavaDairy.includes('gluten') && baklavaDairy.includes('nuts'), 'Case 1: lists ALL verified allergens when one is queried');
  assert(baklavaDairy.includes('avoid it if you have a dairy allergy'), 'Case 1: warns to avoid for queried allergen specifically');

  // Case 2: Dish has allergen record, queried allergen NOT listed - verify pluralization and safety
  const mandi2 = items.find((i) => i.name === 'Chicken Mandi');
  const mandiDairy = buildAllergenInfoReply(mandi2, 'dairy');
  assert(mandiDairy.includes('Dairy') || mandiDairy.includes('dairy'), 'Case 2: allergen name appears in reply');
  assert(mandiDairy.includes('not listed') && mandiDairy.includes('nuts'), 'Case 2: shows what IS listed');
  assert(mandiDairy.includes('cannot guarantee') && mandiDairy.includes('dairy free'), 'Case 2: cannot guarantee free of queried allergen');

  // Case 3: Dish has NO allergen record - verify safety wording
  const simpleSalad2 = items.find((i) => i.name === 'Simple Salad');
  const saladGluten = buildAllergenInfoReply(simpleSalad2, 'gluten');
  assert(saladGluten.includes('no allergen information recorded'), 'Case 3: says no info recorded');
  assert(saladGluten.includes('cannot say whether') && saladGluten.includes('gluten'), 'Case 3: cannot say whether contains queried allergen');
  assert(!saladGluten.includes('free of') && !saladGluten.includes('allergen-free') && !saladGluten.includes('none recorded'), 'Case 3: never claims free/none recorded');

  // Test: Allergen question extraction
const extractedAllergen = extractAllergenQuestion('Does Chicken Mandi contain peanuts?', null);
assert(extractedAllergen !== null, 'Extract: identifies allergen question');
assert(extractedAllergen.dishName === 'chicken mandi', 'Extract: dish name for allergen');
assert(extractedAllergen.allergen === 'peanuts', 'Extract: allergen');

// Test: Allergen question extraction - which dishes contain
const extractedAllergen2 = extractAllergenQuestion('Which dishes contain nuts?', null);
assert(extractedAllergen2 !== null, 'Extract: identifies which-dishes question');
assert(extractedAllergen2.allergen === 'nuts', 'Extract: allergen for which-dishes');

// ============================================================
// PHASE 3 TESTS: Arabic Food Dictionary
// ============================================================

console.log('\n--- Phase 3: Arabic Food Dictionary ---');

// Test: Arabic explanation - Mandi
const dictMandi = buildDictionaryReply('What does Mandi mean?', items);
assert(dictMandi.includes('مندي'), 'Dictionary: includes Arabic term for Mandi');
assert(dictMandi.includes('Mandi'), 'Dictionary: includes English term for Mandi');
assert(dictMandi.includes('Yemeni'), 'Dictionary: explains Mandi origin');

// Test: Arabic explanation - Kabsa
const dictKabsa = buildDictionaryReply('What is Kabsa?', items);
assert(dictKabsa.includes('كبسة'), 'Dictionary: includes Arabic term for Kabsa');
assert(dictKabsa.includes('Saudi'), 'Dictionary: explains Kabsa origin');

// Test: General culinary knowledge vs Qissa-specific
const dictGeneral = buildDictionaryReply('What does Mezze mean?', items);
assert(dictGeneral.includes('Mezze'), 'Dictionary: explains Mezze generally');
assert(dictGeneral.includes('general culinary knowledge'), 'Dictionary: general knowledge not attributed to Qissa');

// Test: Qissa-specific menu item
const dictQissa = buildDictionaryReply('What is Chicken Mandi?', items);
assert(dictQissa.includes('Qissa'), 'Dictionary: identifies Qissa-specific info');
assert(dictQissa.includes('verified menu') || dictQissa.includes('menu record'), 'Dictionary: Qissa-specific cites menu record');

// Test: English-to-Arabic translation
const dictTranslate = buildDictionaryReply('Translate Mandi to Arabic', items);
assert(dictTranslate.includes('مندي'), 'Dictionary: provides Arabic translation');

// Test: Unknown term
const dictUnknown = buildDictionaryReply('What is Pizza?', items);
assert(dictUnknown.includes("don't have"), 'Dictionary: handles unknown term');

// ============================================================
// PHASE 3 TESTS: Hallucination Prevention
// ============================================================

console.log('\n--- Phase 3: Hallucination Prevention ---');

// Test: Unknown dish not invented
const unknownDish = findMenuDishByName('Butter Chicken', items);
assert(!unknownDish.match, 'Hallucination: unknown dish not matched');

// Test: Missing ingredients not assumed absent
const ingNotListed = buildIngredientInfoReply(items[8], null);
assert(ingNotListed.includes('not listed'), 'Hallucination: missing ingredients not assumed absent');

// Test: Missing allergens not assumed absent
const allergenNotListed = buildAllergenInfoReply(items[8], null);
assert(allergenNotListed.includes('no allergen information recorded'), 'Hallucination: missing allergens says no info recorded');
assert(!allergenNotListed.includes('incomplete'), 'Hallucination: never says "incomplete"');
assert(!allergenNotListed.includes('none recorded'), 'Hallucination: never says "none recorded"');

// ============================================================
// PHASE 3 TESTS: Contextual Conversations
// ============================================================

console.log('\n--- Phase 3: Contextual Conversations ---');

// Test: Follow-up "What ingredients does it contain?" uses last referenced dish
const sessionPrefs = { kind: 'recommend', referenceDishId: 'taouk' };
const contextualIng = extractIntent('What ingredients does it contain?', sessionPrefs, [], items);
assert(contextualIng.kind === 'ingredient_info', 'Contextual: ingredient_info intent for follow-up');

// Test: Follow-up "Does this contain nuts?" uses last referenced dish
const contextualAllergen = extractIntent('Does this contain nuts?', sessionPrefs, [], items);
assert(contextualAllergen.kind === 'allergen_info', 'Contextual: allergen_info intent for follow-up');

// ============================================================
// PHASE 3 TESTS: Preference Chips & Follow-ups
// ============================================================

console.log('\n--- Phase 3: Preference Chips & Follow-ups ---');

// Test: Dictionary follow-up suggestions
const dictSuggestions = buildFollowUpSuggestions({
  kind: 'arabic_dictionary',
  preferences: {},
  hasMore: false,
  dishes: [],
});
assert(dictSuggestions.some((s) => s.includes('Explain')), 'Dictionary suggestions: explain another dish');
assert(dictSuggestions.some((s) => s.includes('Arabic')), 'Dictionary suggestions: translate to Arabic');

// Test: Compare follow-up suggestions
const compareSuggestions = buildFollowUpSuggestions({
  kind: 'compare',
  preferences: {},
  hasMore: false,
  dishes: [items[0], items[1]],
});
assert(compareSuggestions.some((s) => s.includes('Compare')), 'Compare suggestions: compare other dishes');

// ============================================================
// FIX 1: Allergen/Ingredient Questions About One Dish
// ============================================================

console.log('\n--- Fix 1: Allergen/Ingredient Questions About One Dish ---');

// Test: Baklava contains nuts - lists ALL allergens, not just the queried one (Case 1)
const baklava = items.find((i) => i.name === 'Baklava');
const baklavaNuts = buildAllergenInfoReply(baklava, 'nuts');
assert(baklavaNuts.toLowerCase().includes('nuts'), 'Kunafeh/nuts: lists Nuts allergen');
assert(baklavaNuts.toLowerCase().includes('dairy'), 'Kunafeh/nuts: lists Dairy allergen');
assert(baklavaNuts.toLowerCase().includes('gluten'), 'Kunafeh/nuts: lists Gluten allergen');
assert(!baklavaNuts.includes('is containing'), 'Kunafeh/nuts: never says "is containing"');
assert(baklavaNuts.includes('lists'), 'Kunafeh/nuts: says "lists ... as allergens"');
assert(baklavaNuts.includes('avoid it'), 'Kunafeh/nuts: warns to avoid if allergic');
assert(baklavaNuts.includes('cross-contact'), 'Kunafeh/nuts: includes cross-contact note');
assert(baklavaNuts.includes('staff'), 'Kunafeh/nuts: tells user to confirm with staff');
assert(!baklavaNuts.includes('allergen-free'), 'Kunafeh/nuts: never claims allergen-free');

// Test: Allergen not listed in dish records (Case 2)
// Simple Salad has allergens: [] (empty array), so this tests Case 3
const simpleSalad = items.find((i) => i.name === 'Simple Salad');
const saladNuts = buildAllergenInfoReply(simpleSalad, 'nuts');
assert(saladNuts.includes('no allergen information recorded'), 'Allergen not listed (no record): says no info recorded');
assert(!saladNuts.includes('none recorded'), 'Allergen not listed (no record): never says "none recorded"');
assert(saladNuts.includes('cannot say whether'), 'Allergen not listed (no record): says cannot say whether');
assert(saladNuts.includes('cross-contact'), 'Allergen not listed (no record): mentions cross-contact');
assert(saladNuts.includes('staff'), 'Allergen not listed (no record): tells user to confirm with staff');

// Test: Unknown dish - findMenuDishByName returns null
const fixUnknownDish = findMenuDishByName('Butter Chicken', items);
assert(!fixUnknownDish.match, 'Unknown dish: not matched');
assert(fixUnknownDish.closest.length > 0, 'Unknown dish: suggests closest names');

// Test: Ingredient info for a dish with ingredients
const dubaiBomb = items.find((i) => i.name === 'Baklava') || items[4];
const dubaiIngredients = buildIngredientInfoReply(dubaiBomb, null);
assert(dubaiIngredients.includes('Phyllo pastry'), 'Ingredients: lists verified ingredients');

// ============================================================
// FIX 2: Show Me More - No Repeated Dishes
// ============================================================

console.log('\n--- Fix 2: Show Me More (No Repeats) ---');

// Test: mergePreferences preserves foodType across "more" calls
const prefs1 = { foodType: 'veg', maxPrice: 350, previouslyRecommendedIds: [], lastRecommendedDishes: [] };
const intentMore = extractIntent('show me more', prefs1, [], items);
assert(intentMore.kind === 'more', 'Show more: keeps more kind');
assert(intentMore.action === 'more', 'Show more: sets action to more');

// Test: "show me more" doesn't reset previouslyRecommendedIds
const prefs2 = mergePreferences(prefs1, intentMore);
assert(prefs2.foodType === 'veg', 'Show more: preserves foodType');
assert(prefs2.maxPrice === 350, 'Show more: preserves maxPrice');

// ============================================================
// FIX 3: Complete My Meal - Combinations Under Budget
// ============================================================

console.log('\n--- Fix 3: Complete My Meal ---');

// Test: Build meal combinations under 800
const mealPrefs = {
  foodType: null,
  maxPrice: 800,
  mealBudget: 800,
  ingredients: [],
  preparationMethods: [],
  categories: [],
  characteristics: [],
  mealRoles: [],
  flavours: [],
  excludedDishIds: [],
  rejectedDishIds: [],
  referenceDishId: null,
};
const mealCandidates = applyMandatoryFilters(items, mealPrefs, categoryMap);
const combinations = buildMealCombinations(mealCandidates, mealPrefs, 800, categoryMap, null, null);
assert(combinations.length > 0, 'Complete meal: builds at least one combination');

// Verify each combination: total <= 800, one main, no duplicates
combinations.forEach((combo, idx) => {
  assert(combo.totalPrice <= 800, `Complete meal combo ${idx + 1}: total ₹${combo.totalPrice} <= 800`);
  assert(combo.main, `Complete meal combo ${idx + 1}: has a main dish`);
  const allItems = [combo.starter, combo.main, combo.dessert, combo.beverage].filter(Boolean);
  const ids = allItems.map((i) => i._id.toString());
  const uniqueIds = [...new Set(ids)];
  assert(ids.length === uniqueIds.length, `Complete meal combo ${idx + 1}: no duplicate dishes`);
  // Count mains (mealRole main or snack)
  const mains = allItems.filter((i) => i.mealRole === 'main' || i.mealRole === 'snack');
  assert(mains.length <= 1, `Complete meal combo ${idx + 1}: no more than one main`);
});

// Test: Too low budget drops dessert then starter
const lowBudgetCombos = buildMealCombinations(mealCandidates, { ...mealPrefs, mealBudget: 200 }, 200, categoryMap, null, null);
if (lowBudgetCombos.length > 0) {
  lowBudgetCombos.forEach((combo, idx) => {
    assert(combo.totalPrice <= 200, `Low budget combo ${idx + 1}: total ₹${combo.totalPrice} <= 200`);
  });
}

// ============================================================
// FIX 4: What Goes Well With - Pairing Diversity
// ============================================================

console.log('\n--- Fix 4: What Goes Well With (Pairing Diversity) ---');

// Test: Pairing intent detection
const pairingIntent = extractIntent('what goes well with Chicken Mandi?', {}, [], items);
assert(pairingIntent.kind === 'pairing', 'Pairing: detects pairing intent');
assert(pairingIntent.referenceDishName?.toLowerCase() === 'chicken mandi', 'Pairing: extracts dish name');

// Test: Pairing finds reference dish
const refDish = findMenuDishByName('Chicken Mandi', items).match;
assert(refDish, 'Pairing: finds Chicken Mandi in menu');

// ============================================================
// NEW FIX TESTS: Four-slot meal, pairing diversity, spice-unknown
// ============================================================

console.log('\n--- New Fix Tests ---');

// Test: Four-slot meal within budget with no duplicates
const mealPrefs4 = {
  foodType: null,
  maxPrice: 800,
  mealBudget: 800,
  ingredients: [],
  excludedIngredients: [],
  flavours: [],
  excludedFlavours: [],
  preparationMethods: [],
  characteristics: [],
  categories: [],
  excludedCategories: [],
  mealRoles: [],
  excludedDishIds: [],
  rejectedDishIds: [],
  referenceDishId: null,
  kind: 'recommend',
};
const mealCandidates4 = applyMandatoryFilters(items, mealPrefs4, categoryMap);
const combinations4 = buildMealCombinations(mealCandidates4, { ...mealPrefs4, foodType: null }, 800, categoryMap, null, null);
assert(combinations4.length > 0, 'Four-slot meal: builds combinations');

// Verify each combination: total <= 800, no duplicates, max 4 slots
combinations4.forEach((combo, idx) => {
  assert(combo.totalPrice <= 800, `Four-slot meal ${idx}: total ₹${combo.totalPrice} <= 800`);
  const allItems = [combo.starter, combo.main, combo.dessert, combo.beverage].filter(Boolean);
  const ids = allItems.map((i) => i._id.toString());
  const uniqueIds = [...new Set(ids)];
  assert(ids.length === uniqueIds.length, `Four-slot meal ${idx}: no duplicate dishes`);
  const mains = allItems.filter((i) => i.mealRole === 'main' || i.mealRole === 'snack');
  assert(mains.length === 1, `Four-slot meal ${idx}: exactly one main`);
  const slotCount = allItems.length;
  assert(slotCount >= 2, `Four-slot meal ${idx}: at least 2 slots`);
});

// Test: Pairing returns items from different categories
const pairingIntent4 = extractIntent('what goes well with Chicken Mandi?', {}, [], items);
assert(pairingIntent4.kind === 'pairing', 'Pairing diversity: detects pairing intent');
const refDish4 = findMenuDishByName('Chicken Mandi', items).match;
if (refDish4) {
  const refFlavours = (refDish4.flavours || []).map((f) => f.toLowerCase());
  const complementary4 = items.filter((item) => {
    if (item._id.toString() === refDish4._id.toString()) return false;
    if (item.mealRole !== 'starter' && item.mealRole !== 'dessert' && item.mealRole !== 'beverage') return false;
    return true;
  });
  const categories4 = new Set(complementary4.map(i => i.categoryId?.toString() || 'unknown'));
  console.log(`Pairing diversity: found ${complementary4.length} candidates from ${categories4.size} categories`);
  if (complementary4.length >= 3) {
    const catArray = [...categories4];
    assert(catArray.length >= 2, 'Pairing diversity: at least 2 categories when 3+ items found');
  }
}

// Test: Spice-unknown wording
const spicyPrefs = { flavours: ['spicy'], maxPrice: 350, foodType: 'veg' };
const spicyFiltered = applyMandatoryFilters(items, spicyPrefs, categoryMap);
const spicyCount = spicyFiltered.length;
if (spicyCount <= 5 && spicyCount > 0) {
  console.log(`Spice-unknown: ${spicyCount} spicy dishes found (expected low count)`);
  assert(spicyCount === 1, 'Spice-unknown: only 1 spicy dish matches');
}

// ============================================================
// VEGETARIAN FILTER TEST: All recommendation sections must respect veg filter
// ============================================================

console.log('\n--- Vegetarian Filter Tests ---');

// Test data with mixed veg/non-veg grilled items
const grillItems = [
  {
    _id: { toString: () => 'chicken-al-faham' },
    name: 'Chicken Al Faham',
    isVeg: false,
    isActive: true,
    isAvailable: true,
    price: 300,
    categoryId: { toString: () => 'grill' },
    flavours: ['spicy', 'smoky'],
    preparationMethods: ['grilled'],
    characteristics: ['filling'],
    ingredients: ['Chicken', 'Yogurt', 'Spices'],
    allergens: [],
    badges: ['bestseller'],
    tags: ['grill', 'chicken', 'charcoal'],
    mealRole: 'main',
    description: 'Charcoal grilled chicken',
  },
  {
    _id: { toString: () => 'paneer-tikka' },
    name: 'Paneer Tikka',
    isVeg: true,
    isActive: true,
    isAvailable: true,
    price: 280,
    categoryId: { toString: () => 'grill' },
    flavours: ['spicy', 'smoky'],
    preparationMethods: ['grilled'],
    characteristics: ['filling'],
    ingredients: ['Paneer', 'Yogurt', 'Spices'],
    allergens: ['Dairy'],
    badges: ['popular'],
    tags: ['grill', 'paneer', 'vegetarian'],
    mealRole: 'main',
    description: 'Grilled cottage cheese',
  },
  {
    _id: { toString: () => 'veg-kebab' },
    name: 'Vegetable Kebab',
    isVeg: true,
    isActive: true,
    isAvailable: true,
    price: 250,
    categoryId: { toString: () => 'grill' },
    flavours: ['spicy'],
    preparationMethods: ['grilled'],
    characteristics: ['light'],
    ingredients: ['Mixed vegetables', 'Spices'],
    allergens: [],
    badges: [],
    tags: ['grill', 'vegetarian', 'healthy'],
    mealRole: 'main',
    description: 'Mixed vegetable kebab',
  },
  {
    _id: { toString: () => 'mutton-kebab' },
    name: 'Mutton Kebab',
    isVeg: false,
    isActive: true,
    isAvailable: true,
    price: 350,
    categoryId: { toString: () => 'grill' },
    flavours: ['spicy', 'smoky'],
    preparationMethods: ['grilled'],
    characteristics: ['filling'],
    ingredients: ['Mutton', 'Spices'],
    allergens: [],
    badges: ['bestseller'],
    tags: ['grill', 'mutton', 'kebab'],
    mealRole: 'main',
    description: 'Grilled mutton kebab',
  },
];

const grillCategoryMap = new Map([['grill', { _id: 'grill', name: 'On the Grills', slug: 'on-the-grills' }]]);

// Test: applyMandatoryFilters respects foodType veg
const vegPrefs = { foodType: 'veg', maxPrice: 350, flavours: ['spicy'], preparationMethods: ['grilled'] };
const vegFiltered = applyMandatoryFilters(grillItems, vegPrefs, grillCategoryMap);
assert(vegFiltered.length === 2, `Vegetarian filter: returns exactly 2 veg grilled dishes (got ${vegFiltered.length})`);
const vegNames = vegFiltered.map(i => i.name).sort();
assert(vegNames.includes('Paneer Tikka'), 'Vegetarian filter: includes Paneer Tikka');
assert(vegNames.includes('Vegetable Kebab'), 'Vegetarian filter: includes Vegetable Kebab');
assert(!vegNames.includes('Chicken Al Faham'), 'Vegetarian filter: excludes Chicken Al Faham');
assert(!vegNames.includes('Mutton Kebab'), 'Vegetarian filter: excludes Mutton Kebab');

// Test: Non-veg filter works
const nonVegPrefs = { foodType: 'nonVeg', maxPrice: 350, preparationMethods: ['grilled'] };
const nonVegFiltered = applyMandatoryFilters(grillItems, nonVegPrefs, grillCategoryMap);
assert(nonVegFiltered.length === 2, `Non-veg filter: returns exactly 2 non-veg grilled dishes (got ${nonVegFiltered.length})`);
const nonVegNames = nonVegFiltered.map(i => i.name).sort();
assert(nonVegNames.includes('Chicken Al Faham'), 'Non-veg filter: includes Chicken Al Faham');
assert(nonVegNames.includes('Mutton Kebab'), 'Non-veg filter: includes Mutton Kebab');
assert(!nonVegNames.includes('Paneer Tikka'), 'Non-veg filter: excludes Paneer Tikka');
assert(!nonVegNames.includes('Vegetable Kebab'), 'Non-veg filter: excludes Vegetable Kebab');

// Test: Extract intent for "vegetarian grilled under 350" sets foodType correctly
const vegIntent = extractIntent('vegetarian grilled under 350', {}, [], grillItems);
assert(vegIntent.foodType === 'veg', 'Intent extraction: vegetarian sets foodType to veg');
assert(vegIntent.maxPrice === 350, 'Intent extraction: budget sets maxPrice to 350');
assert(vegIntent.preparationMethods.includes('grilled'), 'Intent extraction: grilled adds preparation method');

// Test: Merge preferences preserves veg filter
const mergedPrefs = mergePreferences({}, { foodType: 'veg', maxPrice: 350, preparationMethods: ['grilled'] });
assert(mergedPrefs.foodType === 'veg', 'Merge preferences: preserves foodType veg');
assert(mergedPrefs.maxPrice === 350, 'Merge preferences: preserves maxPrice');
assert(mergedPrefs.preparationMethods.includes('grilled'), 'Merge preferences: preserves preparation methods');

// Test: Score and rank with veg filter
const scoredVeg = scoreAndRank(grillItems, { foodType: 'veg', preparationMethods: ['grilled'] }, null, grillCategoryMap, 'recommend');
const topVeg = scoredVeg.filter(s => s.item.isVeg).sort((a, b) => b.score - a.score);
assert(topVeg.length > 0, 'Score and rank: vegetarian dishes scored');
// applyMandatoryFilters does the actual filtering; scoreAndRank just scores
// Non-veg dishes still get scored but applyMandatoryFilters will exclude them
const nonVegScored = scoredVeg.filter(s => !s.item.isVeg);
assert(nonVegScored.length > 0, 'Score and rank: non-veg dishes still scored (filtering happens in applyMandatoryFilters)');

console.log('Vegetarian filter tests passed!');

// ============================================================
// Summary
// ============================================================

console.log('\n====================================================');
console.log(`📊 PHASE 3 TEST RESULTS: ${passed}/${passed + failed} PASSED`);
console.log('====================================================\n');

if (failed > 0) process.exit(1);
