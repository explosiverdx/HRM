import bcrypt from "bcryptjs";
import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const serializeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const getUsers = asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  res.json({ success: true, data: users });
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, status } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role: role || "employee",
      status: status || "active",
    },
  });

  res.status(201).json({ success: true, data: serializeUser(user) });
});

export const updateUser = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { name, email, role, status, password } = req.body;

  const data = {};
  if (name !== undefined) data.name = name;
  if (email !== undefined) data.email = email;
  if (role !== undefined) data.role = role;
  if (status !== undefined) data.status = status;
  if (password) data.password = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.update({
      where: { id },
      data,
    });

    res.json({ success: true, data: serializeUser(user) });
  } catch {
    res.status(404);
    throw new Error("User not found");
  }
});

export const deleteUser = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);

  try {
    await prisma.user.delete({ where: { id } });
    res.json({ success: true, message: "User deleted" });
  } catch {
    res.status(404);
    throw new Error("User not found");
  }
});
