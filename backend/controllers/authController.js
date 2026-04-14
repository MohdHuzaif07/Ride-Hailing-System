const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const DriverProfile = require('../models/DriverProfile');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/**
 * POST /api/auth/register
 */
exports.register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { name, email, password, role, vehicleType, licensePlate, vehicleModel, phone } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Email already in use.' });
    }

    const user = await User.create({ name, email, password, role, phone });

    // Create driver profile if registering as driver
    if (role === 'driver') {
      if (!vehicleType || !licensePlate) {
        await User.findByIdAndDelete(user._id);
        return res.status(400).json({ message: 'Vehicle type and license plate are required for drivers.' });
      }
      await DriverProfile.create({
        userId: user._id,
        vehicleType,
        licensePlate,
        vehicleModel: vehicleModel || '',
      });
    }

    const token = signToken(user._id);

    res.status(201).json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
        isBlocked: user.isBlocked,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: 'Registration failed.', error: err.message });
  }
};

/**
 * POST /api/auth/login
 */
exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: 'Account has been blocked. Contact support.' });
    }

    const token = signToken(user._id);

    res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
        isBlocked: user.isBlocked,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Login failed.', error: err.message });
  }
};

/**
 * GET /api/auth/me
 */
exports.getMe = async (req, res) => {
  res.json({ user: req.user });
};

/**
 * PUT /api/auth/emergency-contacts
 */
exports.updateEmergencyContacts = async (req, res) => {
  try {
    const { contacts } = req.body;
    
    if (!Array.isArray(contacts)) {
      return res.status(400).json({ message: 'Contacts must be an array' });
    }

    const maxContacts = 5;
    if (contacts.length > maxContacts) {
      return res.status(400).json({ message: `Maximum ${maxContacts} emergency contacts allowed` });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { emergencyContacts: contacts },
      { new: true, runValidators: true }
    );

    res.json({ emergencyContacts: user.emergencyContacts, message: 'Emergency contacts updated successfully' });
  } catch (err) {
    console.error('Failed to update contacts:', err);
    res.status(500).json({ message: 'Failed to update emergency contacts', error: err.message });
  }
};
