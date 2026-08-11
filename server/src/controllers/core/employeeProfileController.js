import fs from "fs/promises";
import path from "path";
import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const roleCanSeeSensitive = (role) => ["hr", "admin", "super_admin"].includes(role);
const roleCanUpdate = (role) => ["hr", "admin", "super_admin"].includes(role);
const uploadRoot = path.resolve("uploads");

const profileInclude = {
  department: { select: { id: true, name: true } },
  profile: {
    include: {
      personalInfo: true,
      addresses: true,
      bankDetail: true,
      documents: true,
      education: true,
      experience: true,
      family: true,
      skills: true,
      requests: { orderBy: { createdAt: "desc" } },
      history: { orderBy: { createdAt: "desc" } },
    },
  },
};

const mask = (value = "", visible = 4) => {
  if (!value) return "";
  const clean = String(value);
  if (clean.length <= visible) return "*".repeat(clean.length);
  return `${"*".repeat(Math.max(clean.length - visible, 4))}${clean.slice(-visible)}`;
};

const isValid = {
  email: (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  phone: (value) => !value || /^[6-9]\d{9}$/.test(String(value).replace(/\D/g, "")),
  aadhaar: (value) => !value || /^\d{12}$/.test(String(value).replace(/\s/g, "")),
  pan: (value) => !value || /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(String(value).toUpperCase()),
  ifsc: (value) => !value || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(String(value).toUpperCase()),
};

const pick = (source = {}, keys = []) => keys.reduce((data, key) => {
  if (source[key] !== undefined) data[key] = source[key];
  return data;
}, {});

const calculateCompletion = (employee) => {
  const profile = employee.profile;
  if (!profile) return 0;
  const checks = [
    employee.firstName,
    employee.email,
    employee.phone,
    employee.designation,
    employee.department?.name,
    profile.workLocation,
    profile.reportingManager,
    profile.personalInfo?.dateOfBirth,
    profile.personalInfo?.personalEmail,
    profile.personalInfo?.mobileNumber,
    profile.addresses?.find((item) => item.type === "Current")?.addressLine,
    profile.addresses?.find((item) => item.type === "Permanent")?.addressLine,
    profile.bankDetail?.bankName,
    profile.bankDetail?.accountNumber,
    profile.documents?.length,
    profile.education?.length,
    profile.experience?.length,
    profile.family?.length,
    profile.skills?.[0]?.technicalSkills,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
};

const serializeProfile = (employee, role) => {
  if (!employee?.profile) return null;
  const canSeeSensitive = roleCanSeeSensitive(role);
  const documents = employee.profile.documents.map((document) => ({
    ...document,
    displayNumber: canSeeSensitive ? document.documentNumber : mask(document.documentNumber),
  }));
  const bankDetail = employee.profile.bankDetail
    ? {
        ...employee.profile.bankDetail,
        displayAccountNumber: canSeeSensitive ? employee.profile.bankDetail.accountNumber : mask(employee.profile.bankDetail.accountNumber),
      }
    : null;
  const government = {
    aadhaarNumber: documents.find((item) => item.documentType === "Aadhaar")?.displayNumber || "",
    panNumber: documents.find((item) => item.documentType === "PAN")?.displayNumber || "",
    passportNumber: documents.find((item) => item.documentType === "Passport")?.displayNumber || "",
    drivingLicense: documents.find((item) => item.documentType === "Driving License")?.displayNumber || "",
    voterId: documents.find((item) => item.documentType === "Voter ID")?.displayNumber || "",
  };

  return {
    id: employee.id,
    employeeId: employee.employeeId,
    fullName: `${employee.firstName} ${employee.lastName}`,
    email: canSeeSensitive ? employee.email : mask(employee.email, 8),
    phone: canSeeSensitive ? employee.phone : mask(employee.phone),
    department: employee.department?.name || "",
    designation: employee.designation,
    joiningDate: employee.joiningDate,
    status: employee.status,
    profile: { ...employee.profile, completionPercent: calculateCompletion(employee), bankDetail, documents },
    government,
    permissions: {
      canEditDirectly: roleCanUpdate(role),
      canRequestUpdate: true,
      canSeeSensitive,
    },
  };
};

const createUpload = async (folder, file = {}) => {
  if (!file.fileName) {
    const error = new Error("File is required");
    error.statusCode = 422;
    throw error;
  }
  const allowedTypes = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
  if (!allowedTypes.includes(file.mimeType)) {
    const error = new Error("Only PNG, JPG, WEBP, and PDF files are allowed");
    error.statusCode = 422;
    throw error;
  }
  if (Number(file.fileSize || 0) > 5 * 1024 * 1024) {
    const error = new Error("File size must be 5MB or less");
    error.statusCode = 422;
    throw error;
  }
  await fs.mkdir(path.join(uploadRoot, folder), { recursive: true });
  const safeName = `${Date.now()}-${file.fileName.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
  const filePath = path.join(uploadRoot, folder, safeName);
  if (file.dataUrl?.includes(",")) {
    await fs.writeFile(filePath, Buffer.from(file.dataUrl.split(",")[1], "base64"));
  } else {
    await fs.writeFile(filePath, "");
  }
  return `/uploads/${folder}/${safeName}`;
};

const getEmployeeForUser = async (req) => {
  const employee = await prisma.employee.findFirst({
    where: { email: req.user.email },
    include: profileInclude,
  });

  return employee || prisma.employee.findFirst({ include: profileInclude, orderBy: { id: "asc" } });
};

const ensureProfile = async (employee) => {
  if (!employee) {
    const error = new Error("Employee profile not found");
    error.statusCode = 404;
    throw error;
  }
  if (employee.profile) return employee;

  await prisma.employeeProfile.create({
    data: {
      employeeId: employee.id,
      workLocation: "Head Office",
      reportingManager: "Operations Manager",
      hrManager: "HR Manager",
      personalInfo: {
        create: {
          fullName: `${employee.firstName} ${employee.lastName}`,
          personalEmail: employee.email,
          mobileNumber: employee.phone,
          nationality: "Indian",
        },
      },
      addresses: {
        create: [
          { type: "Current", addressLine: "Not updated", city: "Hyderabad", state: "Telangana", country: "India", pinCode: "500001" },
          { type: "Permanent", addressLine: "Not updated", city: "Hyderabad", state: "Telangana", country: "India", pinCode: "500001" },
        ],
      },
      bankDetail: { create: { accountHolderName: `${employee.firstName} ${employee.lastName}` } },
      skills: { create: { technicalSkills: "HRMS, Collaboration", softSkills: "Communication, Ownership", languagesKnown: "English, Hindi" } },
      family: { create: { fatherName: "", motherName: "", dependents: "0" } },
      history: {
        create: {
          employeeId: employee.id,
          action: "Profile Created",
          actor: "System",
          notes: "Default profile generated",
        },
      },
    },
  });

  return prisma.employee.findUnique({ where: { id: employee.id }, include: profileInclude });
};

const validatePayload = async (employeeId, payload) => {
  const personal = payload.personalInfo || {};
  const bank = payload.bankDetail || {};
  const documents = payload.documents || [];
  const errors = [];

  if (!personal.fullName) errors.push("Full name is required");
  if (!isValid.email(personal.personalEmail)) errors.push("Valid personal email is required");
  if (!isValid.phone(personal.mobileNumber)) errors.push("Valid 10 digit mobile number is required");
  if (personal.alternateMobileNumber && !isValid.phone(personal.alternateMobileNumber)) errors.push("Valid alternate mobile number is required");
  if (!isValid.ifsc(bank.ifscCode)) errors.push("Valid IFSC code is required");

  documents.forEach((document) => {
    if (document.documentType === "Aadhaar" && !isValid.aadhaar(document.documentNumber)) errors.push("Valid Aadhaar number is required");
    if (document.documentType === "PAN" && !isValid.pan(document.documentNumber)) errors.push("Valid PAN number is required");
  });

  if (personal.personalEmail) {
    const existingEmail = await prisma.employee.findFirst({ where: { email: personal.personalEmail, NOT: { id: employeeId } } });
    if (existingEmail) errors.push("Email is already used by another employee");
  }
  if (personal.mobileNumber) {
    const existingPhone = await prisma.employee.findFirst({ where: { phone: personal.mobileNumber, NOT: { id: employeeId } } });
    if (existingPhone) errors.push("Phone is already used by another employee");
  }

  if (errors.length) {
    const error = new Error(errors.join(", "));
    error.statusCode = 422;
    throw error;
  }
};

const applyProfilePayload = async (employee, payload, actor, ipAddress) => {
  await validatePayload(employee.id, payload);
  const beforeData = serializeProfile(employee, "super_admin");
  const profileId = employee.profile.id;

  await prisma.employeeProfile.update({
    where: { id: profileId },
    data: {
      grade: payload.profile?.grade ?? employee.profile.grade,
      employmentType: payload.profile?.employmentType ?? employee.profile.employmentType,
      probationStatus: payload.profile?.probationStatus ?? employee.profile.probationStatus,
      confirmationDate: payload.profile?.confirmationDate ? new Date(payload.profile.confirmationDate) : employee.profile.confirmationDate,
      workLocation: payload.profile?.workLocation ?? employee.profile.workLocation,
      shift: payload.profile?.shift ?? employee.profile.shift,
      reportingManager: payload.profile?.reportingManager ?? employee.profile.reportingManager,
      hrManager: payload.profile?.hrManager ?? employee.profile.hrManager,
    },
  });

  if (payload.personalInfo) {
    const cleanPersonalInfo = pick(payload.personalInfo, [
      "fullName",
      "dateOfBirth",
      "gender",
      "bloodGroup",
      "maritalStatus",
      "nationality",
      "personalEmail",
      "mobileNumber",
      "alternateMobileNumber",
      "emergencyContactName",
      "emergencyRelationship",
      "emergencyContactNumber",
      "emergencyAddress",
    ]);
    const personalData = {
      ...cleanPersonalInfo,
      dateOfBirth: cleanPersonalInfo.dateOfBirth ? new Date(cleanPersonalInfo.dateOfBirth) : null,
    };
    await prisma.employeePersonalInfo.upsert({
      where: { profileId },
      create: { profileId, fullName: cleanPersonalInfo.fullName || `${employee.firstName} ${employee.lastName}`, ...personalData },
      update: personalData,
    });
  }

  if (payload.bankDetail) {
    const bankDetail = pick(payload.bankDetail, [
      "bankName",
      "accountHolderName",
      "accountNumber",
      "ifscCode",
      "branchName",
      "upiId",
    ]);
    await prisma.employeeBankDetail.upsert({
      where: { profileId },
      create: { profileId, ...bankDetail },
      update: bankDetail,
    });
  }

  if (payload.addresses) {
    await Promise.all(payload.addresses.map((address) => prisma.employeeAddress.upsert({
      where: { profileId_type: { profileId, type: address.type } },
      create: { profileId, ...pick(address, ["type", "addressLine", "city", "state", "country", "pinCode"]) },
      update: pick(address, ["addressLine", "city", "state", "country", "pinCode"]),
    })));
  }

  if (payload.family?.[0]) {
    const existing = employee.profile.family[0];
    const family = pick(payload.family[0], ["fatherName", "motherName", "spouseName", "childrenDetails", "dependents"]);
    if (existing) await prisma.employeeFamily.update({ where: { id: existing.id }, data: family });
    else await prisma.employeeFamily.create({ data: { profileId, ...family } });
  }

  if (payload.skills?.[0]) {
    const existing = employee.profile.skills[0];
    const skills = pick(payload.skills[0], ["technicalSkills", "softSkills", "languagesKnown", "certifications"]);
    if (existing) await prisma.employeeSkill.update({ where: { id: existing.id }, data: skills });
    else await prisma.employeeSkill.create({ data: { profileId, ...skills } });
  }

  const updated = await prisma.employee.findUnique({ where: { id: employee.id }, include: profileInclude });
  await prisma.profileUpdateHistory.create({
    data: {
      employeeId: employee.id,
      profileId,
      action: "Profile Updated",
      actor,
      section: payload.section || "Profile",
      beforeData,
      afterData: serializeProfile(updated, "super_admin"),
      notes: "Direct update by authorized role",
      ipAddress,
    },
  });
  return updated;
};

const getAuthorizedEmployee = async (req) => {
  const employee = await ensureProfile(await prisma.employee.findUnique({
    where: { id: Number(req.params.id) },
    include: profileInclude,
  }));

  if (req.user.role === "employee" && employee.email !== req.user.email) {
    const error = new Error("You can only access your own profile");
    error.statusCode = 403;
    throw error;
  }
  return employee;
};

export const getMyProfile = asyncHandler(async (req, res) => {
  const employee = await ensureProfile(await getEmployeeForUser(req));
  res.json({ success: true, data: serializeProfile(employee, req.user.role) });
});

export const getEmployeeProfile = asyncHandler(async (req, res) => {
  const employee = await getAuthorizedEmployee(req);
  res.json({ success: true, data: serializeProfile(employee, req.user.role) });
});

export const updateEmployeeProfile = asyncHandler(async (req, res) => {
  const employee = await getAuthorizedEmployee(req);

  if (!roleCanUpdate(req.user.role)) {
    const request = await prisma.profileUpdateRequest.create({
      data: {
        requestNumber: `PUR-${Date.now()}`,
        employeeId: employee.id,
        profileId: employee.profile.id,
        section: req.body.section || "Profile",
        beforeData: serializeProfile(employee, "super_admin"),
        afterData: req.body,
        submittedBy: req.user.name,
        managerReviewer: employee.profile.reportingManager,
        hrVerifier: employee.profile.hrManager,
      },
    });
    await prisma.profileUpdateHistory.create({
      data: {
        employeeId: employee.id,
        profileId: employee.profile.id,
        action: "Update Request Submitted",
        actor: req.user.name,
        section: request.section,
        beforeData: request.beforeData,
        afterData: request.afterData,
        notes: "Employee Submit -> Manager Review -> HR Verification",
        ipAddress: req.ip,
      },
    });
    return res.status(202).json({ success: true, data: request, message: "Profile update request submitted for approval" });
  }

  const updated = await applyProfilePayload(employee, req.body, req.user.name, req.ip);
  res.json({ success: true, data: serializeProfile(updated, req.user.role), message: "Profile updated" });
});

export const uploadProfilePhoto = asyncHandler(async (req, res) => {
  const employee = await getAuthorizedEmployee(req);
  const fileUrl = await createUpload("profile-photos", req.body.file);
  const updated = await prisma.employeeProfile.update({
    where: { id: employee.profile.id },
    data: { photoUrl: fileUrl },
  });
  await prisma.profileUpdateHistory.create({
    data: {
      employeeId: employee.id,
      profileId: employee.profile.id,
      action: "Photo Uploaded",
      actor: req.user.name,
      section: "Profile Photo",
      afterData: { photoUrl: fileUrl },
      ipAddress: req.ip,
    },
  });
  res.status(201).json({ success: true, data: updated, fileUrl });
});

export const uploadEmployeeDocument = asyncHandler(async (req, res) => {
  const employee = await getAuthorizedEmployee(req);
  const fileUrl = await createUpload("employee-documents", req.body.file);
  const document = await prisma.employeeDocument.create({
    data: {
      profileId: employee.profile.id,
      documentType: req.body.documentType,
      documentNumber: req.body.documentNumber || "",
      fileName: req.body.file.fileName,
      fileUrl,
      fileSize: Number(req.body.file.fileSize || 0),
      mimeType: req.body.file.mimeType,
      status: "Pending",
      uploadedBy: req.user.name,
    },
  });
  await prisma.profileUpdateHistory.create({
    data: {
      employeeId: employee.id,
      profileId: employee.profile.id,
      action: "Document Uploaded",
      actor: req.user.name,
      section: "Documents",
      afterData: document,
      ipAddress: req.ip,
    },
  });
  res.status(201).json({ success: true, data: document });
});

export const createProfileUpdateRequest = asyncHandler(async (req, res) => {
  const employee = await getAuthorizedEmployee(req);
  await validatePayload(employee.id, req.body.afterData || req.body);
  const request = await prisma.profileUpdateRequest.create({
    data: {
      requestNumber: `PUR-${Date.now()}`,
      employeeId: employee.id,
      profileId: employee.profile.id,
      section: req.body.section || "Profile",
      beforeData: req.body.beforeData || serializeProfile(employee, "super_admin"),
      afterData: req.body.afterData || req.body,
      submittedBy: req.user.name,
      managerReviewer: employee.profile.reportingManager,
      hrVerifier: employee.profile.hrManager,
    },
  });
  await prisma.profileUpdateHistory.create({
    data: {
      employeeId: employee.id,
      profileId: employee.profile.id,
      action: "Update Request Submitted",
      actor: req.user.name,
      section: request.section,
      beforeData: request.beforeData,
      afterData: request.afterData,
      notes: "Pending Manager Review",
      ipAddress: req.ip,
    },
  });
  res.status(201).json({ success: true, data: request });
});

export const getProfileHistory = asyncHandler(async (req, res) => {
  const employee = await getAuthorizedEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const search = req.query.search || "";
  const orderBy = req.query.sort === "oldest" ? "asc" : "desc";
  const where = {
    profileId: employee.profile.id,
    OR: search ? [
      { action: { contains: search, mode: "insensitive" } },
      { actor: { contains: search, mode: "insensitive" } },
      { section: { contains: search, mode: "insensitive" } },
    ] : undefined,
  };
  const [rows, total] = await Promise.all([
    prisma.profileUpdateHistory.findMany({ where, orderBy: { createdAt: orderBy }, skip: (page - 1) * limit, take: limit }),
    prisma.profileUpdateHistory.count({ where }),
  ]);
  res.json({ success: true, data: { rows, total, page, pages: Math.ceil(total / limit) } });
});

export const reviewProfileUpdateRequest = asyncHandler(async (req, res) => {
  const employee = await getAuthorizedEmployee(req);
  const request = await prisma.profileUpdateRequest.findFirst({
    where: { id: Number(req.params.requestId), employeeId: employee.id },
  });

  if (!request) {
    const error = new Error("Profile update request not found");
    error.statusCode = 404;
    throw error;
  }

  const action = req.body.action;
  if (!["manager_reviewed", "approved", "rejected"].includes(action)) {
    const error = new Error("Valid action is required");
    error.statusCode = 422;
    throw error;
  }

  if (action === "manager_reviewed" && !["manager", "hr", "admin", "super_admin"].includes(req.user.role)) {
    const error = new Error("Manager access is required");
    error.statusCode = 403;
    throw error;
  }

  if (["approved", "rejected"].includes(action) && !roleCanUpdate(req.user.role)) {
    const error = new Error("HR/Admin access is required");
    error.statusCode = 403;
    throw error;
  }

  let status = "HR Verification";
  let workflowStage = "Manager Review";
  let updatedEmployee = employee;

  if (action === "approved") {
    updatedEmployee = await applyProfilePayload(employee, request.afterData, req.user.name, req.ip);
    status = "Approved";
    workflowStage = "Approved";
  }

  if (action === "rejected") {
    status = "Rejected";
    workflowStage = "Rejected";
  }

  const updatedRequest = await prisma.profileUpdateRequest.update({
    where: { id: request.id },
    data: {
      status,
      workflowStage,
      rejectionReason: action === "rejected" ? req.body.reason || "Rejected by reviewer" : "",
      managerReviewer: action === "manager_reviewed" ? req.user.name : request.managerReviewer,
      hrVerifier: ["approved", "rejected"].includes(action) ? req.user.name : request.hrVerifier,
    },
  });

  await prisma.profileUpdateHistory.create({
    data: {
      employeeId: employee.id,
      profileId: employee.profile.id,
      action: action === "approved" ? "Update Request Approved" : action === "rejected" ? "Update Request Rejected" : "Manager Reviewed Request",
      actor: req.user.name,
      section: request.section,
      beforeData: request.beforeData,
      afterData: request.afterData,
      notes: req.body.reason || status,
      ipAddress: req.ip,
    },
  });

  res.json({ success: true, data: { request: updatedRequest, profile: serializeProfile(updatedEmployee, req.user.role) } });
});
