import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const normalizeDate = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

const getEmployeeForUser = async (user) => {
  return prisma.employee.findUnique({
    where: { email: user.email },
    select: { id: true },
  });
};

const scopedFilter = async (req) => {
  if (["admin", "hr", "manager"].includes(req.user.role)) return {};

  return {
    ownerId: req.user.id,
  };
};

const buildRangeFilter = (query) => {
  const filter = {};

  if (query.status && query.status !== "all") {
    filter.status = query.status;
  }

  if (query.week) {
    const start = normalizeDate(query.week);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    filter.date = {
      gte: start,
      lt: end,
    };
  } else if (query.month) {
    const [year, month] = query.month.split("-").map(Number);

    if (year && month) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 1);

      filter.date = {
        gte: start,
        lt: end,
      };
    }
  }

  return filter;
};

export const getTimesheets = asyncHandler(async (req, res) => {
  const where = {
    ...(await scopedFilter(req)),
    ...buildRangeFilter(req.query),
  };

  const timesheets = await prisma.timesheet.findMany({
    where,
    include: {
      employee: {
        select: {
          id: true,
          employeeId: true,
          firstName: true,
          lastName: true,
        },
      },
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
    orderBy: {
      date: "desc",
    },
  });

  res.json({ success: true, data: timesheets });
});

export const createTimesheet = asyncHandler(async (req, res) => {
  const employee = req.body.employee
    ? Number(req.body.employee)
    : (await getEmployeeForUser(req.user))?.id;

  const date = normalizeDate(req.body.date);

  const duplicate = await prisma.timesheet.findUnique({
    where: {
      ownerId_date: {
        ownerId: req.user.id,
        date,
      },
    },
  });

  if (duplicate) {
    res.status(409);
    throw new Error("A timesheet entry already exists for this date");
  }

  const timesheet = await prisma.timesheet.create({
    data: {
      ownerId: req.user.id,
      employeeId: employee || null,
      date,
      project: req.body.project,
      task: req.body.task,
      checkInTime: req.body.checkInTime,
      checkOutTime: req.body.checkOutTime,
      totalHours: Number(req.body.totalHours),
      overtime: Number(req.body.overtime || 0),
      status: req.body.status || "draft",
      notes: req.body.notes || "",
    },
    include: {
      employee: true,
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  res.status(201).json({ success: true, data: timesheet });
});

export const updateTimesheet = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);

  const existing = await prisma.timesheet.findFirst({
    where: {
      id,
      ...(await scopedFilter(req)),
    },
  });

  if (!existing) {
    res.status(404);
    throw new Error("Timesheet entry not found");
  }

  if (
    ["approved", "rejected"].includes(existing.status) &&
    !["admin", "hr", "manager"].includes(req.user.role)
  ) {
    res.status(403);
    throw new Error("Approved or rejected timesheets cannot be edited");
  }

  const date = req.body.date ? normalizeDate(req.body.date) : existing.date;

  const duplicate = await prisma.timesheet.findFirst({
    where: {
      ownerId: existing.ownerId,
      date,
      NOT: { id },
    },
  });

  if (duplicate) {
    res.status(409);
    throw new Error("A timesheet entry already exists for this date");
  }

  const timesheet = await prisma.timesheet.update({
    where: { id },
    data: {
      date,
      project: req.body.project,
      task: req.body.task,
      checkInTime: req.body.checkInTime,
      checkOutTime: req.body.checkOutTime,
      totalHours: Number(req.body.totalHours),
      overtime: Number(req.body.overtime || 0),
      status: req.body.status || existing.status,
      notes: req.body.notes || "",
    },
    include: {
      employee: true,
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  res.json({ success: true, data: timesheet });
});

export const deleteTimesheet = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);

  const timesheet = await prisma.timesheet.findFirst({
    where: {
      id,
      ...(await scopedFilter(req)),
    },
  });

  if (!timesheet) {
    res.status(404);
    throw new Error("Timesheet entry not found");
  }

  if (
    timesheet.status === "approved" &&
    !["admin", "hr", "manager"].includes(req.user.role)
  ) {
    res.status(403);
    throw new Error("Approved timesheets cannot be deleted");
  }

  await prisma.timesheet.delete({
    where: { id },
  });

  res.json({ success: true, data: { id } });
});

export const submitTimesheet = asyncHandler(async (req, res) => {
 const id = Number(req.params.id);

if (!id) {
  res.status(400);
  throw new Error("Timesheet id is required");
}

  const timesheet = await prisma.timesheet.update({
    where: { id },
    data: {
      status: "submitted",
    },
    include: {
      employee: true,
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  res.json({ success: true, data: timesheet });
});

export const updateTimesheetStatus = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);

if (!id) {
  res.status(400);
  throw new Error("Timesheet id is required");
}

  const timesheet = await prisma.timesheet.update({
    where: { id },
    data: {
      status: req.body.status,
    },
    include: {
      employee: true,
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  res.json({ success: true, data: timesheet });
});