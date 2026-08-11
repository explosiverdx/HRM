import bcrypt from "bcryptjs";
import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const getDashboardStats = asyncHandler(async (req, res) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const [
    totalEmployees,
    totalDepartments,
    presentToday,
    leaveRequests,
    payrollPending,
  ] = await Promise.all([
    prisma.employee.count(),
    prisma.department.count(),
    prisma.attendance.count({
      where: {
        date: { gte: start, lt: end },
        status: "present",
      },
    }),
    prisma.leave.count({ where: { status: "pending" } }),
    prisma.payroll.count({ where: { status: "pending" } }),
  ]);

  res.json({
    success: true,
    data: {
      totalEmployees,
      totalDepartments,
      presentToday,
      leaveRequests,
      payrollPending,
    },
  });
});

export const getEmployees = asyncHandler(async (req, res) => {
  const employees = await prisma.employee.findMany({
    include: {
      department: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  res.json({ success: true, data: employees });
});

export const getEmployee = asyncHandler(async (req, res) => {
  const employee = await prisma.employee.findUnique({
    where: {
      id: Number(req.params.id),
    },
    include: {
      department: {
        select: {
          id: true,
          name: true,
          description: true,
        },
      },
      profile: {
        include: {
          addresses: true,
          bankDetail: true,
          documents: true,
        },
      },
    },
  });

  if (!employee) {
    res.status(404);
    throw new Error("Employee not found");
  }

  res.json({ success: true, data: employee });
});

const resolveDepartmentId = async (department) => {
  const numericId = Number(department);
  if (Number.isInteger(numericId) && numericId > 0) {
    const existing = await prisma.department.findUnique({ where: { id: numericId } });
    if (existing) return existing.id;
  }

  const name = String(department || "").trim();
  if (!name) throw new Error("Department is required");
  const existing = await prisma.department.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
  if (existing) return existing.id;
  const created = await prisma.department.create({ data: { name, description: `${name} department`, status: "active" } });
  return created.id;
};

const ensureUniqueEmployee = async ({ employeeId, email, currentId }) => {
  const duplicate = await prisma.employee.findFirst({
    where: {
      OR: [{ employeeId }, { email }],
      ...(currentId ? { NOT: { id: Number(currentId) } } : {}),
    },
  });
  if (!duplicate) return;
  const field = duplicate.employeeId === employeeId ? "Employee ID" : "Email";
  const error = new Error(`${field} already exists`);
  error.statusCode = 400;
  throw error;
};

const saveEmployeeProfileDetails = async (employee, body) => {
  const profile = await prisma.employeeProfile.upsert({
    where: { employeeId: employee.id },
    create: {
      employeeId: employee.id,
      employmentType: body.employmentType || "Full Time",
      workLocation: body.workLocation || "Head Office",
      reportingManager: body.reportingManager || "",
      photoUrl: body.profilePhoto || "",
      completionPercent: 40,
    },
    update: {
      employmentType: body.employmentType || "Full Time",
      workLocation: body.workLocation || "Head Office",
      reportingManager: body.reportingManager || "",
      photoUrl: body.profilePhoto || "",
    },
  });

  if (body.address) {
    await prisma.employeeAddress.upsert({
      where: { profileId_type: { profileId: profile.id, type: "Current" } },
      create: { profileId: profile.id, type: "Current", addressLine: body.address },
      update: { addressLine: body.address },
    }).catch(() => null);
  }

  if (body.emergencyContact) {
    await prisma.employeePersonalInfo.upsert({
      where: { profileId: profile.id },
      create: { profileId: profile.id, fullName: `${employee.firstName} ${employee.lastName}`, emergencyContactName: body.emergencyContact },
      update: { emergencyContactName: body.emergencyContact },
    }).catch(() => null);
  }

  if (body.bankDetails) {
    await prisma.employeeBankDetail.upsert({
      where: { profileId: profile.id },
      create: { profileId: profile.id, bankName: body.bankDetails },
      update: { bankName: body.bankDetails },
    }).catch(() => null);
  }

  if (Array.isArray(body.documents)) {
    await Promise.all(body.documents.filter(Boolean).map((fileName) => prisma.employeeDocument.create({
      data: { profileId: profile.id, documentType: "Employee Document", fileName, uploadedBy: body.createdBy || "HR" },
    }).catch(() => null)));
  }
};

const syncEmployeeUser = async (employee, body) => {
  const role = body.role || "employee";
  const status = body.status || "active";
  const name = `${employee.firstName} ${employee.lastName}`.trim();
  const existing = await prisma.user.findUnique({ where: { email: employee.email } }).catch(() => null);
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { name, role, status } }).catch(() => null);
    return;
  }
  const password = await bcrypt.hash("Welcome@123", 10);
  await prisma.user.create({ data: { name, email: employee.email, password, role, status } }).catch(() => null);
};

export const createEmployee = asyncHandler(async (req, res) => {
  await ensureUniqueEmployee({ employeeId: req.body.employeeId, email: req.body.email });
  const departmentId = await resolveDepartmentId(req.body.department);
  const employee = await prisma.employee.create({
    data: {
      employeeId: req.body.employeeId,
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      email: req.body.email,
      phone: req.body.phone,
      departmentId,
      designation: req.body.designation,
      joiningDate: new Date(req.body.joiningDate),
      salary: Number(req.body.salary || 0),
      status: req.body.status || "active",
    },
    include: {
      department: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
  await saveEmployeeProfileDetails(employee, req.body);
  await syncEmployeeUser(employee, req.body);

  res.status(201).json({ success: true, data: employee });
});

export const updateEmployee = asyncHandler(async (req, res) => {
  await ensureUniqueEmployee({ employeeId: req.body.employeeId, email: req.body.email, currentId: req.params.id });
  const departmentId = await resolveDepartmentId(req.body.department);
  const employee = await prisma.employee.update({
    where: {
      id: Number(req.params.id),
    },
    data: {
      employeeId: req.body.employeeId,
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      email: req.body.email,
      phone: req.body.phone,
      departmentId,
      designation: req.body.designation,
      joiningDate: new Date(req.body.joiningDate),
      salary: Number(req.body.salary || 0),
      status: req.body.status || "active",
    },
    include: {
      department: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
  await saveEmployeeProfileDetails(employee, req.body);
  await syncEmployeeUser(employee, req.body);

  res.json({ success: true, data: employee });
});

export const deleteEmployee = asyncHandler(async (req, res) => {
  await prisma.employee.delete({
    where: {
      id: Number(req.params.id),
    },
  });

  res.json({ success: true, message: "Employee deleted" });
});
