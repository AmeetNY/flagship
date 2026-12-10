const mongoose = require('mongoose');
const Flag = require('./models/Flag');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/flagship';
const names = ['beta-checkout', 'new-dashboard', 'dark-mode', 'ai-search', 'bulk-export', 'payroll-v2',
  'compliance-banner', 'sso-login', 'audit-export', 'mobile-nav', 'rate-limiter', 'async-reports'];

(async () => {
  await mongoose.connect(MONGO_URI);
  await Flag.deleteMany({});
  const docs = [];
  for (let i = 0; i < 25; i++) {
    const base = names[i % names.length];
    docs.push({
      key: i < names.length ? base : `${base}-${i}`,
      name: base.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') + (i >= names.length ? ` ${i}` : ''),
      description: `Seeded flag #${i}`,
      enabled: i % 3 === 0,
      rollout: [0, 10, 50, 100][i % 4],
      tags: i % 2 ? ['beta'] : ['core'],
      environment: ['dev', 'staging', 'prod'][i % 3],
      rules: i % 5 === 0 ? [{ attribute: 'country', operator: 'in', value: ['US', 'IN'] }] : [],
    });
  }
  await Flag.insertMany(docs);
  console.log(`Seeded ${docs.length} flags`);
  await mongoose.disconnect();
})();
