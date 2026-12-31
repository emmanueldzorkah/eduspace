-- CreateTable
CREATE TABLE `ProgrammeAdmissionRequirement` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `programmeId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `type` ENUM('TEXT', 'NUMBER', 'DATE', 'SELECT', 'MULTI_SELECT', 'CHECKBOX', 'FILE', 'MULTIPLE_FILES') NOT NULL,
    `isRequired` BOOLEAN NOT NULL DEFAULT true,
    `options` JSON NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ProgrammeAdmissionRequirement_institutionId_programmeId_idx`(`institutionId`, `programmeId`),
    INDEX `ProgrammeAdmissionRequirement_institutionId_programmeId_isAc_idx`(`institutionId`, `programmeId`, `isActive`),
    UNIQUE INDEX `ProgrammeAdmissionRequirement_institutionId_id_key`(`institutionId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ProgrammeAdmissionRequirement` ADD CONSTRAINT `ProgrammeAdmissionRequirement_institutionId_programmeId_fkey` FOREIGN KEY (`institutionId`, `programmeId`) REFERENCES `Programme`(`institutionId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;
