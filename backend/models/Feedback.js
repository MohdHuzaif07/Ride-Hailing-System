const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    rideId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      required: true,
      unique: true, // one feedback per ride
    },
    riderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 5,
    },
    // "Did you face any issues?"
    hadIssue: {
      type: Boolean,
      default: false,
    },
    // Multi-select issue types (only if hadIssue = true)
    issueTypes: {
      type: [String],
      enum: ['rash_driving', 'late_arrival', 'misbehavior', 'wrong_route'],
      default: [],
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
