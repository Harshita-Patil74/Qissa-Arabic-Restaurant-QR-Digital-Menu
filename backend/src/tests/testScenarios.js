const API_BASE = 'http://localhost:5000/api';

async function postJson(url, data) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

async function runTests() {
  console.log('====================================================');
  console.log('🧪 TESTING AI FOOD ASSISTANT RECOMMENDATION ENGINE');
  console.log('====================================================\n');

  let passed = 0;
  let total = 0;

  const assert = (condition, title, details = '') => {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${title}`);
      if (details) console.log(`   👉 ${details}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${title}`);
      if (details) console.error(`   👉 ${details}`);
    }
  };

  try {
    // ----------------------------------------------------
    // TEST A: "I want spicy chicken."
    // ----------------------------------------------------
    const resA = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'I want spicy chicken.',
      sessionId: 'test_session_A',
    });
    const dishesA = resA.data.dishes;
    const topA = dishesA[0];
    assert(
      dishesA.length > 0 &&
      dishesA.every((d) => !d.isVeg) &&
      topA.flavours?.includes('spicy'),
      'Test A: "I want spicy chicken."',
      `Top dish: ${topA?.name} (Veg: ${topA?.isVeg}, Flavours: ${topA?.flavours?.join(', ')})`
    );

    // ----------------------------------------------------
    // TEST B: "Only vegetarian food."
    // ----------------------------------------------------
    const resB = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Only vegetarian food.',
      sessionId: 'test_session_B',
    });
    const dishesB = resB.data.dishes;
    assert(
      dishesB.length > 0 && dishesB.every((d) => d.isVeg === true),
      'Test B: "Only vegetarian food."',
      `Returned ${dishesB.length} dishes, all isVeg = true (e.g. ${dishesB.map((d) => d.name).slice(0, 3).join(', ')})`
    );

    // ----------------------------------------------------
    // TEST C: "Something under ₹300."
    // ----------------------------------------------------
    const resC = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Something under ₹300.',
      sessionId: 'test_session_C',
    });
    const dishesC = resC.data.dishes;
    assert(
      dishesC.length > 0 && dishesC.every((d) => d.price <= 300),
      'Test C: "Something under ₹300."',
      `Returned ${dishesC.length} dishes, prices: ${dishesC.map((d) => `₹${d.price}`).join(', ')}`
    );

    // ----------------------------------------------------
    // TEST D: "I want grilled chicken under ₹500."
    // ----------------------------------------------------
    const resD = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'I want grilled chicken under ₹500.',
      sessionId: 'test_session_D',
    });
    const dishesD = resD.data.dishes;
    assert(
      dishesD.length > 0 &&
      dishesD.every((d) => !d.isVeg && d.price <= 500) &&
      dishesD.some((d) => d.preparationMethods?.includes('grilled')),
      'Test D: "I want grilled chicken under ₹500."',
      `Matches: ${dishesD.map((d) => `${d.name} (₹${d.price})`).join(', ')}`
    );

    // ----------------------------------------------------
    // TEST E: "I don't want rice."
    // ----------------------------------------------------
    const resE = await postJson(`${API_BASE}/public/assistant/message`, {
      message: "I don't want rice.",
      sessionId: 'test_session_E',
    });
    const dishesE = resE.data.dishes;
    const hasRice = dishesE.some((d) => /mandi|kabsa|rice|maqluba|biryani/i.test(d.name));
    assert(
      dishesE.length > 0 && !hasRice,
      'Test E: "I don\'t want rice." (Negative exclusion)',
      `Returned: ${dishesE.map((d) => d.name).join(', ')} (Zero rice dishes)`
    );

    // ----------------------------------------------------
    // TEST F: "Show me something similar to Chicken Mandi."
    // ----------------------------------------------------
    const resF = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Show me something similar to Chicken Mandi.',
      sessionId: 'test_session_F',
    });
    const dishesF = resF.data.dishes;
    const isSimilar = dishesF.some((d) => /mandi|kabsa|rice|bowl/i.test(d.name));
    assert(
      dishesF.length > 0 && isSimilar,
      'Test F: "Show me something similar to Chicken Mandi."',
      `Returned: ${dishesF.map((d) => d.name).join(', ')}`
    );

    // ----------------------------------------------------
    // TEST G: Multi-turn Sequence
    // ----------------------------------------------------
    const sessionG = 'test_session_multi_G_' + Date.now();
    await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'I want spicy food.',
      sessionId: sessionG,
    });

    await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Only chicken.',
      sessionId: sessionG,
    });

    const resG3 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Under ₹400.',
      sessionId: sessionG,
    });

    const dishesG = resG3.data.dishes;
    const activePrefsG = resG3.data.activePreferences;
    const satisfiesG =
      dishesG.length > 0 &&
      dishesG.every((d) => !d.isVeg && d.price <= 400) &&
      activePrefsG.flavours?.includes('spicy') &&
      activePrefsG.ingredients?.includes('chicken') &&
      activePrefsG.maxPrice === 400;

    assert(
      satisfiesG,
      'Test G: Multi-turn sequence: "I want spicy food" -> "Only chicken" -> "Under ₹400"',
      `Active accumulated prefs: ${JSON.stringify(activePrefsG)} | Results: ${dishesG.map((d) => `${d.name} (₹${d.price})`).join(', ')}`
    );

    // ----------------------------------------------------
    // TEST H: "Show more"
    // ----------------------------------------------------
    const resH1 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Show me grills.',
      sessionId: 'test_session_H',
    });
    const idsH1 = resH1.data.dishes.map((d) => d._id);

    const resH2 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Show more',
      sessionId: 'test_session_H',
      action: 'more',
    });
    const idsH2 = resH2.data.dishes.map((d) => d._id);
    const hasDifferent = idsH2.some((id) => !idsH1.includes(id));

    assert(
      idsH2.length > 0 && hasDifferent,
      'Test H: "Show more" returns additional distinct recommendations',
      `Batch 1: ${resH1.data.dishes.map((d) => d.name).join(', ')} | Batch 2: ${resH2.data.dishes.map((d) => d.name).join(', ')}`
    );

    // ----------------------------------------------------
    // TEST I: Negative Feedback
    // ----------------------------------------------------
    const sessionI = 'test_session_I_' + Date.now();
    const resI1 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Show me chicken shawarma.',
      sessionId: sessionI,
    });
    const rejectedDish = resI1.data.dishes[0];

    const resI2 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: "I don't like this.",
      sessionId: sessionI,
      action: 'feedback_negative',
      feedbackTargetDishId: rejectedDish?._id,
    });
    const dishesI2 = resI2.data.dishes;
    const isExcluded = !dishesI2.some((d) => d._id === rejectedDish?._id);

    assert(
      isExcluded,
      'Test I: Negative feedback "I don\'t like this" excludes rejected dish',
      `Rejected ${rejectedDish?.name}; subsequent results do not contain it.`
    );

    // ----------------------------------------------------
    // PHASE 1 CONVERSATIONS
    // ----------------------------------------------------
    const phaseSession = 'test_phase1_' + Date.now();

    const p1 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Recommend something similar to Chicken Mandi.',
      sessionId: phaseSession + '_similar',
    });
    assert(
      p1.data?.dishes?.length > 0 &&
        !p1.data.dishes.some((d) => /chicken mandi/i.test(d.name)) &&
        p1.data.dishes.every((d) => d.matchReason),
      'Phase1-1: similar to Chicken Mandi',
      `Reply: ${p1.data?.reply} | ${p1.data?.dishes?.map((d) => d.name).join(', ')}`
    );

    const p2 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Show me grilled meat specials and kebabs.',
      sessionId: phaseSession + '_grill',
    });
    assert(
      p2.data?.dishes?.length > 0 &&
        p2.data.dishes.every((d) => d.preparationMethods?.includes('grilled') || /kebab|grill|taouk|faham|tikka/i.test(d.name)) &&
        p2.data.currentIntent !== 'chef',
      'Phase1-2: grilled meat and kebabs',
      `Intent: ${p2.data?.currentIntent} | ${p2.data?.dishes?.map((d) => d.name).join(', ')}`
    );

    const p3 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: "What are the chef's top recommendations?",
      sessionId: phaseSession + '_chef',
    });
    assert(
      p3.data?.dishes?.length > 0 &&
        (p3.data.dishes.every((d) => d.badges?.includes('chef_choice')) || /not a chef|not marked Chef/i.test(p3.data.reply || '')),
      'Phase1-3: chef recommendations use verified badges',
      `Reply: ${p3.data?.reply} | ${p3.data?.dishes?.map((d) => `${d.name} [${(d.badges || []).join(',')}]`).join(', ')}`
    );

    const p4 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'I want something spicy.',
      sessionId: phaseSession + '_spicy',
    });
    assert(
      p4.data?.dishes?.length > 0 &&
        p4.data.dishes.every((d) => d.flavours?.includes('spicy') || d.spiceLevel === 'spicy' || /tikka|sheesh|peri|spicy/i.test(d.name)),
      'Phase1-4: spicy discovery',
      `${p4.data?.dishes?.map((d) => d.name).join(', ')}`
    );

    const p5 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Show me vegetarian dishes under ₹350.',
      sessionId: phaseSession + '_veg',
    });
    assert(
      p5.data?.dishes?.length >= 0 &&
        (p5.data.dishes || []).every((d) => d.isVeg === true && d.price <= 350),
      'Phase1-5: vegetarian under ₹350',
      `${p5.data?.dishes?.map((d) => `${d.name} ₹${d.price}`).join(', ') || p5.data?.reply}`
    );

    const multi = phaseSession + '_multi';
    const p6 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Show me grilled dishes.',
      sessionId: multi,
    });
    const p7 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Make it spicy.',
      sessionId: multi,
    });
    const p8 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Anything cheaper?',
      sessionId: multi,
    });
    const prefsMulti = p8.data?.activePreferences || {};
    assert(
      p6.data?.dishes?.length > 0 &&
        prefsMulti.preparationMethods?.includes('grilled') &&
        prefsMulti.flavours?.includes('spicy') &&
        typeof prefsMulti.maxPrice === 'number',
      'Phase1-6/7/8: grilled → spicy → cheaper keeps combined preferences',
      JSON.stringify(prefsMulti)
    );
    assert(
      (p8.data?.dishes || []).every((d) => d.price <= prefsMulti.maxPrice),
      'Phase1-8: cheaper results respect the reduced budget',
      `${p8.data?.dishes?.map((d) => `₹${d.price}`).join(', ')}`
    );

    const ids6 = (p6.data?.dishes || []).map((d) => d._id);
    const p9 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Show more.',
      sessionId: multi,
    });
    const ids9 = (p9.data?.dishes || []).map((d) => d._id);
    assert(
      !ids9.some((id) => ids6.includes(id)) || (p9.data?.dishes || []).length === 0,
      'Phase1-9: Show more does not repeat the first batch',
      `First: ${p6.data?.dishes?.map((d) => d.name).join(', ')} | More: ${p9.data?.dishes?.map((d) => d.name).join(', ') || p9.data?.reply}`
    );

    const p10 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Compare these two dishes.',
      sessionId: multi,
    });
    assert(
      /comparison|compare|₹/i.test(p10.data?.reply || '') && (p10.data?.dishes || []).length >= 1,
      'Phase1-10: compare last recommended dishes',
      p10.data?.reply
    );

    const p11 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'What goes well with Chicken Mandi?',
      sessionId: phaseSession + '_pair',
    });
    assert(
      typeof p11.data?.reply === 'string' && p11.data.reply.length > 0,
      'Phase1-11: pairing request returns a verified-menu reply',
      p11.data?.reply
    );

    const p12 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Reset preferences.',
      sessionId: multi,
    });
    const resetPrefs = p12.data?.activePreferences || {};
    assert(
      !resetPrefs.maxPrice && !(resetPrefs.flavours || []).length && !(resetPrefs.preparationMethods || []).length,
      'Phase1-12: reset preferences clears filters',
      JSON.stringify(resetPrefs)
    );

    const pGrillNames = (p2.data?.dishes || []).map((d) => d.name).sort().join('|');
    const pChefNames = (p3.data?.dishes || []).map((d) => d.name).sort().join('|');
    assert(
      pGrillNames !== pChefNames || pGrillNames === '',
      'Different intents do not reuse an identical recommendation set unless the menu overlaps',
      `Grill: ${pGrillNames} | Chef: ${pChefNames}`
    );

    // ----------------------------------------------------
    // PHASE 2 TESTS
    // ----------------------------------------------------
    const phase2Session = 'test_phase2_' + Date.now();

    // Test 19: Complete My Meal starting from a main
    const p2_1 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: "I'll have the Chicken Mandi. Complete my meal.",
      sessionId: phase2Session + '_complete1',
    });
    const completeDishes1 = p2_1.data?.dishes || [];
    const hasStarter1 = completeDishes1.some((d) => d.mealRoles?.includes('starter') || d.category?.includes('Starter'));
    const hasMain1 = completeDishes1.some((d) => d.mealRoles?.includes('main') || /mandi|kabsa|maqluba/i.test(d.name));
    const hasDessertOrDrink1 = completeDishes1.some((d) => d.mealRoles?.includes('dessert') || d.mealRoles?.includes('drink') || d.category?.includes('Dessert') || d.category?.includes('Beverage') || d.category?.includes('Drink'));
    assert(
      completeDishes1.length > 0 && hasMain1 && (hasStarter1 || hasDessertOrDrink1),
      'Test 19: Complete My Meal starting from a main',
      `Returned: ${completeDishes1.map((d) => `${d.name} [${d.mealRoles?.join(',') || d.category}]`).join('; ')} | Reply: ${p2_1.data?.reply?.substring(0, 100)}`
    );

    // Test 20: Complete My Meal + budget
    const p2_2 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: "Complete my meal with the Chicken Mandi under ₹1000.",
      sessionId: phase2Session + '_complete2',
    });
    const completeDishes2 = p2_2.data?.dishes || [];
    const totalPrice2 = completeDishes2.reduce((sum, d) => sum + (d.price || 0), 0);
    const hasMain2 = completeDishes2.some((d) => /mandi|kabsa|maqluba/i.test(d.name));
    assert(
      completeDishes2.length > 0 && hasMain2 && totalPrice2 <= 1000,
      'Test 20: Complete My Meal + budget',
      `Total: ₹${totalPrice2} | Returned: ${completeDishes2.map((d) => `${d.name} ₹${d.price}`).join(', ')} | Reply: ${p2_2.data?.reply?.substring(0, 100)}`
    );

    // Test 21: Flavor profile discovery (tangy)
    const p2_3 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'I want something tangy.',
      sessionId: phase2Session + '_flavor',
    });
    const flavorDishes = p2_3.data?.dishes || [];
    const hasTangy = flavorDishes.some((d) => d.flavours?.includes('tangy') || d.flavours?.includes('sour') || /tangy|sour|lemon|lime|tamarind|amchur|pomegranate/i.test(d.name));
    assert(
      flavorDishes.length > 0 && hasTangy && p2_3.data?.currentIntent === 'flavor',
      'Test 21: Flavor profile discovery (tangy)',
      `Intent: ${p2_3.data?.currentIntent} | Returned: ${flavorDishes.map((d) => `${d.name} [${d.flavours?.join(',')}]`).join(', ')}`
    );

    // Test 22: Cooking-style discovery (slow-cooked)
    const p2_4 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'Show me slow-cooked dishes.',
      sessionId: phase2Session + '_cooking',
    });
    const cookingDishes = p2_4.data?.dishes || [];
    const hasSlowCooked = cookingDishes.some((d) => d.preparationMethods?.includes('slow-cooked') || /slow.cooked|braised|stewed|mandi/i.test(d.name));
    assert(
      cookingDishes.length > 0 && hasSlowCooked && p2_4.data?.currentIntent === 'cooking_style',
      'Test 22: Cooking-style discovery (slow-cooked)',
      `Intent: ${p2_4.data?.currentIntent} | Returned: ${cookingDishes.map((d) => `${d.name} [${d.preparationMethods?.join(',')}]`).join(', ')}`
    );

    // Test 23: Pairing returns verified-menu items
    const p2_5 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: 'What pairs well with Shish Taouk?',
      sessionId: phase2Session + '_pair2',
    });
    const pairDishes = p2_5.data?.dishes || [];
    const pairReply = p2_5.data?.reply || '';
    const hasVerifiedItems = pairDishes.length > 0 && pairDishes.every((d) => d._id);
    assert(
      pairDishes.length > 0 && hasVerifiedItems && /pair|goes well|complement/i.test(pairReply),
      'Test 23: Pairing returns verified-menu items',
      `Reply: ${pairReply.substring(0, 150)} | Items: ${pairDishes.map((d) => d.name).join(', ')}`
    );

    // Test 24: Preference chips include Phase 2 types
    const p2_6 = await postJson(`${API_BASE}/public/assistant/message`, {
      message: "Complete my meal with Lamb Kebab.",
      sessionId: phase2Session + '_chips',
    });
    const chips = p2_6.data?.preferenceChips || [];
    const hasCompleteMealChip = chips.some((c) => c.type === 'complete_meal' || c.label?.toLowerCase().includes('complete'));
    const hasFlavorChip = chips.some((c) => c.type === 'flavor' || c.label?.toLowerCase().includes('flavor'));
    const hasCookingStyleChip = chips.some((c) => c.type === 'cooking_style' || c.label?.toLowerCase().includes('cooking'));
    const hasPairingChip = chips.some((c) => c.type === 'pairing' || c.label?.toLowerCase().includes('pair'));
    assert(
      chips.length > 0 && (hasCompleteMealChip || hasFlavorChip || hasCookingStyleChip || hasPairingChip),
      'Test 24: Preference chips include Phase 2 types',
      `Chips: ${chips.map((c) => `${c.label} (${c.type})`).join('; ')}`
    );

    // ----------------------------------------------------
    // Summary
    // ----------------------------------------------------
    console.log('\n====================================================');
    console.log(`📊 TEST RESULTS: ${passed}/${total} SCENARIOS PASSED`);
    console.log('====================================================\n');
  } catch (err) {
    console.error('Fatal test error:', err);
  }
}

runTests();
