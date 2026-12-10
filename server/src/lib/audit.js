const AuditLog = require('../models/AuditLog');

/** Persist one audit entry. Every state-changing flag operation should call this. */
async function record({ flagKey, action, actor, before, after }) {
  return AuditLog.create({ flagKey, action, actor, before, after });
}

module.exports = { record };
