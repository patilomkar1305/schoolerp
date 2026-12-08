/*
  Warnings:

  - You are about to drop the column `className` on the `examinations` table. All the data in the column will be lost.
  - You are about to drop the column `endDate` on the `examinations` table. All the data in the column will be lost.
  - You are about to drop the column `startDate` on the `examinations` table. All the data in the column will be lost.
  - You are about to drop the column `term` on the `examinations` table. All the data in the column will be lost.
  - You are about to drop the column `examName` on the `marks` table. All the data in the column will be lost.
  - You are about to drop the column `maxMarks` on the `marks` table. All the data in the column will be lost.
  - You are about to drop the column `subjectId` on the `marks` table. All the data in the column will be lost.
  - You are about to drop the column `className` on the `subjects` table. All the data in the column will be lost.
  - You are about to drop the column `code` on the `subjects` table. All the data in the column will be lost.
  - You are about to drop the column `maxMarks` on the `subjects` table. All the data in the column will be lost.
  - You are about to drop the column `passMarks` on the `subjects` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[name]` on the table `examinations` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[studentId,examinationSubjectId]` on the table `marks` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name]` on the table `subjects` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `examinationSubjectId` to the `marks` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `marks` DROP FOREIGN KEY `marks_subjectId_fkey`;

-- DropIndex
DROP INDEX `examinations_className_idx` ON `examinations`;

-- DropIndex
DROP INDEX `examinations_name_className_key` ON `examinations`;

-- DropIndex
DROP INDEX `marks_studentId_subjectId_examName_key` ON `marks`;

-- DropIndex
DROP INDEX `subjects_className_idx` ON `subjects`;

-- DropIndex
DROP INDEX `subjects_code_key` ON `subjects`;

-- AlterTable
ALTER TABLE `examinations` DROP COLUMN `className`,
    DROP COLUMN `endDate`,
    DROP COLUMN `startDate`,
    DROP COLUMN `term`;

-- AlterTable
ALTER TABLE `marks` DROP COLUMN `examName`,
    DROP COLUMN `maxMarks`,
    DROP COLUMN `subjectId`,
    ADD COLUMN `examinationSubjectId` VARCHAR(30) NOT NULL;

-- AlterTable
ALTER TABLE `subjects` DROP COLUMN `className`,
    DROP COLUMN `code`,
    DROP COLUMN `maxMarks`,
    DROP COLUMN `passMarks`;

-- CreateTable
CREATE TABLE `examination_subjects` (
    `id` VARCHAR(30) NOT NULL,
    `examinationId` VARCHAR(30) NOT NULL,
    `subjectId` VARCHAR(30) NOT NULL,
    `className` VARCHAR(50) NOT NULL,
    `maxMarks` INTEGER NOT NULL DEFAULT 100,
    `passMarks` INTEGER NOT NULL DEFAULT 35,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `examination_subjects_examinationId_className_idx`(`examinationId`, `className`),
    UNIQUE INDEX `examination_subjects_examinationId_subjectId_className_key`(`examinationId`, `subjectId`, `className`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `examinations_name_key` ON `examinations`(`name`);

-- CreateIndex
CREATE UNIQUE INDEX `marks_studentId_examinationSubjectId_key` ON `marks`(`studentId`, `examinationSubjectId`);

-- CreateIndex
CREATE UNIQUE INDEX `subjects_name_key` ON `subjects`(`name`);

-- AddForeignKey
ALTER TABLE `examination_subjects` ADD CONSTRAINT `examination_subjects_examinationId_fkey` FOREIGN KEY (`examinationId`) REFERENCES `examinations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `examination_subjects` ADD CONSTRAINT `examination_subjects_subjectId_fkey` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `marks` ADD CONSTRAINT `marks_examinationSubjectId_fkey` FOREIGN KEY (`examinationSubjectId`) REFERENCES `examination_subjects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
