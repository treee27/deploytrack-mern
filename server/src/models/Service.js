const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    repositoryUrl: {
      type: String,
      trim: true,
    },
    environment: {
      type: String,
      enum: ['development', 'staging', 'production'],
      required: true,
      default: 'development',
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'maintenance'],
      required: true,
      default: 'active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Service || mongoose.model('Service', serviceSchema);