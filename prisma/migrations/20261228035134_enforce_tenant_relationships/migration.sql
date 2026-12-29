/*
  Warnings:

  - A unique constraint covering the columns `[institutionId,id]` on the table `Faculty` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE `faculty` DROP FOREIGN KEY `Faculty_campusId_fkey`;

-- DropIndex
DROP INDEX `Faculty_campusId_idx` ON `faculty`;

-- AlterTable
ALTER TABLE `institution` MODIFY `status` ENUM('PENDING', 'UNDER_REVIEW', 'ACTIVE', 'REJECTED', 'SUSPENDED', 'INACTIVE') NOT NULL DEFAULT 'PENDING';

-- CreateIndex
CREATE INDEX `Faculty_institutionId_campusId_idx` ON `Faculty`(`institutionId`, `campusId`);

-- CreateIndex
CREATE UNIQUE INDEX `Faculty_institutionId_id_key` ON `Faculty`(`institutionId`, `id`);

-- AddForeignKey
ALTER TABLE `Faculty` ADD CONSTRAINT `Faculty_institutionId_campusId_fkey` FOREIGN KEY (`institutionId`, `campusId`) REFERENCES `Campus`(`institutionId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;
