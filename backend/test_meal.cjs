const http = require('http');

async function query(message, sessionId) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ message, sessionId });
    const options = {
      hostname: 'localhost', port: 5000,
      path: '/api/public/assistant/message', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': data.length }
    };
    const req = http.request(options, (res) => {
      let body = ''; res.on('data', c => body += c);
      res.on('end', () => resolve(JSON.parse(body)));
    });
    req.on('error', reject); req.write(data); req.end();
  });
}

async function test() {
  const r = await query('complete meal under 800', 'test1');
  console.log('Reply:', r.data.reply);
  console.log('Total combos:', r.data.totalMatches);
  console.log('Is meal combination:', r.data.isMealCombination);
  console.log('');
  
  r.data.dishes.forEach((d, i) => {
    const slot = d.mealRoles?.[0] || d.mealRole || 'unknown';
    console.log(`  [${i}] ${d.name} | ${slot} | ${d.price} | ${d.categoryName}`);
  });
}

test().catch(console.error);