-- CreateTable
CREATE TABLE "AttendanceReport" (
    "id" SERIAL NOT NULL,
    "reportId" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "employeeCode" TEXT NOT NULL,
    "employeeEmail" TEXT NOT NULL DEFAULT '',
    "department" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "manager" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "dateMonth" TEXT NOT NULL,
    "shift" TEXT NOT NULL,
    "presentDays" INTEGER NOT NULL DEFAULT 0,
    "absentDays" INTEGER NOT NULL DEFAULT 0,
    "leaveDays" INTEGER NOT NULL DEFAULT 0,
    "lateMarks" INTEGER NOT NULL DEFAULT 0,
    "halfDays" INTEGER NOT NULL DEFAULT 0,
    "overtimeHours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "attendancePercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "attendanceStatus" TEXT NOT NULL DEFAULT 'Present',
    "workMode" TEXT NOT NULL DEFAULT 'Office',
    "dailyBreakdown" TEXT NOT NULL DEFAULT '',
    "punchDetails" TEXT NOT NULL DEFAULT '',
    "breakLogs" TEXT NOT NULL DEFAULT '',
    "leaveImpact" TEXT NOT NULL DEFAULT '',
    "gpsDetails" TEXT NOT NULL DEFAULT '',
    "payrollImpact" TEXT NOT NULL DEFAULT '',
    "approvalHistory" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttendanceReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceReportExport" (
    "id" SERIAL NOT NULL,
    "attendanceReportId" INTEGER,
    "format" TEXT NOT NULL,
    "exportedBy" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceReportExport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceReportDownloadLog" (
    "id" SERIAL NOT NULL,
    "attendanceReportId" INTEGER,
    "format" TEXT NOT NULL,
    "downloadedBy" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL DEFAULT '',
    "device" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceReportDownloadLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceReportNotification" (
    "id" SERIAL NOT NULL,
    "attendanceReportId" INTEGER,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceReportNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyAttendance" (
    "id" SERIAL NOT NULL,
    "employeeCode" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "shift" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "checkIn" TEXT NOT NULL DEFAULT '',
    "checkOut" TEXT NOT NULL DEFAULT '',
    "overtimeHours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "attendancePercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyAttendance" (
    "id" SERIAL NOT NULL,
    "employeeCode" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "presentDays" INTEGER NOT NULL DEFAULT 0,
    "absentDays" INTEGER NOT NULL DEFAULT 0,
    "leaveDays" INTEGER NOT NULL DEFAULT 0,
    "lateMarks" INTEGER NOT NULL DEFAULT 0,
    "halfDays" INTEGER NOT NULL DEFAULT 0,
    "overtimeHours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "attendancePercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceReport_reportId_key" ON "AttendanceReport"("reportId");

-- AddForeignKey
ALTER TABLE "AttendanceReportExport" ADD CONSTRAINT "AttendanceReportExport_attendanceReportId_fkey" FOREIGN KEY ("attendanceReportId") REFERENCES "AttendanceReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceReportDownloadLog" ADD CONSTRAINT "AttendanceReportDownloadLog_attendanceReportId_fkey" FOREIGN KEY ("attendanceReportId") REFERENCES "AttendanceReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceReportNotification" ADD CONSTRAINT "AttendanceReportNotification_attendanceReportId_fkey" FOREIGN KEY ("attendanceReportId") REFERENCES "AttendanceReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;
