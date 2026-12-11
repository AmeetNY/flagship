/**
 * Pure flag evaluation. No I/O here so it is easy to unit test.
 *
 * Intended semantics (see docs in README):
 *   1. A disabled flag is OFF for everyone (kill switch).
 *   2. If any targeting rule matches the user, the flag is ON.
 *   3. Otherwise the user is bucketed 0-99 and receives the flag if bucket < rollout.
 */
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

function evaluate(flag, user = {}) {
  const attrs = user.attributes || {};

  // fix FLAG-102 
  if (!flag.enabled) {
    return { value: false, reason: 'DISABLED' };
  }

  if ((flag.rules || []).some((r) => matchesRule(r, attrs))) {
    return { value: true, reason: 'RULE_MATCH' };
  }

  const bucket = Math.floor(Math.random() * 100);
  if (bucket <= flag.rollout) {
    return { value: true, reason: 'ROLLOUT' };
  }
  return { value: false, reason: 'ROLLOUT_EXCLUDED' };
}

module.exports = { evaluate, matchesRule };
