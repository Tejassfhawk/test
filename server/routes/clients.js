const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Client = require('../models/Client');
const Device = require('../models/Device');
const { auth, requireAdmin, requireTeamMember } = require('../middleware/auth');

const router = express.Router();

// Helper function to calculate end date based on start date and duration
const calculateEndDate = (startDate, softwareType) => {
  const start = new Date(startDate);
  let end = new Date(start);
  
  switch (softwareType) {
    case '6_months':
      end.setMonth(end.getMonth() + 6);
      break;
    case '12_months':
      end.setMonth(end.getMonth() + 12);
      break;
    case 'one_time':
      // For one-time licenses, set end date to a far future date
      end.setFullYear(end.getFullYear() + 10);
      break;
    default:
      end = start;
  }
  
  return end;
};

// Get all clients with filters
router.get('/', requireTeamMember, [
  query('search').optional().trim(),
  query('softwareType').optional().isIn(['one_time', '6_months', '12_months']),
  query('expiringIn').optional().isIn(['15', '30', '60']),
  query('model').optional().trim(),
  query('status').optional().isIn(['active', 'expired', 'suspended']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      search,
      softwareType,
      expiringIn,
      model,
      status,
      page = 1,
      limit = 20
    } = req.query;

    // Build filter object
    const filter = {};
    
    if (search) {
      filter.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (softwareType) {
      filter.softwareType = softwareType;
    }
    
    if (status) {
      filter.status = status;
    }
    
    if (model) {
      const device = await Device.findOne({ model: { $regex: model, $options: 'i' } });
      if (device) {
        filter['devices.model'] = device._id;
      }
    }
    
    if (expiringIn) {
      const days = parseInt(expiringIn);
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + days);
      
      filter.$or = [
        { softwareEndDate: { $lte: futureDate, $gte: new Date() } },
        { amcEndDate: { $lte: futureDate, $gte: new Date() } }
      ];
    }

    // Execute query with pagination
    const skip = (page - 1) * limit;
    const clients = await Client.find(filter)
      .populate('devices.model', 'model category')
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Client.countDocuments(filter);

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
router.post('/', requireAdmin, [
  body('companyName').trim().isLength({ min: 2 }),
  body('contactPerson').trim().isLength({ min: 2 }),
  body('email').isEmail().normalizeEmail(),
  body('mobile').trim().isLength({ min: 10 }),
  body('location').trim().isLength({ min: 2 }),
  body('devices').isArray({ min: 1 }),
  body('devices.*.model').isMongoId(),
  body('devices.*.quantity').isInt({ min: 1 }),
  body('hardwarePurchaseDate').isISO8601(),
  body('softwareType').isIn(['one_time', '6_months', '12_months']),
  body('softwareStartDate').isISO8601(),
  body('amcIncluded').isBoolean(),
  body('amcStartDate').optional().isISO8601(),
  body('amcEndDate').optional().isISO8601(),
  body('remarks').optional().trim()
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

    // Calculate software end date
    const softwareEndDate = calculateEndDate(softwareStartDate, softwareType);

    // Validate AMC dates if AMC is included
    if (amcIncluded) {
      if (!amcStartDate || !amcEndDate) {
        return res.status(400).json({ message: 'AMC start and end dates are required when AMC is included.' });
      }
      
      if (new Date(amcEndDate) <= new Date(amcStartDate)) {
        return res.status(400).json({ message: 'AMC end date must be after start date.' });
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
      message: 'Client created successfully',
      client: populatedClient
    });
  } catch (error) {
    console.error('Create client error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Update client
router.put('/:id', requireAdmin, [
  body('companyName').optional().trim().isLength({ min: 2 }),
  body('contactPerson').optional().trim().isLength({ min: 2 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('mobile').optional().trim().isLength({ min: 10 }),
  body('location').optional().trim().isLength({ min: 2 }),
  body('devices').optional().isArray({ min: 1 }),
  body('devices.*.model').optional().isMongoId(),
  body('devices.*.quantity').optional().isInt({ min: 1 }),
  body('hardwarePurchaseDate').optional().isISO8601(),
  body('softwareType').optional().isIn(['one_time', '6_months', '12_months']),
  body('softwareStartDate').optional().isISO8601(),
  body('amcIncluded').optional().isBoolean(),
  body('amcStartDate').optional().isISO8601(),
  body('amcEndDate').optional().isISO8601(),
  body('status').optional().isIn(['active', 'expired', 'suspended']),
  body('remarks').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ message: 'Client not found.' });
    }

    const updateData = { ...req.body, updatedBy: req.user._id };

    // Recalculate software end date if software type or start date changed
    if (updateData.softwareType || updateData.softwareStartDate) {
      const softwareType = updateData.softwareType || client.softwareType;
      const softwareStartDate = updateData.softwareStartDate || client.softwareStartDate;
      updateData.softwareEndDate = calculateEndDate(softwareStartDate, softwareType);
    }

    // Validate AMC dates if AMC is included
    if (updateData.amcIncluded) {
      if (!updateData.amcStartDate || !updateData.amcEndDate) {
        return res.status(400).json({ message: 'AMC start and end dates are required when AMC is included.' });
      }
      
      if (new Date(updateData.amcEndDate) <= new Date(updateData.amcStartDate)) {
        return res.status(400).json({ message: 'AMC end date must be after start date.' });
      }
    }

    const updatedClient = await Client.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('devices.model', 'model category')
     .populate('createdBy', 'name')
     .populate('updatedBy', 'name');

    res.json({
      message: 'Client updated successfully',
      client: updatedClient
    });
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Renew subscription
router.post('/:id/renew', requireAdmin, [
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

    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ message: 'Client not found.' });
    }

    const {
      softwareType,
      softwareStartDate,
      amcIncluded,
      amcStartDate,
      amcEndDate
    } = req.body;

    // Calculate new software end date
    const softwareEndDate = calculateEndDate(softwareStartDate, softwareType);

    // Validate AMC dates if AMC is included
    if (amcIncluded) {
      if (!amcStartDate || !amcEndDate) {
        return res.status(400).json({ message: 'AMC start and end dates are required when AMC is included.' });
      }
      
      if (new Date(amcEndDate) <= new Date(amcStartDate)) {
        return res.status(400).json({ message: 'AMC end date must be after start date.' });
      }
    }

    const updateData = {
      softwareType,
      softwareStartDate,
      softwareEndDate,
      amcIncluded: amcIncluded || false,
      amcStartDate: amcIncluded ? amcStartDate : null,
      amcEndDate: amcIncluded ? amcEndDate : null,
      status: 'active',
      updatedBy: req.user._id
    };

    const updatedClient = await Client.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('devices.model', 'model category')
     .populate('createdBy', 'name')
     .populate('updatedBy', 'name');

    res.json({
      message: 'Subscription renewed successfully',
      client: updatedClient
    });
  } catch (error) {
    console.error('Renew subscription error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

// Delete client
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);
    
    if (!client) {
      return res.status(404).json({ message: 'Client not found.' });
    }

    res.json({ message: 'Client deleted successfully' });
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

    const stats = await Promise.all([
      Client.countDocuments({ status: 'active' }),
      Client.countDocuments({ 
        softwareEndDate: { $lte: fifteenDaysFromNow, $gte: now },
        status: 'active'
      }),
      Client.countDocuments({ 
        amcEndDate: { $lte: fifteenDaysFromNow, $gte: now },
        amcIncluded: true,
        status: 'active'
      }),
      Client.countDocuments({ status: 'expired' }),
      Client.aggregate([
        { $group: { _id: '$softwareType', count: { $sum: 1 } } }
      ])
    ]);

    res.json({
      totalActiveClients: stats[0],
      softwareExpiringSoon: stats[1],
      amcExpiringSoon: stats[2],
      totalExpiredClients: stats[3],
      softwareTypeDistribution: stats[4]
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;