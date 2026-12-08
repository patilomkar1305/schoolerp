/*
  Warnings:

  - The values [ENROLLED,REJECTED] on the enum `admission_enquiries_status` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `subjectId` on the `examination_subjects` table. All the data in the column will be lost.
  - You are about to drop the `subjects` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[examinationId,subjectName,className]` on the table `examination_subjects` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `subjectName` to the `examination_subjects` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `examination_subjects` DROP FOREIGN KEY `examination_subjects_subjectId_fkey`;

-- DropIndex
DROP INDEX `examination_subjects_examinationId_subjectId_className_key` ON `examination_subjects`;

-- AlterTable
ALTER TABLE `admission_enquiries` MODIFY `status` ENUM('PENDING', 'CONTACTED') NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE `examination_subjects` DROP COLUMN `subjectId`,
    ADD COLUMN `customFields` JSON NULL,
    ADD COLUMN `examDate` DATE NULL,
    ADD COLUMN `subjectName` VARCHAR(100) NOT NULL;

-- AlterTable
ALTER TABLE `staff_profiles` ADD COLUMN `customFields` JSON NULL;

-- DropTable
DROP TABLE `subjects`;

-- CreateIndex
CREATE UNIQUE INDEX `examination_subjects_examinationId_subjectName_className_key` ON `examination_subjects`(`examinationId`, `subjectName`, `className`);
