/*
  Warnings:

  - You are about to drop the column `verification_otp_expires_at` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `verification_otp_hash` on the `users` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "users" DROP COLUMN "verification_otp_expires_at",
DROP COLUMN "verification_otp_hash",
ADD COLUMN     "verification_token_expires_at" TIMESTAMP(3),
ADD COLUMN     "verification_token_hash" TEXT;
