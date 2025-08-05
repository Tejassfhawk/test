const cron = require('node-cron');
const Client = require('../models/Client');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendSubscriptionExpiryNotification, sendAMCExpiryNotification } = require('./emailService');

// Check for expiring subscriptions and AMCs daily at 9 AM
const scheduleExpiryChecks = () => {
  cron.schedule('0 9 * * *', async () => {
    console.log('Running daily expiry check...');
    await checkExpiringSubscriptions();
    await checkExpiringAMCs();
  });
};

// Check for expiring software subscriptions
const checkExpiringSubscriptions = async () => {
  try {
    const now = new Date();
    const fifteenDaysFromNow = new Date();
    fifteenDaysFromNow.setDate(now.getDate() + 15);

    // Find clients with subscriptions expiring in the next 15 days
    const expiringClients = await Client.find({
      softwareEndDate: {
        $gte: now,
        $lte: fifteenDaysFromNow
      },
      status: 'active'
    }).populate('devices.model', 'model category');

    // Get all active users for notifications
    const users = await User.find({ isActive: true });
    const recipients = users.map(user => user._id);

    for (const client of expiringClients) {
      const daysUntilExpiry = Math.ceil((client.softwareEndDate - now) / (1000 * 60 * 60 * 24));

      // Check if notification already exists for this client and expiry
      const existingNotification = await Notification.findOne({
        client: client._id,
        type: 'subscription_expiry',
        expiryDate: client.softwareEndDate,
        daysUntilExpiry
      });

      if (!existingNotification) {
        // Create notification
        const notification = new Notification({
          type: 'subscription_expiry',
          title: `Software Subscription Expiring - ${client.companyName}`,
          message: `The software subscription for ${client.companyName} is expiring in ${daysUntilExpiry} days. Please contact the client for renewal.`,
          client: client._id,
          expiryDate: client.softwareEndDate,
          daysUntilExpiry,
          recipients
        });

        await notification.save();

        // Send email notifications to all users
        for (const user of users) {
          try {
            await sendSubscriptionExpiryNotification(client, daysUntilExpiry);
          } catch (error) {
            console.error(`Failed to send email to ${user.email}:`, error);
          }
        }

        console.log(`Created subscription expiry notification for ${client.companyName}`);
      }
    }

    console.log(`Checked ${expiringClients.length} clients for subscription expiry`);
  } catch (error) {
    console.error('Error checking expiring subscriptions:', error);
  }
};

// Check for expiring AMCs
const checkExpiringAMCs = async () => {
  try {
    const now = new Date();
    const fifteenDaysFromNow = new Date();
    fifteenDaysFromNow.setDate(now.getDate() + 15);

    // Find clients with AMCs expiring in the next 15 days
    const expiringClients = await Client.find({
      amcIncluded: true,
      amcEndDate: {
        $gte: now,
        $lte: fifteenDaysFromNow
      },
      status: 'active'
    }).populate('devices.model', 'model category');

    // Get all active users for notifications
    const users = await User.find({ isActive: true });
    const recipients = users.map(user => user._id);

    for (const client of expiringClients) {
      const daysUntilExpiry = Math.ceil((client.amcEndDate - now) / (1000 * 60 * 60 * 24));

      // Check if notification already exists for this client and expiry
      const existingNotification = await Notification.findOne({
        client: client._id,
        type: 'amc_expiry',
        expiryDate: client.amcEndDate,
        daysUntilExpiry
      });

      if (!existingNotification) {
        // Create notification
        const notification = new Notification({
          type: 'amc_expiry',
          title: `AMC Expiring - ${client.companyName}`,
          message: `The Annual Maintenance Contract (AMC) for ${client.companyName} is expiring in ${daysUntilExpiry} days. Please contact the client for renewal.`,
          client: client._id,
          expiryDate: client.amcEndDate,
          daysUntilExpiry,
          recipients
        });

        await notification.save();

        // Send email notifications to all users
        for (const user of users) {
          try {
            await sendAMCExpiryNotification(client, daysUntilExpiry);
          } catch (error) {
            console.error(`Failed to send email to ${user.email}:`, error);
          }
        }

        console.log(`Created AMC expiry notification for ${client.companyName}`);
      }
    }

    console.log(`Checked ${expiringClients.length} clients for AMC expiry`);
  } catch (error) {
    console.error('Error checking expiring AMCs:', error);
  }
};

// Update expired client statuses daily at 12 AM
const scheduleStatusUpdates = () => {
  cron.schedule('0 0 * * *', async () => {
    console.log('Running daily status updates...');
    await updateExpiredStatuses();
  });
};

// Update status of expired clients
const updateExpiredStatuses = async () => {
  try {
    const now = new Date();

    // Find clients with expired software or AMC
    const expiredClients = await Client.find({
      $or: [
        { softwareEndDate: { $lt: now } },
        { amcEndDate: { $lt: now } }
      ],
      status: { $ne: 'expired' }
    });

    if (expiredClients.length > 0) {
      await Client.updateMany(
        {
          _id: { $in: expiredClients.map(client => client._id) }
        },
        { status: 'expired' }
      );

      console.log(`Updated ${expiredClients.length} clients to expired status`);
    }
  } catch (error) {
    console.error('Error updating expired statuses:', error);
  }
};

// Clean up old notifications weekly
const scheduleCleanup = () => {
  cron.schedule('0 2 * * 0', async () => {
    console.log('Running weekly cleanup...');
    await cleanupOldNotifications();
  });
};

// Clean up old read notifications
const cleanupOldNotifications = async () => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = await Notification.deleteMany({
      isRead: true,
      createdAt: { $lt: thirtyDaysAgo }
    });

    console.log(`Cleaned up ${result.deletedCount} old notifications`);
  } catch (error) {
    console.error('Error cleaning up notifications:', error);
  }
};

// Initialize all cron jobs
const initializeCronJobs = () => {
  scheduleExpiryChecks();
  scheduleStatusUpdates();
  scheduleCleanup();
  console.log('Cron jobs initialized');
};

// Manual trigger functions for testing
const triggerExpiryCheck = async () => {
  console.log('Manually triggering expiry checks...');
  await checkExpiringSubscriptions();
  await checkExpiringAMCs();
};

const triggerStatusUpdate = async () => {
  console.log('Manually triggering status updates...');
  await updateExpiredStatuses();
};

const triggerCleanup = async () => {
  console.log('Manually triggering cleanup...');
  await cleanupOldNotifications();
};

module.exports = {
  initializeCronJobs,
  triggerExpiryCheck,
  triggerStatusUpdate,
  triggerCleanup,
  checkExpiringSubscriptions,
  checkExpiringAMCs,
  updateExpiredStatuses,
  cleanupOldNotifications
};