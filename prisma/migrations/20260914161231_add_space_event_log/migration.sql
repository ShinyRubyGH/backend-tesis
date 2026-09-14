-- CreateTable
CREATE TABLE "space_event_logs" (
    "id" SERIAL NOT NULL,
    "parkingSpaceId" INTEGER NOT NULL,
    "previousStatus" TEXT NOT NULL,
    "newStatus" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "space_event_logs_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "space_event_logs" ADD CONSTRAINT "space_event_logs_parkingSpaceId_fkey" FOREIGN KEY ("parkingSpaceId") REFERENCES "parking_spaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;
