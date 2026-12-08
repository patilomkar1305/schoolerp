/*
  Warnings:

  - You are about to drop the `school_classes` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE `school_classes`;

-- CreateTable
CREATE TABLE `class_divisions` (
    `id` VARCHAR(30) NOT NULL,
    `className` VARCHAR(10) NOT NULL,
    `section` VARCHAR(10) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `class_divisions_className_section_key`(`className`, `section`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
