const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');
const Flag = require('../src/models/Flag');
const { connect, disconnect, clear } = require('./helpers');

const keys = (res) => res.body.data.map((f) => f.key);

describe('FLAG-106: list pagination and search', () => {
  before(connect);
  after(disconnect);
  beforeEach(async () => {
    await clear();
    const docs = Array.from({ length: 25 }, (_, i) => ({
      key: `flag-${String(i).padStart(2, '0')}`,
      name: i === 3 ? 'Beta (Checkout)' : `Flag ${i}`,
    }));
    await Flag.insertMany(docs);
  });

  it('page 1 is the first page', async () => {
    const res = await request(app).get('/api/flags?page=1&limit=10');
    assert.equal(res.status, 200);
    assert.deepEqual(keys(res), Array.from({ length: 10 }, (_, i) => `flag-${String(i).padStart(2, '0')}`));
  });

  it('page 3 returns the remaining 5', async () => {
    const res = await request(app).get('/api/flags?page=3&limit=10');
    assert.equal(keys(res).length, 5);
  });

  it('total is the total match count, not the page size', async () => {
    const res = await request(app).get('/api/flags?page=1&limit=10');
    assert.equal(res.body.total, 25);
  });

  it('search is case-insensitive', async () => {
    const res = await request(app).get('/api/flags?search=FLAG-0');
    assert.equal(res.body.total, 10);
  });

  it('search treats special characters literally and does not 500', async () => {
    const res = await request(app).get('/api/flags?search=' + encodeURIComponent('(Checkout'));
    assert.equal(res.status, 200);
    assert.deepEqual(keys(res), ['flag-03']);
  });

  it('limit is capped at 100 and invalid values fall back to defaults', async () => {
    const big = await request(app).get('/api/flags?limit=100000');
    assert.equal(big.body.limit, 100);
    const bad = await request(app).get('/api/flags?page=-4&limit=abc');
    assert.equal(bad.body.page, 1);
    assert.equal(bad.body.limit, 20);
  });
});
