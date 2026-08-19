-- CreateTable
CREATE TABLE "parking_records" (
    "id" SERIAL NOT NULL,
    "parkingName" TEXT NOT NULL,
    "isOccupied" BOOLEAN NOT NULL,
    "freeSpaces" INTEGER NOT NULL DEFAULT 0,
    "occupiedSpaces" INTEGER NOT NULL DEFAULT 0,
    "totalSpaces" INTEGER NOT NULL DEFAULT 0,
    "imagePath" TEXT,
    "analysisDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confidence" DOUBLE PRECISION,

    CONSTRAINT "parking_records_pkey" PRIMARY KEY ("id")
);
