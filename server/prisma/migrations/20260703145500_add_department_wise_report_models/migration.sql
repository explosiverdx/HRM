-- CreateTable
CREATE TABLE "DepartmentWiseReport" (
    "id" SERIAL NOT NULL,
    "departmentCode" TEXT NOT NULL,
    "departmentName" TEXT NOT NULL,
    "departmentHead" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "totalEmployees" INTEGER NOT NULL DEFAULT 0,
    "activeEmployees" INTEGER NOT NULL DEFAULT 0,
    "inactiveEmployees" INTEGER NOT NULL DEFAULT 0,
    "presentToday" INTEGER NOT NULL DEFAULT 0,
    "absentToday" INTEGER NOT NULL DEFAULT 0,
    "onLeave" INTEGER NOT NULL DEFAULT 0,
    "averageAttendance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "payrollCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "openPositions" INTEGER NOT NULL DEFAULT 0,
    "performanceScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pendingApprovals" INTEGER NOT NULL DEFAULT 0,
    "employeeStatus" TEXT NOT NULL DEFAULT 'Active',
    "reportType" TEXT NOT NULL DEFAULT 'Department Employee Report',
    "employeeList" TEXT NOT NULL DEFAULT '',
    "attendanceSummary" TEXT NOT NULL DEFAULT '',
    "leaveSummary" TEXT NOT NULL DEFAULT '',
    "payrollSummary" TEXT NOT NULL DEFAULT '',
    "recruitmentSummary" TEXT NOT NULL DEFAULT '',
    "performanceSummary" TEXT NOT NULL DEFAULT '',
    "approvalSummary" TEXT NOT NULL DEFAULT '',
    "monthlyTrends" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DepartmentWiseReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentReportExport" (
    "id" SERIAL NOT NULL,
    "departmentWiseReportId" INTEGER,
    "format" TEXT NOT NULL,
    "action" TEXT NOT NULL DEFAULT 'export',
    "exportedBy" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DepartmentReportExport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentReportDownloadLog" (
    "id" SERIAL NOT NULL,
    "departmentWiseReportId" INTEGER,
    "format" TEXT NOT NULL,
    "action" TEXT NOT NULL DEFAULT 'download',
    "downloadedBy" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL DEFAULT '',
    "device" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DepartmentReportDownloadLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentReportNotification" (
    "id" SERIAL NOT NULL,
    "departmentWiseReportId" INTEGER,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DepartmentReportNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DepartmentWiseReport_departmentCode_key" ON "DepartmentWiseReport"("departmentCode");

-- AddForeignKey
ALTER TABLE "DepartmentReportExport" ADD CONSTRAINT "DepartmentReportExport_departmentWiseReportId_fkey" FOREIGN KEY ("departmentWiseReportId") REFERENCES "DepartmentWiseReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartmentReportDownloadLog" ADD CONSTRAINT "DepartmentReportDownloadLog_departmentWiseReportId_fkey" FOREIGN KEY ("departmentWiseReportId") REFERENCES "DepartmentWiseReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartmentReportNotification" ADD CONSTRAINT "DepartmentReportNotification_departmentWiseReportId_fkey" FOREIGN KEY ("departmentWiseReportId") REFERENCES "DepartmentWiseReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;
