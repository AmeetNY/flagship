const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');
const Flag = require('../src/models/Flag');
const { connect, disconnect, clear } = require('./helpers');

describe('FLAG-107: query operator injection', () => {
  before(connect);
  after(disconnect);
  beforeEach(async () => {
    await clear();
    await Flag.insertMany([
      { key: 'dev-flag', name: 'Dev', environment: 'dev', tags: ['a'] },
      { key: 'prod-flag', name: 'Prod', environment: 'prod', tags: ['b'] },
    ]);
  });

  it('rejects operator objects in ?environment[...] with 400', async () => {
    const res = await request(app).get('/api/flags?environment[$ne]=prod');
    assert.equal(res.status, 400);
  });

  it('rejects operator objects in ?tag[...] with 400', async () => {
    const res = await request(app).get('/api/flags?tag[$ne]=a');
    assert.equal(res.status, 400);
  });

  it('rejects operator objects in ?search[...] with 400', async () => {
    const res = await request(app).get('/api/flags?search[$ne]=zzz');
    assert.equal(res.status, 400);
  });

  it('still filters normally with plain strings', async () => {
    const res = await request(app).get('/api/flags?environment=prod');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.map((f) => f.key), ['prod-flag']);
  });
});
