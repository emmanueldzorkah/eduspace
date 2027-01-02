-- CreateTable
CREATE TABLE `AdmissionApplicationReviewNote` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `applicationId` VARCHAR(191) NOT NULL,
    `createdByUserId` VARCHAR(191) NOT NULL,
    `note` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AdmissionApplicationReviewNote_institutionId_applicationId_c_idx`(`institutionId`, `applicationId`, `createdAt`),
    INDEX `AdmissionApplicationReviewNote_createdByUserId_idx`(`createdByUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AdmissionApplicationReviewNote` ADD CONSTRAINT `AdmissionApplicationReviewNote_institutionId_applicationId_fkey` FOREIGN KEY (`institutionId`, `applicationId`) REFERENCES `AdmissionApplication`(`institutionId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdmissionApplicationReviewNote` ADD CONSTRAINT `AdmissionApplicationReviewNote_createdByUserId_fkey` FOREIGN KEY (`createdByUserId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
