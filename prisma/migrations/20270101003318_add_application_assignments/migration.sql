-- CreateTable
CREATE TABLE `AdmissionApplicationAssignment` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `applicationId` VARCHAR(191) NOT NULL,
    `assignedToUserId` VARCHAR(191) NOT NULL,
    `assignedByUserId` VARCHAR(191) NOT NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `unassignedAt` DATETIME(3) NULL,

    INDEX `AdmissionApplicationAssignment_institutionId_applicationId_a_idx`(`institutionId`, `applicationId`, `assignedAt`),
    INDEX `AdmissionApplicationAssignment_institutionId_assignedToUserI_idx`(`institutionId`, `assignedToUserId`, `unassignedAt`),
    INDEX `AdmissionApplicationAssignment_assignedByUserId_idx`(`assignedByUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AdmissionApplicationAssignment` ADD CONSTRAINT `AdmissionApplicationAssignment_institutionId_applicationId_fkey` FOREIGN KEY (`institutionId`, `applicationId`) REFERENCES `AdmissionApplication`(`institutionId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdmissionApplicationAssignment` ADD CONSTRAINT `AdmissionApplicationAssignment_assignedToUserId_fkey` FOREIGN KEY (`assignedToUserId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdmissionApplicationAssignment` ADD CONSTRAINT `AdmissionApplicationAssignment_assignedByUserId_fkey` FOREIGN KEY (`assignedByUserId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
