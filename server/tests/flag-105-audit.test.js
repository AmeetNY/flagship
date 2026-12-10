const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');
const { connect, disconnect, clear, makeFlag } = require('./helpers');

describe('FLAG-105: audit trail', () => {
  before(connect);
  after(disconnect);
  beforeEach(clear);

  it('records create, update, toggle and delete with the actor, newest first', async () => {
    await request(app).post('/api/flags').set('x-actor', 'alice').send(makeFlag({ enabled: false }));
    await request(app).patch('/api/flags/sample-flag').set('x-actor', 'bob').send({ rollout: 20 });
    await request(app).post('/api/flags/sample-flag/toggle').set('x-actor', 'carol');
    await request(app).delete('/api/flags/sample-flag').set('x-actor', 'dave');

    const res = await request(app).get('/api/flags/sample-flag/audit');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.map((l) => l.action), ['delete', 'toggle', 'update', 'create']);
    assert.deepEqual(res.body.map((l) => l.actor), ['dave', 'carol', 'bob', 'alice']);
  });

  it('toggle audit entry captures before and after state', async () => {
    await request(app).post('/api/flags').send(makeFlag({ enabled: false }));
    await request(app).post('/api/flags/sample-flag/toggle').set('x-actor', 'zed');
    const [entry] = (await request(app).get('/api/flags/sample-flag/audit')).body;
    assert.equal(entry.action, 'toggle');
    assert.equal(entry.before.enabled, false);
    assert.equal(entry.after.enabled, true);
  });

  it('update audit entry stores a real before/after, not the raw request body', async () => {
    await request(app).post('/api/flags').send(makeFlag({ rollout: 10 }));
    await request(app).patch('/api/flags/sample-flag').send({ rollout: 60 });
    const update = (await request(app).get('/api/flags/sample-flag/audit')).body.find((l) => l.action === 'update');
    assert.equal(update.before.rollout, 10);
    assert.equal(update.after.rollout, 60);
    assert.equal(update.after.key, 'sample-flag', 'after should be the full resulting document');
  });
});
