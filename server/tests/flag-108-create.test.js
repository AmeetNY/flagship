const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');
const { connect, disconnect, clear, makeFlag } = require('./helpers');

describe('FLAG-108: create validation and error mapping', () => {
  before(connect);
  after(disconnect);
  beforeEach(clear);

  it('duplicate key returns 409', async () => {
    await request(app).post('/api/flags').send(makeFlag());
    const res = await request(app).post('/api/flags').send(makeFlag());
    assert.equal(res.status, 409);
    assert.doesNotMatch(JSON.stringify(res.body), /E11000|MongoServerError/, 'driver internals leaked');
  });

  it('missing name returns 400 with a useful message', async () => {
    const res = await request(app).post('/api/flags').send({ key: 'no-name' });
    assert.equal(res.status, 400);
    assert.match(JSON.stringify(res.body), /name/i);
  });

  for (const bad of ['Bad Key!', 'UPPER', 'has space', '-leading', 'x'.repeat(65), '']) {
    it(`rejects invalid key ${JSON.stringify(bad.slice(0, 12))}`, async () => {
      const res = await request(app).post('/api/flags').send(makeFlag({ key: bad }));
      assert.equal(res.status, 400);
    });
  }

  it('accepts a valid kebab-case key', async () => {
    const res = await request(app).post('/api/flags').send(makeFlag({ key: 'good-key-1' }));
    assert.equal(res.status, 201);
  });

});
