-- CreateTable
CREATE TABLE "EmployeeReportExport" (
    "id" SERIAL NOT NULL,
    "employeeReportId" INTEGER,
    "format" TEXT NOT NULL,
    "exportedBy" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmployeeReportExport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmployeeReportDownloadLog" (
    "id" SERIAL NOT NULL,
    "employeeReportId" INTEGER,
    "format" TEXT NOT NULL,
    "downloadedBy" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL DEFAULT '',
    "device" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmployeeReportDownloadLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmployeeReportNotification" (
    "id" SERIAL NOT NULL,
    "employeeReportId" INTEGER,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmployeeReportNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Designation" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "department" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Designation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Designation_name_key" ON "Designation"("name");

-- AddForeignKey
ALTER TABLE "EmployeeReportExport" ADD CONSTRAINT "EmployeeReportExport_employeeReportId_fkey" FOREIGN KEY ("employeeReportId") REFERENCES "EmployeeReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeReportDownloadLog" ADD CONSTRAINT "EmployeeReportDownloadLog_employeeReportId_fkey" FOREIGN KEY ("employeeReportId") REFERENCES "EmployeeReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeReportNotification" ADD CONSTRAINT "EmployeeReportNotification_employeeReportId_fkey" FOREIGN KEY ("employeeReportId") REFERENCES "EmployeeReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;
