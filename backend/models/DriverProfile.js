const mongoose = require('mongoose');

const driverProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    vehicleType: {
      type: String,
      enum: ['economy', 'premium', 'suv', 'auto'],
      required: true,
    },
    vehicleModel: {
      type: String,
      trim: true,
      default: '',
    },
    licensePlate: {
      type: String,
      trim: true,
      required: true,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    // Current GPS location
    location: {
      lat: { type: Number, default: 0 },
      lng: { type: Number, default: 0 },
    },
    // Scoring system
    total_rides: {
      type: Number,
      default: 0,
    },
    negative_feedback_count: {
      type: Number,
      default: 0,
    },
    // score = (total_rides - negative_feedback_count) / total_rides
    // Defaults to 1.0 (new driver)
    score: {
      type: Number,
      default: 1.0,
    },
    // GREEN = safe (>=0.8), YELLOW = warning (0.6-0.79), RED = flagged (<0.6)
    zone: {
      type: String,
      enum: ['GREEN', 'YELLOW', 'RED'],
      default: 'GREEN',
    },
  },
  { timestamps: true }
);

// Recalculate score and zone
driverProfileSchema.methods.recalculateScore = function () {
  if (this.total_rides === 0) {
    this.score = 1.0;
    this.zone = 'GREEN';
  } else {
    this.score =
      (this.total_rides - this.negative_feedback_count) / this.total_rides;
    
    if (this.score >= 0.8) this.zone = 'GREEN';
    else if (this.score >= 0.6) this.zone = 'YELLOW';
    else this.zone = 'RED';
  }
};

module.exports = mongoose.model('DriverProfile', driverProfileSchema);
