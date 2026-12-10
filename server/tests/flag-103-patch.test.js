const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');
const { connect, disconnect, clear, makeFlag } = require('./helpers');

describe('FLAG-103: PATCH /api/flags/:key', () => {
  before(connect);
  after(disconnect);
  beforeEach(async () => {
    await clear();
    await request(app).post('/api/flags').send(makeFlag({ rollout: 10 }));
  });

  it('returns the UPDATED document', async () => {
    const res = await request(app).patch('/api/flags/sample-flag').send({ rollout: 60, name: 'Renamed' });
    assert.equal(res.status, 200);
    assert.equal(res.body.rollout, 60);
    assert.equal(res.body.name, 'Renamed');
  });

  it('rejects rollout above 100 with 400 and does not persist it', async () => {
    const res = await request(app).patch('/api/flags/sample-flag').send({ rollout: 150 });
    assert.equal(res.status, 400);
    const stored = await request(app).get('/api/flags/sample-flag');
    assert.equal(stored.body.rollout, 10);
  });

  it('rejects negative rollout', async () => {
    assert.equal((await request(app).patch('/api/flags/sample-flag').send({ rollout: -5 })).status, 400);
  });

  it('key is immutable', async () => {
    const res = await request(app).patch('/api/flags/sample-flag').send({ key: 'hijacked', name: 'X' });
    assert.ok([200, 400].includes(res.status));
    assert.equal((await request(app).get('/api/flags/sample-flag')).status, 200);
    assert.equal((await request(app).get('/api/flags/hijacked')).status, 404);
  });

  it('unknown flag returns 404', async () => {
    assert.equal((await request(app).patch('/api/flags/missing').send({ name: 'x' })).status, 404);
  });
});
