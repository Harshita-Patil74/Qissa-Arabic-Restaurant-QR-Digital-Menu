import http from 'http';

async function query(message, sessionId) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ message, sessionId });
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/public/assistant/message',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': data.length }
    };
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => resolve(body));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function test() {
  console.log('=== Complete meal under 800 ===');
  const r1 = await query('complete meal under 800', 'test1');
  console.log(r1);
  console.log('\n');
  
  console.log('=== What goes well with Chicken Mandi? ===');
  const r2 = await query('what goes well with Chicken Mandi?', 'test2');
  console.log(r2);
  console.log('\n');
  
  console.log('=== Spicy vegetarian under 350 ===');
  const r3 = await query('spicy vegetarian under 350', 'test3');
  console.log(r3);
}

test().catch(console.error);