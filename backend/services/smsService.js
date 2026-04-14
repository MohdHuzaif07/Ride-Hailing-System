/**
 * Mock SMS Service for the Ride Hailing Platform
 * In a production environment, this would integrate with Twilio, AWS SNS, etc.
 */

const sendSMS = async (phoneNumber, message) => {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  console.log('='.repeat(50));
  console.log(`📱 SMS DISPATCHED: Simulated`);
  console.log(`TO: ${phoneNumber}`);
  console.log(`MESSAGE:\n${message}`);
  console.log('='.repeat(50));
  
  return { success: true, deliveredTo: phoneNumber };
};

const dispatchSosSms = async (rider, ride, contacts) => {
  if (!contacts || contacts.length === 0) return;
  
  const mapLink = ride.pickup ? `https://maps.google.com/?q=${ride.pickup.lat},${ride.pickup.lng}` : 'Location unknown';
  
  const message = `🚨 EMERGENCY ALERT: ${rider.name} has triggered an SOS during a ride! \n\nDriver: ${ride.driverId ? ride.driverId.name : 'Unknown'}\nVehicle: ${ride.vehicleType || 'Unknown'}\nLive Location: ${mapLink}\n\nPlease contact them or authorities immediately.`;

  const promises = contacts.map((contact) => sendSMS(contact.phone, message));
  await Promise.allSettled(promises);
};

const dispatchShareRideSms = async (rider, ride, contacts) => {
  if (!contacts || contacts.length === 0) return;

  const mapLink = ride.pickup ? `https://maps.google.com/?q=${ride.pickup.lat},${ride.pickup.lng}` : '';
  
  const message = `🚕 Ride Shared: ${rider.name} is on a trip!\n\nDriver: ${ride.driverId ? ride.driverId.name : 'Unknown'}\nVehicle: ${ride.vehicleType || 'N/A'}\nStatus: ${ride.status}\nLocation: ${mapLink}\n\nTrack via the SafeRide App.`;

  const promises = contacts.map((contact) => sendSMS(contact.phone, message));
  await Promise.allSettled(promises);
};

module.exports = { sendSMS, dispatchSosSms, dispatchShareRideSms };
