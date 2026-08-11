import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const adminRoles = ["admin", "hr"];

const isAdminOrHr = (user) => adminRoles.includes(user?.role);

const getClientIp = (req) => {
  const forwarded = req.headers["x-forwarded-for"];
  return Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(",")[0] || req.socket.remoteAddress || "";
};

const toNumber = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getActiveGeofence = async () => {
  const existing = await prisma.officeGeofence.findFirst({ where: { isActive: true } });
  if (existing) return existing;

  return prisma.officeGeofence.create({
    data: {
      officeName: "Main Office",
      latitude: 28.6139,
      longitude: 77.209,
      radiusMeters: 250,
      isActive: true
    }
  });
};

const distanceMeters = (fromLat, fromLng, toLat, toLng) => {
  const radius = 6371000;
  const lat1 = (fromLat * Math.PI) / 180;
  const lat2 = (toLat * Math.PI) / 180;
  const deltaLat = ((toLat - fromLat) * Math.PI) / 180;
  const deltaLng = ((toLng - fromLng) * Math.PI) / 180;
  const value = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
};

const resolveEmployee = async (req) => {
  const requestedEmployeeId = Number(req.body.employeeId || req.params.employeeId);

  if (requestedEmployeeId && isAdminOrHr(req.user)) {
    return prisma.employee.findUnique({ where: { id: requestedEmployeeId } });
  }

  const employee = await prisma.employee.findUnique({ where: { email: req.user.email } });
  if (employee) return employee;

  if (requestedEmployeeId) {
    return prisma.employee.findUnique({ where: { id: requestedEmployeeId } });
  }

  return null;
};

const includeEmployee = {
  employee: {
    select: {
      id: true,
      employeeId: true,
      firstName: true,
      lastName: true,
      designation: true,
      department: { select: { name: true } }
    }
  }
};

const formatLocation = (location) => ({
  id: location.id,
  employeeId: location.employeeId,
  employeeCode: location.employee?.employeeId,
  employeeName: location.employee ? `${location.employee.firstName} ${location.employee.lastName}` : "Unknown Employee",
  department: location.employee?.department?.name || "Unassigned",
  designation: location.employee?.designation || "Employee",
  latitude: location.latitude,
  longitude: location.longitude,
  accuracy: location.accuracy,
  speed: location.speed,
  heading: location.heading,
  batteryPercentage: location.batteryPercentage,
  deviceName: location.deviceName,
  ipAddress: location.ipAddress,
  address: location.address,
  status: location.status,
  gpsVerified: location.gpsVerified,
  insideOfficeRadius: location.insideOfficeRadius,
  lastSeen: location.lastSeen,
  updatedAt: location.updatedAt,
  createdAt: location.createdAt
});

export const updateLocation = asyncHandler(async (req, res) => {
  const requestedEmployeeId = Number(req.body.employeeId);
  if (!requestedEmployeeId) {
    res.status(400);
    throw new Error("Employee ID is required");
  }

  const employee = await resolveEmployee(req);
  if (!employee) {
    res.status(404);
    throw new Error("Employee profile not found for location update");
  }

  if (!isAdminOrHr(req.user) && employee.email !== req.user.email) {
    res.status(403);
    throw new Error("Employees can only update their own location");
  }

  const latitude = toNumber(req.body.latitude);
  const longitude = toNumber(req.body.longitude);

  if (latitude === null || longitude === null) {
    res.status(400);
    throw new Error("Latitude and longitude are required");
  }

  const geofence = await getActiveGeofence();
  const insideOfficeRadius = distanceMeters(latitude, longitude, geofence.latitude, geofence.longitude) <= geofence.radiusMeters;
  const now = new Date();

  const location = await prisma.employeeLocation.upsert({
    where: { employeeId: employee.id },
    update: {
      latitude,
      longitude,
      accuracy: toNumber(req.body.accuracy),
      speed: toNumber(req.body.speed),
      heading: toNumber(req.body.heading),
      batteryPercentage: toNumber(req.body.batteryPercentage),
      deviceName: req.body.deviceName || req.headers["user-agent"] || "",
      ipAddress: getClientIp(req),
      address: req.body.address || "",
      status: req.body.status || "online",
      gpsVerified: Boolean(req.body.gpsVerified ?? true),
      insideOfficeRadius,
      lastSeen: now
    },
    create: {
      employeeId: employee.id,
      latitude,
      longitude,
      accuracy: toNumber(req.body.accuracy),
      speed: toNumber(req.body.speed),
      heading: toNumber(req.body.heading),
      batteryPercentage: toNumber(req.body.batteryPercentage),
      deviceName: req.body.deviceName || req.headers["user-agent"] || "",
      ipAddress: getClientIp(req),
      address: req.body.address || "",
      status: req.body.status || "online",
      gpsVerified: Boolean(req.body.gpsVerified ?? true),
      insideOfficeRadius,
      lastSeen: now
    },
    include: includeEmployee
  });

  await prisma.employeeLocationHistory.create({
    data: {
      employeeId: employee.id,
      latitude,
      longitude,
      accuracy: toNumber(req.body.accuracy),
      speed: toNumber(req.body.speed),
      heading: toNumber(req.body.heading),
      address: req.body.address || "",
      recordedAt: now
    }
  });

  res.status(201).json({ success: true, data: formatLocation(location) });
});

export const getLiveLocations = asyncHandler(async (req, res) => {
  const locations = await prisma.employeeLocation.findMany({
    include: includeEmployee,
    orderBy: { updatedAt: "desc" }
  });

  res.json({ success: true, data: locations.map(formatLocation) });
});

export const getEmployeeLocation = asyncHandler(async (req, res) => {
  const location = await prisma.employeeLocation.findUnique({
    where: { employeeId: Number(req.params.employeeId) },
    include: includeEmployee
  });

  if (!location) {
    res.status(404);
    throw new Error("Employee location not found");
  }

  res.json({ success: true, data: formatLocation(location) });
});

export const getRouteHistory = asyncHandler(async (req, res) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const history = await prisma.employeeLocationHistory.findMany({
    where: {
      employeeId: Number(req.params.employeeId),
      recordedAt: { gte: start }
    },
    orderBy: { recordedAt: "asc" }
  });

  const distance = history.reduce((total, point, index) => {
    if (index === 0) return total;
    const previous = history[index - 1];
    return total + distanceMeters(previous.latitude, previous.longitude, point.latitude, point.longitude);
  }, 0);

  res.json({ success: true, data: { distanceMeters: Math.round(distance), points: history } });
});

export const getLocationSummary = asyncHandler(async (req, res) => {
  const [totalEmployees, locations] = await Promise.all([
    prisma.employee.count(),
    prisma.employeeLocation.findMany()
  ]);
  const onlineEmployees = locations.filter((item) => item.status === "online").length;

  res.json({
    success: true,
    data: {
      totalEmployees,
      onlineEmployees,
      offlineEmployees: Math.max(totalEmployees - onlineEmployees, 0),
      sharingLocation: locations.length,
      checkedInEmployees: locations.filter((item) => item.insideOfficeRadius).length,
      gpsVerifiedEmployees: locations.filter((item) => item.gpsVerified).length
    }
  });
});

export const getGeofenceStatus = asyncHandler(async (req, res) => {
  const location = await prisma.employeeLocation.findUnique({
    where: { employeeId: Number(req.params.employeeId) }
  });

  if (!location) {
    res.status(404);
    throw new Error("Employee location not found");
  }

  res.json({
    success: true,
    data: {
      employeeId: location.employeeId,
      gpsVerified: location.gpsVerified,
      insideOfficeRadius: location.insideOfficeRadius,
      geofenceStatus: location.insideOfficeRadius ? "Inside Office" : "Outside Office"
    }
  });
});
