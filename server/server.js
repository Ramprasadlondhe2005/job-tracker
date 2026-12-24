require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const applicationRoutes = require('./routes/applications');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/jobtrail';

const connectDB = async () => {
  await mongoose.connect(MONGO_URI);
  console.log('MongoDB connected');
};

app.use(cors());
app.use(express.json());

app.use('/api/applications', applicationRoutes);

app.use(errorHandler);

const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`JobTrail server running on port ${PORT}`);
  });
};

start();
