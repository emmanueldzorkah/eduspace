-- CreateTable
CREATE TABLE `AdmissionApplicationStatusHistory` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `applicationId` VARCHAR(191) NOT NULL,
    `changedByUserId` VARCHAR(191) NOT NULL,
    `previousStatus` ENUM('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'WAITLISTED', 'OFFERED', 'ACCEPTED', 'DECLINED', 'REJECTED', 'WITHDRAWN') NOT NULL,
    `newStatus` ENUM('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'WAITLISTED', 'OFFERED', 'ACCEPTED', 'DECLINED', 'REJECTED', 'WITHDRAWN') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AdmissionApplicationStatusHistory_institutionId_applicationI_idx`(`institutionId`, `applicationId`, `createdAt`),
    INDEX `AdmissionApplicationStatusHistory_changedByUserId_idx`(`changedByUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AdmissionApplicationStatusHistory` ADD CONSTRAINT `AdmissionApplicationStatusHistory_institutionId_application_fkey` FOREIGN KEY (`institutionId`, `applicationId`) REFERENCES `AdmissionApplication`(`institutionId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdmissionApplicationStatusHistory` ADD CONSTRAINT `AdmissionApplicationStatusHistory_changedByUserId_fkey` FOREIGN KEY (`changedByUserId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
