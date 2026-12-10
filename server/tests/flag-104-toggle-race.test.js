const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');
const { connect, disconnect, clear, makeFlag } = require('./helpers');

describe('FLAG-104: toggle under concurrency', () => {
  before(connect);
  after(disconnect);
  beforeEach(async () => {
    await clear();
    await request(app).post('/api/flags').send(makeFlag({ enabled: false }));
  });

  it('an even number of concurrent toggles returns to the original state', async () => {
    const N = 40;
    await Promise.all(Array.from({ length: N }, () => request(app).post('/api/flags/sample-flag/toggle')));
    const res = await request(app).get('/api/flags/sample-flag');
    assert.equal(res.body.enabled, false, 'lost update: toggles overwrote each other');
  });

  it('an odd number of concurrent toggles flips the state', async () => {
    await Promise.all(Array.from({ length: 41 }, () => request(app).post('/api/flags/sample-flag/toggle')));
    const res = await request(app).get('/api/flags/sample-flag');
    assert.equal(res.body.enabled, true);
  });

  it('toggle response reflects the new state', async () => {
    const res = await request(app).post('/api/flags/sample-flag/toggle');
    assert.equal(res.body.enabled, true);
  });

  it('toggle of unknown flag is 404', async () => {
    assert.equal((await request(app).post('/api/flags/nope/toggle')).status, 404);
  });
});
