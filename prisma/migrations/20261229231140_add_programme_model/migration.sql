-- CreateTable
CREATE TABLE `Programme` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `departmentId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `qualification` VARCHAR(191) NOT NULL,
    `duration` VARCHAR(191) NOT NULL,
    `studyMode` VARCHAR(191) NOT NULL DEFAULT 'FULL_TIME',
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Programme_institutionId_idx`(`institutionId`),
    INDEX `Programme_institutionId_departmentId_idx`(`institutionId`, `departmentId`),
    UNIQUE INDEX `Programme_institutionId_code_key`(`institutionId`, `code`),
    UNIQUE INDEX `Programme_institutionId_id_key`(`institutionId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Programme` ADD CONSTRAINT `Programme_institutionId_fkey` FOREIGN KEY (`institutionId`) REFERENCES `Institution`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Programme` ADD CONSTRAINT `Programme_institutionId_departmentId_fkey` FOREIGN KEY (`institutionId`, `departmentId`) REFERENCES `Department`(`institutionId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;
