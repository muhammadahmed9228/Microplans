import test from 'node:test';
import assert from 'node:assert/strict';

const originalLimit = process.env.TEMP_AUTH_RATE_LIMIT;
delete process.env.TEMP_AUTH_RATE_LIMIT;
const { app } = await import('../src/temporary/app.js');
process.env.TEMP_AUTH_RATE_LIMIT = '4';
const { app: limitedApp } = await import('../src/temporary/app.js?configured-limit');
if (originalLimit === undefined) delete process.env.TEMP_AUTH_RATE_LIMIT;
else process.env.TEMP_AUTH_RATE_LIMIT = originalLimit;

async function withServer(application, check) {
  const server = await new Promise(resolve => {
    const listener = application.listen(0, '127.0.0.1', () => resolve(listener));
  });
  try {
    await check(`http://127.0.0.1:${server.address().port}/api/temp/auth`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

const attempt = base => fetch(`${base}/continue`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  // Invalid input exercises authentication throttling without accessing MongoDB.
  body: JSON.stringify({ cnic: 'invalid' }),
});

test('a shared network can make over 1000 authentication requests', async () => {
  await withServer(app, async base => {
    for (let i = 0; i < 1001; i++) {
      const response = await attempt(base);
      assert.equal(response.status, 400);
      await response.text();
    }
  });
});

test('configured authentication limit returns JSON and permits sign-out', async () => {
  await withServer(limitedApp, async base => {
    for (let i = 0; i < 4; i++) {
      const response = await attempt(base);
      assert.equal(response.status, 400);
      await response.text();
    }
    const blocked = await attempt(base);
    assert.equal(blocked.status, 429);
    assert.equal((await blocked.json()).message, 'Too many sign-in attempts. Please try again shortly.');
    assert.equal((await fetch(`${base}/logout`, { method: 'POST' })).status, 204);
  });
});
