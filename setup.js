const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/amc-tracker', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Import models
const User = require('./server/models/User');
const Device = require('./server/models/Device');

async function setupDatabase() {
  try {
    console.log('Setting up database...');

    // Create admin user if it doesn't exist
    const adminExists = await User.findOne({ email: 'admin@example.com' });
    if (!adminExists) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      
      const adminUser = new User({
        name: 'Admin User',
        email: 'admin@example.com',
        password: hashedPassword,
        role: 'admin'
      });
      
      await adminUser.save();
      console.log('✅ Admin user created: admin@example.com / admin123');
    } else {
      console.log('ℹ️  Admin user already exists');
    }

    // Create some default device models
    const defaultDevices = [
      { model: 'Model A-100', category: 'Manufacturing', description: 'High-precision manufacturing device' },
      { model: 'Model B-200', category: 'Quality Control', description: 'Quality control and testing device' },
      { model: 'Model C-300', category: 'Assembly', description: 'Automated assembly line device' },
      { model: 'Model D-400', category: 'Packaging', description: 'Packaging and labeling device' }
    ];

    for (const deviceData of defaultDevices) {
      const deviceExists = await Device.findOne({ model: deviceData.model });
      if (!deviceExists) {
        const device = new Device({
          ...deviceData,
          createdBy: adminExists?._id || (await User.findOne({ role: 'admin' }))._id
        });
        await device.save();
        console.log(`✅ Device model created: ${deviceData.model}`);
      }
    }

    console.log('✅ Database setup completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Start the server: npm run server');
    console.log('2. Start the client: npm run client');
    console.log('3. Access the application at http://localhost:3000');
    console.log('4. Login with admin@example.com / admin123');

  } catch (error) {
    console.error('❌ Error setting up database:', error);
  } finally {
    mongoose.connection.close();
  }
}

// Run setup if this file is executed directly
if (require.main === module) {
  setupDatabase();
}

module.exports = setupDatabase;