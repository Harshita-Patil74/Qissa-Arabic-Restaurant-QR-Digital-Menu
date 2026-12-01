const { buildAllergenInfoReply } = require('./src/services/recommendationEngine.js');

// Test 1: allergenAbsent - dairy not in allergens
const dish = {
  name: 'Chicken Mandi',
  allergens: ['Nuts', 'Gluten'],
  allergenNote: null
};
console.log('=== Test 1: allergenAbsent ===');
const r1 = buildAllergenInfoReply(dish, 'dairy');
console.log(r1);
console.log('Includes "don\'t have verified":', r1.includes('don\'t have verified'));

// Test 2: noAllergenFreeClaim - no allergens recorded
const dish2 = {
  name: 'Simple Salad',
  allergens: [],
  allergenNote: null
};
console.log('=== Test 2: noAllergenFreeClaim ===');
const r2 = buildAllergenInfoReply(dish2, 'gluten');
console.log(r2);
console.log('Includes "allergen-free":', r2.includes('allergen-free'));
console.log('Includes "cannot confirm":', r2.includes('cannot confirm'));