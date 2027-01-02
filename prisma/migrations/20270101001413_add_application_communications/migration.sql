-- CreateTable
CREATE TABLE `AdmissionApplicationCommunication` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `applicationId` VARCHAR(191) NOT NULL,
    `recordedByUserId` VARCHAR(191) NOT NULL,
    `type` ENUM('EMAIL', 'PHONE', 'SMS', 'OTHER') NOT NULL,
    `direction` ENUM('INBOUND', 'OUTBOUND') NOT NULL,
    `subject` VARCHAR(191) NULL,
    `message` TEXT NOT NULL,
    `contactedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AdmissionApplicationCommunication_institutionId_applicationI_idx`(`institutionId`, `applicationId`, `contactedAt`),
    INDEX `AdmissionApplicationCommunication_recordedByUserId_idx`(`recordedByUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AdmissionApplicationCommunication` ADD CONSTRAINT `AdmissionApplicationCommunication_institutionId_application_fkey` FOREIGN KEY (`institutionId`, `applicationId`) REFERENCES `AdmissionApplication`(`institutionId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdmissionApplicationCommunication` ADD CONSTRAINT `AdmissionApplicationCommunication_recordedByUserId_fkey` FOREIGN KEY (`recordedByUserId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
