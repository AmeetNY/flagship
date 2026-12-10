const mongoose = require('mongoose');
const app = require('./app');
const Flag = require('./models/Flag');
const AuditLog = require('./models/AuditLog');

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/flagship';

(async () => {
  await mongoose.connect(MONGO_URI);
  await Promise.all([Flag.init(), AuditLog.init()]);
  app.listen(PORT, () => console.log(`Flagship API on :${PORT} (${MONGO_URI})`));
})().catch((e) => {
  console.error('Failed to start', e);
  process.exit(1);
});
