const express = require('express');
const { body, validationResult } = require('express-validator');
const Client = require('../models/Client');
const Device = require('../models/Device');
const { auth, requireAdmin, requireTeamMember } = require('../middleware/auth');

const router = express.Router();

// Get all clients with filters
router.get('/', requireTeamMember, async (req, res) => {
  try {
    const {
      search,
      softwareType,
      expiringIn,
      deviceModel,
      status,
      page = 1,
      limit = 10
    } = req.query;

    const query = {};

    // Search filter
    if (search) {
      query.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } }
      ];
    }

    // Software type filter
    if (softwareType) {
      query.softwareType = softwareType;
    }

    // Status filter
    if (status) {
      query.status = status;
    }

    // Device model filter
    if (deviceModel) {
      query['devices.model'] = deviceModel;
    }

    // Expiring filter
    if (expiringIn) {
      const days = parseInt(expiringIn);
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + days);
      
      query.$or = [
        { softwareEndDate: { $lte: futureDate, $gte: new Date() } },
        { amcEndDate: { $lte: futureDate, $gte: new Date() } }
      ];
    }

    const skip = (page - 1) * limit;

    const clients = await Client.find(query)
      .populate('devices.model', 'model category')
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Client.countDocuments(query);

    res.json({
      clients,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get client by ID
router.get('/:id', requireTeamMember, async (req, res) => {
  try {
    const client = await Client.findById(req.params.id)
      .populate('devices.model', 'model category description')
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name');

    if (!client) {
      return res.status(404).json({ message: 'Client not found.' });
    }

    res.json(client);
  } catch (error) {
    console.error('Get client error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Create new client
router.post('/', [
  requireAdmin,
  body('companyName').notEmpty().trim(),
  body('contactPerson').notEmpty().trim(),
  body('email').isEmail().normalizeEmail(),
  body('mobile').notEmpty().trim(),
  body('location').notEmpty().trim(),
  body('devices').isArray({ min: 1 }),
  body('devices.*.model').notEmpty(),
  body('devices.*.quantity').isInt({ min: 1 }),
  body('hardwarePurchaseDate').isISO8601(),
  body('softwareType').isIn(['one_time', '6_months', '12_months']),
  body('softwareStartDate').isISO8601(),
  body('amcIncluded').isBoolean(),
  body('amcStartDate').optional().isISO8601(),
  body('amcEndDate').optional().isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      companyName,
      contactPerson,
      email,
      mobile,
      location,
      devices,
      hardwarePurchaseDate,
      softwareType,
      softwareStartDate,
      amcIncluded,
      amcStartDate,
      amcEndDate,
      remarks
    } = req.body;

    // Calculate software end date based on type
    let softwareEndDate = new Date(softwareStartDate);
    if (softwareType === '6_months') {
      softwareEndDate.setMonth(softwareEndDate.getMonth() + 6);
    } else if (softwareType === '12_months') {
      softwareEndDate.setMonth(softwareEndDate.getMonth() + 12);
    }

    // Validate device models exist
    for (const device of devices) {
      const deviceModel = await Device.findById(device.model);
      if (!deviceModel) {
        return res.status(400).json({ 
          message: `Device model ${device.model} not found.` 
        });
      }
    }

    const client = new Client({
      companyName,
      contactPerson,
      email,
      mobile,
      location,
      devices,
      hardwarePurchaseDate,
      softwareType,
      softwareStartDate,
      softwareEndDate,
      amcIncluded,
      amcStartDate,
      amcEndDate,
      remarks,
      createdBy: req.user._id
    });

    await client.save();

    const populatedClient = await Client.findById(client._id)
      .populate('devices.model', 'model category')
      .populate('createdBy', 'name');

    res.status(201).json({
      message: 'Client created successfully.',
      client: populatedClient
    });
  } catch (error) {
    console.error('Create client error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Update client
router.put('/:id', [
  requireAdmin,
  body('companyName').optional().trim(),
  body('contactPerson').optional().trim(),
  body('email').optional().isEmail().normalizeEmail(),
  body('mobile').optional().trim(),
  body('location').optional().trim(),
  body('devices').optional().isArray({ min: 1 }),
  body('devices.*.model').optional().notEmpty(),
  body('devices.*.quantity').optional().isInt({ min: 1 }),
  body('hardwarePurchaseDate').optional().isISO8601(),
  body('softwareType').optional().isIn(['one_time', '6_months', '12_months']),
  body('softwareStartDate').optional().isISO8601(),
  body('amcIncluded').optional().isBoolean(),
  body('amcStartDate').optional().isISO8601(),
  body('amcEndDate').optional().isISO8601(),
  body('status').optional().isIn(['active', 'expired', 'suspended'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const updateData = { ...req.body, updatedBy: req.user._id };

    // Recalculate software end date if software type or start date changed
    if (updateData.softwareType || updateData.softwareStartDate) {
      const currentClient = await Client.findById(id);
      const softwareStartDate = updateData.softwareStartDate || currentClient.softwareStartDate;
      const softwareType = updateData.softwareType || currentClient.softwareType;

      let softwareEndDate = new Date(softwareStartDate);
      if (softwareType === '6_months') {
        softwareEndDate.setMonth(softwareEndDate.getMonth() + 6);
      } else if (softwareType === '12_months') {
        softwareEndDate.setMonth(softwareEndDate.getMonth() + 12);
      }
      updateData.softwareEndDate = softwareEndDate;
    }

    // Validate device models if devices are being updated
    if (updateData.devices) {
      for (const device of updateData.devices) {
        const deviceModel = await Device.findById(device.model);
        if (!deviceModel) {
          return res.status(400).json({ 
            message: `Device model ${device.model} not found.` 
          });
        }
      }
    }

    const client = await Client.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    )
    .populate('devices.model', 'model category')
    .populate('createdBy', 'name')
    .populate('updatedBy', 'name');

    if (!client) {
      return res.status(404).json({ message: 'Client not found.' });
    }

    res.json({
      message: 'Client updated successfully.',
      client
    });
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Renew subscription
router.post('/:id/renew', [
  requireAdmin,
  body('softwareType').isIn(['one_time', '6_months', '12_months']),
  body('softwareStartDate').isISO8601(),
  body('amcIncluded').optional().isBoolean(),
  body('amcStartDate').optional().isISO8601(),
  body('amcEndDate').optional().isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { softwareType, softwareStartDate, amcIncluded, amcStartDate, amcEndDate } = req.body;

    // Calculate new software end date
    let softwareEndDate = new Date(softwareStartDate);
    if (softwareType === '6_months') {
      softwareEndDate.setMonth(softwareEndDate.getMonth() + 6);
    } else if (softwareType === '12_months') {
      softwareEndDate.setMonth(softwareEndDate.getMonth() + 12);
    }

    const client = await Client.findByIdAndUpdate(
      id,
      {
        softwareType,
        softwareStartDate,
        softwareEndDate,
        amcIncluded,
        amcStartDate,
        amcEndDate,
        status: 'active',
        updatedBy: req.user._id
      },
      { new: true, runValidators: true }
    )
    .populate('devices.model', 'model category')
    .populate('createdBy', 'name')
    .populate('updatedBy', 'name');

    if (!client) {
      return res.status(404).json({ message: 'Client not found.' });
    }

    res.json({
      message: 'Subscription renewed successfully.',
      client
    });
  } catch (error) {
    console.error('Renew subscription error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Delete client (Admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);
    
    if (!client) {
      return res.status(404).json({ message: 'Client not found.' });
    }

    res.json({ message: 'Client deleted successfully.' });
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Get dashboard statistics
router.get('/dashboard/stats', requireTeamMember, async (req, res) => {
  try {
    const now = new Date();
    const fifteenDaysFromNow = new Date();
    fifteenDaysFromNow.setDate(now.getDate() + 15);

    const stats = await Client.aggregate([
      {
        $facet: {
          totalClients: [{ $count: 'count' }],
          activeSubscriptions: [
            { $match: { status: 'active' } },
            { $count: 'count' }
          ],
          expiringSoon: [
            {
              $match: {
                $or: [
                  { softwareEndDate: { $lte: fifteenDaysFromNow, $gte: now } },
                  { amcEndDate: { $lte: fifteenDaysFromNow, $gte: now } }
                ]
              }
            },
            { $count: 'count' }
          ],
          expiredSubscriptions: [
            {
              $match: {
                $or: [
                  { softwareEndDate: { $lt: now } },
                  { amcEndDate: { $lt: now } }
                ]
              }
            },
            { $count: 'count' }
          ]
        }
      }
    ]);

    const result = {
      totalClients: stats[0].totalClients[0]?.count || 0,
      activeSubscriptions: stats[0].activeSubscriptions[0]?.count || 0,
      expiringSoon: stats[0].expiringSoon[0]?.count || 0,
      expiredSubscriptions: stats[0].expiredSubscriptions[0]?.count || 0
    };

    res.json(result);
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;