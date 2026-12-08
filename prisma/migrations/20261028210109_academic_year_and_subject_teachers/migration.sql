/*
  Warnings:

  - A unique constraint covering the columns `[academicYear,className,section]` on the table `class_teachers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[name,academicYear]` on the table `examinations` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX `class_teachers_className_section_key` ON `class_teachers`;

-- DropIndex
DROP INDEX `examinations_name_key` ON `examinations`;

-- DropIndex
DROP INDEX `timetables_className_section_idx` ON `timetables`;

-- AlterTable
ALTER TABLE `class_teachers` ADD COLUMN `academicYear` VARCHAR(9) NOT NULL DEFAULT '2026-27';

-- AlterTable
ALTER TABLE `examinations` ADD COLUMN `academicYear` VARCHAR(9) NOT NULL DEFAULT '2026-27';

-- AlterTable
ALTER TABLE `timetables` ADD COLUMN `academicYear` VARCHAR(9) NOT NULL DEFAULT '2026-27';

-- CreateTable
CREATE TABLE `subject_teachers` (
    `id` VARCHAR(30) NOT NULL,
    `academicYear` VARCHAR(9) NOT NULL DEFAULT '2026-27',
    `className` VARCHAR(50) NOT NULL,
    `section` VARCHAR(20) NOT NULL,
    `subjectName` VARCHAR(100) NOT NULL,
    `staffProfileId` VARCHAR(30) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `subject_teachers_staffProfileId_idx`(`staffProfileId`),
    UNIQUE INDEX `subject_teachers_academicYear_className_section_subjectName_key`(`academicYear`, `className`, `section`, `subjectName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `class_teachers_academicYear_className_section_key` ON `class_teachers`(`academicYear`, `className`, `section`);

-- CreateIndex
CREATE UNIQUE INDEX `examinations_name_academicYear_key` ON `examinations`(`name`, `academicYear`);

-- CreateIndex
CREATE INDEX `timetables_academicYear_className_section_idx` ON `timetables`(`academicYear`, `className`, `section`);

-- AddForeignKey
ALTER TABLE `subject_teachers` ADD CONSTRAINT `subject_teachers_staffProfileId_fkey` FOREIGN KEY (`staffProfileId`) REFERENCES `staff_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
