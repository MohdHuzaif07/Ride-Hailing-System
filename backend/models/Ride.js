const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema(
  {
    address: { type: String, default: '' },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false }
);

const rideSchema = new mongoose.Schema(
  {
    riderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    pickup: {
      type: locationSchema,
      required: true,
    },
    dropoff: {
      type: locationSchema,
      required: true,
    },
    vehicleType: {
      type: String,
      enum: ['economy', 'premium', 'suv', 'auto'],
      required: true,
    },
    status: {
      type: String,
      enum: [
        'requested',   // rider requested, finding driver
        'matched',     // driver found, OTP generated
        'otp_pending', // driver arrived, waiting for OTP
        'active',      // ride in progress (OTP verified)
        'completed',   // ride ended
        'cancelled',   // cancelled by rider or driver
      ],
      default: 'requested',
    },
    otp: {
      type: String,
      select: false, // hidden by default
    },
    // Distance in km (calculated at ride request)
    distanceKm: {
      type: Number,
      default: 0,
    },
    fare: {
      type: Number,
      default: 0,
    },
    startTime: {
      type: Date,
      default: null,
    },
    endTime: {
      type: Date,
      default: null,
    },
    // Link for passengers to share their ride
    shareToken: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Ride', rideSchema);
