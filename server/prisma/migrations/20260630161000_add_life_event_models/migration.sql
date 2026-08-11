CREATE TABLE "LifeEvent" (
    "id" SERIAL NOT NULL,
    "requestId" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "employeeCode" TEXT NOT NULL,
    "employeeEmail" TEXT NOT NULL DEFAULT '',
    "department" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "eventDate" TIMESTAMP(3) NOT NULL,
    "description" TEXT NOT NULL,
    "requiredDocuments" TEXT NOT NULL DEFAULT '',
    "currentApprover" TEXT NOT NULL DEFAULT 'HR Team',
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LifeEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LifeEventDocument" (
    "id" SERIAL NOT NULL,
    "lifeEventId" INTEGER NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileType" TEXT NOT NULL DEFAULT 'document',
    "uploadedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LifeEventDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LifeEventComment" (
    "id" SERIAL NOT NULL,
    "lifeEventId" INTEGER NOT NULL,
    "author" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LifeEventComment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LifeEventHistory" (
    "id" SERIAL NOT NULL,
    "lifeEventId" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LifeEventHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LifeEventApproval" (
    "id" SERIAL NOT NULL,
    "lifeEventId" INTEGER NOT NULL,
    "approver" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "comments" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LifeEventApproval_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LifeEventNotification" (
    "id" SERIAL NOT NULL,
    "lifeEventId" INTEGER,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LifeEventNotification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "LifeEvent_requestId_key" ON "LifeEvent"("requestId");

ALTER TABLE "LifeEventDocument" ADD CONSTRAINT "LifeEventDocument_lifeEventId_fkey" FOREIGN KEY ("lifeEventId") REFERENCES "LifeEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LifeEventComment" ADD CONSTRAINT "LifeEventComment_lifeEventId_fkey" FOREIGN KEY ("lifeEventId") REFERENCES "LifeEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LifeEventHistory" ADD CONSTRAINT "LifeEventHistory_lifeEventId_fkey" FOREIGN KEY ("lifeEventId") REFERENCES "LifeEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LifeEventApproval" ADD CONSTRAINT "LifeEventApproval_lifeEventId_fkey" FOREIGN KEY ("lifeEventId") REFERENCES "LifeEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LifeEventNotification" ADD CONSTRAINT "LifeEventNotification_lifeEventId_fkey" FOREIGN KEY ("lifeEventId") REFERENCES "LifeEvent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
