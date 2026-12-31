-- CreateTable
CREATE TABLE `ApplicationRequirementResponse` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `applicationId` VARCHAR(191) NOT NULL,
    `requirementId` VARCHAR(191) NOT NULL,
    `requirementName` VARCHAR(191) NOT NULL,
    `requirementType` ENUM('TEXT', 'NUMBER', 'DATE', 'SELECT', 'MULTI_SELECT', 'CHECKBOX', 'FILE', 'MULTIPLE_FILES') NOT NULL,
    `value` TEXT NULL,
    `reviewStatus` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `reviewComment` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ApplicationRequirementResponse_institutionId_applicationId_idx`(`institutionId`, `applicationId`),
    INDEX `ApplicationRequirementResponse_institutionId_requirementId_idx`(`institutionId`, `requirementId`),
    INDEX `ApplicationRequirementResponse_institutionId_reviewStatus_idx`(`institutionId`, `reviewStatus`),
    UNIQUE INDEX `ApplicationRequirementResponse_institutionId_id_key`(`institutionId`, `id`),
    UNIQUE INDEX `ApplicationRequirementResponse_institutionId_applicationId_r_key`(`institutionId`, `applicationId`, `requirementId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ApplicationRequirementResponse` ADD CONSTRAINT `ApplicationRequirementResponse_institutionId_applicationId_fkey` FOREIGN KEY (`institutionId`, `applicationId`) REFERENCES `AdmissionApplication`(`institutionId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ApplicationRequirementResponse` ADD CONSTRAINT `ApplicationRequirementResponse_institutionId_requirementId_fkey` FOREIGN KEY (`institutionId`, `requirementId`) REFERENCES `ProgrammeAdmissionRequirement`(`institutionId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;
