/*
  Warnings:

  - A unique constraint covering the columns `[institutionId,academicYearId,sequence]` on the table `AcademicPeriod` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[institutionId,academicYearId,name]` on the table `AcademicPeriod` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[institutionId,id]` on the table `AcademicYear` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `institutionId` to the `AcademicPeriod` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `academicperiod` DROP FOREIGN KEY `AcademicPeriod_academicYearId_fkey`;

-- DropIndex
DROP INDEX `AcademicPeriod_academicYearId_name_key` ON `academicperiod`;

-- DropIndex
DROP INDEX `AcademicPeriod_academicYearId_sequence_key` ON `academicperiod`;

-- AlterTable
ALTER TABLE `academicperiod` ADD COLUMN `institutionId` VARCHAR(191) NOT NULL;

-- CreateIndex
CREATE INDEX `AcademicPeriod_institutionId_idx` ON `AcademicPeriod`(`institutionId`);

-- CreateIndex
CREATE INDEX `AcademicPeriod_institutionId_academicYearId_idx` ON `AcademicPeriod`(`institutionId`, `academicYearId`);

-- CreateIndex
CREATE UNIQUE INDEX `AcademicPeriod_institutionId_academicYearId_sequence_key` ON `AcademicPeriod`(`institutionId`, `academicYearId`, `sequence`);

-- CreateIndex
CREATE UNIQUE INDEX `AcademicPeriod_institutionId_academicYearId_name_key` ON `AcademicPeriod`(`institutionId`, `academicYearId`, `name`);

-- CreateIndex
CREATE UNIQUE INDEX `AcademicYear_institutionId_id_key` ON `AcademicYear`(`institutionId`, `id`);

-- AddForeignKey
ALTER TABLE `AcademicPeriod` ADD CONSTRAINT `AcademicPeriod_institutionId_academicYearId_fkey` FOREIGN KEY (`institutionId`, `academicYearId`) REFERENCES `AcademicYear`(`institutionId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;
