const express = require('express');
const cors = require('cors');
const actor = require('./middleware/actor');
const flagRoutes = require('./routes/flags');

const app = express();
app.use(cors());
app.use(express.json());
app.use(actor);

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api/flags', flagRoutes);

app.use((err, _req, res, _next) => {
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return res.status(400).json({ error: 'Validation failed', details });
  }
  if (err.name === 'CastError') return res.status(400).json({ error: `Invalid value for ${err.path}` });
  if (err.code === 11000) return res.status(409).json({ error: 'Flag key already exists' });
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
