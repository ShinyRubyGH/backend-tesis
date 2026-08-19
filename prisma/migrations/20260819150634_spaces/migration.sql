/*
  Warnings:

  - You are about to drop the `parking_records` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "parking_records";

-- CreateTable
CREATE TABLE "parking_spaces" (
    "id" SERIAL NOT NULL,
    "parkingName" TEXT NOT NULL,
    "spaceIdentifier" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "x1" DOUBLE PRECISION NOT NULL,
    "y1" DOUBLE PRECISION NOT NULL,
    "x2" DOUBLE PRECISION NOT NULL,
    "y2" DOUBLE PRECISION NOT NULL,
    "lastUpdated" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parking_spaces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parking_histories" (
    "id" SERIAL NOT NULL,
    "parkingName" TEXT NOT NULL,
    "totalSpaces" INTEGER NOT NULL,
    "freeSpaces" INTEGER NOT NULL,
    "occupiedSpaces" INTEGER NOT NULL,
    "imagePath" TEXT,
    "analysisDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "parking_histories_pkey" PRIMARY KEY ("id")
);
