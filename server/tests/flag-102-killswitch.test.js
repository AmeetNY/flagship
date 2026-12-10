const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');
const { evaluate } = require('../src/lib/evaluate');
const { connect, disconnect, clear, makeFlag } = require('./helpers');

describe('FLAG-102: kill switch', () => {
  it('disabled flag is OFF even when a targeting rule matches (unit)', () => {
    const f = { key: 'k', enabled: false, rollout: 100, rules: [{ attribute: 'plan', operator: 'equals', value: 'enterprise' }] };
    const r = evaluate(f, { id: 'u1', attributes: { plan: 'enterprise' } });
    assert.equal(r.value, false);
    assert.equal(r.reason, 'DISABLED');
  });

  describe('through the API', () => {
    before(connect);
    after(disconnect);
    beforeEach(clear);

    it('POST /evaluate respects the kill switch', async () => {
      await request(app).post('/api/flags').send(
        makeFlag({ enabled: false, rules: [{ attribute: 'country', operator: 'in', value: ['US'] }] })
      );
      const res = await request(app)
        .post('/api/flags/evaluate')
        .send({ flagKey: 'sample-flag', user: { id: 'u1', attributes: { country: 'US' } } });
      assert.equal(res.body.value, false);
    });
  });
});
