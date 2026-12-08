const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../src/app');

describe('service-a', () => {
  let mockServiceB;
  let serviceBUrl;
  let serverA;
  let baseUrlA;

  before(async () => {
    mockServiceB = http.createServer((req, res) => {
      if (req.url === '/api/items') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ items: [{ id: 1, name: 'Mock Item', price: 50 }] }));
        return;
      }
      res.writeHead(404);
      res.end();
    });

    await new Promise((resolve) => mockServiceB.listen(0, '127.0.0.1', resolve));
    const addrB = mockServiceB.address();
    serviceBUrl = `http://127.0.0.1:${addrB.port}`;

    const app = createApp({ serviceBUrl });
    serverA = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addrA = serverA.address();
    baseUrlA = `http://127.0.0.1:${addrA.port}`;
  });

  after(async () => {
    await new Promise((resolve) => serverA.close(resolve));
    await new Promise((resolve) => mockServiceB.close(resolve));
  });

  it('GET /health returns ok status', async () => {
    const res = await fetch(`${baseUrlA}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'service-a');
  });

  it('GET /api/orders fetches items from service-b', async () => {
    const res = await fetch(`${baseUrlA}/api/orders`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.service, 'service-a');
    assert.equal(body.itemCount, 1);
    assert.equal(body.items[0].name, 'Mock Item');
  });
});
