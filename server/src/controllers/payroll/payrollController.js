import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const calculateNet = ({ basicSalary, deductions = 0, bonus = 0 }) =>
  Number(basicSalary) - Number(deductions) + Number(bonus);

const payrollInclude = {
  employee: {
    select: {
      id: true,
      employeeId: true,
      firstName: true,
      lastName: true,
      salary: true,
    },
  },
};

export const getPayrolls = asyncHandler(async (req, res) => {
  const payrolls = await prisma.payroll.findMany({
    include: payrollInclude,
    orderBy: { createdAt: "desc" },
  });

  res.json({ success: true, data: payrolls });
});

export const createPayroll = asyncHandler(async (req, res) => {
  const employeeId = Number(req.body.employeeId || req.body.employee);
  const { month, basicSalary, deductions = 0, bonus = 0, status } = req.body;

  const payroll = await prisma.payroll.create({
    data: {
      employeeId,
      month,
      basicSalary: Number(basicSalary),
      deductions: Number(deductions),
      bonus: Number(bonus),
      netSalary: calculateNet({ basicSalary, deductions, bonus }),
      status: status || "pending",
    },
    include: payrollInclude,
  });

  res.status(201).json({ success: true, data: payroll });
});

export const updatePayroll = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.payroll.findUnique({ where: { id } });

  if (!existing) {
    res.status(404);
    throw new Error("Payroll not found");
  }

  const { basicSalary, deductions, bonus, status, month } = req.body;
  const nextBasic = basicSalary ?? existing.basicSalary;
  const nextDeductions = deductions ?? existing.deductions;
  const nextBonus = bonus ?? existing.bonus;

  const payroll = await prisma.payroll.update({
    where: { id },
    data: {
      ...(month !== undefined ? { month } : {}),
      ...(basicSalary !== undefined ? { basicSalary: Number(basicSalary) } : {}),
      ...(deductions !== undefined ? { deductions: Number(deductions) } : {}),
      ...(bonus !== undefined ? { bonus: Number(bonus) } : {}),
      ...(status !== undefined ? { status } : {}),
      netSalary: calculateNet({
        basicSalary: nextBasic,
        deductions: nextDeductions,
        bonus: nextBonus,
      }),
    },
    include: payrollInclude,
  });

  res.json({ success: true, data: payroll });
});
