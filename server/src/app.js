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
  console.error(err);
  res.status(500).json({ error: err.message });
});

module.exports = app;
