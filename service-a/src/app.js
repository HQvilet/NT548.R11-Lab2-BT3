const express = require('express');

/**
 * Create the Express application for service-a.
 * @param {object} [options]
 * @param {string} [options.serviceBUrl] - Base URL for service-b
 * @returns {import('express').Express}
 */
function createApp(options = {}) {
  const app = express();
  const serviceBUrl = (options.serviceBUrl || process.env.SERVICE_B_URL || 'http://localhost:3002').replace(/\/+$/, '');

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'service-a',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/info', (_req, res) => {
    res.json({
      service: 'service-a',
      version: '1.0.0',
      serviceBUrl,
    });
  });

  app.get('/api/orders', async (_req, res) => {
    try {
      const response = await fetch(`${serviceBUrl}/api/items`);
      if (!response.ok) {
        return res.status(502).json({
          error: 'Failed to fetch items from service-b',
          upstreamStatus: response.status,
        });
      }

      const data = await response.json();
      const items = Array.isArray(data.items) ? data.items : [];

      return res.json({
        service: 'service-a',
        orderId: 'ORD-1001',
        itemCount: items.length,
        items,
      });
    } catch (err) {
      return res.status(502).json({
        error: 'service-b is unreachable',
        details: err.message,
      });
    }
  });

  return app;
}

module.exports = { createApp };
