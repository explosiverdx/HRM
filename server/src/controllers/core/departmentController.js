import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

export const getDepartments = asyncHandler(async (req, res) => {
  const departments = await prisma.department.findMany({
    orderBy: { createdAt: "desc" },
  });

  res.json({ success: true, data: departments });
});

export const createDepartment = asyncHandler(async (req, res) => {
  const { name, description, status } = req.body;

  const department = await prisma.department.create({
    data: {
      name,
      description: description || null,
      status: status || "active",
    },
  });

  res.status(201).json({ success: true, data: department });
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { name, description, status } = req.body;

  try {
    const department = await prisma.department.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(status !== undefined ? { status } : {}),
      },
    });

    res.json({ success: true, data: department });
  } catch {
    res.status(404);
    throw new Error("Department not found");
  }
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);

  try {
    await prisma.department.delete({ where: { id } });
    res.json({ success: true, message: "Department deleted" });
  } catch {
    res.status(404);
    throw new Error("Department not found");
  }
});
