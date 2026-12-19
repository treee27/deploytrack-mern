const mongoose = require('mongoose');

const deploymentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    deployedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    environment: {
      type: String,
      enum: ['development', 'staging', 'production'],
      required: true,
    },
    version: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['pending', 'in-progress', 'success', 'failed', 'rolled-back', 'cancelled'],
      required: true,
      default: 'pending',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Deployment || mongoose.model('Deployment', deploymentSchema);