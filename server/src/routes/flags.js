const express = require('express');
const Flag = require('../models/Flag');
const AuditLog = require('../models/AuditLog');
const { record } = require('../lib/audit');
const { evaluate } = require('../lib/evaluate');

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const badRequest = (msg) => Object.assign(new Error(msg), { status: 400 });
const asString = (v, name) => {
  if (v === undefined || v === '') return undefined;
  if (typeof v !== 'string') throw badRequest(`${name} must be a string`);
  return v;
};
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ENVIRONMENTS = ['dev', 'staging', 'prod'];
const PATCHABLE = ['name', 'description', 'enabled', 'rollout', 'rules', 'tags', 'environment'];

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
    const search = asString(req.query.search, 'search');
    const tag = asString(req.query.tag, 'tag');
    const environment = asString(req.query.environment, 'environment');
    if (environment && !ENVIRONMENTS.includes(environment)) {
      throw badRequest(`environment must be one of: ${ENVIRONMENTS.join(', ')}`);
    }

    const filter = {};
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = [{ name: rx }, { key: rx }];
    }
    if (tag) filter.tags = tag;
    if (environment) filter.environment = environment;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const [data, total] = await Promise.all([
      Flag.find(filter).sort({ key: 1 }).skip((page - 1) * limit).limit(limit),
      Flag.countDocuments(filter),
    ]);

    res.json({ data, page, limit, total });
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
    const flag = await Flag.findOne({ key: req.params.key });
    if (!flag) return res.status(404).json({ error: 'Flag not found' });

    const before = flag.toObject();
    for (const field of PATCHABLE) {
      if (req.body[field] !== undefined) flag.set(field, req.body[field]);
    }
    await flag.save(); // runs validators; a ValidationError becomes a 400 via the FLAG-108 handler

    await record({
      flagKey: flag.key,
      action: 'update',
      actor: req.actor,
      before,
      after: flag.toObject(),
    });
    res.json(flag);
  })
);

// ---- Toggle ---------------------------------------------------------------
router.post(
  '/:key/toggle',
  wrap(async (req, res) => {
    const after = await Flag.findOneAndUpdate(
      { key: req.params.key },
      [{ $set: { enabled: { $not: '$enabled' } } }],
      { new: true }
    );
    if (!after) return res.status(404).json({ error: 'Flag not found' });

    const before = { ...after.toObject(), enabled: !after.enabled };
    await record({
      flagKey: after.key,
      action: 'toggle',
      actor: req.actor,
      before,
      after: after.toObject(),
    });
    res.json(after);
  })
);

// ---- Delete ---------------------------------------------------------------
router.delete(
  '/:key',
  wrap(async (req, res) => {
    const flag = await Flag.findOneAndDelete({ key: req.params.key });
    if (!flag) return res.status(404).json({ error: 'Flag not found' });
    await record({ flagKey: flag.key, action: 'delete', actor: req.actor, before: flag.toObject() });
    res.status(204).end();
  })
);

// ---- Audit trail ----------------------------------------------------------
router.get(
  '/:key/audit',
  wrap(async (req, res) => {
    const logs = await AuditLog.find({ flagKey: req.params.key }).sort({ createdAt: -1, _id: -1 });
    res.json(logs);
  })
);

module.exports = router;
