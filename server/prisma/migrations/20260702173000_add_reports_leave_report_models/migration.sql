-- CreateTable
CREATE TABLE "LeaveReport" (
    "id" SERIAL NOT NULL,
    "reportId" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "employeeCode" TEXT NOT NULL,
    "employeeEmail" TEXT NOT NULL DEFAULT '',
    "department" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "manager" TEXT NOT NULL,
    "leaveType" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "totalDays" DOUBLE PRECISION NOT NULL,
    "leaveBalance" DOUBLE PRECISION NOT NULL,
    "currentApprover" TEXT NOT NULL,
    "leaveStatus" TEXT NOT NULL DEFAULT 'Pending',
    "lopDays" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "approvalTimeline" TEXT NOT NULL DEFAULT '',
    "approverComments" TEXT NOT NULL DEFAULT '',
    "attachments" TEXT NOT NULL DEFAULT '',
    "medicalCertificate" TEXT NOT NULL DEFAULT '',
    "payrollImpact" TEXT NOT NULL DEFAULT '',
    "statusHistory" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LeaveReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaveReportExport" (
    "id" SERIAL NOT NULL,
    "leaveReportId" INTEGER,
    "format" TEXT NOT NULL,
    "exportedBy" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeaveReportExport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaveReportDownloadLog" (
    "id" SERIAL NOT NULL,
    "leaveReportId" INTEGER,
    "format" TEXT NOT NULL,
    "downloadedBy" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL DEFAULT '',
    "device" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeaveReportDownloadLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaveReportNotification" (
    "id" SERIAL NOT NULL,
    "leaveReportId" INTEGER,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeaveReportNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LeaveReport_reportId_key" ON "LeaveReport"("reportId");

-- AddForeignKey
ALTER TABLE "LeaveReportExport" ADD CONSTRAINT "LeaveReportExport_leaveReportId_fkey" FOREIGN KEY ("leaveReportId") REFERENCES "LeaveReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveReportDownloadLog" ADD CONSTRAINT "LeaveReportDownloadLog_leaveReportId_fkey" FOREIGN KEY ("leaveReportId") REFERENCES "LeaveReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveReportNotification" ADD CONSTRAINT "LeaveReportNotification_leaveReportId_fkey" FOREIGN KEY ("leaveReportId") REFERENCES "LeaveReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;
