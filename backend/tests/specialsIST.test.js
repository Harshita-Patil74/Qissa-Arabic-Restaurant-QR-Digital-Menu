/**
 * Test for IST timezone handling in GET /api/public/specials.
 *
 * Tests the date/recurring-day filtering logic at mocked UTC times:
 *   - 2026-12-01 23:30 UTC = 2026-12-02 05:00 IST (Wednesday)
 *   - 2026-12-01 20:00 UTC = 2026-12-02 01:30 IST (Wednesday)
 *
 * Also verifies the UTC vs IST day-of-week divergence:
 *   - 2026-12-01 18:00 UTC = 2026-12-01 23:30 IST (Tuesday)
 *   - 2026-12-01 19:00 UTC = 2026-12-02 00:30 IST (Wednesday)
 *
 * Run with: node backend/tests/specialsIST.test.js
 */

const IST_OFFSET_MS = 5 * 60 * 60 * 1000 + 30 * 60 * 1000; // UTC+5:30

function isDateOnlyString(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function istStartOfDayUtc(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0) - IST_OFFSET_MS).getTime();
}

function istEndOfDayUtc(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1, 0, 0, 0, 0) - IST_OFFSET_MS).getTime() - 1;
}

const IST_DAY_MAP = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function istDayOfWeekAt(utcDate) {
  const istDayName = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Asia/Kolkata' }).format(utcDate);
  return IST_DAY_MAP[istDayName];
}

function passesFilters(spec, nowUtc) {
  const currentDay = istDayOfWeekAt(nowUtc);

  if (spec.startDate) {
    if (isDateOnlyString(spec.startDate)) {
      if (nowUtc.getTime() < istStartOfDayUtc(spec.startDate)) return false;
    } else {
      if (nowUtc.getTime() < new Date(spec.startDate).getTime()) return false;
    }
  }

  if (spec.endDate) {
    if (isDateOnlyString(spec.endDate)) {
      if (nowUtc.getTime() > istEndOfDayUtc(spec.endDate)) return false;
    } else {
      if (nowUtc.getTime() > new Date(spec.endDate).getTime()) return false;
    }
  }

  if (spec.recurringDays && spec.recurringDays.length > 0) {
    if (!spec.recurringDays.includes(currentDay)) return false;
  }

  return true;
}

let passed = 0;
let failed = 0;

function assert(condition, description) {
  if (condition) {
    passed++;
    console.log(`  PASS: ${description}`);
  } else {
    failed++;
    console.error(`  FAIL: ${description}`);
  }
}

// ---- Test 1: 2026-12-01 23:30 UTC = 2026-12-02 05:00 IST (Wednesday) ----
console.log('\n=== Test at 2026-12-01 23:30 UTC (05:00 IST, Wednesday) ===');
const t1 = new Date('2026-12-01T23:30:00Z');
console.log(`  UTC: ${t1.toUTCString()} | IST day: ${istDayOfWeekAt(t1)}`);

const specStartDec2 = { startDate: '2026-12-02', recurringDays: [] };
const specRecurringTue = { startDate: null, recurringDays: [2] };
const specRecurringWed = { startDate: null, recurringDays: [3] };

assert(passesFilters(specStartDec2, t1), 'startDate=2 Dec included at 05:00 IST on 2 Dec');
assert(!passesFilters(specRecurringTue, t1), 'recurringDays=[Tue] excluded on Wednesday IST');
assert(passesFilters(specRecurringWed, t1), 'recurringDays=[Wed] included on Wednesday IST');

// ---- Test 2: 2026-12-01 20:00 UTC = 2026-12-02 01:30 IST (Wednesday) ----
console.log('\n=== Test at 2026-12-01 20:00 UTC (01:30 IST, Wednesday) ===');
const t2 = new Date('2026-12-01T20:00:00Z');
console.log(`  UTC: ${t2.toUTCString()} | IST day: ${istDayOfWeekAt(t2)}`);

assert(passesFilters(specStartDec2, t2), 'startDate=2 Dec included at 01:30 IST on 2 Dec');
assert(!passesFilters(specRecurringTue, t2), 'recurringDays=[Tue] excluded on Wednesday IST');
assert(passesFilters(specRecurringWed, t2), 'recurringDays=[Wed] included on Wednesday IST');

// ---- Test 3: UTC vs IST day-of-week divergence ----
console.log('\n=== UTC vs IST day-of-week divergence ===');

// 18:00 UTC on Dec 1 = 23:30 IST on Dec 1 (Tuesday)
const t3 = new Date('2026-12-01T18:00:00Z');
console.log(`  18:00 UTC = ${istDayOfWeekAt(t3)} IST (expected: Tue)`);
assert(istDayOfWeekAt(t3) === 2, '18:00 UTC maps to Tuesday in IST');

// 19:00 UTC on Dec 1 = 00:30 IST on Dec 2 (Wednesday)
const t4 = new Date('2026-12-01T19:00:00Z');
console.log(`  19:00 UTC = ${istDayOfWeekAt(t4)} IST (expected: Wed)`);
assert(istDayOfWeekAt(t4) === 3, '19:00 UTC maps to Wednesday in IST');

assert(passesFilters({ startDate: null, recurringDays: [2] }, t3), 'recurringDays=[Tue] included at 23:30 IST on Dec 1');
assert(!passesFilters({ startDate: null, recurringDays: [3] }, t3), 'recurringDays=[Wed] excluded at 23:30 IST on Dec 1');
assert(!passesFilters({ startDate: null, recurringDays: [2] }, t4), 'recurringDays=[Tue] excluded at 00:30 IST on Dec 2');
assert(passesFilters({ startDate: null, recurringDays: [3] }, t4), 'recurringDays=[Wed] included at 00:30 IST on Dec 2');

// ---- Test 4: end date inclusive for whole day ----
console.log('\n=== End date inclusive for whole IST day ===');
const endDec2 = { endDate: '2026-12-02', recurringDays: [] };

// End of Dec 2 IST = Dec 2 18:29:59.999 UTC
const endOfDec2Ist = new Date('2026-12-02T18:29:59.999Z');
assert(passesFilters(endDec2, endOfDec2Ist), 'endDate=2 Dec included at end of day IST');

// Just after end of Dec 2 IST = Dec 2 18:30:00 UTC
const justAfterEnd = new Date('2026-12-02T18:30:00.000Z');
assert(!passesFilters(endDec2, justAfterEnd), 'endDate=2 Dec excluded just after end of day IST');

// ---- Summary ----
console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
process.exit(failed > 0 ? 1 : 0);
