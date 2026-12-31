const { randomInt } = require('crypto');
const DriverProfile = require('../models/DriverProfile');
const User = require('../models/User');

/**
 * Haversine formula — distance between two lat/lng points in km
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Fare calculation (simulated — no real payment gateway)
 * Returns a realistic breakdown
 */
function calculateFare(distanceKm, vehicleType) {
  const config = {
    economy: { base: 40, perKm: 10 },
    premium: { base: 70, perKm: 18 },
    suv:     { base: 90, perKm: 22 },
    auto:    { base: 30, perKm: 7  },
  };

  const { base, perKm } = config[vehicleType] || config.economy;
  const distanceFare = Math.round(distanceKm * perKm);
  const baseFare = base;
  const tax = Math.round((baseFare + distanceFare) * 0.05);
  const total = baseFare + distanceFare + tax;

  return {
    baseFare,
    distanceFare,
    tax,
    discount: 0,
    total,
  };
}

/**
 * Find the best available driver for a ride request.
 *
 * Algorithm:
 *  1. Find online, un-blocked, approved drivers matching vehicleType
 *  2. Filter to those within MAX_DISTANCE_KM of the pickup
 *  3. Rank by score DESC, then distance ASC
 *  4. Return the top-ranked driver (or null)
 */
// 500 km generous radius for testing — reduce to 15 for production
const MAX_DISTANCE_KM = 15;

async function findBestDriver(pickup, vehicleType) {
  // Fetch all online drivers of the right vehicle type
  const profiles = await DriverProfile.find({
    vehicleType,
    isOnline: true,
  }).populate({
    path: 'userId',
    match: { isBlocked: false, isApproved: true },
    select: 'name email isBlocked isApproved',
  });

  // Remove profiles where populate returned null (blocked/unapproved)
  const eligible = profiles.filter((p) => p.userId !== null);

  if (eligible.length === 0) return null;

  // Add distance from pickup to each driver
  // If driver has no real GPS set (still at 0,0 default), skip distance filter—
  // treat them as nearby so testing works without real device GPS.
  const withDistance = eligible
    .map((driver) => {
      const dLat = driver.location?.lat;
      const dLng = driver.location?.lng;
      const hasRealLocation = Number.isFinite(dLat) && Number.isFinite(dLng) && Math.abs(dLat) <= 90 && Math.abs(dLng) <= 180 && !(dLat === 0 && dLng === 0);
      const dist = hasRealLocation
        ? haversineDistance(pickup.lat, pickup.lng, dLat, dLng)
        : Infinity;
      return { driver, dist };
    })
    .filter((item) => item.dist <= MAX_DISTANCE_KM);

  if (withDistance.length === 0) return null;

  // Sort: higher score first, shorter distance first on tie
  withDistance.sort((a, b) => {
    if (b.driver.score !== a.driver.score) {
      return b.driver.score - a.driver.score;
    }
    return a.dist - b.dist;
  });

  return withDistance[0].driver;
}

/**
 * Return ALL eligible drivers for a ride request (for broadcast model).
 * Same filtering as findBestDriver but returns the full sorted list.
 */
async function findEligibleDrivers(pickup, vehicleType) {
  const profiles = await DriverProfile.find({
    vehicleType,
    isOnline: true,
  }).populate({
    path: 'userId',
    match: { isBlocked: false, isApproved: true },
    select: 'name email isBlocked isApproved',
  });

  const eligible = profiles.filter((p) => p.userId !== null);
  if (eligible.length === 0) return [];

  const withDistance = eligible.map((driver) => {
    const dLat = driver.location?.lat;
    const dLng = driver.location?.lng;
    const hasRealLocation = Number.isFinite(dLat) && Number.isFinite(dLng) && Math.abs(dLat) <= 90 && Math.abs(dLng) <= 180 && !(dLat === 0 && dLng === 0);
    const dist = hasRealLocation
      ? haversineDistance(pickup.lat, pickup.lng, dLat, dLng)
      : Infinity;
    return { driver, dist };
  }).filter((item) => item.dist <= MAX_DISTANCE_KM);

  withDistance.sort((a, b) =>
    b.driver.score !== a.driver.score
      ? b.driver.score - a.driver.score
      : a.dist - b.dist
  );

  return withDistance.map((item) => item.driver);
}

/**
 * Generate a 6-digit numeric OTP
 */
function generateOTP() {
  return randomInt(100000, 1000000).toString();
}

module.exports = { findBestDriver, findEligibleDrivers, calculateFare, haversineDistance, generateOTP };
