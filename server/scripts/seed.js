require('dotenv').config();
const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('../models/User');
const Application = require('../models/Application');
const { MONGO_URI } = require('../config/env');
const { buildSampleApplications } = require('../utils/sampleData');

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  let demoUser = await User.findOne({ email: 'demo@jobtrail.app' });
  if (!demoUser) {
    demoUser = await User.create({
      name: 'Demo Candidate',
      email: 'demo@jobtrail.app',
      password: crypto.randomBytes(24).toString('hex'),
      targetRole: 'Full Stack Engineer (SDE-1)',
      defaultCurrency: 'INR',
      weeklyGoal: 10,
      isDemo: true,
    });
    console.log('Created demo@jobtrail.app user');
  }

  await Application.deleteMany({ user: demoUser._id });
  const docs = buildSampleApplications(demoUser._id);
  await Application.insertMany(docs);
  console.log(`Seeded ${docs.length} realistic sample applications for demo@jobtrail.app`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
