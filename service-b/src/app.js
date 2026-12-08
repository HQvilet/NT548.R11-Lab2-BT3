const express = require('express');

const DEFAULT_ITEMS = [
  { id: 1, name: 'Keyboard', price: 120 },
  { id: 2, name: 'Mouse', price: 60 },
  { id: 3, name: 'Monitor', price: 350 },
];

/**
 * Create the Express application for service-b.
 * @returns {import('express').Express}
 */
function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'service-b',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/items', (_req, res) => {
    res.json({
      service: 'service-b',
      items: DEFAULT_ITEMS,
    });
  });

  app.get('/api/items/:id', (req, res) => {
    const id = Number(req.params.id);
    const item = DEFAULT_ITEMS.find((entry) => entry.id === id);
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }
    return res.json({ service: 'service-b', item });
  });

  return app;
}

module.exports = { createApp };
