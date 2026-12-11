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
const ENVIRONMENTS = ['dev', 'staging', 'prod'];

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
    if (search) filter.$or = [{ name: { $regex: search } }, { key: { $regex: search } }];
    if (tag) filter.tags = tag;
    if (environment) filter.environment = environment;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;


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
