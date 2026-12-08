require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding');

    const hubs = [
      { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
      { name: 'Vadodara Express Hub', city: 'Vadodara', pincode: '390001', isOperational: true },
      { name: 'Surat South Hub', city: 'Surat', pincode: '395003', isOperational: true },
      { name: 'Rajkot Maintenance Hub', city: 'Rajkot', pincode: '360001', isOperational: false },
    ];

    for (const hubData of hubs) {
      await Hub.findOneAndUpdate(
        { name: hubData.name },
        { $set: hubData },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log('Seeded 4 hubs (including 1 non-operational hub).');

    const agentEmail = process.env.SEED_AGENT_EMAIL || 'agent@swiftparcel.com';
    const existingAgent = await Customer.findOne({ email: agentEmail });
    if (!existingAgent) {
      if (!process.env.SEED_AGENT_PASSWORD) {
        throw new Error('SEED_AGENT_PASSWORD must be set before creating the seed agent.');
      }

      const hashedPassword = await bcrypt.hash(process.env.SEED_AGENT_PASSWORD, 10);
      await Customer.create({
        name: 'Delivery Agent',
        email: agentEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'agent',
      });
      console.log(`Seeded agent user: ${agentEmail}`);
    } else {
      console.log('Agent user already exists.');
    }

    await mongoose.disconnect();
    console.log('Seeding complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err.message);
    process.exit(1);
  }
};

seedData();
