import { useEffect, useState } from "react";
import api from "../services/api";

const TRACKING_INTERVAL_MS = 30000;

const getBatteryPercentage = async () => {
  if (!navigator.getBattery) return null;
  try {
    const battery = await navigator.getBattery();
    return Math.round(battery.level * 100);
  } catch {
    return null;
  }
};

const getDeviceName = () => {
  const platform = navigator.userAgentData?.platform || navigator.platform || "Browser";
  return `${platform} - ${navigator.userAgent}`;
};

export const useLiveLocationTracking = (user) => {
  const [permissionWarning, setPermissionWarning] = useState("");

  useEffect(() => {
    const enabled = Boolean(user);

    if (!enabled || !navigator.geolocation) {
      if (enabled) setPermissionWarning("Location permission is required for GPS verified attendance and live tracking.");
      return undefined;
    }

    if (!user.employeeId) {
      setPermissionWarning("");
      return undefined;
    }

    let watchId;
    let lastSentAt = 0;
    let cancelled = false;

    const sendLocation = async (position) => {
      const now = Date.now();
      if (now - lastSentAt < TRACKING_INTERVAL_MS) return;
      lastSentAt = now;

      const batteryPercentage = await getBatteryPercentage();
      if (cancelled) return;

      try {
        await api.post("/location/update", {
          employeeId: user.employeeId,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed: position.coords.speed,
          heading: position.coords.heading,
          timestamp: position.timestamp,
          batteryPercentage,
          deviceName: getDeviceName(),
          gpsVerified: true,
          status: "online"
        });
        setPermissionWarning("");
      } catch {
        setPermissionWarning("Live location could not be sent to the server. Please check your connection.");
      }
    };

    watchId = navigator.geolocation.watchPosition(
      sendLocation,
      () => setPermissionWarning("Location permission is required for GPS verified attendance and live tracking."),
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 }
    );

    return () => {
      cancelled = true;
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
    };
  }, [user]);

  return permissionWarning;
};
