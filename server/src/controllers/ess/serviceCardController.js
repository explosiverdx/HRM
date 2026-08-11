import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const includeCard = {
  histories: { orderBy: { date: "desc" } },
  documents: { orderBy: { createdAt: "desc" } },
  assets: { orderBy: { assignedDate: "desc" } },
  trainings: { orderBy: { completionDate: "desc" } },
  requests: { orderBy: { createdAt: "desc" } },
  auditLogs: { orderBy: { createdAt: "desc" } },
  notifications: { orderBy: { createdAt: "desc" } }
};

const seedCards = [
  {
    employeeId: "EMP-1001",
    employeeName: "Deepak Kumar",
    employeePhoto: "https://api.dicebear.com/8.x/initials/svg?seed=Deepak%20Kumar",
    department: "Engineering",
    designation: "Senior Engineer",
    reportingManager: "Anita Manager",
    workLocation: "Noida",
    employmentType: "Full Time",
    dateOfJoining: new Date("2025-01-12"),
    employeeStatus: "Active",
    officialEmail: "deepak@hrms.com",
    phoneNumber: "+91 98765 10001",
    dateOfBirth: new Date("1994-04-12"),
    gender: "Male",
    bloodGroup: "B+",
    maritalStatus: "Married",
    nationality: "Indian",
    address: "Sector 62, Noida",
    emergencyContact: "Ravi Kumar / +91 98765 11001",
    grade: "G5",
    shift: "General",
    hrManager: "HR Lead",
    totalServicePeriod: "1 year 5 months",
    currentRoleDuration: "8 months",
    leaveBalance: "18 days",
    attendancePercentage: "96%",
    pendingRequests: 2,
    completedTrainings: 4,
    assetsAssigned: 3,
    documentsAvailable: 8,
    presentDays: 22,
    absentDays: 1,
    lateCheckIns: 2,
    earlyCheckOuts: 1,
    overtime: "12h",
    monthlyAttendance: "96%",
    casualLeave: "6 / 12",
    sickLeave: "5 / 10",
    annualLeave: "7 / 18",
    compOff: "2",
    usedLeaves: "9",
    remainingLeaves: "18",
    currentCtc: "18 LPA",
    basicSalary: "75000",
    allowances: "42000",
    deductions: "8500",
    netSalary: "108500",
    lastSalaryProcessed: "June 2026",
    latestRating: "4.4 / 5",
    reviewCycle: "FY 2025-26",
    goalsCompleted: "9 / 10",
    managerFeedback: "Strong ownership and delivery consistency.",
    appraisalStatus: "Eligible",
    qrCode: "SC-EMP-1001-QR",
    barcode: "EMP1001SC2026",
    employeeSignature: "Deepak Kumar",
    hrSignature: "HR Lead"
  },
  {
    employeeId: "EMP-1002",
    employeeName: "Priya Sharma",
    employeePhoto: "https://api.dicebear.com/8.x/initials/svg?seed=Priya%20Sharma",
    department: "Human Resources",
    designation: "HR Executive",
    reportingManager: "HR Lead",
    workLocation: "Delhi",
    employmentType: "Full Time",
    dateOfJoining: new Date("2025-03-04"),
    employeeStatus: "Active",
    officialEmail: "priya@hrms.com",
    phoneNumber: "+91 98765 10002",
    dateOfBirth: new Date("1995-08-18"),
    gender: "Female",
    bloodGroup: "O+",
    maritalStatus: "Single",
    nationality: "Indian",
    address: "Connaught Place, New Delhi",
    emergencyContact: "Sunita Sharma / +91 98765 11002",
    grade: "G4",
    shift: "General",
    hrManager: "HR Lead",
    totalServicePeriod: "1 year 3 months",
    currentRoleDuration: "1 year 3 months",
    leaveBalance: "21 days",
    attendancePercentage: "94%",
    pendingRequests: 1,
    completedTrainings: 5,
    assetsAssigned: 2,
    documentsAvailable: 7,
    presentDays: 21,
    absentDays: 1,
    lateCheckIns: 1,
    earlyCheckOuts: 0,
    overtime: "6h",
    monthlyAttendance: "94%",
    casualLeave: "7 / 12",
    sickLeave: "8 / 10",
    annualLeave: "6 / 18",
    compOff: "1",
    usedLeaves: "8",
    remainingLeaves: "21",
    currentCtc: "9 LPA",
    basicSalary: "42000",
    allowances: "22000",
    deductions: "5200",
    netSalary: "58800",
    lastSalaryProcessed: "June 2026",
    latestRating: "4.1 / 5",
    reviewCycle: "FY 2025-26",
    goalsCompleted: "8 / 10",
    managerFeedback: "Reliable HR operations support.",
    appraisalStatus: "In review",
    qrCode: "SC-EMP-1002-QR",
    barcode: "EMP1002SC2026",
    employeeSignature: "Priya Sharma",
    hrSignature: "HR Lead"
  }
];

const seedServiceCards = async () => {
  const count = await prisma.serviceCard.count();
  if (count) return;

  for (const card of seedCards) {
    await prisma.serviceCard.create({
      data: {
        ...card,
        histories: {
          create: [
            { date: card.dateOfJoining, eventType: "Joining", department: card.department, designation: card.designation, manager: card.reportingManager, location: card.workLocation, status: "Completed", remarks: "Employee joined the organization." },
            { date: new Date("2025-07-01"), eventType: "Confirmation", department: card.department, designation: card.designation, manager: card.reportingManager, location: card.workLocation, status: "Completed", remarks: "Probation completed successfully." },
            { date: new Date("2026-01-15"), eventType: "Salary Revision", department: card.department, designation: card.designation, manager: card.reportingManager, location: card.workLocation, status: "Completed", remarks: "Annual compensation revision processed." }
          ]
        },
        documents: {
          create: ["Appointment Letter", "Offer Letter", "Experience Letter", "Salary Certificate", "ID Proof", "Address Proof", "Bank Documents", "Education Certificates"].map((documentType, index) => ({
            documentType,
            fileName: `${card.employeeId}-${documentType.replaceAll(" ", "-").toLowerCase()}.pdf`,
            status: index === 6 ? "Expiring Soon" : "Available",
            expiryDate: index === 6 ? new Date("2026-08-15") : null
          }))
        },
        assets: {
          create: [
            { assetCode: `${card.employeeId}-LAP`, assetType: "Laptop", assetName: "Dell Latitude", serialNumber: `DL-${card.employeeId}`, assignedDate: new Date("2025-01-13"), status: "Assigned" },
            { assetCode: `${card.employeeId}-ID`, assetType: "ID Card", assetName: "Employee ID Card", serialNumber: `ID-${card.employeeId}`, assignedDate: new Date("2025-01-13"), status: "Assigned" },
            { assetCode: `${card.employeeId}-ACC`, assetType: "Access Card", assetName: "Office Access Card", serialNumber: `AC-${card.employeeId}`, assignedDate: new Date("2025-01-13"), status: "Return Pending" }
          ]
        },
        trainings: {
          create: [
            { trainingName: "HRMS Onboarding", provider: "Internal HR", completionDate: new Date("2025-01-20"), certificate: "Available", status: "Completed" },
            { trainingName: "Information Security", provider: "IT Team", completionDate: new Date("2025-02-10"), certificate: "Available", status: "Completed" }
          ]
        },
        requests: {
          create: [
            { requestType: "Leave Requests", title: "Annual leave approval", status: "Pending", priority: "Medium" },
            { requestType: "Document Requests", title: "Salary certificate", status: "Completed", priority: "Low" },
            { requestType: "Asset Requests", title: "Monitor request", status: "Pending", priority: "High" }
          ]
        },
        auditLogs: { create: { action: "Created", actor: "System", notes: "Service card seeded." } },
        notifications: {
          create: [
            { title: "Service Card Available", message: `${card.employeeName}'s service card is ready.`, type: "System", emailSent: true },
            { title: "Document Expiry Alert", message: "Bank document review is due soon.", type: "Document Expiry", emailSent: true }
          ]
        }
      }
    });
  }
};

const scopedWhere = (user) => {
  const role = (user?.role || "employee").toLowerCase();
  if (["admin", "super admin", "superadmin", "hr"].includes(role)) return {};
  if (role === "manager") return { reportingManager: { contains: user?.name || "", mode: "insensitive" } };
  return { officialEmail: user?.email || "" };
};

const findVisibleCard = async (employeeId, user) => {
  const card = await prisma.serviceCard.findFirst({ where: { employeeId, ...scopedWhere(user) }, include: includeCard });
  if (!card) {
    const fallback = await prisma.serviceCard.findUnique({ where: { employeeId }, include: includeCard });
    if (fallback && Object.keys(scopedWhere(user)).length === 0) return fallback;
  }
  return card;
};

export const getServiceCards = asyncHandler(async (req, res) => {
  await seedServiceCards();
  const cards = await prisma.serviceCard.findMany({ where: scopedWhere(req.user), include: includeCard, orderBy: { updatedAt: "desc" } });
  res.json({ success: true, data: cards });
});

export const getServiceCard = asyncHandler(async (req, res) => {
  await seedServiceCards();
  const employeeId = req.params.employeeId || req.user?.employeeId || req.user?.employeeCode || "EMP-1001";
  const card = await findVisibleCard(employeeId, req.user) || await prisma.serviceCard.findFirst({ include: includeCard, orderBy: { id: "asc" } });
  if (!card) {
    res.status(404);
    throw new Error("Service card not found");
  }
  res.json({ success: true, data: card });
});

export const updateServiceCard = asyncHandler(async (req, res) => {
  const existing = await findVisibleCard(req.params.employeeId, req.user);
  if (!existing) {
    res.status(404);
    throw new Error("Service card not found");
  }

  const allowedFields = ["employeePhoto", "phoneNumber", "address", "emergencyContact", "maritalStatus", "workLocation", "shift"];
  const data = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowedFields.includes(key)));
  const card = await prisma.serviceCard.update({
    where: { employeeId: req.params.employeeId },
    data: {
      ...data,
      auditLogs: { create: { action: "Updated", actor: req.user?.name || "User", notes: "Service card information updated." } },
      notifications: { create: { title: "Service Card Updated", message: `${existing.employeeName}'s service card was updated.`, type: "Update", emailSent: true } }
    },
    include: includeCard
  });
  res.json({ success: true, data: card });
});

export const getServiceHistory = asyncHandler(async (req, res) => {
  const card = await findVisibleCard(req.params.employeeId, req.user);
  if (!card) {
    res.status(404);
    throw new Error("Service card not found");
  }
  res.json({ success: true, data: card.histories });
});

export const getServiceDocuments = asyncHandler(async (req, res) => {
  const card = await findVisibleCard(req.params.employeeId, req.user);
  if (!card) {
    res.status(404);
    throw new Error("Service card not found");
  }
  res.json({ success: true, data: card.documents });
});

export const uploadServiceDocument = asyncHandler(async (req, res) => {
  const card = await findVisibleCard(req.params.employeeId, req.user);
  if (!card) {
    res.status(404);
    throw new Error("Service card not found");
  }

  const document = await prisma.employeeDocument.create({
    data: {
      serviceCardId: card.id,
      documentType: req.body.documentType || "Uploaded Document",
      fileName: req.body.fileName || "service-document.pdf",
      status: "Uploaded",
      uploadedBy: req.user?.name || "User"
    }
  });
  await prisma.serviceCardHistory.create({ data: { serviceCardId: card.id, action: "Document Uploaded", actor: req.user?.name || "User", notes: document.documentType } });
  res.status(201).json({ success: true, data: document });
});

export const getServiceAssets = asyncHandler(async (req, res) => {
  const card = await findVisibleCard(req.params.employeeId, req.user);
  if (!card) {
    res.status(404);
    throw new Error("Service card not found");
  }
  res.json({ success: true, data: card.assets });
});

export const getServiceTrainings = asyncHandler(async (req, res) => {
  const card = await findVisibleCard(req.params.employeeId, req.user);
  if (!card) {
    res.status(404);
    throw new Error("Service card not found");
  }
  res.json({ success: true, data: card.trainings });
});

export const exportServiceCard = asyncHandler(async (req, res) => {
  const card = await findVisibleCard(req.params.employeeId, req.user);
  if (!card) {
    res.status(404);
    throw new Error("Service card not found");
  }
  const exportType = req.body.exportType || "PDF";
  const audit = await prisma.serviceCardHistory.create({
    data: { serviceCardId: card.id, action: `Export ${exportType}`, actor: req.user?.name || "User", notes: `Service card ${exportType} requested.` }
  });
  res.status(201).json({ success: true, data: { fileName: `${card.employeeId}-service-card.${exportType.toLowerCase()}`, audit } });
});
