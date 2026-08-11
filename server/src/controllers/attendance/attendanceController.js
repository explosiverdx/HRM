import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const includeRecord = {
  breaks: true,
  locations: true,
  devices: true,
  approvals: true,
  history: { orderBy: { createdAt: "desc" } },
};

const dayStart = (value = new Date()) => {
  const date = new Date(value);
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
};

const monthRange = (query = {}) => {
  const now = new Date();
  const year = Number(query.year) || now.getFullYear();
  const month = Number(query.month) || now.getMonth() + 1;
  return { start: new Date(year, month - 1, 1), end: new Date(year, month, 1), year, month };
};

const currentTime = () => new Date().toTimeString().slice(0, 5);
const minutesFromTime = (time = "00:00") => {
  const [hours = 0, minutes = 0] = String(time).split(":").map(Number);
  return hours * 60 + minutes;
};
const durationFromTimes = (start, end) => {
  const diff = Math.max(minutesFromTime(end) - minutesFromTime(start), 0);
  return { minutes: diff, text: `${String(Math.floor(diff / 60)).padStart(2, "0")}:${String(diff % 60).padStart(2, "0")}` };
};
const distanceMeters = (lat1, lon1, lat2, lon2) => {
  const toRad = (value) => (Number(value) * Math.PI) / 180;
  const radius = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
};

const getEmployeeForUser = async (req) => {
  const employee = await prisma.employee.findFirst({
    where: { email: req.user.email },
    include: { department: true },
  });
  return employee || prisma.employee.findFirst({ include: { department: true }, orderBy: { id: "asc" } });
};

const ensureEmployee = async (req) => {
  const employee = await getEmployeeForUser(req);
  if (!employee) {
    const error = new Error("Employee attendance profile not found");
    error.statusCode = 404;
    throw error;
  }
  return employee;
};

const ensureTodayRecord = async (employee, req) => {
  const date = dayStart();
  const day = date.toLocaleDateString("en-US", { weekday: "long" });
  return prisma.attendanceRecord.upsert({
    where: { employeeId_date: { employeeId: employee.id, date } },
    create: {
      employeeId: employee.id,
      date,
      day,
      shift: "General",
      status: "Absent",
      location: "Hyderabad HQ",
      deviceUsed: req.headers["user-agent"]?.split(" ").slice(0, 3).join(" ") || "Web",
    },
    update: {},
    include: includeRecord,
  });
};

const calcSummary = (records) => {
  const total = records.length || 1;
  const count = (status) => records.filter((record) => record.status === status).length;
  const presentLike = records.filter((record) => ["Present", "Late", "Half Day", "Work From Home", "Overtime"].includes(record.status)).length;
  return {
    presentDays: count("Present") + count("Late") + count("Work From Home") + count("Overtime"),
    absentDays: count("Absent"),
    lateCheckIns: count("Late"),
    earlyCheckOuts: records.filter((record) => record.earlyReason).length,
    halfDays: count("Half Day"),
    overtimeHours: records.reduce((sum, record) => sum + Number(record.overtimeHours || 0), 0),
    workFromHomeDays: count("Work From Home"),
    attendancePercentage: Math.round((presentLike / total) * 100),
  };
};

const calcDashboardSummary = (records) => {
  const checkedIn = records.filter((record) => record.checkIn);
  const checkedOut = records.filter((record) => record.checkOut);
  return {
    employeesCheckedIn: checkedIn.length,
    employeesCheckedOut: checkedOut.length,
    employeesCurrentlyWorking: checkedIn.filter((record) => !record.checkOut).length,
    lateCheckIns: records.filter((record) => record.status === "Late").length,
    earlyCheckOuts: records.filter((record) => record.earlyReason).length,
    employeesOnBreak: records.filter((record) => record.breaks?.some((item) => item.status === "Open")).length,
    averageWorkingHours: records.length ? Number((records.reduce((sum, record) => sum + Number(record.totalHours || 0), 0) / records.length).toFixed(2)) : 0,
    overtimeEmployees: records.filter((record) => Number(record.overtimeHours || 0) > 0).length,
  };
};

const includeBreak = {
  employee: { include: { department: true } },
  record: { include: { history: { orderBy: { createdAt: "desc" } }, locations: true, devices: true } },
};

const breakWhere = (employee, user, query = {}) => {
  const where = ["admin", "hr", "manager", "super_admin"].includes(user.role) ? {} : { employeeId: employee.id };
  if (query.breakType) where.breakType = query.breakType;
  if (query.status) where.status = query.status;
  if (query.approvalStatus) where.approvalStatus = query.approvalStatus;
  if (query.location) where.location = { contains: query.location, mode: "insensitive" };
  if (query.shift) where.record = { shift: query.shift };
  if (query.department) where.employee = { department: { name: { contains: query.department, mode: "insensitive" } } };
  if (query.search) {
    where.employee = {
      ...(where.employee || {}),
      OR: [
        { employeeId: { contains: query.search, mode: "insensitive" } },
        { firstName: { contains: query.search, mode: "insensitive" } },
        { lastName: { contains: query.search, mode: "insensitive" } },
      ],
    };
  }
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: dayStart(query.from) } : {}),
      ...(query.to ? { lte: new Date(new Date(query.to).getTime() + 24 * 60 * 60 * 1000) } : {}),
    };
  }
  return where;
};

const calcBreakSummary = (breaks, corrections = []) => {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayBreaks = breaks.filter((item) => item.createdAt.toISOString().slice(0, 10) === todayKey);
  const totalMinutes = todayBreaks.reduce((sum, item) => sum + minutesFromTime(item.duration), 0);
  return {
    employeesOnBreak: todayBreaks.filter((item) => item.status === "Open").length,
    breaksCompletedToday: todayBreaks.filter((item) => item.status === "Closed").length,
    overBreakLimit: todayBreaks.filter((item) => item.extraMinutes > 0).length,
    averageBreakDuration: todayBreaks.length ? Math.round(totalMinutes / todayBreaks.length) : 0,
    missedBreakEnd: todayBreaks.filter((item) => item.status === "Open").length,
    pendingBreakCorrections: corrections.filter((item) => item.status === "Pending").length,
    totalBreakHoursToday: Number((totalMinutes / 60).toFixed(2)),
    policyViolations: todayBreaks.filter((item) => item.extraMinutes > 0 || item.status === "Open").length,
  };
};

const includeGPS = {
  employee: { include: { department: true } },
  record: { include: { devices: true, locations: true } },
  logs: true,
  overrides: true,
  history: { orderBy: { createdAt: "desc" } },
};

const gpsRoleWhere = (employee, user) => ["admin", "hr", "manager", "super_admin"].includes(user.role) ? {} : { employeeId: employee.id };
const gpsWhere = (employee, user, query = {}) => {
  const where = gpsRoleWhere(employee, user);
  if (query.gpsStatus) where.status = query.gpsStatus;
  if (query.officeLocation) where.officeName = { contains: query.officeLocation, mode: "insensitive" };
  if (query.insideRadius === "inside") where.insideRadius = true;
  if (query.insideRadius === "outside") where.insideRadius = false;
  if (query.accuracyMin || query.accuracyMax) where.logs = { some: { accuracyMeters: { ...(query.accuracyMin ? { gte: Number(query.accuracyMin) } : {}), ...(query.accuracyMax ? { lte: Number(query.accuracyMax) } : {}) } } };
  if (query.attendanceStatus) where.record = { status: query.attendanceStatus };
  if (query.department) where.employee = { department: { name: { contains: query.department, mode: "insensitive" } } };
  if (query.search) {
    where.employee = {
      ...(where.employee || {}),
      OR: [
        { employeeId: { contains: query.search, mode: "insensitive" } },
        { firstName: { contains: query.search, mode: "insensitive" } },
        { lastName: { contains: query.search, mode: "insensitive" } },
      ],
    };
  }
  if (query.from || query.to) where.createdAt = { ...(query.from ? { gte: dayStart(query.from) } : {}), ...(query.to ? { lte: new Date(new Date(query.to).getTime() + 24 * 60 * 60 * 1000) } : {}) };
  return where;
};

const calcGPSSummary = (rows) => {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayRows = rows.filter((row) => row.createdAt.toISOString().slice(0, 10) === todayKey);
  return {
    gpsVerifiedToday: todayRows.filter((row) => row.status === "Verified").length,
    gpsFailed: rows.filter((row) => row.status === "Failed").length,
    outsideOfficeRadius: rows.filter((row) => !row.insideRadius || row.status === "Outside Radius").length,
    lowAccuracyRecords: rows.filter((row) => row.logs?.some((log) => Number(log.accuracyMeters || 0) > 50)).length,
    pendingGpsApprovals: rows.filter((row) => row.status === "Pending").length,
    locationMismatch: rows.filter((row) => row.failureReason === "Location Mismatch").length,
    remoteCheckIns: rows.filter((row) => row.record?.workMode === "Work From Home" || row.record?.location === "Remote").length,
    totalGpsLogs: rows.reduce((sum, row) => sum + (row.logs?.length || 0), 0),
  };
};

const calcOfficeRadiusSummary = (locations, rows, overrides = []) => ({
  totalOfficeLocations: locations.length,
  employeesInsideRadius: rows.filter((row) => row.insideRadius).length,
  employeesOutsideRadius: rows.filter((row) => !row.insideRadius).length,
  gpsVerifiedToday: calcGPSSummary(rows).gpsVerifiedToday,
  radiusViolations: rows.filter((row) => !row.insideRadius || row.status === "Outside Radius").length,
  pendingOverrides: overrides.filter((item) => item.status === "Pending").length,
  remoteCheckIns: rows.filter((row) => row.record?.workMode === "Work From Home" || row.record?.location === "Remote").length,
  activeGeofences: locations.filter((location) => location.isActive).length,
});

const includeRoute = {
  points: { orderBy: { timestamp: "asc" } },
  deviations: true,
  verifications: true,
  overrides: true,
  logs: { orderBy: { createdAt: "desc" } },
  notifications: { orderBy: { createdAt: "desc" } },
};

const routeRoleWhere = (employee, user) => ["admin", "hr", "manager", "super_admin"].includes(user.role) ? {} : { employeeId: employee.id };
const routeWhere = (employee, user, query = {}) => {
  const where = routeRoleWhere(employee, user);
  if (query.search) where.OR = [{ employeeName: { contains: query.search, mode: "insensitive" } }, { employeeCode: { contains: query.search, mode: "insensitive" } }];
  if (query.department) where.department = { contains: query.department, mode: "insensitive" };
  if (query.routeStatus) where.routeStatus = query.routeStatus;
  if (query.gpsStatus) where.gpsStatus = query.gpsStatus;
  if (query.officeLocation) where.OR = [...(where.OR || []), { startLocation: { contains: query.officeLocation, mode: "insensitive" } }, { endLocation: { contains: query.officeLocation, mode: "insensitive" } }];
  if (query.deviationType) where.deviations = { some: { deviationType: query.deviationType } };
  if (query.distanceMin || query.distanceMax) where.distanceTravelledKm = { ...(query.distanceMin ? { gte: Number(query.distanceMin) } : {}), ...(query.distanceMax ? { lte: Number(query.distanceMax) } : {}) };
  if (query.from || query.to) where.date = { ...(query.from ? { gte: dayStart(query.from) } : {}), ...(query.to ? { lte: new Date(new Date(query.to).getTime() + 24 * 60 * 60 * 1000) } : {}) };
  return where;
};

const calcRouteSummary = (routes) => {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayRoutes = routes.filter((route) => route.date.toISOString().slice(0, 10) === todayKey);
  return {
    totalRoutesToday: todayRoutes.length,
    activeRoutes: routes.filter((route) => route.routeStatus === "Active").length,
    completedRoutes: routes.filter((route) => route.routeStatus === "Completed").length,
    totalDistanceTravelled: Number(routes.reduce((sum, route) => sum + Number(route.distanceTravelledKm || 0), 0).toFixed(2)),
    gpsVerifiedRoutes: routes.filter((route) => route.gpsStatus === "Verified").length,
    routeDeviations: routes.reduce((sum, route) => sum + (route.deviations?.length || 0), 0),
    pendingReviews: routes.filter((route) => route.routeStatus === "Pending Review").length,
    averageTravelTime: routes.length ? Math.round(routes.reduce((sum, route) => sum + Number(route.durationMinutes || 0), 0) / routes.length) : 0,
  };
};

const recordWhere = (employeeId, query = {}) => {
  const where = { employeeId };
  if (query.month || query.year) {
    const { start, end } = monthRange(query);
    where.date = { gte: start, lt: end };
  }
  if (query.status) where.status = query.status;
  if (query.shift) where.shift = query.shift;
  if (query.location) where.location = { contains: query.location, mode: "insensitive" };
  if (query.approvalStatus) where.approvalStatus = query.approvalStatus;
  if (query.from || query.to) {
    where.date = {
      gte: query.from ? dayStart(query.from) : undefined,
      lte: query.to ? dayStart(query.to) : undefined,
    };
  }
  return where;
};

const dailyRange = (query = {}) => {
  const date = dayStart(query.date || new Date());
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + 1);
  return { date, next };
};

const dailyRoleWhere = (employee, user) => ["admin", "hr", "manager", "super_admin"].includes(user.role) ? {} : { employeeId: employee.id };

const dailyWhere = (employee, user, query = {}) => {
  const { date, next } = dailyRange(query);
  const where = { ...dailyRoleWhere(employee, user), date: { gte: date, lt: next } };
  if (query.search) where.employee = { OR: [{ firstName: { contains: query.search, mode: "insensitive" } }, { lastName: { contains: query.search, mode: "insensitive" } }, { employeeId: { contains: query.search, mode: "insensitive" } }] };
  if (query.department) where.employee = { ...(where.employee || {}), department: { name: { contains: query.department, mode: "insensitive" } } };
  if (query.designation) where.employee = { ...(where.employee || {}), designation: { contains: query.designation, mode: "insensitive" } };
  if (query.shift) where.shift = query.shift;
  if (query.attendanceStatus) where.status = query.attendanceStatus;
  if (query.approvalStatus) where.approvalStatus = query.approvalStatus;
  if (query.locationStatus) where.location = { contains: query.locationStatus, mode: "insensitive" };
  return where;
};

const calcDailySummary = (employees, records) => ({
  totalEmployees: employees.length,
  presentToday: records.filter((row) => ["Present", "Late", "Overtime"].includes(row.status)).length,
  absentToday: records.filter((row) => row.status === "Absent").length,
  lateCheckIns: records.filter((row) => row.status === "Late").length,
  earlyCheckOuts: records.filter((row) => row.earlyReason).length,
  halfDayEmployees: records.filter((row) => row.status === "Half Day").length,
  onLeaveToday: records.filter((row) => row.status === "Leave").length,
  workFromHome: records.filter((row) => row.status === "Work From Home").length,
  onBreak: records.filter((row) => row.breaks?.some((item) => item.status === "Open")).length,
  overtimeToday: records.filter((row) => Number(row.overtimeHours || 0) > 0).length,
});

const monthlyAccessWhere = (employee, user) => ["admin", "hr", "manager", "payroll", "super_admin"].includes(user.role) ? {} : { id: employee.id };
const monthlyEmployeeWhere = (employee, user, query = {}) => {
  const where = monthlyAccessWhere(employee, user);
  if (query.search) where.OR = [{ employeeId: { contains: query.search, mode: "insensitive" } }, { firstName: { contains: query.search, mode: "insensitive" } }, { lastName: { contains: query.search, mode: "insensitive" } }];
  if (query.department) where.department = { name: { contains: query.department, mode: "insensitive" } };
  if (query.designation) where.designation = { contains: query.designation, mode: "insensitive" };
  return where;
};

const monthlyRecordWhere = (query = {}) => {
  const { start, end } = monthRange(query);
  const where = { date: { gte: start, lt: end } };
  if (query.shift) where.shift = query.shift;
  if (query.location) where.location = { contains: query.location, mode: "insensitive" };
  if (query.attendanceStatus) where.status = query.attendanceStatus;
  if (query.payrollStatus === "Impact") where.OR = [{ status: "Absent" }, { lateReason: { not: "" } }, { earlyReason: { not: "" } }];
  return where;
};

const buildMonthlyRows = (employees, query = {}) => {
  const { start, end, month, year } = monthRange(query);
  const totalWorkingDays = Math.round((end - start) / (24 * 60 * 60 * 1000));
  return employees.map((employee) => {
    const records = employee.attendanceRecords || [];
    const count = (status) => records.filter((record) => record.status === status).length;
    const presentDays = records.filter((record) => ["Present", "Late", "Overtime"].includes(record.status)).length;
    const absentDays = count("Absent");
    const leaveDays = count("Leave");
    const halfDays = count("Half Day");
    const wfhDays = count("Work From Home");
    const lateMarks = count("Late") + records.filter((record) => record.lateReason).length;
    const overtimeHours = Number(records.reduce((sum, record) => sum + Number(record.overtimeHours || 0), 0).toFixed(2));
    const paidDays = Number((presentDays + leaveDays + wfhDays + halfDays * 0.5).toFixed(1));
    const lopDays = Math.max(absentDays + halfDays * 0.5, 0);
    const attendancePercentage = totalWorkingDays ? Math.round(((presentDays + wfhDays + halfDays * 0.5) / totalWorkingDays) * 100) : 0;
    const payrollImpact = lopDays > 0 || lateMarks > 0 || overtimeHours > 0;
    return {
      id: employee.id,
      employee,
      month,
      year,
      totalWorkingDays,
      presentDays,
      absentDays,
      leaveDays,
      halfDays,
      lateMarks,
      wfhDays,
      overtimeHours,
      paidDays,
      lopDays,
      attendancePercentage,
      status: records.length ? (records.every((record) => record.approvalStatus === "Approved") ? "Approved" : "Pending Approval") : "Missing Attendance",
      payrollImpact,
      dailyBreakdown: records,
      approvalHistory: records.flatMap((record) => record.approvals || []),
      history: records.flatMap((record) => record.history || []),
      hrComments: records.map((record) => record.hrComments).filter(Boolean).join("; "),
    };
  });
};

const calcMonthlySummary = (rows) => ({
  totalEmployees: rows.length,
  averageAttendancePercentage: rows.length ? Math.round(rows.reduce((sum, row) => sum + row.attendancePercentage, 0) / rows.length) : 0,
  totalPresentDays: rows.reduce((sum, row) => sum + row.presentDays, 0),
  totalAbsentDays: rows.reduce((sum, row) => sum + row.absentDays, 0),
  lateCheckIns: rows.reduce((sum, row) => sum + row.lateMarks, 0),
  halfDays: rows.reduce((sum, row) => sum + row.halfDays, 0),
  leavesTaken: rows.reduce((sum, row) => sum + row.leaveDays, 0),
  workFromHomeDays: rows.reduce((sum, row) => sum + row.wfhDays, 0),
  overtimeHours: Number(rows.reduce((sum, row) => sum + row.overtimeHours, 0).toFixed(2)),
  payrollImpactRecords: rows.filter((row) => row.payrollImpact).length,
});

const gracePolicy = {
  shiftStartTime: "09:30",
  allowedGraceMinutes: 15,
  monthlyGraceLimit: 3,
  lateDeductionRule: "Deduction applies after monthly grace limit is exhausted.",
  halfDayRule: "Half day applies when working hours are below 4.5 hours.",
  autoMarkHalfDayRule: "Auto mark half day for late check-in plus insufficient working hours.",
};

const minutesDiff = (from, to) => Math.max(minutesFromTime(to || "00:00") - minutesFromTime(from || "00:00"), 0);
const lateHalfAccessWhere = (employee, user) => ["admin", "hr", "manager", "payroll", "super_admin"].includes(user.role) ? {} : { employeeId: employee.id };
const lateHalfWhere = (employee, user, query = {}) => {
  const where = {
    ...lateHalfAccessWhere(employee, user),
    OR: [{ status: "Late" }, { status: "Half Day" }, { earlyReason: { not: "" } }, { lateReason: { not: "" } }],
  };
  if (query.from || query.to) where.date = { ...(query.from ? { gte: dayStart(query.from) } : {}), ...(query.to ? { lte: new Date(new Date(query.to).getTime() + 24 * 60 * 60 * 1000) } : {}) };
  if (query.search) where.employee = { OR: [{ employeeId: { contains: query.search, mode: "insensitive" } }, { firstName: { contains: query.search, mode: "insensitive" } }, { lastName: { contains: query.search, mode: "insensitive" } }] };
  if (query.department) where.employee = { ...(where.employee || {}), department: { name: { contains: query.department, mode: "insensitive" } } };
  if (query.designation) where.employee = { ...(where.employee || {}), designation: { contains: query.designation, mode: "insensitive" } };
  if (query.shift) where.shift = query.shift;
  if (query.attendanceStatus) where.status = query.attendanceStatus;
  if (query.approvalStatus) where.approvalStatus = query.approvalStatus;
  if (query.deductionStatus === "Applied") where.OR = [...where.OR, { status: "Half Day" }];
  if (query.graceUsed === "Yes") where.status = "Late";
  return where;
};

const decorateLateHalfRecord = (record, monthlyLateCounts = {}) => {
  const lateBy = record.checkIn ? Math.max(minutesDiff(record.shiftStart || gracePolicy.shiftStartTime, record.checkIn) - gracePolicy.allowedGraceMinutes, 0) : 0;
  const earlyBy = record.checkOut ? minutesDiff(record.checkOut, record.shiftEnd || "18:00") : 0;
  const graceUsed = record.status === "Late" && lateBy <= gracePolicy.allowedGraceMinutes;
  const deductionStatus = record.status === "Half Day" || monthlyLateCounts[record.employeeId] > gracePolicy.monthlyGraceLimit || earlyBy > 30 ? "Payroll Deduction Applied" : "No Deduction";
  const status = record.status === "Late" && record.status === "Half Day" ? "Late + Half Day" : record.status === "Late" ? "Late" : record.status === "Half Day" ? "Half Day" : earlyBy > 0 ? "Early Check-out" : "On Time";
  return { ...record, lateBy, earlyBy, graceUsed, deductionStatus, lateHalfStatus: status };
};

const calcLateHalfSummary = (rows, corrections = []) => {
  const today = new Date().toISOString().slice(0, 10);
  const repeatMap = rows.reduce((map, row) => ({ ...map, [row.employeeId]: (map[row.employeeId] || 0) + (row.status === "Late" ? 1 : 0) }), {});
  return {
    lateArrivalsToday: rows.filter((row) => row.status === "Late" && row.date.toISOString().slice(0, 10) === today).length,
    halfDayEmployees: rows.filter((row) => row.status === "Half Day").length,
    earlyCheckOuts: rows.filter((row) => row.earlyBy > 0 || row.earlyReason).length,
    graceTimeUsed: rows.filter((row) => row.graceUsed).length,
    pendingCorrections: corrections.filter((item) => item.status === "Pending").length,
    approvedCorrections: corrections.filter((item) => item.status === "Approved").length,
    payrollDeductionCases: rows.filter((row) => row.deductionStatus === "Payroll Deduction Applied").length,
    repeatLateEmployees: Object.values(repeatMap).filter((count) => count > 2).length,
  };
};

const presentAbsentAccessWhere = (employee, user) => ["admin", "hr", "manager", "super_admin"].includes(user.role) ? {} : { employeeId: employee.id };
const presentAbsentDateWhere = (query = {}) => {
  if (query.date) {
    const date = dayStart(query.date);
    const next = new Date(date);
    next.setUTCDate(next.getUTCDate() + 1);
    return { gte: date, lt: next };
  }
  if (query.from || query.to) return { ...(query.from ? { gte: dayStart(query.from) } : {}), ...(query.to ? { lte: new Date(new Date(query.to).getTime() + 24 * 60 * 60 * 1000) } : {}) };
  if (query.month || query.year) {
    const { start, end } = monthRange(query);
    return { gte: start, lt: end };
  }
  const date = dayStart();
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + 1);
  return { gte: date, lt: next };
};
const presentAbsentWhere = (employee, user, query = {}) => {
  const where = { ...presentAbsentAccessWhere(employee, user), date: presentAbsentDateWhere(query) };
  if (query.search) where.employee = { OR: [{ employeeId: { contains: query.search, mode: "insensitive" } }, { firstName: { contains: query.search, mode: "insensitive" } }, { lastName: { contains: query.search, mode: "insensitive" } }] };
  if (query.department) where.employee = { ...(where.employee || {}), department: { name: { contains: query.department, mode: "insensitive" } } };
  if (query.designation) where.employee = { ...(where.employee || {}), designation: { contains: query.designation, mode: "insensitive" } };
  if (query.shift) where.shift = query.shift;
  if (query.attendanceStatus) where.status = query.attendanceStatus;
  if (query.leaveStatus === "Leave") where.status = "Leave";
  if (query.approvalStatus) where.approvalStatus = query.approvalStatus;
  if (query.location) where.location = { contains: query.location, mode: "insensitive" };
  if (query.gpsStatus === "Logged") where.locations = { some: {} };
  if (query.gpsStatus === "Pending") where.locations = { none: {} };
  return where;
};
const calcPresentAbsentSummary = (employees, rows) => {
  const presentLike = rows.filter((row) => ["Present", "Late", "Work From Home", "Half Day", "Overtime"].includes(row.status)).length;
  const total = rows.length || employees.length || 1;
  return {
    totalEmployees: employees.length,
    presentToday: rows.filter((row) => ["Present", "Late", "Overtime"].includes(row.status)).length,
    absentToday: rows.filter((row) => row.status === "Absent").length,
    onLeave: rows.filter((row) => row.status === "Leave").length,
    workFromHome: rows.filter((row) => row.status === "Work From Home").length,
    lateEmployees: rows.filter((row) => row.status === "Late").length,
    halfDayEmployees: rows.filter((row) => row.status === "Half Day").length,
    attendancePercentage: Math.round((presentLike / total) * 100),
  };
};

const graphAccessWhere = (employee, user) => ["admin", "hr", "manager", "super_admin"].includes(user.role) ? {} : { employeeId: employee.id };
const graphDateWhere = (query = {}) => {
  if (query.day || query.date) {
    const date = dayStart(query.day || query.date);
    const next = new Date(date);
    next.setUTCDate(next.getUTCDate() + 1);
    return { gte: date, lt: next };
  }
  if (query.week && String(query.week).includes("-W")) {
    const [yearText, weekText] = String(query.week).split("-W");
    const year = Number(yearText);
    const week = Number(weekText);
    const janFirst = new Date(Date.UTC(year, 0, 1));
    const start = new Date(janFirst);
    start.setUTCDate(janFirst.getUTCDate() + (week - 1) * 7 - janFirst.getUTCDay());
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 7);
    return { gte: start, lt: end };
  }
  if (query.from || query.to) return { ...(query.from ? { gte: dayStart(query.from) } : {}), ...(query.to ? { lte: new Date(new Date(query.to).getTime() + 24 * 60 * 60 * 1000) } : {}) };
  if (query.month || query.year) {
    const { start, end } = monthRange(query);
    return { gte: start, lt: end };
  }
  const { start, end } = monthRange(query);
  return { gte: start, lt: end };
};
const graphWhere = (employee, user, query = {}) => {
  const where = { ...graphAccessWhere(employee, user), date: graphDateWhere(query) };
  if (query.employee) where.employee = { OR: [{ employeeId: { contains: query.employee, mode: "insensitive" } }, { firstName: { contains: query.employee, mode: "insensitive" } }, { lastName: { contains: query.employee, mode: "insensitive" } }] };
  if (query.search) where.employee = { ...(where.employee || {}), OR: [{ employeeId: { contains: query.search, mode: "insensitive" } }, { firstName: { contains: query.search, mode: "insensitive" } }, { lastName: { contains: query.search, mode: "insensitive" } }] };
  if (query.department) where.employee = { ...(where.employee || {}), department: { name: { contains: query.department, mode: "insensitive" } } };
  if (query.designation) where.employee = { ...(where.employee || {}), designation: { contains: query.designation, mode: "insensitive" } };
  if (query.location) where.location = { contains: query.location, mode: "insensitive" };
  if (query.shift) where.shift = query.shift;
  if (query.attendanceStatus) where.status = query.attendanceStatus;
  return where;
};
const countStatus = (rows, status) => rows.filter((row) => row.status === status).length;
const attendancePercent = (rows) => {
  const presentLike = rows.filter((row) => ["Present", "Late", "Work From Home", "Half Day", "Overtime"].includes(row.status)).length;
  return rows.length ? Math.round((presentLike / rows.length) * 100) : 0;
};
const dateLabel = (date) => new Date(date).toISOString().slice(0, 10);
const buildTrend = (rows, keyFn) => Object.values(rows.reduce((map, row) => {
  const key = keyFn(row);
  const current = map[key] || { label: key, present: 0, absent: 0, leave: 0, late: 0, halfDay: 0, wfh: 0, overtime: 0, total: 0 };
  current.present += ["Present", "Late", "Overtime"].includes(row.status) ? 1 : 0;
  current.absent += row.status === "Absent" ? 1 : 0;
  current.leave += row.status === "Leave" ? 1 : 0;
  current.late += row.status === "Late" ? 1 : 0;
  current.halfDay += row.status === "Half Day" ? 1 : 0;
  current.wfh += row.status === "Work From Home" ? 1 : 0;
  current.overtime += Number(row.overtimeHours || 0);
  current.total += 1;
  current.attendancePercentage = Math.round(((current.present + current.wfh + current.halfDay * 0.5) / Math.max(current.total, 1)) * 100);
  map[key] = current;
  return map;
}, {})).sort((a, b) => a.label.localeCompare(b.label));
const buildDepartmentAnalytics = (employees, rows) => {
  const byDepartment = {};
  employees.forEach((employee) => {
    const name = employee.department?.name || "Unassigned";
    byDepartment[name] = byDepartment[name] || { department: name, totalEmployees: 0, present: 0, absent: 0, onLeave: 0, late: 0, attendancePercentage: 0 };
    byDepartment[name].totalEmployees += 1;
  });
  rows.forEach((row) => {
    const name = row.employee?.department?.name || "Unassigned";
    byDepartment[name] = byDepartment[name] || { department: name, totalEmployees: 0, present: 0, absent: 0, onLeave: 0, late: 0, attendancePercentage: 0 };
    byDepartment[name].present += ["Present", "Late", "Overtime"].includes(row.status) ? 1 : 0;
    byDepartment[name].absent += row.status === "Absent" ? 1 : 0;
    byDepartment[name].onLeave += row.status === "Leave" ? 1 : 0;
    byDepartment[name].late += row.status === "Late" ? 1 : 0;
  });
  return Object.values(byDepartment).map((row) => ({ ...row, attendancePercentage: Math.round((row.present / Math.max(row.present + row.absent + row.onLeave, 1)) * 100) }));
};
const buildEmployeeAnalytics = (employees, rows, query = {}) => {
  const byEmployee = employees.map((employee) => {
    const employeeRows = rows.filter((row) => row.employeeId === employee.id);
    return {
      employee,
      presentDays: employeeRows.filter((row) => ["Present", "Late", "Overtime"].includes(row.status)).length,
      absentDays: countStatus(employeeRows, "Absent"),
      leaveDays: countStatus(employeeRows, "Leave"),
      lateMarks: countStatus(employeeRows, "Late"),
      halfDays: countStatus(employeeRows, "Half Day"),
      overtimeHours: Number(employeeRows.reduce((sum, row) => sum + Number(row.overtimeHours || 0), 0).toFixed(2)),
      attendancePercentage: attendancePercent(employeeRows),
      status: employeeRows.length ? "Generated" : "No Records",
      rows: employeeRows,
    };
  });
  const sorted = byEmployee.sort((a, b) => query.sortOrder === "asc" ? a.employee.employeeId.localeCompare(b.employee.employeeId) : b.employee.employeeId.localeCompare(a.employee.employeeId));
  return sorted;
};
const calcGraphSummary = (employees, rows) => {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayRows = rows.filter((row) => row.date.toISOString().slice(0, 10) === todayKey);
  const previous = rows.slice(0, Math.max(Math.floor(rows.length / 2), 1));
  const current = rows.slice(Math.max(Math.floor(rows.length / 2), 0));
  return {
    totalEmployees: employees.length,
    averageAttendancePercentage: attendancePercent(rows),
    presentToday: todayRows.filter((row) => ["Present", "Late", "Overtime"].includes(row.status)).length,
    absentToday: countStatus(todayRows, "Absent"),
    lateEmployees: countStatus(rows, "Late"),
    halfDayEmployees: countStatus(rows, "Half Day"),
    workFromHome: countStatus(rows, "Work From Home"),
    overtimeHours: Number(rows.reduce((sum, row) => sum + Number(row.overtimeHours || 0), 0).toFixed(2)),
    leaveCount: countStatus(rows, "Leave"),
    attendanceGrowthPercentage: attendancePercent(current) - attendancePercent(previous),
  };
};
const buildGraphPayload = (employees, rows, query = {}) => {
  const daily = buildTrend(rows, (row) => dateLabel(row.date));
  const weekly = buildTrend(rows, (row) => {
    const date = new Date(row.date);
    const weekStart = new Date(date);
    weekStart.setUTCDate(date.getUTCDate() - date.getUTCDay());
    return dateLabel(weekStart);
  }).map((row) => ({ ...row, weekStartDate: row.label, weekEndDate: dateLabel(new Date(new Date(row.label).getTime() + 6 * 24 * 60 * 60 * 1000)) }));
  const monthly = buildTrend(rows, (row) => `${row.date.getUTCFullYear()}-${String(row.date.getUTCMonth() + 1).padStart(2, "0")}`);
  const department = buildDepartmentAnalytics(employees, rows);
  const location = buildTrend(rows, (row) => row.location || "Unknown").map((row) => ({ ...row, location: row.label }));
  const shift = buildTrend(rows, (row) => row.shift || "General").map((row) => ({ ...row, shift: row.label }));
  const employeesRows = buildEmployeeAnalytics(employees, rows, query);
  return { daily, weekly, monthly, department, location, shift, employees: employeesRows, pie: [{ name: "Present", value: rows.filter((row) => ["Present", "Late", "Overtime"].includes(row.status)).length }, { name: "Absent", value: countStatus(rows, "Absent") }, { name: "Leave", value: countStatus(rows, "Leave") }, { name: "WFH", value: countStatus(rows, "Work From Home") }] };
};

export const getAttendance = asyncHandler(async (req, res) => {
  const records = await prisma.attendanceRecord.findMany({
    include: { employee: { select: { employeeId: true, firstName: true, lastName: true } } },
    orderBy: { date: "desc" },
  });
  res.json({ success: true, data: records });
});

export const markAttendance = asyncHandler(async (req, res) => {
  const date = dayStart(req.body.date);
  const record = await prisma.attendanceRecord.upsert({
    where: { employeeId_date: { employeeId: Number(req.body.employeeId || req.body.employee), date } },
    create: {
      employeeId: Number(req.body.employeeId || req.body.employee),
      date,
      day: date.toLocaleDateString("en-US", { weekday: "long" }),
      status: req.body.status || "Present",
      checkIn: req.body.checkIn || "",
      checkOut: req.body.checkOut || "",
    },
    update: req.body,
  });
  res.status(201).json({ success: true, data: record });
});

export const monthlyReport = asyncHandler(async (req, res) => {
  const { start, end } = monthRange(req.query);
  const data = await prisma.attendanceRecord.findMany({
    where: { date: { gte: start, lt: end } },
    include: { employee: { select: { employeeId: true, firstName: true, lastName: true } } },
    orderBy: { date: "asc" },
  });
  res.json({ success: true, data });
});

export const getMyAttendance = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const search = req.query.search || "";
  const where = {
    ...recordWhere(employee.id, req.query),
    OR: search ? [
      { status: { contains: search, mode: "insensitive" } },
      { location: { contains: search, mode: "insensitive" } },
      { shift: { contains: search, mode: "insensitive" } },
    ] : undefined,
  };
  const orderBy = { [req.query.sortBy || "date"]: req.query.sortOrder === "asc" ? "asc" : "desc" };
  const [records, total, today, notifications] = await Promise.all([
    prisma.attendanceRecord.findMany({ where, include: includeRecord, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.attendanceRecord.count({ where }),
    ensureTodayRecord(employee, req),
    prisma.attendanceNotification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  res.json({ success: true, data: { employee, today, records, notifications, total, page, pages: Math.ceil(total / limit) || 1 } });
});

export const getMyAttendanceSummary = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const { start, end } = monthRange(req.query);
  const records = await prisma.attendanceRecord.findMany({ where: { employeeId: employee.id, date: { gte: start, lt: end } } });
  res.json({ success: true, data: calcSummary(records) });
});

export const getMyAttendanceCalendar = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const { start, end } = monthRange(req.query);
  const [records, holidays] = await Promise.all([
    prisma.attendanceRecord.findMany({ where: { employeeId: employee.id, date: { gte: start, lt: end } }, orderBy: { date: "asc" } }),
    prisma.holiday.findMany({ where: { date: { gte: start, lt: end } }, orderBy: { date: "asc" } }),
  ]);
  res.json({ success: true, data: { records, holidays } });
});

export const getMyAttendanceRecord = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const record = await prisma.attendanceRecord.findFirst({ where: { id: Number(req.params.id), employeeId: employee.id }, include: includeRecord });
  if (!record) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  res.json({ success: true, data: record });
});

export const getCheckInDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const today = dayStart();
  const search = req.query.search || "";
  const roleWhere = ["admin", "hr", "manager", "super_admin"].includes(req.user.role) ? {} : { employeeId: employee.id };
  const where = {
    ...roleWhere,
    ...(req.query.status ? { status: req.query.status } : {}),
    ...(req.query.shift ? { shift: req.query.shift } : {}),
    ...(req.query.location ? { location: { contains: req.query.location, mode: "insensitive" } } : {}),
    ...(req.query.from || req.query.to ? { date: { gte: req.query.from ? dayStart(req.query.from) : undefined, lte: req.query.to ? dayStart(req.query.to) : undefined } } : {}),
    ...(search ? { employee: { OR: [{ employeeId: { contains: search, mode: "insensitive" } }, { firstName: { contains: search, mode: "insensitive" } }, { lastName: { contains: search, mode: "insensitive" } }] } } : {}),
  };
  const orderBy = { [req.query.sortBy || "date"]: req.query.sortOrder === "asc" ? "asc" : "desc" };
  const [records, total, todayRecord, todayRecords, corrections, notifications] = await Promise.all([
    prisma.attendanceRecord.findMany({ where, include: { ...includeRecord, employee: { include: { department: true } } }, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.attendanceRecord.count({ where }),
    ensureTodayRecord(employee, req),
    prisma.attendanceRecord.findMany({ where: { ...roleWhere, date: today }, include: { breaks: true } }),
    prisma.attendanceCorrection.findMany({ where: { ...(roleWhere.employeeId ? { employeeId: employee.id } : {}) }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.attendanceNotification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const shift = await prisma.shift.findFirst({ where: { name: todayRecord.shift } });
  res.json({
    success: true,
    data: {
      employee,
      today: todayRecord,
      shift,
      records,
      corrections,
      notifications,
      summary: calcDashboardSummary(todayRecords),
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      geofence: { officeRadius: "250 meters", currentDistance: "84 meters", insideOffice: true, outsideOffice: false, overrideAllowed: ["admin", "hr", "super_admin"].includes(req.user.role) },
      gps: { latitude: 17.4486, longitude: 78.3908, address: "Hyderabad HQ, Madhapur", city: "Hyderabad", state: "Telangana", country: "India", accuracy: "18 meters", timestamp: new Date() },
      face: { match: true, score: 96, status: "Verified", overrideAllowed: ["admin", "super_admin"].includes(req.user.role) },
      qr: { verified: true, timestamp: new Date(), locationVerified: true },
    },
  });
});

export const getAttendanceHistory = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const records = await prisma.attendanceRecord.findMany({
    where: { employeeId: employee.id },
    include: includeRecord,
    orderBy: { date: "desc" },
    take: 30,
  });
  res.json({ success: true, data: records });
});

export const getLiveAttendance = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const today = await ensureTodayRecord(employee, req);
  const activeBreak = await prisma.attendanceBreak.findFirst({ where: { attendanceRecordId: today.id, status: "Open" } });
  const status = activeBreak ? "On Break" : today.checkIn && !today.checkOut ? "Currently Working" : today.checkOut ? "Checked Out" : "Absent";
  res.json({ success: true, data: { status, today, activeBreak } });
});

export const getBreakDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const where = breakWhere(employee, req.user, req.query);
  const orderBy = { [req.query.sortBy || "createdAt"]: req.query.sortOrder === "asc" ? "asc" : "desc" };
  const today = await ensureTodayRecord(employee, req);
  const [rows, total, allBreaks, corrections, breakTypes, notifications] = await Promise.all([
    prisma.attendanceBreak.findMany({ where, include: includeBreak, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.attendanceBreak.count({ where }),
    prisma.attendanceBreak.findMany({ where: breakWhere(employee, req.user, {}), include: { employee: true } }),
    prisma.attendanceCorrection.findMany({ where: { ...(req.user.role === "employee" ? { employeeId: employee.id } : {}), correctionType: { contains: "Break", mode: "insensitive" } }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.breakType.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.attendanceNotification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const currentBreak = await prisma.attendanceBreak.findFirst({ where: { attendanceRecordId: today.id, status: "Open" }, include: includeBreak, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: { employee, today, currentBreak, rows, corrections, breakTypes, notifications, summary: calcBreakSummary(allBreaks, corrections), total, page, pages: Math.ceil(total / limit) || 1 } });
});

export const getMyBreaks = asyncHandler(async (req, res) => {
  req.query.employeeOnly = "true";
  return getBreakDashboard(req, res);
});

export const getBreaks = asyncHandler(async (req, res) => getBreakDashboard(req, res));

export const getBreakById = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const row = await prisma.attendanceBreak.findFirst({ where: { id: Number(req.params.id), ...(["admin", "hr", "manager", "super_admin"].includes(req.user.role) ? {} : { employeeId: employee.id }) }, include: includeBreak });
  if (!row) {
    res.status(404);
    throw new Error("Break record not found");
  }
  res.json({ success: true, data: row });
});

export const getGPSDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const where = gpsWhere(employee, req.user, req.query);
  const orderBy = { [req.query.sortBy || "createdAt"]: req.query.sortOrder === "asc" ? "asc" : "desc" };
  const [rows, total, allRows, geofence, notifications] = await Promise.all([
    prisma.gPSVerification.findMany({ where, include: includeGPS, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.gPSVerification.count({ where }),
    prisma.gPSVerification.findMany({ where: gpsRoleWhere(employee, req.user), include: { logs: true, record: true } }),
    prisma.geofenceLocation.findFirst({ where: { isActive: true }, orderBy: { id: "asc" } }),
    prisma.gPSNotification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const current = rows[0] || null;
  res.json({ success: true, data: { employee, rows, current, geofence, notifications, summary: calcGPSSummary(allRows), total, page, pages: Math.ceil(total / limit) || 1 } });
});

export const getGPSRecords = asyncHandler(async (req, res) => getGPSDashboard(req, res));

export const getGPSRecord = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const row = await prisma.gPSVerification.findFirst({ where: { id: Number(req.params.id), ...gpsRoleWhere(employee, req.user) }, include: includeGPS });
  if (!row) {
    res.status(404);
    throw new Error("GPS record not found");
  }
  res.json({ success: true, data: row });
});

export const verifyGPSRecord = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const id = Number(req.body.id || req.params.id);
  const existing = await prisma.gPSVerification.findFirst({ where: { id, ...gpsRoleWhere(employee, req.user) } });
  if (!existing) {
    res.status(404);
    throw new Error("GPS record not found");
  }
  const row = await prisma.gPSVerification.update({ where: { id }, data: { status: "Verified", failureReason: "", history: { create: { employeeId: existing.employeeId, action: "GPS Verified", actor: req.user.name, comments: req.body.comments || "" } } }, include: includeGPS });
  await prisma.gPSNotification.create({ data: { employeeId: existing.employeeId, title: "GPS Verified Successfully", message: row.verificationNumber, type: "GPS Verified Successfully" } });
  res.json({ success: true, data: row });
});

export const rejectGPSRecord = asyncHandler(async (req, res) => {
  const existing = await prisma.gPSVerification.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("GPS record not found");
  }
  const row = await prisma.gPSVerification.update({ where: { id: existing.id }, data: { status: "Failed", failureReason: req.body.reason || "GPS Verification Rejected", history: { create: { employeeId: existing.employeeId, action: "GPS Rejected", actor: req.user.name, comments: req.body.comments || "" } } }, include: includeGPS });
  await prisma.gPSNotification.create({ data: { employeeId: existing.employeeId, title: "GPS Verification Rejected", message: row.failureReason, type: "GPS Verification Rejected" } });
  res.json({ success: true, data: row });
});

export const overrideGPSRecord = asyncHandler(async (req, res) => {
  const existing = await prisma.gPSVerification.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("GPS record not found");
  }
  const row = await prisma.gPSVerification.update({
    where: { id: existing.id },
    data: {
      status: "Manual Override",
      overrideReason: req.body.reason || "Manual override approved",
      overrides: { create: { employeeId: existing.employeeId, reason: req.body.reason || "Manual override approved", supportingAttachment: req.body.supportingAttachment || "", approvedBy: req.body.approvedBy || req.user.name, comments: req.body.comments || "" } },
      history: { create: { employeeId: existing.employeeId, action: "Manual Override", actor: req.user.name, comments: req.body.comments || "" } },
    },
    include: includeGPS,
  });
  await prisma.gPSNotification.create({ data: { employeeId: existing.employeeId, title: "Manual Override Approved", message: row.overrideReason, type: "Manual Override Approved" } });
  res.json({ success: true, data: row });
});

export const getGPSLogs = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.gPSLog.findMany({ where: gpsRoleWhere(employee, req.user), include: { employee: { include: { department: true } }, record: true }, orderBy: { capturedAt: "desc" }, take: 100 });
  res.json({ success: true, data: rows });
});

export const getGPSReport = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.gPSVerification.findMany({ where: gpsWhere(employee, req.user, req.query), include: includeGPS, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: { rows, summary: calcGPSSummary(rows) } });
});

export const exportGPSRecords = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.gPSVerification.findMany({ where: gpsWhere(employee, req.user, req.body || {}), include: includeGPS, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: { format: req.body.format || "csv", fileName: `gps-verification.${req.body.format || "csv"}`, records: rows } });
});

export const getOfficeRadiusDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const where = gpsWhere(employee, req.user, { ...req.query, insideRadius: req.query.radiusStatus });
  const orderBy = { [req.query.sortBy || "createdAt"]: req.query.sortOrder === "asc" ? "asc" : "desc" };
  const [rows, total, allRows, locations, policy, overrides, violations, notifications] = await Promise.all([
    prisma.gPSVerification.findMany({ where, include: includeGPS, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.gPSVerification.count({ where }),
    prisma.gPSVerification.findMany({ where: gpsRoleWhere(employee, req.user), include: { logs: true, record: true } }),
    prisma.geofenceLocation.findMany({ orderBy: [{ isDefault: "desc" }, { officeName: "asc" }] }),
    prisma.officeRadiusPolicy.findFirst({ where: { isActive: true }, orderBy: { id: "asc" } }),
    prisma.radiusOverride.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.radiusViolation.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.radiusNotification.findMany({ where: { OR: [{ employeeId: employee.id }, { employeeId: null }] }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const current = rows[0] || null;
  res.json({ success: true, data: { employee, rows, current, locations, policy, overrides, violations, notifications, summary: calcOfficeRadiusSummary(locations, allRows, overrides), total, page, pages: Math.ceil(total / limit) || 1 } });
});

export const getOfficeRadiusRecords = asyncHandler(async (req, res) => getOfficeRadiusDashboard(req, res));

export const getOfficeRadiusRecord = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const row = await prisma.gPSVerification.findFirst({ where: { id: Number(req.params.id), ...gpsRoleWhere(employee, req.user) }, include: includeGPS });
  if (!row) {
    res.status(404);
    throw new Error("Office radius log not found");
  }
  res.json({ success: true, data: row });
});

export const createOfficeLocation = asyncHandler(async (req, res) => {
  const data = {
    officeName: req.body.officeName,
    officeCode: req.body.officeCode || `OFF-${Date.now()}`,
    address: req.body.address || req.body.officeAddress || "",
    city: req.body.city || "",
    state: req.body.state || "",
    country: req.body.country || "India",
    pincode: req.body.pincode || "",
    latitude: Number(req.body.latitude),
    longitude: Number(req.body.longitude),
    allowedRadius: Number(req.body.allowedRadius || 250),
    isActive: req.body.isActive !== false,
    isDefault: Boolean(req.body.isDefault),
  };
  const location = await prisma.geofenceLocation.create({ data });
  await prisma.radiusHistory.create({ data: { action: "Office Location Added", actor: req.user.name, notes: location.officeName } });
  res.status(201).json({ success: true, data: location });
});

export const updateOfficeLocation = asyncHandler(async (req, res) => {
  const location = await prisma.geofenceLocation.update({
    where: { id: Number(req.params.id) },
    data: {
      officeName: req.body.officeName,
      officeCode: req.body.officeCode,
      address: req.body.address || req.body.officeAddress,
      city: req.body.city,
      state: req.body.state,
      country: req.body.country,
      pincode: req.body.pincode,
      latitude: req.body.latitude === undefined ? undefined : Number(req.body.latitude),
      longitude: req.body.longitude === undefined ? undefined : Number(req.body.longitude),
      allowedRadius: req.body.allowedRadius === undefined ? undefined : Number(req.body.allowedRadius),
      isActive: req.body.isActive,
      isDefault: req.body.isDefault,
    },
  });
  await prisma.radiusHistory.create({ data: { action: "Office Radius Updated", actor: req.user.name, notes: location.officeName } });
  res.json({ success: true, data: location });
});

export const deleteOfficeLocation = asyncHandler(async (req, res) => {
  const location = await prisma.geofenceLocation.update({ where: { id: Number(req.params.id) }, data: { isActive: false } });
  await prisma.radiusHistory.create({ data: { action: "Office Radius Disabled", actor: req.user.name, notes: location.officeName } });
  res.json({ success: true, data: location });
});

export const validateOfficeRadius = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const office = req.body.officeId ? await prisma.geofenceLocation.findUnique({ where: { id: Number(req.body.officeId) } }) : await prisma.geofenceLocation.findFirst({ where: { isActive: true }, orderBy: [{ isDefault: "desc" }, { id: "asc" }] });
  if (!office) {
    res.status(404);
    throw new Error("Office location not found");
  }
  const latitude = Number(req.body.latitude);
  const longitude = Number(req.body.longitude);
  const distance = distanceMeters(latitude, longitude, office.latitude, office.longitude);
  const inside = distance <= office.allowedRadius;
  const record = await ensureTodayRecord(employee, req);
  const log = await prisma.geofenceLog.create({
    data: {
      logNumber: `GEO-${Date.now()}`,
      employeeId: employee.id,
      attendanceRecordId: record.id,
      officeName: office.officeName,
      latitude,
      longitude,
      distanceFromOffice: distance,
      allowedRadius: office.allowedRadius,
      gpsAccuracy: Number(req.body.gpsAccuracy || req.body.accuracy || 0),
      radiusStatus: inside ? "Inside Radius" : "Outside Radius",
      attendanceStatus: record.status,
    },
  });
  if (!inside) {
    await prisma.radiusViolation.create({ data: { employeeId: employee.id, violationType: "Outside Office Radius", description: `${distance} meters from ${office.officeName}` } });
    await prisma.radiusNotification.create({ data: { employeeId: employee.id, title: "Employee Outside Office Radius", message: `${distance} meters from office`, type: "Employee Outside Office Radius" } });
  }
  res.json({ success: true, data: { log, office, insideRadius: inside, distanceFromOffice: distance } });
});

export const getOfficeRadiusLogs = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.geofenceLog.findMany({ where: ["admin", "hr", "manager", "super_admin"].includes(req.user.role) ? {} : { employeeId: employee.id }, orderBy: { validationTime: "desc" }, take: 100 });
  res.json({ success: true, data: rows });
});

export const createRadiusOverride = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const targetEmployeeId = Number(req.body.employeeId || employee.id);
  const targetEmployee = await prisma.employee.findUnique({ where: { id: targetEmployeeId } });
  const override = await prisma.radiusOverride.create({
    data: {
      employeeId: targetEmployeeId,
      gpsVerificationId: req.body.gpsVerificationId ? Number(req.body.gpsVerificationId) : undefined,
      employeeName: req.body.employeeName || `${targetEmployee?.firstName || employee.firstName} ${targetEmployee?.lastName || employee.lastName}`,
      date: req.body.date ? new Date(req.body.date) : new Date(),
      violationType: req.body.violationType || "Outside Office Radius",
      overrideReason: req.body.overrideReason || req.body.reason || "Approved after HR review",
      supportingAttachment: req.body.supportingAttachment || "",
      approvedBy: req.body.approvedBy || req.user.name,
      comments: req.body.comments || "",
      status: req.body.status || "Approved",
    },
  });
  await prisma.radiusNotification.create({ data: { employeeId: targetEmployeeId, title: "Override Approved", message: override.overrideReason, type: "Override Approved" } });
  res.status(201).json({ success: true, data: override });
});

export const exportOfficeRadius = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.gPSVerification.findMany({ where: gpsWhere(employee, req.user, req.body || {}), include: includeGPS, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: { format: req.body.format || "csv", fileName: `office-radius.${req.body.format || "csv"}`, records: rows } });
});

export const getRouteHistoryDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const where = routeWhere(employee, req.user, req.query);
  const orderBy = { [req.query.sortBy || "date"]: req.query.sortOrder === "asc" ? "asc" : "desc" };
  const [rows, total, allRows, notifications] = await Promise.all([
    prisma.routeHistory.findMany({ where, include: includeRoute, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.routeHistory.count({ where }),
    prisma.routeHistory.findMany({ where: routeRoleWhere(employee, req.user), include: { deviations: true } }),
    prisma.routeNotification.findMany({ where: { OR: [{ employeeId: employee.id }, { employeeId: null }] }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  res.json({ success: true, data: { employee, rows, current: rows[0] || null, notifications, summary: calcRouteSummary(allRows), total, page, pages: Math.ceil(total / limit) || 1 } });
});

export const getRouteHistory = asyncHandler(async (req, res) => getRouteHistoryDashboard(req, res));

export const getRouteHistoryById = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const row = await prisma.routeHistory.findFirst({ where: { id: Number(req.params.id), ...routeRoleWhere(employee, req.user) }, include: includeRoute });
  if (!row) {
    res.status(404);
    throw new Error("Route history not found");
  }
  res.json({ success: true, data: row });
});

export const getRoutePoints = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const route = await prisma.routeHistory.findFirst({ where: { id: Number(req.params.id), ...routeRoleWhere(employee, req.user) }, select: { id: true } });
  if (!route) {
    res.status(404);
    throw new Error("Route history not found");
  }
  const points = await prisma.routePoint.findMany({ where: { routeHistoryId: route.id }, orderBy: { timestamp: "asc" } });
  res.json({ success: true, data: points });
});

export const verifyRoute = asyncHandler(async (req, res) => {
  const existing = await prisma.routeHistory.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Route history not found");
  }
  const row = await prisma.routeHistory.update({
    where: { id: existing.id },
    data: {
      routeStatus: "Verified",
      gpsStatus: "Verified",
      verifications: { create: { status: "Verified", verifiedBy: req.user.name, comments: req.body.comments || "" } },
      logs: { create: { action: "Route Verified", actor: req.user.name, notes: req.body.comments || "" } },
      notifications: { create: { employeeId: existing.employeeId, title: "Route Verified", message: existing.routeNumber, type: "Route Verified" } },
    },
    include: includeRoute,
  });
  res.json({ success: true, data: row });
});

export const rejectRoute = asyncHandler(async (req, res) => {
  const existing = await prisma.routeHistory.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Route history not found");
  }
  const row = await prisma.routeHistory.update({
    where: { id: existing.id },
    data: {
      routeStatus: "Rejected",
      verifications: { create: { status: "Rejected", verifiedBy: req.user.name, comments: req.body.reason || "Route rejected" } },
      logs: { create: { action: "Route Rejected", actor: req.user.name, notes: req.body.reason || "" } },
      notifications: { create: { employeeId: existing.employeeId, title: "Route Rejected", message: req.body.reason || existing.routeNumber, type: "Route Rejected" } },
    },
    include: includeRoute,
  });
  res.json({ success: true, data: row });
});

export const overrideRoute = asyncHandler(async (req, res) => {
  const existing = await prisma.routeHistory.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Route history not found");
  }
  const row = await prisma.routeHistory.update({
    where: { id: existing.id },
    data: {
      routeStatus: "Manual Override",
      overrides: { create: { overrideReason: req.body.reason || "Manual override approved", supportingAttachment: req.body.supportingAttachment || "", approvedBy: req.body.approvedBy || req.user.name, comments: req.body.comments || "" } },
      logs: { create: { action: "Manual Override", actor: req.user.name, notes: req.body.reason || "" } },
      notifications: { create: { employeeId: existing.employeeId, title: "Manual Override Approved", message: req.body.reason || existing.routeNumber, type: "Manual Override Approved" } },
    },
    include: includeRoute,
  });
  res.json({ success: true, data: row });
});

export const exportRouteHistory = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.routeHistory.findMany({ where: routeWhere(employee, req.user, req.body || {}), include: includeRoute, orderBy: { date: "desc" } });
  res.json({ success: true, data: { format: req.body.format || "csv", fileName: `route-history.${req.body.format || "csv"}`, records: rows } });
});

export const getDailyAttendanceDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const where = dailyWhere(employee, req.user, req.query);
  const orderBy = { [req.query.sortBy || "checkIn"]: req.query.sortOrder === "asc" ? "asc" : "desc" };
  const [rows, total, allRows, employees, corrections, notifications] = await Promise.all([
    prisma.attendanceRecord.findMany({ where, include: { ...includeRecord, employee: { include: { department: true } } }, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.attendanceRecord.count({ where }),
    prisma.attendanceRecord.findMany({ where: { ...dailyRoleWhere(employee, req.user), date: where.date }, include: { breaks: true } }),
    prisma.employee.findMany({ include: { department: true } }),
    prisma.attendanceCorrection.findMany({ where: { ...(req.user.role === "employee" ? { employeeId: employee.id } : {}), status: "Pending" }, include: { approvals: true, history: true }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.attendanceNotification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  res.json({ success: true, data: { employee, rows, corrections, notifications, summary: calcDailySummary(employees, allRows), total, page, pages: Math.ceil(total / limit) || 1 } });
});

export const getDailyAttendance = asyncHandler(async (req, res) => getDailyAttendanceDashboard(req, res));

export const getDailyAttendanceRecord = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const row = await prisma.attendanceRecord.findFirst({ where: { id: Number(req.params.id), ...dailyRoleWhere(employee, req.user) }, include: { ...includeRecord, employee: { include: { department: true } } } });
  if (!row) {
    res.status(404);
    throw new Error("Daily attendance record not found");
  }
  res.json({ success: true, data: row });
});

export const updateDailyAttendance = asyncHandler(async (req, res) => {
  if (!["admin", "hr", "super_admin"].includes(req.user.role)) {
    res.status(403);
    throw new Error("Only HR/Admin can update daily attendance");
  }
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({
    where: { id: existing.id },
    data: {
      checkIn: req.body.checkIn,
      checkOut: req.body.checkOut,
      status: req.body.status,
      approvalStatus: req.body.approvalStatus || "Pending",
      managerComments: req.body.reason || req.body.remarks || req.body.managerComments,
      hrComments: req.body.remarks || req.body.hrComments,
      history: { create: { employeeId: existing.employeeId, action: "Daily Attendance Updated", actor: req.user.name, notes: req.body.reason || req.body.remarks || "" } },
    },
    include: { ...includeRecord, employee: { include: { department: true } } },
  });
  res.json({ success: true, data: row });
});

export const approveDailyAttendance = asyncHandler(async (req, res) => {
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({ where: { id: existing.id }, data: { approvalStatus: "Approved", history: { create: { employeeId: existing.employeeId, action: "Attendance Approved", actor: req.user.name, notes: req.body.comments || "" } } }, include: { ...includeRecord, employee: { include: { department: true } } } });
  await prisma.attendanceNotification.create({ data: { employeeId: existing.employeeId, title: "Attendance Approved", message: `Attendance ${existing.id} approved`, type: "Attendance Approved" } });
  res.json({ success: true, data: row });
});

export const rejectDailyAttendance = asyncHandler(async (req, res) => {
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({ where: { id: existing.id }, data: { approvalStatus: "Rejected", hrComments: req.body.reason || "", history: { create: { employeeId: existing.employeeId, action: "Attendance Rejected", actor: req.user.name, notes: req.body.reason || "" } } }, include: { ...includeRecord, employee: { include: { department: true } } } });
  await prisma.attendanceNotification.create({ data: { employeeId: existing.employeeId, title: "Attendance Rejected", message: req.body.reason || `Attendance ${existing.id} rejected`, type: "Attendance Rejected" } });
  res.json({ success: true, data: row });
});

export const markDailyPresent = asyncHandler(async (req, res) => {
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({ where: { id: existing.id }, data: { status: "Present", approvalStatus: "Approved", checkIn: existing.checkIn || "09:30", history: { create: { employeeId: existing.employeeId, action: "Marked Present", actor: req.user.name, notes: req.body.reason || "" } } }, include: { ...includeRecord, employee: { include: { department: true } } } });
  res.json({ success: true, data: row });
});

export const markDailyAbsent = asyncHandler(async (req, res) => {
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({ where: { id: existing.id }, data: { status: "Absent", approvalStatus: "Approved", history: { create: { employeeId: existing.employeeId, action: "Marked Absent", actor: req.user.name, notes: req.body.reason || "" } } }, include: { ...includeRecord, employee: { include: { department: true } } } });
  await prisma.attendanceNotification.create({ data: { employeeId: existing.employeeId, title: "Absent Marked", message: req.body.reason || "Daily attendance marked absent", type: "Absent Marked" } });
  res.json({ success: true, data: row });
});

export const getDailyCorrections = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.attendanceCorrection.findMany({ where: { ...(req.user.role === "employee" ? { employeeId: employee.id } : {}), status: "Pending" }, include: { approvals: true, history: true }, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: rows });
});

export const exportDailyAttendance = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.attendanceRecord.findMany({ where: dailyWhere(employee, req.user, req.body || {}), include: { ...includeRecord, employee: { include: { department: true } } }, orderBy: { date: "desc" } });
  res.json({ success: true, data: { format: req.body.format || "csv", fileName: `daily-attendance.${req.body.format || "csv"}`, records: rows } });
});

export const getMonthlyAttendanceDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const employeeWhere = monthlyEmployeeWhere(employee, req.user, req.query);
  const recordWhere = monthlyRecordWhere(req.query);
  const [employees, total, notifications] = await Promise.all([
    prisma.employee.findMany({
      where: employeeWhere,
      include: { department: true, attendanceRecords: { where: recordWhere, include: includeRecord, orderBy: { date: "asc" } } },
      orderBy: { employeeId: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.employee.count({ where: employeeWhere }),
    prisma.attendanceNotification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const allEmployees = await prisma.employee.findMany({ where: employeeWhere, include: { department: true, attendanceRecords: { where: recordWhere, include: { approvals: true, history: true }, orderBy: { date: "asc" } } } });
  const rows = buildMonthlyRows(employees, req.query);
  const allRows = buildMonthlyRows(allEmployees, req.query);
  res.json({ success: true, data: { employee, rows, notifications, summary: calcMonthlySummary(allRows), page, pages: Math.ceil(total / limit) || 1, total } });
});

export const getMonthlyAttendance = asyncHandler(async (req, res) => getMonthlyAttendanceDashboard(req, res));

export const getMonthlyAttendanceEmployee = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const requestedEmployeeId = Number(req.params.employeeId);
  if (!["admin", "hr", "manager", "payroll", "super_admin"].includes(req.user.role) && requestedEmployeeId !== employee.id) {
    res.status(403);
    throw new Error("You can view only your own monthly attendance");
  }
  const rowEmployee = await prisma.employee.findUnique({ where: { id: requestedEmployeeId }, include: { department: true, attendanceRecords: { where: monthlyRecordWhere(req.params), include: includeRecord, orderBy: { date: "asc" } } } });
  if (!rowEmployee) {
    res.status(404);
    throw new Error("Monthly attendance employee not found");
  }
  res.json({ success: true, data: buildMonthlyRows([rowEmployee], req.params)[0] });
});

export const updateMonthlyAttendance = asyncHandler(async (req, res) => {
  if (!["admin", "hr", "payroll", "super_admin"].includes(req.user.role)) {
    res.status(403);
    throw new Error("Only HR/Payroll/Admin can update monthly attendance");
  }
  const { start, end } = monthRange(req.body);
  const employeeId = Number(req.params.id);
  await prisma.attendanceRecord.updateMany({ where: { employeeId, date: { gte: start, lt: end } }, data: { approvalStatus: req.body.status || "Pending", hrComments: req.body.hrComments || req.body.remarks || "" } });
  const firstRecord = await prisma.attendanceRecord.findFirst({ where: { employeeId, date: { gte: start, lt: end } }, orderBy: { date: "asc" } });
  if (firstRecord) await prisma.attendanceHistory.create({ data: { employeeId, attendanceRecordId: firstRecord.id, action: "Monthly Attendance Updated", actor: req.user.name, notes: req.body.remarks || "" } });
  res.json({ success: true, data: { employeeId, status: req.body.status || "Pending" } });
});

export const approveMonthlyAttendance = asyncHandler(async (req, res) => {
  const { start, end } = monthRange(req.body);
  const employeeId = Number(req.params.id);
  await prisma.attendanceRecord.updateMany({ where: { employeeId, date: { gte: start, lt: end } }, data: { approvalStatus: "Approved" } });
  await prisma.attendanceNotification.create({ data: { employeeId, title: "Monthly Attendance Approved", message: `${req.body.month || ""}/${req.body.year || ""} attendance approved`, type: "Monthly Attendance Approved" } });
  res.json({ success: true, data: { employeeId, status: "Approved" } });
});

export const rejectMonthlyAttendance = asyncHandler(async (req, res) => {
  const { start, end } = monthRange(req.body);
  const employeeId = Number(req.params.id);
  await prisma.attendanceRecord.updateMany({ where: { employeeId, date: { gte: start, lt: end } }, data: { approvalStatus: "Rejected", hrComments: req.body.reason || "" } });
  await prisma.attendanceNotification.create({ data: { employeeId, title: "Monthly Attendance Rejected", message: req.body.reason || "Monthly attendance rejected", type: "Monthly Attendance Rejected" } });
  res.json({ success: true, data: { employeeId, status: "Rejected" } });
});

export const generateMonthlyAttendance = asyncHandler(async (req, res) => {
  if (!["admin", "hr", "payroll", "super_admin"].includes(req.user.role)) {
    res.status(403);
    throw new Error("Only HR/Payroll/Admin can generate monthly attendance");
  }
  const { start, end } = monthRange(req.body);
  const employees = await prisma.employee.findMany({ where: { status: "active" } });
  let created = 0;
  for (const employee of employees) {
    for (let date = new Date(start); date < end; date.setUTCDate(date.getUTCDate() + 1)) {
      const recordDate = new Date(date);
      const day = recordDate.toLocaleDateString("en-US", { weekday: "long" });
      const existing = await prisma.attendanceRecord.findUnique({ where: { employeeId_date: { employeeId: employee.id, date: recordDate } } });
      if (!existing) {
        await prisma.attendanceRecord.create({ data: { employeeId: employee.id, date: recordDate, day, shift: "General", status: day === "Sunday" ? "Week Off" : "Absent", location: "Hyderabad HQ", approvalStatus: "Pending" } });
        created += 1;
      }
    }
    await prisma.attendanceNotification.create({ data: { employeeId: employee.id, title: "Monthly Attendance Generated", message: `${req.body.month || ""}/${req.body.year || ""} attendance generated`, type: "Monthly Attendance Generated" } });
  }
  res.status(201).json({ success: true, data: { created } });
});

export const exportMonthlyAttendance = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const employees = await prisma.employee.findMany({ where: monthlyEmployeeWhere(employee, req.user, req.body || {}), include: { department: true, attendanceRecords: { where: monthlyRecordWhere(req.body || {}), include: includeRecord, orderBy: { date: "asc" } } }, orderBy: { employeeId: "asc" } });
  const rows = buildMonthlyRows(employees, req.body || {});
  res.json({ success: true, data: { format: req.body.format || "csv", fileName: `monthly-attendance.${req.body.format || "csv"}`, records: rows } });
});

export const getLateHalfDayDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const where = lateHalfWhere(employee, req.user, req.query);
  const orderBy = { [req.query.sortBy || "date"]: req.query.sortOrder === "asc" ? "asc" : "desc" };
  const [rows, total, allRows, corrections, notifications] = await Promise.all([
    prisma.attendanceRecord.findMany({ where, include: { ...includeRecord, employee: { include: { department: true } } }, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.attendanceRecord.count({ where }),
    prisma.attendanceRecord.findMany({ where, include: { employee: true } }),
    prisma.attendanceCorrection.findMany({ where: { issue: { in: ["Late Check-in Correction", "Half Day Correction", "Early Check-out Correction", "Shift Timing Correction", "Work From Home Correction", "Official Duty Correction"] }, ...(req.user.role === "employee" ? { employeeId: employee.id } : {}) }, include: { approvals: true, history: true }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.attendanceNotification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const monthlyLateCounts = allRows.reduce((map, row) => ({ ...map, [row.employeeId]: (map[row.employeeId] || 0) + (row.status === "Late" ? 1 : 0) }), {});
  const decoratedRows = rows.map((row) => decorateLateHalfRecord(row, monthlyLateCounts));
  const decoratedAllRows = allRows.map((row) => decorateLateHalfRecord(row, monthlyLateCounts));
  res.json({ success: true, data: { employee, rows: decoratedRows, corrections, notifications, policy: gracePolicy, summary: calcLateHalfSummary(decoratedAllRows, corrections), page, pages: Math.ceil(total / limit) || 1, total } });
});

export const getLateHalfDayRecords = asyncHandler(async (req, res) => getLateHalfDayDashboard(req, res));

export const getLateHalfDayRecord = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const row = await prisma.attendanceRecord.findFirst({ where: { id: Number(req.params.id), ...lateHalfAccessWhere(employee, req.user) }, include: { ...includeRecord, employee: { include: { department: true } } } });
  if (!row) {
    res.status(404);
    throw new Error("Late / half day record not found");
  }
  res.json({ success: true, data: decorateLateHalfRecord(row, { [row.employeeId]: row.status === "Late" ? 1 : 0 }) });
});

export const updateLateHalfDayRecord = asyncHandler(async (req, res) => {
  if (!["admin", "hr", "manager", "super_admin"].includes(req.user.role)) {
    res.status(403);
    throw new Error("Only Manager/HR/Admin can update late or half day records");
  }
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({
    where: { id: existing.id },
    data: {
      status: req.body.status || existing.status,
      checkIn: req.body.checkIn ?? existing.checkIn,
      checkOut: req.body.checkOut ?? existing.checkOut,
      lateReason: req.body.lateReason ?? existing.lateReason,
      earlyReason: req.body.earlyReason ?? existing.earlyReason,
      managerComments: req.body.managerComment ?? existing.managerComments,
      hrComments: req.body.hrComment ?? existing.hrComments,
      history: { create: { employeeId: existing.employeeId, action: "Late / Half Day Updated", actor: req.user.name, notes: req.body.reason || req.body.hrComment || "" } },
    },
    include: { ...includeRecord, employee: { include: { department: true } } },
  });
  res.json({ success: true, data: decorateLateHalfRecord(row) });
});

export const approveLateHalfDayRecord = asyncHandler(async (req, res) => {
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({ where: { id: existing.id }, data: { approvalStatus: "Approved", history: { create: { employeeId: existing.employeeId, action: "Late / Half Day Approved", actor: req.user.name, notes: req.body.comments || "" } } }, include: { ...includeRecord, employee: { include: { department: true } } } });
  await prisma.attendanceNotification.create({ data: { employeeId: existing.employeeId, title: "Correction Approved", message: `Late / half day record ATT-${existing.id} approved`, type: "Correction Approved" } });
  res.json({ success: true, data: decorateLateHalfRecord(row) });
});

export const rejectLateHalfDayRecord = asyncHandler(async (req, res) => {
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({ where: { id: existing.id }, data: { approvalStatus: "Rejected", hrComments: req.body.reason || "", history: { create: { employeeId: existing.employeeId, action: "Late / Half Day Rejected", actor: req.user.name, notes: req.body.reason || "" } } }, include: { ...includeRecord, employee: { include: { department: true } } } });
  await prisma.attendanceNotification.create({ data: { employeeId: existing.employeeId, title: "Correction Rejected", message: req.body.reason || `Late / half day record ATT-${existing.id} rejected`, type: "Correction Rejected" } });
  res.json({ success: true, data: decorateLateHalfRecord(row) });
});

export const markLateHalfDayHalfDay = asyncHandler(async (req, res) => {
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({ where: { id: existing.id }, data: { status: "Half Day", approvalStatus: "Pending", hrComments: req.body.reason || "Marked half day", history: { create: { employeeId: existing.employeeId, action: "Half Day Marked", actor: req.user.name, notes: req.body.reason || "" } } }, include: { ...includeRecord, employee: { include: { department: true } } } });
  await prisma.attendanceNotification.create({ data: { employeeId: existing.employeeId, title: "Half Day Marked", message: req.body.reason || "Attendance marked as half day", type: "Half Day Marked" } });
  res.json({ success: true, data: decorateLateHalfRecord(row) });
});

export const removeLateMark = asyncHandler(async (req, res) => {
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({ where: { id: existing.id }, data: { status: "Present", lateReason: "", approvalStatus: "Approved", history: { create: { employeeId: existing.employeeId, action: "Late Mark Removed", actor: req.user.name, notes: req.body.reason || "" } } }, include: { ...includeRecord, employee: { include: { department: true } } } });
  res.json({ success: true, data: decorateLateHalfRecord(row) });
});

export const createLateHalfDayCorrection = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  if (!req.body.date || !req.body.correctionType || !req.body.reason) {
    res.status(400);
    throw new Error("Date, correction type, and reason are required");
  }
  const row = await prisma.attendanceCorrection.create({
    data: {
      requestId: `LHD-${Date.now()}`,
      employeeId: employee.id,
      employeeName: req.body.employeeName || `${employee.firstName} ${employee.lastName}`,
      employeeCode: req.body.employeeId || employee.employeeId,
      department: req.body.department || employee.department?.name || "",
      date: dayStart(req.body.date),
      issue: req.body.correctionType,
      correctionType: req.body.correctionType,
      currentTime: req.body.currentStatus || "",
      requestedTime: req.body.requestedStatus || "",
      reason: req.body.reason,
      attachmentUrl: req.body.attachmentUrl || "",
      approver: req.body.managerComment || "Reporting Manager",
      approvalStage: "Manager Approval",
      history: { create: { employeeId: employee.id, action: "Late / Half Day Correction Submitted", actor: req.user.name, notes: req.body.reason } },
    },
  });
  await prisma.attendanceNotification.create({ data: { employeeId: employee.id, title: "Correction Submitted", message: req.body.correctionType, type: "Correction Submitted" } });
  res.status(201).json({ success: true, data: row });
});

export const exportLateHalfDayRecords = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.attendanceRecord.findMany({ where: lateHalfWhere(employee, req.user, req.body || {}), include: { ...includeRecord, employee: { include: { department: true } } }, orderBy: { date: "desc" } });
  res.json({ success: true, data: { format: req.body.format || "csv", fileName: `late-half-day.${req.body.format || "csv"}`, records: rows.map((row) => decorateLateHalfRecord(row)) } });
});

export const getPresentAbsentDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const where = presentAbsentWhere(employee, req.user, req.query);
  const orderBy = { [req.query.sortBy || "date"]: req.query.sortOrder === "asc" ? "asc" : "desc" };
  const [rows, total, allRows, employees, notifications] = await Promise.all([
    prisma.attendanceRecord.findMany({ where, include: { ...includeRecord, employee: { include: { department: true } } }, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.attendanceRecord.count({ where }),
    prisma.attendanceRecord.findMany({ where, include: { locations: true } }),
    prisma.employee.findMany({ where: presentAbsentAccessWhere(employee, req.user), include: { department: true } }),
    prisma.attendanceNotification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  res.json({ success: true, data: { employee, rows, notifications, summary: calcPresentAbsentSummary(employees, allRows), page, pages: Math.ceil(total / limit) || 1, total } });
});

export const getPresentAbsentRecords = asyncHandler(async (req, res) => getPresentAbsentDashboard(req, res));

export const getPresentAbsentRecord = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const row = await prisma.attendanceRecord.findFirst({ where: { id: Number(req.params.id), ...presentAbsentAccessWhere(employee, req.user) }, include: { ...includeRecord, employee: { include: { department: true } } } });
  if (!row) {
    res.status(404);
    throw new Error("Present / absent record not found");
  }
  res.json({ success: true, data: row });
});

export const updatePresentAbsentRecord = asyncHandler(async (req, res) => {
  if (!["admin", "hr", "manager", "super_admin"].includes(req.user.role)) {
    res.status(403);
    throw new Error("Only Manager/HR/Admin can update present / absent records");
  }
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({
    where: { id: existing.id },
    data: {
      status: req.body.status || existing.status,
      checkIn: req.body.checkIn ?? existing.checkIn,
      checkOut: req.body.checkOut ?? existing.checkOut,
      location: req.body.location ?? existing.location,
      approvalStatus: req.body.approvalStatus || existing.approvalStatus,
      hrComments: req.body.remarks || req.body.hrComments || existing.hrComments,
      managerComments: req.body.managerComments || existing.managerComments,
      history: { create: { employeeId: existing.employeeId, action: "Present / Absent Updated", actor: req.user.name, notes: req.body.remarks || "" } },
    },
    include: { ...includeRecord, employee: { include: { department: true } } },
  });
  await prisma.attendanceNotification.create({ data: { employeeId: existing.employeeId, title: "Attendance Updated", message: req.body.remarks || `ATT-${existing.id} updated`, type: "Attendance Updated" } });
  res.json({ success: true, data: row });
});

export const markPresentAbsentPresent = asyncHandler(async (req, res) => {
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({
    where: { id: existing.id },
    data: { status: "Present", approvalStatus: "Approved", checkIn: existing.checkIn || "09:30", hrComments: req.body.remarks || "Manually marked present", history: { create: { employeeId: existing.employeeId, action: "Employee Marked Present", actor: req.user.name, notes: req.body.remarks || "" } } },
    include: { ...includeRecord, employee: { include: { department: true } } },
  });
  await prisma.attendanceNotification.create({ data: { employeeId: existing.employeeId, title: "Employee Marked Present", message: req.body.remarks || "Attendance marked present", type: "Employee Marked Present" } });
  res.json({ success: true, data: row });
});

export const markPresentAbsentAbsent = asyncHandler(async (req, res) => {
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const row = await prisma.attendanceRecord.update({
    where: { id: existing.id },
    data: { status: "Absent", approvalStatus: "Approved", hrComments: req.body.remarks || "Manually marked absent", history: { create: { employeeId: existing.employeeId, action: "Employee Marked Absent", actor: req.user.name, notes: req.body.remarks || "" } } },
    include: { ...includeRecord, employee: { include: { department: true } } },
  });
  await prisma.attendanceNotification.create({ data: { employeeId: existing.employeeId, title: "Employee Marked Absent", message: req.body.remarks || "Attendance marked absent", type: "Employee Marked Absent" } });
  res.json({ success: true, data: row });
});

export const exportPresentAbsentRecords = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.attendanceRecord.findMany({ where: presentAbsentWhere(employee, req.user, req.body || {}), include: { ...includeRecord, employee: { include: { department: true } } }, orderBy: { date: "desc" } });
  res.json({ success: true, data: { format: req.body.format || "csv", fileName: `present-absent-report.${req.body.format || "csv"}`, records: rows } });
});

export const getPresentAbsentReport = asyncHandler(async (req, res) => getPresentAbsentDashboard(req, res));

export const getAttendanceGraphDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const where = graphWhere(employee, req.user, req.query);
  const [rows, employees, notifications] = await Promise.all([
    prisma.attendanceRecord.findMany({ where, include: { ...includeRecord, employee: { include: { department: true } } }, orderBy: { date: "asc" } }),
    prisma.employee.findMany({ where: ["admin", "hr", "manager", "super_admin"].includes(req.user.role) ? {} : { id: employee.id }, include: { department: true }, orderBy: { employeeId: "asc" } }),
    prisma.attendanceNotification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const charts = buildGraphPayload(employees, rows, req.query);
  const employeeRows = charts.employees.slice((page - 1) * limit, page * limit);
  res.json({ success: true, data: { employee, summary: calcGraphSummary(employees, rows), charts, employeeRows, notifications, page, pages: Math.ceil(charts.employees.length / limit) || 1, total: charts.employees.length } });
});

export const getAttendanceGraph = asyncHandler(async (req, res) => getAttendanceGraphDashboard(req, res));

export const getAttendanceGraphWeekly = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.attendanceRecord.findMany({ where: graphWhere(employee, req.user, req.query), include: { employee: { include: { department: true } } }, orderBy: { date: "asc" } });
  res.json({ success: true, data: buildGraphPayload([], rows, req.query).weekly.map((row) => ({ weekStartDate: row.weekStartDate, weekEndDate: row.weekEndDate, presentCount: row.present, absentCount: row.absent, leaveCount: row.leave, lateCount: row.late, wfhCount: row.wfh, attendancePercentage: row.attendancePercentage })) });
});

export const getAttendanceGraphMonthly = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.attendanceRecord.findMany({ where: graphWhere(employee, req.user, req.query), include: { employee: { include: { department: true } } }, orderBy: { date: "asc" } });
  res.json({ success: true, data: buildGraphPayload([], rows, req.query).monthly.map((row) => ({ month: row.label.slice(5), year: row.label.slice(0, 4), totalWorkingDays: row.total, presentDays: row.present, absentDays: row.absent, leaveDays: row.leave, lateMarks: row.late, halfDays: row.halfDay, overtimeHours: row.overtime, attendancePercentage: row.attendancePercentage })) });
});

export const getAttendanceGraphDepartment = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const [rows, employees] = await Promise.all([
    prisma.attendanceRecord.findMany({ where: graphWhere(employee, req.user, req.query), include: { employee: { include: { department: true } } }, orderBy: { date: "asc" } }),
    prisma.employee.findMany({ where: ["admin", "hr", "manager", "super_admin"].includes(req.user.role) ? {} : { id: employee.id }, include: { department: true } }),
  ]);
  res.json({ success: true, data: buildDepartmentAnalytics(employees, rows) });
});

export const getAttendanceGraphEmployee = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const employeeId = Number(req.params.employeeId);
  if (!["admin", "hr", "manager", "super_admin"].includes(req.user.role) && employee.id !== employeeId) {
    res.status(403);
    throw new Error("You can view only your own attendance graph");
  }
  const target = await prisma.employee.findUnique({ where: { id: employeeId }, include: { department: true } });
  if (!target) {
    res.status(404);
    throw new Error("Employee graph not found");
  }
  const rows = await prisma.attendanceRecord.findMany({ where: { ...graphWhere(employee, req.user, req.query), employeeId }, include: includeRecord, orderBy: { date: "asc" } });
  res.json({ success: true, data: { employee: target, charts: buildGraphPayload([target], rows, req.query), payrollImpact: { absentDays: countStatus(rows, "Absent"), lateMarks: countStatus(rows, "Late"), overtimeHours: rows.reduce((sum, row) => sum + Number(row.overtimeHours || 0), 0) }, comments: rows.map((row) => row.hrComments || row.managerComments).filter(Boolean) } });
});

export const exportAttendanceGraph = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const [rows, employees] = await Promise.all([
    prisma.attendanceRecord.findMany({ where: graphWhere(employee, req.user, req.body || {}), include: { ...includeRecord, employee: { include: { department: true } } }, orderBy: { date: "asc" } }),
    prisma.employee.findMany({ where: ["admin", "hr", "manager", "super_admin"].includes(req.user.role) ? {} : { id: employee.id }, include: { department: true } }),
  ]);
  res.json({ success: true, data: { format: req.body.format || "csv", fileName: `attendance-graph.${req.body.format || "csv"}`, records: buildGraphPayload(employees, rows, req.body || {}) } });
});

export const getAttendanceGraphReport = asyncHandler(async (req, res) => getAttendanceGraphDashboard(req, res));

export const checkIn = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const record = await ensureTodayRecord(employee, req);
  const time = req.body.time || currentTime();
  const updated = await prisma.attendanceRecord.update({
    where: { id: record.id },
    data: {
      checkIn: time,
      status: time > "09:45" ? "Late" : "Present",
      location: req.body.location || record.location,
      deviceUsed: req.body.deviceUsed || record.deviceUsed,
      history: { create: { employeeId: employee.id, action: "Checked In", actor: req.user.name, notes: time } },
      locations: { create: { type: "Check In", address: req.body.location || record.location } },
      devices: { create: { employeeId: employee.id, deviceName: req.body.deviceUsed || "Chrome on Windows", ipAddress: req.ip, userAgent: req.headers["user-agent"] || "" } },
    },
    include: includeRecord,
  });
  await prisma.attendanceNotification.create({ data: { employeeId: employee.id, title: "Check-in recorded", message: `Checked in at ${time}`, type: "Check-in Reminder" } });
  res.json({ success: true, data: updated });
});

export const checkOut = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const record = await ensureTodayRecord(employee, req);
  const time = req.body.time || currentTime();
  const totalHours = record.checkIn ? Math.max((Number(time.slice(0, 2)) + Number(time.slice(3)) / 60) - (Number(record.checkIn.slice(0, 2)) + Number(record.checkIn.slice(3)) / 60), 0) : 0;
  const updated = await prisma.attendanceRecord.update({
    where: { id: record.id },
    data: {
      checkOut: time,
      totalHours: Number(totalHours.toFixed(2)),
      overtimeHours: Math.max(Number((totalHours - 8.5).toFixed(2)), 0),
      earlyReason: time < "18:00" ? "Early checkout" : "",
      history: { create: { employeeId: employee.id, action: "Checked Out", actor: req.user.name, notes: time } },
      locations: { create: { type: "Check Out", address: req.body.location || record.location } },
    },
    include: includeRecord,
  });
  await prisma.attendanceNotification.create({ data: { employeeId: employee.id, title: "Check-out recorded", message: `Checked out at ${time}`, type: "Check-out Reminder" } });
  res.json({ success: true, data: updated });
});

export const startBreak = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const record = await ensureTodayRecord(employee, req);
  const type = await prisma.breakType.findUnique({ where: { name: req.body.breakType || "Lunch Break" } });
  const item = await prisma.attendanceBreak.create({
    data: {
      employeeId: employee.id,
      attendanceRecordId: record.id,
      breakType: req.body.breakType || "Lunch Break",
      startTime: req.body.time || currentTime(),
      allowedDuration: type?.allowedDuration || Number(req.body.allowedDuration || 45),
      reason: req.body.reason || "",
      location: req.body.location || record.location,
      latitude: req.body.latitude === undefined ? undefined : Number(req.body.latitude),
      longitude: req.body.longitude === undefined ? undefined : Number(req.body.longitude),
      accuracy: req.body.accuracy || "",
      deviceUsed: req.body.deviceUsed || req.headers["user-agent"] || "Web",
    },
  });
  await prisma.attendanceNotification.create({ data: { employeeId: employee.id, title: "Break Started", message: `${item.breakType} started at ${item.startTime}`, type: "Break Started" } });
  res.status(201).json({ success: true, data: item });
});

export const endBreak = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const record = await ensureTodayRecord(employee, req);
  const openBreak = await prisma.attendanceBreak.findFirst({ where: { attendanceRecordId: record.id, status: "Open" }, orderBy: { createdAt: "desc" } });
  if (!openBreak) {
    res.status(404);
    throw new Error("No active break found");
  }
  const endTime = req.body.time || currentTime();
  const calculated = durationFromTimes(openBreak.startTime, endTime);
  const duration = req.body.duration || calculated.text;
  const extraMinutes = Math.max(minutesFromTime(duration) - Number(openBreak.allowedDuration || 45), 0);
  const updated = await prisma.attendanceBreak.update({ where: { id: openBreak.id }, data: { endTime, duration, extraMinutes, status: "Closed", approvalStatus: extraMinutes > 0 ? "Pending" : "Approved" } });
  await prisma.attendanceRecord.update({ where: { id: record.id }, data: { breakDuration: updated.duration } });
  await prisma.attendanceNotification.create({ data: { employeeId: employee.id, title: extraMinutes > 0 ? "Break Time Exceeded" : "Break Ended", message: `${updated.breakType} ended at ${endTime}`, type: extraMinutes > 0 ? "Break Time Exceeded" : "Break Ended" } });
  res.json({ success: true, data: updated });
});

export const createBreakCorrection = asyncHandler(async (req, res) => {
  req.body.correctionType = req.body.correctionType || "Break Time Correction";
  return createCorrection(req, res);
});

export const updateBreakCorrection = asyncHandler(async (req, res) => updateCorrection(req, res));

export const approveBreakCorrection = asyncHandler(async (req, res) => {
  if (!["manager", "hr", "admin", "super_admin"].includes(req.user.role)) {
    res.status(403);
    throw new Error("You do not have permission to approve break corrections");
  }
  const correction = await prisma.attendanceCorrection.update({ where: { id: Number(req.params.id) }, data: { status: "Approved", approvalStage: "Attendance Updated" } });
  if (correction.employeeId) await prisma.attendanceNotification.create({ data: { employeeId: correction.employeeId, title: "Break Correction Approved", message: correction.requestId || "Break correction approved", type: "Break Correction Approved" } });
  res.json({ success: true, data: correction });
});

export const rejectBreakCorrection = asyncHandler(async (req, res) => {
  if (!["manager", "hr", "admin", "super_admin"].includes(req.user.role)) {
    res.status(403);
    throw new Error("You do not have permission to reject break corrections");
  }
  const correction = await prisma.attendanceCorrection.update({ where: { id: Number(req.params.id) }, data: { status: "Rejected", approvalStage: "Rejected" } });
  if (correction.employeeId) await prisma.attendanceNotification.create({ data: { employeeId: correction.employeeId, title: "Break Correction Rejected", message: correction.requestId || "Break correction rejected", type: "Break Correction Rejected" } });
  res.json({ success: true, data: correction });
});

export const exportBreaks = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.attendanceBreak.findMany({ where: breakWhere(employee, req.user, req.body || {}), include: includeBreak, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: { format: req.body.format || "csv", fileName: `break-report.${req.body.format || "csv"}`, records: rows } });
});

export const createCorrection = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const correction = await prisma.attendanceCorrection.create({
    data: {
      requestId: `ACR-${Date.now()}`,
      employeeId: employee.id,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      employeeCode: employee.employeeId,
      department: employee.department?.name || "",
      date: dayStart(req.body.date),
      issue: req.body.correctionType,
      correctionType: req.body.correctionType,
      currentTime: req.body.currentTime || "",
      requestedTime: req.body.requestedTime || "",
      reason: req.body.reason,
      attachmentUrl: req.body.attachmentUrl || "",
      approver: req.body.currentApprover || "Reporting Manager",
      approvals: { create: { employeeId: employee.id, approver: "Reporting Manager", stage: "Manager Approval", status: "Pending" } },
      history: { create: { employeeId: employee.id, action: "Correction Submitted", actor: req.user.name, notes: req.body.reason } },
    },
  });
  await prisma.attendanceNotification.create({ data: { employeeId: employee.id, title: "Correction submitted", message: correction.requestId || "Correction request submitted", type: "Correction Submitted" } });
  res.status(201).json({ success: true, data: correction });
});

export const updateCorrection = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const correction = await prisma.attendanceCorrection.update({
    where: { id: Number(req.params.id) },
    data: {
      correctionType: req.body.correctionType,
      issue: req.body.correctionType,
      currentTime: req.body.currentTime,
      requestedTime: req.body.requestedTime,
      reason: req.body.reason,
      status: req.body.status || "Draft",
    },
  });
  if (correction.employeeId !== employee.id && req.user.role === "employee") {
    res.status(403);
    throw new Error("You can edit only your correction requests");
  }
  res.json({ success: true, data: correction });
});

export const cancelCorrection = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const correction = await prisma.attendanceCorrection.update({
    where: { id: Number(req.params.id) },
    data: { status: "Cancelled", approvalStage: "Cancelled" },
  });
  if (correction.employeeId !== employee.id && req.user.role === "employee") {
    res.status(403);
    throw new Error("You can cancel only your correction requests");
  }
  res.json({ success: true, data: correction });
});

export const getMyCorrections = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.attendanceCorrection.findMany({
    where: { employeeId: employee.id },
    include: { approvals: true, history: true },
    orderBy: { createdAt: "desc" },
  });
  res.json({ success: true, data: rows });
});

export const exportAttendance = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const records = await prisma.attendanceRecord.findMany({ where: recordWhere(employee.id, req.body || {}), orderBy: { date: "desc" } });
  res.json({ success: true, data: { format: req.body.format || "csv", fileName: `attendance-${employee.employeeId}.${req.body.format || "csv"}`, records } });
});

export const updateAttendanceRecord = asyncHandler(async (req, res) => {
  if (!["admin", "hr", "super_admin"].includes(req.user.role)) {
    res.status(403);
    throw new Error("Only HR/Admin can update attendance records");
  }
  const existing = await prisma.attendanceRecord.findUnique({ where: { id: Number(req.params.id) } });
  if (!existing) {
    res.status(404);
    throw new Error("Attendance record not found");
  }
  const updated = await prisma.attendanceRecord.update({
    where: { id: Number(req.params.id) },
    data: {
      checkIn: req.body.checkIn,
      checkOut: req.body.checkOut,
      breakDuration: req.body.breakDuration,
      totalHours: req.body.totalHours === undefined ? undefined : Number(req.body.totalHours),
      overtimeHours: req.body.overtimeHours === undefined ? undefined : Number(req.body.overtimeHours),
      status: req.body.status,
      approvalStatus: req.body.approvalStatus,
      managerComments: req.body.managerComments,
      hrComments: req.body.hrComments,
      history: { create: { employeeId: existing.employeeId, action: "Attendance Updated", actor: req.user.name, notes: "Manual attendance update" } },
    },
    include: includeRecord,
  });
  res.json({ success: true, data: updated });
});
