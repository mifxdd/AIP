const mongoose = require('mongoose');
const Gpu = require('./models/Gpu');
const { data } = require('./data');

async function seedDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tc2024';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    const count = await Gpu.countDocuments();
    if (count > 0) {
      console.log(`tc2024.cards already contains ${count} records; no changes made.`);
      return;
    }
    await Gpu.insertMany(data);
    console.log(`Inserted ${data.length} graphics cards into tc2024.cards.`);
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase().catch((error) => {
  console.error(`MongoDB seed failed: ${error.message}`);
  process.exitCode = 1;
});
