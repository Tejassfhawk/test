const express = require('express');
const { body, validationResult } = require('express-validator');
const Device = require('../models/Device');
const { auth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get all devices
router.get('/', auth, async (req, res) => {
  try {
    const devices = await Device.find({ isActive: true })
      .populate('createdBy', 'name')
      .sort({ model: 1 });

    res.json(devices);
  } catch (error) {
    console.error('Get devices error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get device by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const device = await Device.findById(req.params.id)
      .populate('createdBy', 'name');

    if (!device) {
      return res.status(404).json({ message: 'Device not found.' });
    }

    res.json(device);
  } catch (error) {
    console.error('Get device error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Create new device
router.post('/', requireAdmin, [
  body('model').trim().isLength({ min: 2 }),
  body('category').trim().isLength({ min: 2 }),
  body('description').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { model, category, description } = req.body;

    // Check if device model already exists
    const existingDevice = await Device.findOne({ model });
    if (existingDevice) {
      return res.status(400).json({ message: 'Device model already exists.' });
    }

    const device = new Device({
      model,
      category,
      description,
      createdBy: req.user._id
    });

    await device.save();

    const populatedDevice = await Device.findById(device._id)
      .populate('createdBy', 'name');

    res.status(201).json({
      message: 'Device created successfully',
      device: populatedDevice
    });
  } catch (error) {
    console.error('Create device error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Update device
router.put('/:id', requireAdmin, [
  body('model').optional().trim().isLength({ min: 2 }),
  body('category').optional().trim().isLength({ min: 2 }),
  body('description').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const device = await Device.findById(req.params.id);
    if (!device) {
      return res.status(404).json({ message: 'Device not found.' });
    }

    // Check if model name is being changed and if it already exists
    if (req.body.model && req.body.model !== device.model) {
      const existingDevice = await Device.findOne({ model: req.body.model });
      if (existingDevice) {
        return res.status(400).json({ message: 'Device model already exists.' });
      }
    }

    const updatedDevice = await Device.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name');

    res.json({
      message: 'Device updated successfully',
      device: updatedDevice
    });
  } catch (error) {
    console.error('Update device error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Delete device (soft delete)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const device = await Device.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!device) {
      return res.status(404).json({ message: 'Device not found.' });
    }

    res.json({ message: 'Device deleted successfully' });
  } catch (error) {
    console.error('Delete device error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get device categories
router.get('/categories/list', auth, async (req, res) => {
  try {
    const categories = await Device.distinct('category', { isActive: true });
    res.json(categories.sort());
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;