/*
  Warnings:

  - You are about to drop the `salary_records` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `salary_records` DROP FOREIGN KEY `salary_records_staffProfileId_fkey`;

-- DropTable
DROP TABLE `salary_records`;
