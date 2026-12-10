const mongoose = require('mongoose');

const auditSchema = new mongoose.Schema(
  {
    flagKey: { type: String, required: true, index: true },
    action: { type: String, enum: ['create', 'update', 'toggle', 'delete'], required: true },
    actor: { type: String, default: 'unknown' },
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

module.exports = mongoose.model('AuditLog', auditSchema);
