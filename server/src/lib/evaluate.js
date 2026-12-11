
const crypto = require('crypto');

/** Deterministic bucket 0-99 per (flag, user): sticky for a user, independent across flags. */
const bucketFor = (key, userId) =>
  crypto.createHash('md5').update(`${key}:${userId}`).digest().readUInt32BE(0) % 100;

// ...matchesRule...
function matchesRule(rule, attrs) {
  const actual = attrs[rule.attribute];
  switch (rule.operator) {
    case 'equals':
      return actual === rule.value;
    case 'in':
      return Array.isArray(rule.value) && rule.value.includes(actual);
    case 'contains':
      return typeof actual === 'string' && actual.includes(rule.value);
    default:
      return false;
  }
}

/**
 * Pure flag evaluation. No I/O here so it is easy to unit test.
 *
 * Intended semantics (see docs in README):
 *   1. A disabled flag is OFF for everyone (kill switch).
 *   2. If any targeting rule matches the user, the flag is ON.
 *   3. Otherwise the user is bucketed 0-99 and receives the flag if bucket < rollout.
 */

function evaluate(flag, user = {}) {
  const attrs = user.attributes || {};

  // Kill switch: a disabled flag is OFF for everyone, even users matching a targeting rule.
  if (!flag.enabled) {
    return { value: false, reason: 'DISABLED' };
  }

  if ((flag.rules || []).some((r) => matchesRule(r, attrs))) {
    return { value: true, reason: 'RULE_MATCH' };
  }

  const bucket = bucketFor(flag.key, user.id);
  if (bucket < flag.rollout) {
    return { value: true, reason: 'ROLLOUT' };
  }
  return { value: false, reason: 'ROLLOUT_EXCLUDED' };
}

module.exports = { evaluate, matchesRule };
