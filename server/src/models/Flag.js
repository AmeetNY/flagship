const mongoose = require('mongoose');

const ruleSchema = new mongoose.Schema(
  {
    attribute: { type: String, required: true },
    operator: { type: String, enum: ['equals', 'in', 'contains'], required: true },
    value: mongoose.Schema.Types.Mixed,
  },
  { _id: false }
);

const flagSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true,
    match: [/^[a-z0-9][a-z0-9-]{0,63}$/, 'key must be lowercase kebab-case, max 64 chars'] },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    enabled: { type: Boolean, default: false },
    // Percentage of users (0-100) that receive the flag when no targeting rule matches
    rollout: { type: Number, default: 100, min: 0, max: 100 },
    rules: { type: [ruleSchema], default: [] },
    tags: { type: [String], default: [] },
    environment: { type: String, enum: ['dev', 'staging', 'prod'], default: 'dev' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Flag', flagSchema);
