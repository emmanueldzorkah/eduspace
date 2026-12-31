-- CreateTable
CREATE TABLE `CurriculumVersion` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `programmeId` VARCHAR(191) NOT NULL,
    `versionNumber` INTEGER NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `notes` TEXT NULL,
    `createdByUserId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CurriculumVersion_institutionId_programmeId_idx`(`institutionId`, `programmeId`),
    UNIQUE INDEX `CurriculumVersion_institutionId_id_key`(`institutionId`, `id`),
    UNIQUE INDEX `CurriculumVersion_institutionId_programmeId_versionNumber_key`(`institutionId`, `programmeId`, `versionNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CurriculumVersionCourse` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `curriculumVersionId` VARCHAR(191) NOT NULL,
    `sourceCourseId` VARCHAR(191) NOT NULL,
    `courseCode` VARCHAR(191) NOT NULL,
    `courseTitle` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `creditHours` INTEGER NOT NULL,
    `level` INTEGER NOT NULL,
    `periodSequence` INTEGER NOT NULL,
    `category` ENUM('CORE', 'ELECTIVE', 'REQUIRED', 'OPTIONAL') NOT NULL,
    `isCompulsory` BOOLEAN NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CurriculumVersionCourse_institutionId_curriculumVersionId_idx`(`institutionId`, `curriculumVersionId`),
    UNIQUE INDEX `CurriculumVersionCourse_institutionId_curriculumVersionId_so_key`(`institutionId`, `curriculumVersionId`, `sourceCourseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CurriculumVersion` ADD CONSTRAINT `CurriculumVersion_institutionId_fkey` FOREIGN KEY (`institutionId`) REFERENCES `Institution`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CurriculumVersion` ADD CONSTRAINT `CurriculumVersion_institutionId_programmeId_fkey` FOREIGN KEY (`institutionId`, `programmeId`) REFERENCES `Programme`(`institutionId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CurriculumVersionCourse` ADD CONSTRAINT `CurriculumVersionCourse_institutionId_curriculumVersionId_fkey` FOREIGN KEY (`institutionId`, `curriculumVersionId`) REFERENCES `CurriculumVersion`(`institutionId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;
