/*
  Warnings:

  - A unique constraint covering the columns `[institutionId,id]` on the table `Department` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `Department_institutionId_id_key` ON `Department`(`institutionId`, `id`);
