-- CreateTable
CREATE TABLE `InstitutionInvitation` (
    `id` VARCHAR(191) NOT NULL,
    `institutionId` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'REGISTRAR', 'DEAN', 'HOD', 'LECTURER', 'FINANCE_OFFICER', 'ADMISSIONS_OFFICER', 'LIBRARIAN', 'STUDENT', 'STAFF') NOT NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `invitedByUserId` VARCHAR(191) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `acceptedAt` DATETIME(3) NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `InstitutionInvitation_tokenHash_key`(`tokenHash`),
    INDEX `InstitutionInvitation_institutionId_expiresAt_idx`(`institutionId`, `expiresAt`),
    INDEX `InstitutionInvitation_invitedByUserId_idx`(`invitedByUserId`),
    UNIQUE INDEX `InstitutionInvitation_institutionId_email_key`(`institutionId`, `email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `InstitutionInvitation` ADD CONSTRAINT `InstitutionInvitation_institutionId_fkey` FOREIGN KEY (`institutionId`) REFERENCES `Institution`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InstitutionInvitation` ADD CONSTRAINT `InstitutionInvitation_invitedByUserId_fkey` FOREIGN KEY (`invitedByUserId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
