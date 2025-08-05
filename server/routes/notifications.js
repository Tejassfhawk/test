const express = require('express');
const { body, validationResult } = require('express-validator');
const Notification = require('../models/Notification');
const Client = require('../models/Client');
const User = require('../models/User');
const { auth, requireTeamMember } = require('../middleware/auth');
const { sendEmailNotification } = require('../utils/emailService');

const router = express.Router();

// Get all notifications
router.get('/', requireTeamMember, async (req, res) => {
  try {
    const {
      type,
      isRead,
      page = 1,
      limit = 20
    } = req.query;

    const query = {};

    if (type) {
      query.type = type;
    }

    if (isRead !== undefined) {
      query.isRead = isRead === 'true';
    }

    const skip = (page - 1) * limit;

    const notifications = await Notification.find(query)
      .populate('client', 'companyName contactPerson email mobile')
      .populate('recipients', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Notification.countDocuments(query);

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

// Get unread notifications count
router.get('/unread/count', requireTeamMember, async (req, res) => {
  try {
    const count = await Notification.countDocuments({ 
      isRead: false,
      recipients: req.user._id
    });

    res.json({ count });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Mark notification as read
router.put('/:id/read', requireTeamMember, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    )
    .populate('client', 'companyName contactPerson email mobile')
    .populate('recipients', 'name email');

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    res.json({
      message: 'Notification marked as read.',
      notification
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Mark all notifications as read
router.put('/read-all', requireTeamMember, async (req, res) => {
  try {
    await Notification.updateMany(
      { recipients: req.user._id, isRead: false },
      { isRead: true }
    );

    res.json({ message: 'All notifications marked as read.' });
  } catch (error) {
    console.error('Mark all read error:', error);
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

    res.json({ message: 'Notification deleted successfully.' });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Send test notification
router.post('/test', [
  requireTeamMember,
  body('clientId').notEmpty(),
  body('type').isIn(['subscription_expiry', 'amc_expiry', 'system_alert']),
  body('message').notEmpty().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { clientId, type, message } = req.body;

    const client = await Client.findById(clientId);
    if (!client) {
      return res.status(404).json({ message: 'Client not found.' });
    }

    // Get all active users for notification
    const users = await User.find({ isActive: true });

    const notification = new Notification({
      type,
      title: `Test ${type.replace('_', ' ')} notification`,
      message,
      client: clientId,
      expiryDate: new Date(),
      daysUntilExpiry: 0,
      recipients: users.map(user => user._id)
    });

    await notification.save();

    // Send email notifications
    for (const user of users) {
      try {
        await sendEmailNotification({
          to: user.email,
          subject: notification.title,
          message: notification.message,
          client: client
        });
      } catch (emailError) {
        console.error('Email sending error:', emailError);
      }
    }

    const populatedNotification = await Notification.findById(notification._id)
      .populate('client', 'companyName contactPerson email mobile')
      .populate('recipients', 'name email');

    res.json({
      message: 'Test notification sent successfully.',
      notification: populatedNotification
    });
  } catch (error) {
    console.error('Send test notification error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get notification statistics
router.get('/stats', requireTeamMember, async (req, res) => {
  try {
    const stats = await Notification.aggregate([
      {
        $facet: {
          total: [{ $count: 'count' }],
          unread: [
            { $match: { isRead: false } },
            { $count: 'count' }
          ],
          byType: [
            {
              $group: {
                _id: '$type',
                count: { $sum: 1 }
              }
            }
          ],
          recent: [
            { $match: { createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } },
            { $count: 'count' }
          ]
        }
      }
    ]);

    const result = {
      total: stats[0].total[0]?.count || 0,
      unread: stats[0].unread[0]?.count || 0,
      byType: stats[0].byType.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      recent: stats[0].recent[0]?.count || 0
    };

    res.json(result);
  } catch (error) {
    console.error('Get notification stats error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;