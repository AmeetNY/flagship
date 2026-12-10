// Regression guard: these pass today and must keep passing after your fixes.
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');
const { connect, disconnect, clear, makeFlag } = require('./helpers');

describe('baseline behaviour', () => {
  before(connect);
  after(disconnect);
  beforeEach(clear);

  it('creates and reads a flag', async () => {
    const created = await request(app).post('/api/flags').send(makeFlag());
    assert.equal(created.status, 201);
    const res = await request(app).get('/api/flags/sample-flag');
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'Sample Flag');
  });

  it('returns 404 for unknown flag', async () => {
    assert.equal((await request(app).get('/api/flags/nope')).status, 404);
  });

  it('evaluates fully rolled-out enabled flag as true', async () => {
    await request(app).post('/api/flags').send(makeFlag());
    const res = await request(app).post('/api/flags/evaluate').send({ flagKey: 'sample-flag', user: { id: 'u1' } });
    assert.equal(res.body.value, true);
  });

  it('targeting rule turns on an enabled flag at 0% rollout', async () => {
    await request(app).post('/api/flags').send(
      makeFlag({ rollout: 0, rules: [{ attribute: 'country', operator: 'equals', value: 'IN' }] })
    );
    const res = await request(app)
      .post('/api/flags/evaluate')
      .send({ flagKey: 'sample-flag', user: { id: 'u1', attributes: { country: 'IN' } } });
    assert.equal(res.body.value, true);
    assert.equal(res.body.reason, 'RULE_MATCH');
  });

  it('evaluate returns 404 for unknown flag', async () => {
    const res = await request(app).post('/api/flags/evaluate').send({ flagKey: 'nope', user: { id: 'u' } });
    assert.equal(res.status, 404);
  });
});
