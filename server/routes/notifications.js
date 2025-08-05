const express = require('express');
const { query } = require('express-validator');
const Notification = require('../models/Notification');
const Client = require('../models/Client');
const User = require('../models/User');
const { auth, requireTeamMember } = require('../middleware/auth');
const { sendEmailNotification } = require('../utils/emailService');

const router = express.Router();

// Get all notifications
router.get('/', requireTeamMember, [
  query('type').optional().isIn(['subscription_expiry', 'amc_expiry', 'system_alert']),
  query('isRead').optional().isBoolean(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { type, isRead, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (isRead !== undefined) filter.isRead = isRead === 'true';

    const skip = (page - 1) * limit;
    const notifications = await Notification.find(filter)
      .populate('client', 'companyName contactPerson email mobile')
      .populate('recipients', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Notification.countDocuments(filter);

    res.json({
      notifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Mark notification as read
router.patch('/:id/read', requireTeamMember, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    ).populate('client', 'companyName contactPerson email mobile');

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    res.json({
      message: 'Notification marked as read',
      notification
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Mark all notifications as read
router.patch('/read-all', requireTeamMember, async (req, res) => {
  try {
    await Notification.updateMany(
      { isRead: false },
      { isRead: true }
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get unread notification count
router.get('/unread/count', requireTeamMember, async (req, res) => {
  try {
    const count = await Notification.countDocuments({ isRead: false });
    res.json({ count });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Generate notifications for expiring subscriptions/AMCs
router.post('/generate', requireTeamMember, async (req, res) => {
  try {
    const now = new Date();
    const fifteenDaysFromNow = new Date();
    fifteenDaysFromNow.setDate(now.getDate() + 15);

    // Find clients with expiring software subscriptions
    const expiringSoftwareClients = await Client.find({
      softwareEndDate: { $lte: fifteenDaysFromNow, $gte: now },
      status: 'active'
    }).populate('devices.model', 'model');

    // Find clients with expiring AMC
    const expiringAMCClients = await Client.find({
      amcEndDate: { $lte: fifteenDaysFromNow, $gte: now },
      amcIncluded: true,
      status: 'active'
    }).populate('devices.model', 'model');

    // Get all team members for notifications
    const teamMembers = await User.find({ isActive: true });

    const notifications = [];

    // Create software expiry notifications
    for (const client of expiringSoftwareClients) {
      const daysUntilExpiry = Math.ceil((client.softwareEndDate - now) / (1000 * 60 * 60 * 24));
      
      // Check if notification already exists
      const existingNotification = await Notification.findOne({
        client: client._id,
        type: 'subscription_expiry',
        expiryDate: client.softwareEndDate,
        isRead: false
      });

      if (!existingNotification) {
        const notification = new Notification({
          type: 'subscription_expiry',
          title: `Software Subscription Expiring - ${client.companyName}`,
          message: `Software subscription for ${client.companyName} expires in ${daysUntilExpiry} days on ${client.softwareEndDate.toLocaleDateString()}.`,
          client: client._id,
          expiryDate: client.softwareEndDate,
          daysUntilExpiry,
          recipients: teamMembers.map(member => member._id)
        });

        await notification.save();
        notifications.push(notification);

        // Send email notification
        try {
          await sendEmailNotification({
            to: teamMembers.map(member => member.email),
            subject: `Software Subscription Expiring - ${client.companyName}`,
            template: 'subscription_expiry',
            data: {
              clientName: client.companyName,
              contactPerson: client.contactPerson,
              email: client.email,
              mobile: client.mobile,
              expiryDate: client.softwareEndDate.toLocaleDateString(),
              daysUntilExpiry,
              type: 'Software Subscription'
            }
          });
        } catch (emailError) {
          console.error('Email notification failed:', emailError);
        }
      }
    }

    // Create AMC expiry notifications
    for (const client of expiringAMCClients) {
      const daysUntilExpiry = Math.ceil((client.amcEndDate - now) / (1000 * 60 * 60 * 24));
      
      // Check if notification already exists
      const existingNotification = await Notification.findOne({
        client: client._id,
        type: 'amc_expiry',
        expiryDate: client.amcEndDate,
        isRead: false
      });

      if (!existingNotification) {
        const notification = new Notification({
          type: 'amc_expiry',
          title: `AMC Expiring - ${client.companyName}`,
          message: `AMC for ${client.companyName} expires in ${daysUntilExpiry} days on ${client.amcEndDate.toLocaleDateString()}.`,
          client: client._id,
          expiryDate: client.amcEndDate,
          daysUntilExpiry,
          recipients: teamMembers.map(member => member._id)
        });

        await notification.save();
        notifications.push(notification);

        // Send email notification
        try {
          await sendEmailNotification({
            to: teamMembers.map(member => member.email),
            subject: `AMC Expiring - ${client.companyName}`,
            template: 'amc_expiry',
            data: {
              clientName: client.companyName,
              contactPerson: client.contactPerson,
              email: client.email,
              mobile: client.mobile,
              expiryDate: client.amcEndDate.toLocaleDateString(),
              daysUntilExpiry,
              type: 'AMC'
            }
          });
        } catch (emailError) {
          console.error('Email notification failed:', emailError);
        }
      }
    }

    res.json({
      message: `Generated ${notifications.length} new notifications`,
      notifications: notifications.length
    });
  } catch (error) {
    console.error('Generate notifications error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Delete notification
router.delete('/:id', requireTeamMember, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    res.json({ message: 'Notification deleted successfully' });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;