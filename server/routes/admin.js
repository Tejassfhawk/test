const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { auth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get system statistics
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const stats = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ role: 'team_member' })
    ]);

    res.json({
      totalUsers: stats[0],
      activeUsers: stats[1],
      adminUsers: stats[2],
      teamMembers: stats[3]
    });
  } catch (error) {
    console.error('Get admin stats error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get system settings
router.get('/settings', requireAdmin, async (req, res) => {
  try {
    // This would typically come from a settings collection
    // For now, return default settings
    res.json({
      emailNotifications: true,
      notificationDays: 15,
      systemName: 'Client Subscription & AMC Tracker',
      version: '1.0.0'
    });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Update system settings
router.put('/settings', requireAdmin, [
  body('emailNotifications').optional().isBoolean(),
  body('notificationDays').optional().isInt({ min: 1, max: 90 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // In a real application, you would save these to a settings collection
    // For now, just return success
    res.json({
      message: 'Settings updated successfully',
      settings: req.body
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get system logs (placeholder)
router.get('/logs', requireAdmin, async (req, res) => {
  try {
    // In a real application, you would implement proper logging
    res.json({
      logs: [],
      message: 'Log system not implemented yet'
    });
  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Backup system data (placeholder)
router.post('/backup', requireAdmin, async (req, res) => {
  try {
    // In a real application, you would implement proper backup functionality
    res.json({
      message: 'Backup functionality not implemented yet'
    });
  } catch (error) {
    console.error('Backup error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get user activity
router.get('/user-activity', requireAdmin, async (req, res) => {
  try {
    const users = await User.find({})
      .select('name email role lastLogin isActive createdAt')
      .sort({ lastLogin: -1 });

    res.json(users);
  } catch (error) {
    console.error('Get user activity error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;