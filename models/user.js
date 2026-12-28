
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true
    },

    password: {
      type: String,
      required: true
    },

    role: {
      type: String,
      default: 'user'
    },

    isSubscribed: {
      type: Boolean,
      default: false
    },

    subscriptionExpiresAt: {
      type: Date,
      default: null
    },

    subscriptionActive: {
      type: Boolean,
      default: false
    },

    trialStartedAt: {
      type: Date,
      default: Date.now
    },

    trialDays: {
      type: Number,
      default: 15
    }
  },
  {
    timestamps: true
  }
);

module.exports =
  mongoose.models.User ||
  mongoose.model('User', userSchema);
