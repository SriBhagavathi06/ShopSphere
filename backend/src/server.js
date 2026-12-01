require('dotenv').config();
const mongoose = require('mongoose');

for (const key of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`Missing required env var: ${key}`);
    process.exit(1);
  }
}

const app = require('./app');
const { seedDemo } = require('./utils/seed');

const PORT = process.env.PORT || 5000;

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
  if (process.env.SEED_DEMO === 'true') await seedDemo();
  app.listen(PORT, () => console.log(`API listening on port ${PORT}`));
})().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
