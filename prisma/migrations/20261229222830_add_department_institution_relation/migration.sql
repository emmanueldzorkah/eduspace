/*
  Warnings:

  - A unique constraint covering the columns `[institutionId,facultyId,code]` on the table `Department` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `institutionId` to the `Department` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `department` DROP FOREIGN KEY `Department_facultyId_fkey`;

-- DropIndex
DROP INDEX `Department_facultyId_code_key` ON `department`;

-- AlterTable
ALTER TABLE `department` ADD COLUMN `institutionId` VARCHAR(191) NOT NULL;

-- CreateIndex
CREATE INDEX `Department_institutionId_idx` ON `Department`(`institutionId`);

-- CreateIndex
CREATE INDEX `Department_institutionId_facultyId_idx` ON `Department`(`institutionId`, `facultyId`);

-- CreateIndex
CREATE UNIQUE INDEX `Department_institutionId_facultyId_code_key` ON `Department`(`institutionId`, `facultyId`, `code`);

-- AddForeignKey
ALTER TABLE `Department` ADD CONSTRAINT `Department_institutionId_facultyId_fkey` FOREIGN KEY (`institutionId`, `facultyId`) REFERENCES `Faculty`(`institutionId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;
