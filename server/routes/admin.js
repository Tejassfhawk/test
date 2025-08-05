const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Client = require('../models/Client');
const Device = require('../models/Device');
const Notification = require('../models/Notification');
const { auth, requireAdmin } = require('../middleware/auth');
const { sendEmailNotification } = require('../utils/emailService');

const router = express.Router();

// Get system overview
router.get('/overview', requireAdmin, async (req, res) => {
  try {
    const now = new Date();
    const fifteenDaysFromNow = new Date();
    fifteenDaysFromNow.setDate(now.getDate() + 15);

    const overview = await Promise.all([
      User.countDocuments({ isActive: true }),
      Client.countDocuments(),
      Device.countDocuments({ isActive: true }),
      Notification.countDocuments({ isRead: false }),
      Client.countDocuments({
        $or: [
          { softwareEndDate: { $lte: fifteenDaysFromNow, $gte: now } },
          { amcEndDate: { $lte: fifteenDaysFromNow, $gte: now } }
        ]
      }),
      Client.countDocuments({
        $or: [
          { softwareEndDate: { $lt: now } },
          { amcEndDate: { $lt: now } }
        ]
      })
    ]);

    res.json({
      activeUsers: overview[0],
      totalClients: overview[1],
      activeDevices: overview[2],
      unreadNotifications: overview[3],
      expiringSoon: overview[4],
      expiredSubscriptions: overview[5]
    });
  } catch (error) {
    console.error('Get overview error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get system statistics
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(now.getDate() - 30);

    const stats = await Promise.all([
      // Recent clients
      Client.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      
      // Clients by software type
      Client.aggregate([
        {
          $group: {
            _id: '$softwareType',
            count: { $sum: 1 }
          }
        }
      ]),
      
      // Clients by status
      Client.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]),
      
      // Recent notifications
      Notification.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      
      // Notifications by type
      Notification.aggregate([
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    const softwareTypeStats = stats[1].reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const statusStats = stats[2].reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const notificationTypeStats = stats[4].reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    res.json({
      recentClients: stats[0],
      softwareTypeStats,
      statusStats,
      recentNotifications: stats[3],
      notificationTypeStats
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Send bulk notifications
router.post('/notifications/bulk', [
  requireAdmin,
  body('type').isIn(['subscription_expiry', 'amc_expiry', 'system_alert']),
  body('title').notEmpty().trim(),
  body('message').notEmpty().trim(),
  body('clientIds').isArray({ min: 1 }),
  body('clientIds.*').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { type, title, message, clientIds } = req.body;

    // Get all active users
    const users = await User.find({ isActive: true });
    const recipients = users.map(user => user._id);

    // Get clients
    const clients = await Client.find({ _id: { $in: clientIds } });

    const notifications = [];
    const emailPromises = [];

    for (const client of clients) {
      const notification = new Notification({
        type,
        title,
        message,
        client: client._id,
        expiryDate: new Date(),
        daysUntilExpiry: 0,
        recipients
      });

      notifications.push(notification);

      // Send email to all users
      for (const user of users) {
        emailPromises.push(
          sendEmailNotification({
            to: user.email,
            subject: title,
            message,
            client
          }).catch(error => {
            console.error(`Email error for ${user.email}:`, error);
          })
        );
      }
    }

    await Notification.insertMany(notifications);
    await Promise.all(emailPromises);

    res.json({
      message: `Bulk notification sent to ${clients.length} clients.`,
      sentCount: clients.length
    });
  } catch (error) {
    console.error('Send bulk notifications error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Export client data
router.get('/export/clients', requireAdmin, async (req, res) => {
  try {
    const { format = 'json' } = req.query;

    const clients = await Client.find({})
      .populate('devices.model', 'model category')
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name')
      .sort({ createdAt: -1 });

    if (format === 'csv') {
      // Convert to CSV format
      const csvData = clients.map(client => ({
        'Company Name': client.companyName,
        'Contact Person': client.contactPerson,
        'Email': client.email,
        'Mobile': client.mobile,
        'Location': client.location,
        'Hardware Purchase Date': client.hardwarePurchaseDate,
        'Software Type': client.softwareType,
        'Software Start Date': client.softwareStartDate,
        'Software End Date': client.softwareEndDate,
        'AMC Included': client.amcIncluded ? 'Yes' : 'No',
        'AMC Start Date': client.amcStartDate,
        'AMC End Date': client.amcEndDate,
        'Status': client.status,
        'Remarks': client.remarks,
        'Created By': client.createdBy?.name,
        'Created At': client.createdAt
      }));

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=clients.csv');
      
      // Convert to CSV string
      const csvString = [
        Object.keys(csvData[0]).join(','),
        ...csvData.map(row => Object.values(row).map(value => `"${value}"`).join(','))
      ].join('\n');

      res.send(csvString);
    } else {
      res.json(clients);
    }
  } catch (error) {
    console.error('Export clients error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// System maintenance
router.post('/maintenance/cleanup', requireAdmin, async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(now.getDate() - 30);

    // Clean up old read notifications
    const deletedNotifications = await Notification.deleteMany({
      isRead: true,
      createdAt: { $lt: thirtyDaysAgo }
    });

    // Update expired client statuses
    const updatedClients = await Client.updateMany(
      {
        $or: [
          { softwareEndDate: { $lt: now } },
          { amcEndDate: { $lt: now } }
        ],
        status: { $ne: 'expired' }
      },
      { status: 'expired' }
    );

    res.json({
      message: 'System cleanup completed.',
      deletedNotifications: deletedNotifications.deletedCount,
      updatedClients: updatedClients.modifiedCount
    });
  } catch (error) {
    console.error('System cleanup error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get system logs (simplified)
router.get('/logs', requireAdmin, async (req, res) => {
  try {
    const { type = 'all', limit = 50 } = req.query;

    let query = {};
    if (type === 'errors') {
      // In a real system, you'd have a proper logging system
      query = { /* error logs */ };
    } else if (type === 'activity') {
      // Recent activity logs
      query = { /* activity logs */ };
    }

    // For now, return recent notifications as activity logs
    const logs = await Notification.find({})
      .populate('client', 'companyName')
      .populate('recipients', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json(logs);
  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;