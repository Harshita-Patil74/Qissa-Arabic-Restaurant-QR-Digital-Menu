import { processAssistantQuery } from './src/services/recommendationEngine.js';
import { sessionStore } from './src/services/sessionStore.js';

// Create a test session
const session = sessionStore.create();
console.log('Session:', session.sessionId);

// Test 1: complete my meal under 800
async function test() {
  const result1 = await processAssistantQuery('complete my meal under 800', { sessionId: session.sessionId });
  console.log('=== Complete meal under 800 ===');
  console.log(result1.reply);
  console.log('Dishes:');
  result1.dishes.forEach(d => console.log('  -', d.name, '| mealRole:', d.mealRoles, '| price:', d.price));
}

test().catch(console.error);