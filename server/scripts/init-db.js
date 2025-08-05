const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Device = require('../models/Device');
require('dotenv').config();

const initializeDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/amc-tracker', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Clear existing data (optional - comment out if you want to preserve data)
    await User.deleteMany({});
    await Device.deleteMany({});
    console.log('Cleared existing data');

    // Create default users
    const adminPassword = await bcrypt.hash('password123', 10);
    const teamPassword = await bcrypt.hash('password123', 10);

    const adminUser = new User({
      name: 'Admin User',
      email: 'admin@example.com',
      password: adminPassword,
      role: 'admin',
      isActive: true
    });

    const teamUser = new User({
      name: 'Team Member',
      email: 'team@example.com',
      password: teamPassword,
      role: 'team_member',
      isActive: true
    });

    await adminUser.save();
    await teamUser.save();
    console.log('Created default users');

    // Create sample device models
    const sampleDevices = [
      {
        model: 'Model A-1000',
        category: 'Manufacturing',
        description: 'High-performance manufacturing device',
        isActive: true,
        createdBy: adminUser._id
      },
      {
        model: 'Model B-2000',
        category: 'Automation',
        description: 'Automated control system',
        isActive: true,
        createdBy: adminUser._id
      },
      {
        model: 'Model C-3000',
        category: 'Quality Control',
        description: 'Quality monitoring device',
        isActive: true,
        createdBy: adminUser._id
      },
      {
        model: 'Model D-4000',
        category: 'Safety',
        description: 'Safety monitoring system',
        isActive: true,
        createdBy: adminUser._id
      }
    ];

    for (const device of sampleDevices) {
      const newDevice = new Device(device);
      await newDevice.save();
    }
    console.log('Created sample device models');

    console.log('\n✅ Database initialized successfully!');
    console.log('\nDefault Users:');
    console.log('Admin: admin@example.com / password123');
    console.log('Team: team@example.com / password123');
    console.log('\nSample Device Models:');
    sampleDevices.forEach(device => {
      console.log(`- ${device.model} (${device.category})`);
    });

  } catch (error) {
    console.error('Error initializing database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

// Run the initialization
if (require.main === module) {
  initializeDatabase();
}

module.exports = initializeDatabase;