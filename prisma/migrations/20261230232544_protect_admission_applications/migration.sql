-- DropForeignKey
ALTER TABLE `admissionapplication` DROP FOREIGN KEY `AdmissionApplication_institutionId_admissionCycleId_fkey`;

-- AddForeignKey
ALTER TABLE `AdmissionApplication` ADD CONSTRAINT `AdmissionApplication_institutionId_admissionCycleId_fkey` FOREIGN KEY (`institutionId`, `admissionCycleId`) REFERENCES `AdmissionCycle`(`institutionId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;
