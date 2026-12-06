const mongoose = require('mongoose');

const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tc2024';

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 3000 });
  return mongoose.connection;
}

module.exports = { connectDatabase, mongoUrl };
