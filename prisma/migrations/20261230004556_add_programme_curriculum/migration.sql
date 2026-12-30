-- CreateTable
CREATE TABLE `Course` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `creditHours` INTEGER NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Course_institutionId_idx`(`institutionId`),
    INDEX `Course_institutionId_status_idx`(`institutionId`, `status`),
    UNIQUE INDEX `Course_institutionId_code_key`(`institutionId`, `code`),
    UNIQUE INDEX `Course_institutionId_id_key`(`institutionId`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProgrammeCourse` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `programmeId` VARCHAR(191) NOT NULL,
    `courseId` VARCHAR(191) NOT NULL,
    `level` INTEGER NOT NULL,
    `periodSequence` INTEGER NOT NULL,
    `category` ENUM('CORE', 'ELECTIVE', 'REQUIRED', 'OPTIONAL') NOT NULL DEFAULT 'CORE',
    `isCompulsory` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ProgrammeCourse_institutionId_idx`(`institutionId`),
    INDEX `ProgrammeCourse_institutionId_programmeId_level_periodSequen_idx`(`institutionId`, `programmeId`, `level`, `periodSequence`),
    INDEX `ProgrammeCourse_institutionId_courseId_idx`(`institutionId`, `courseId`),
    UNIQUE INDEX `ProgrammeCourse_institutionId_programmeId_courseId_key`(`institutionId`, `programmeId`, `courseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Course` ADD CONSTRAINT `Course_institutionId_fkey` FOREIGN KEY (`institutionId`) REFERENCES `Institution`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProgrammeCourse` ADD CONSTRAINT `ProgrammeCourse_institutionId_programmeId_fkey` FOREIGN KEY (`institutionId`, `programmeId`) REFERENCES `Programme`(`institutionId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProgrammeCourse` ADD CONSTRAINT `ProgrammeCourse_institutionId_courseId_fkey` FOREIGN KEY (`institutionId`, `courseId`) REFERENCES `Course`(`institutionId`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProgrammeCourse` ADD CONSTRAINT `ProgrammeCourse_institutionId_fkey` FOREIGN KEY (`institutionId`) REFERENCES `Institution`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
