const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
  // Basic Information
  companyName: {
    type: String,
    required: true,
    trim: true
  },
  contactPerson: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  mobile: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  
  // Hardware Information
  devices: [{
    model: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    }
  }],
  hardwarePurchaseDate: {
    type: Date,
    required: true
  },
  
  // Software Information
  softwareType: {
    type: String,
    enum: ['one_time', '6_months', '12_months'],
    required: true
  },
  softwareStartDate: {
    type: Date,
    required: true
  },
  softwareEndDate: {
    type: Date,
    required: true
  },
  
  // AMC Information
  amcIncluded: {
    type: Boolean,
    default: false
  },
  amcStartDate: {
    type: Date
  },
  amcEndDate: {
    type: Date
  },
  
  // Status and Notes
  status: {
    type: String,
    enum: ['active', 'expired', 'suspended'],
    default: 'active'
  },
  remarks: {
    type: String,
    trim: true
  },
  
  // Audit Fields
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for better query performance
clientSchema.index({ companyName: 1 });
clientSchema.index({ contactPerson: 1 });
clientSchema.index({ softwareEndDate: 1 });
clientSchema.index({ amcEndDate: 1 });
clientSchema.index({ status: 1 });

// Virtual for software expiry status
clientSchema.virtual('softwareExpiryStatus').get(function() {
  const now = new Date();
  const daysUntilExpiry = Math.ceil((this.softwareEndDate - now) / (1000 * 60 * 60 * 24));
  
  if (daysUntilExpiry < 0) return 'expired';
  if (daysUntilExpiry <= 15) return 'expiring_soon';
  return 'active';
});

// Virtual for AMC expiry status
clientSchema.virtual('amcExpiryStatus').get(function() {
  if (!this.amcIncluded || !this.amcEndDate) return 'no_amc';
  
  const now = new Date();
  const daysUntilExpiry = Math.ceil((this.amcEndDate - now) / (1000 * 60 * 60 * 24));
  
  if (daysUntilExpiry < 0) return 'expired';
  if (daysUntilExpiry <= 15) return 'expiring_soon';
  return 'active';
});

// Ensure virtual fields are included in JSON output
clientSchema.set('toJSON', { virtuals: true });
clientSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Client', clientSchema);