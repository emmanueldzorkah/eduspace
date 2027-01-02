-- CreateTable
CREATE TABLE `Student` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `programmeId` VARCHAR(191) NOT NULL,
    `admissionApplicationId` VARCHAR(191) NULL,
    `studentNumber` VARCHAR(191) NOT NULL,
    `admissionDate` DATETIME(3) NOT NULL,
    `currentLevel` INTEGER NOT NULL DEFAULT 1,
    `status` ENUM('ACTIVE', 'DEFERRED', 'SUSPENDED', 'WITHDRAWN', 'GRADUATED') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Student_institutionId_programmeId_idx`(`institutionId`, `programmeId`),
    INDEX `Student_institutionId_status_idx`(`institutionId`, `status`),
    UNIQUE INDEX `Student_institutionId_id_key`(`institutionId`, `id`),
    UNIQUE INDEX `Student_institutionId_userId_key`(`institutionId`, `userId`),
    UNIQUE INDEX `Student_institutionId_studentNumber_key`(`institutionId`, `studentNumber`),
    UNIQUE INDEX `Student_institutionId_admissionApplicationId_key`(`institutionId`, `admissionApplicationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Student` ADD CONSTRAINT `Student_institutionId_fkey` FOREIGN KEY (`institutionId`) REFERENCES `Institution`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Student` ADD CONSTRAINT `Student_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Student` ADD CONSTRAINT `Student_institutionId_programmeId_fkey` FOREIGN KEY (`institutionId`, `programmeId`) REFERENCES `Programme`(`institutionId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Student` ADD CONSTRAINT `Student_institutionId_admissionApplicationId_fkey` FOREIGN KEY (`institutionId`, `admissionApplicationId`) REFERENCES `AdmissionApplication`(`institutionId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;
