const mongoose = require('mongoose');
const Flag = require('../src/models/Flag');
const AuditLog = require('../src/models/AuditLog');

let mem;

/**
 * Uses MONGO_URI if set (e.g. a local mongod on the HackerRank VM),
 * otherwise spins up an in-memory MongoDB (downloads a binary on first run).
 */
async function connect() {
  let uri = process.env.MONGO_URI;
  if (!uri) {
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mem = await MongoMemoryServer.create();
      uri = mem.getUri();
    } catch (e) {
      // No network to fetch the binary: fall back to a locally running mongod.
      console.warn('[tests] in-memory MongoDB unavailable, using mongodb://127.0.0.1:27017');
      uri = 'mongodb://127.0.0.1:27017';
    }
  }
  await mongoose.connect(uri, { dbName: `flagship_test_${process.pid}` });
  await Promise.all([Flag.init(), AuditLog.init()]);
}

async function disconnect() {
  if (!mem) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mem) await mem.stop();
}

async function clear() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

const makeFlag = (over = {}) => ({
  key: 'sample-flag',
  name: 'Sample Flag',
  enabled: true,
  rollout: 100,
  ...over,
});

module.exports = { connect, disconnect, clear, makeFlag };
