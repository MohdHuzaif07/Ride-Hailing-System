import { createContext, useContext, useState, useCallback } from 'react';

const RideContext = createContext(null);

export function RideProvider({ children }) {
  const [activeRide, setActiveRide] = useState(null);
  const [matchedDriver, setMatchedDriver] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [fareBreakdown, setFareBreakdown] = useState(null);
  const [rideStatus, setRideStatus] = useState(null); // local UI status

  const setRideData = useCallback(({ ride, driver, fareBreakdown }) => {
    setActiveRide(ride);
    setMatchedDriver(driver || null);
    setFareBreakdown(fareBreakdown || null);
    setRideStatus(ride?.status || null);
  }, []);

  const updateRideStatus = useCallback((status) => {
    setRideStatus(status);
    setActiveRide((prev) => prev ? { ...prev, status } : prev);
  }, []);

  const updateDriverLocation = useCallback((location) => {
    setDriverLocation(location);
  }, []);

  const clearRide = useCallback(() => {
    setActiveRide(null);
    setMatchedDriver(null);
    setDriverLocation(null);
    setFareBreakdown(null);
    setRideStatus(null);
  }, []);

  return (
    <RideContext.Provider
      value={{
        activeRide,
        matchedDriver,
        driverLocation,
        fareBreakdown,
        rideStatus,
        setRideData,
        updateRideStatus,
        updateDriverLocation,
        clearRide,
      }}
    >
      {children}
    </RideContext.Provider>
  );
}

export function useRide() {
  const ctx = useContext(RideContext);
  if (!ctx) throw new Error('useRide must be used inside RideProvider');
  return ctx;
}
