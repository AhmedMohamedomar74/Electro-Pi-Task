-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_verified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "refresh_token_expires_at" TIMESTAMP(3),
ADD COLUMN     "refresh_token_hash" TEXT,
ADD COLUMN     "reset_otp_expires_at" TIMESTAMP(3),
ADD COLUMN     "reset_otp_hash" TEXT,
ADD COLUMN     "reset_token_expires_at" TIMESTAMP(3),
ADD COLUMN     "reset_token_hash" TEXT,
ADD COLUMN     "verification_otp_expires_at" TIMESTAMP(3),
ADD COLUMN     "verification_otp_hash" TEXT;
