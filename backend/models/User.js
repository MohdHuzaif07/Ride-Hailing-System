const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['rider', 'driver', 'admin'],
      required: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    // Driver-specific: must be approved by admin before going online
    isApproved: {
      type: Boolean,
      default: function () {
        return this.role !== 'driver'; // riders and admins auto-approved
      },
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    // For SOS and Share Ride Features
    emergencyContacts: [
      {
        name: { type: String, required: true, trim: true },
        phone: { type: String, required: true, trim: true },
      },
    ],
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
