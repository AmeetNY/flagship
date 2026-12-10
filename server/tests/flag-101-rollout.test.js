const { describe, it } = require('node:test');
const assert = require('node:assert');
const { evaluate } = require('../src/lib/evaluate');

const flag = (rollout) => ({ key: 'rollout-flag', enabled: true, rollout, rules: [] });
const users = (n) => Array.from({ length: n }, (_, i) => ({ id: `user-${i}` }));

describe('FLAG-101: percentage rollout', () => {
  it('is sticky: the same user always gets the same answer', () => {
    for (const u of users(50)) {
      const first = evaluate(flag(50), u).value;
      for (let i = 0; i < 20; i++) assert.equal(evaluate(flag(50), u).value, first, `user ${u.id} flipped`);
    }
  });

  it('0% rollout enables nobody', () => {
    const on = users(3000).filter((u) => evaluate(flag(0), u).value);
    assert.equal(on.length, 0);
  });

  it('100% rollout enables everybody', () => {
    const off = users(3000).filter((u) => !evaluate(flag(100), u).value);
    assert.equal(off.length, 0);
  });

  it('50% rollout is roughly balanced', () => {
    const on = users(4000).filter((u) => evaluate(flag(50), u).value).length;
    assert.ok(on > 1800 && on < 2200, `expected ~2000 enabled, got ${on}`);
  });

  it('different flags bucket the same user independently', () => {
    const a = { ...flag(50), key: 'flag-a' };
    const b = { ...flag(50), key: 'flag-b' };
    const same = users(1000).filter((u) => evaluate(a, u).value === evaluate(b, u).value).length;
    assert.ok(same < 650, `buckets look correlated across flags (${same}/1000 identical)`);
  });
});
