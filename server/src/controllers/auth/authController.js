import bcrypt from "bcryptjs";
import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { createToken } from "../../utils/token.js";

const serializeUser = (user, employee = null) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  employeeId: employee?.id || null,
  employeeCode: employee?.employeeId || null,
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !(await bcrypt.compare(password, user.password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  if (user.status !== "active") {
    res.status(403);
    throw new Error("Your account is inactive");
  }

  const employee = await prisma.employee.findUnique({
    where: { email: user.email },
    select: { id: true, employeeId: true },
  });

  res.json({
    success: true,
    token: createToken(user),
    user: serializeUser(user, employee),
  });
});

export const me = asyncHandler(async (req, res) => {
  const employee = await prisma.employee.findUnique({
    where: { email: req.user.email },
    select: { id: true, employeeId: true },
  });

  res.json({ success: true, user: serializeUser(req.user, employee) });
});
