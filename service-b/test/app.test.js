const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

describe('service-b', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp();
    server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET /health returns ok status', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'service-b');
  });

  it('GET /api/items returns item list', async () => {
    const res = await fetch(`${baseUrl}/api/items`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.service, 'service-b');
    assert.ok(Array.isArray(body.items));
    assert.equal(body.items.length, 3);
  });

  it('GET /api/items/:id returns 404 for unknown id', async () => {
    const res = await fetch(`${baseUrl}/api/items/999`);
    assert.equal(res.status, 404);
  });
});
