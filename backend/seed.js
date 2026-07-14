// Optional: run this from your OWN computer if you ever have terminal access.
// You do NOT need this file if you're using the "Seed Database" button described
// in the installation guide - that works entirely from the browser, no terminal needed.
require('dotenv').config();
const mongoose = require('mongoose');
const { runSeed } = require('./seedData');

async function main() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI missing. Add it to your .env file first.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  const result = await runSeed();

  console.log('Routes created:', result.routes.join(', '));
  console.log('Test drivers created (password for all: test1234):');
  result.drivers.forEach((phone) => console.log(`  phone=${phone}`));

  console.log('\nSeeding complete. You can now log in as a driver and pick a route.');
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
