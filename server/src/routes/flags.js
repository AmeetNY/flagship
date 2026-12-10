const express = require('express');
const Flag = require('../models/Flag');
const AuditLog = require('../models/AuditLog');
const { record } = require('../lib/audit');
const { evaluate } = require('../lib/evaluate');

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---- Evaluate -------------------------------------------------------------
router.post(
  '/evaluate',
  wrap(async (req, res) => {
    const { flagKey, user } = req.body;
    const flag = await Flag.findOne({ key: flagKey });
    if (!flag) return res.status(404).json({ error: 'Flag not found' });
    res.json({ flagKey, ...evaluate(flag, user || {}) });
  })
);

// ---- List -----------------------------------------------------------------
router.get(
  '/',
  wrap(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    const filter = {};
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search } },
        { key: { $regex: req.query.search } },
      ];
    }
    if (req.query.tag) filter.tags = req.query.tag;
    if (req.query.environment) filter.environment = req.query.environment;

    const flags = await Flag.find(filter)
      .sort({ key: 1 })
      .skip(page * limit)
      .limit(limit);

    res.json({ data: flags, page, limit, total: flags.length });
  })
);

// ---- Create ---------------------------------------------------------------
router.post(
  '/',
  wrap(async (req, res) => {
    const flag = await Flag.create(req.body);
    await record({ flagKey: flag.key, action: 'create', actor: req.actor, after: flag.toObject() });
    res.status(201).json(flag);
  })
);

// ---- Read -----------------------------------------------------------------
router.get(
  '/:key',
  wrap(async (req, res) => {
    const flag = await Flag.findOne({ key: req.params.key });
    if (!flag) return res.status(404).json({ error: 'Flag not found' });
    res.json(flag);
  })
);

// ---- Update ---------------------------------------------------------------
router.patch(
  '/:key',
  wrap(async (req, res) => {
    const before = await Flag.findOneAndUpdate({ key: req.params.key }, req.body);
    if (!before) return res.status(404).json({ error: 'Flag not found' });
    await record({
      flagKey: req.params.key,
      action: 'update',
      actor: req.actor,
      before: before.toObject(),
      after: req.body,
    });
    res.json(before);
  })
);

// ---- Toggle ---------------------------------------------------------------
router.post(
  '/:key/toggle',
  wrap(async (req, res) => {
    const flag = await Flag.findOne({ key: req.params.key });
    if (!flag) return res.status(404).json({ error: 'Flag not found' });
    flag.enabled = !flag.enabled;
    await flag.save();
    res.json(flag);
  })
);

// ---- Delete ---------------------------------------------------------------
router.delete(
  '/:key',
  wrap(async (req, res) => {
    const flag = await Flag.findOneAndDelete({ key: req.params.key });
    if (!flag) return res.status(404).json({ error: 'Flag not found' });
    res.status(204).end();
  })
);

// ---- Audit trail ----------------------------------------------------------
router.get(
  '/:key/audit',
  wrap(async (req, res) => {
    const logs = await AuditLog.find({ flagKey: req.params.key });
    res.json(logs);
  })
);

module.exports = router;
