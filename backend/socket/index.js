const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Ride = require('../models/Ride');
const DriverProfile = require('../models/DriverProfile');

let _io = null;

// userId (string) → socketId mapping
const onlineDrivers = new Map();
const onlineRiders = new Map();

function init(io) {
  _io = io;

  io.use(async (socket, next) => {
    try {
      const decoded = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user || user.isBlocked) return next(new Error('Unauthorized'));
      socket.userId = String(user._id);
      socket.role = user.role;
      socket.tokenExpiresAt = decoded.exp * 1000;
      next();
    } catch { next(new Error('Unauthorized')); }
  });
  io.on('connection', (socket) => {
    socket.use(async (_packet, next) => {
      try {
        const user = await User.findById(socket.userId);
        if (!user || user.isBlocked || user.role !== socket.role || Date.now() >= socket.tokenExpiresAt) {
          socket.disconnect(true); return next(new Error('Unauthorized'));
        }
        next();
      } catch { next(new Error('Unauthorized')); }
    });
    console.log(`🔌 Socket connected: ${socket.id}`);

    // — Join: user registers their identity —
    socket.on('join', () => {
      const { userId, role } = socket;

      if (role === 'driver') {
        onlineDrivers.set(userId, socket.id);
        console.log(`🚗 Driver online: ${userId}`);
      } else if (role === 'rider') {
        onlineRiders.set(userId, socket.id);
        console.log(`👤 Rider online: ${userId}`);
      } else if (role === 'admin') {
        socket.join('admin');
        console.log(`🛡️  Admin joined admin room`);
      }
    });

    // — Driver sends live location —
    socket.on('driverLocationUpdate', async ({ lat, lng } = {}) => {
      if (socket.role !== 'driver' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
      let riderId;
      try {
        const profile = await DriverProfile.findOne({ userId: socket.userId, isOnline: true });
        const user = await User.findById(socket.userId);
        if (!profile || !user?.isApproved) return;
        const ride = await Ride.findOne({ driverId: socket.userId, status: { $in: ['otp_pending', 'matched', 'active'] } });
        riderId = ride ? String(ride.riderId) : null;
      } catch { return; }
      try {
        if (socket.userId) {
          await DriverProfile.findOneAndUpdate(
            { userId: socket.userId },
            { location: { lat, lng } }
          );
        }
      } catch (err) {
        // non-critical — silently ignore DB update errors
      }

      // Broadcast to all admins
      _io.to('admin').emit('driverLocationUpdate', {
        driverId: socket.userId,
        lat,
        lng,
        timestamp: Date.now(),
      });

      // Broadcast to the active rider (if any)
      if (riderId) {
        const riderSocketId = onlineRiders.get(riderId);
        if (riderSocketId) {
          _io.to(riderSocketId).emit('driverLocationUpdate', { lat, lng });
        }
      }
    });

    // — Disconnect cleanup —
    socket.on('disconnect', () => {
      if (socket.role === 'driver' && onlineDrivers.get(socket.userId) === socket.id) onlineDrivers.delete(socket.userId);
      else if (socket.role === 'rider' && onlineRiders.get(socket.userId) === socket.id) onlineRiders.delete(socket.userId);
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
}

// ─── Utility emitters (used by controllers) ───────────────────────────────

function getIo() {
  return _io;
}

/** Emit an event directly to a specific driver */
function emitToDriver(driverId, event, data) {
  const socketId = onlineDrivers.get(String(driverId));
  if (socketId && _io) {
    _io.to(socketId).emit(event, data);
  }
}

/** Emit an event directly to a specific rider */
function emitToRider(riderId, event, data) {
  const socketId = onlineRiders.get(String(riderId));
  if (socketId && _io) {
    _io.to(socketId).emit(event, data);
  }
}

/** Broadcast an event to the admin room */
function emitToAdmin(event, data) {
  if (_io) {
    _io.to('admin').emit(event, data);
  }
}

/** Broadcast an event to a list of driver IDs */
function broadcastToDrivers(driverIds, event, data) {
  driverIds.forEach((driverId) => {
    const socketId = onlineDrivers.get(String(driverId));
    if (socketId && _io) _io.to(socketId).emit(event, data);
  });
}

/** Notify ALL online drivers (used when a broadcasted ride is cancelled) */
function emitToAllDrivers(event, data) {
  onlineDrivers.forEach((socketId) => {
    if (_io) _io.to(socketId).emit(event, data);
  });
}

/** Notify all online drivers EXCEPT the winner (ride taken) */
function emitToAllDriversExcept(excludeDriverId, event, data) {
  onlineDrivers.forEach((socketId, driverId) => {
    if (driverId !== String(excludeDriverId) && _io) {
      _io.to(socketId).emit(event, data);
    }
  });
}

/** Check if a driver is currently connected */
function isDriverOnline(driverId) {
  return onlineDrivers.has(String(driverId));
}

module.exports = { init, getIo, emitToDriver, emitToRider, emitToAdmin, broadcastToDrivers, emitToAllDrivers, emitToAllDriversExcept, isDriverOnline };
