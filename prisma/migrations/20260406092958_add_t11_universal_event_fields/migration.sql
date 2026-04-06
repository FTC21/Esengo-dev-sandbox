-- AlterTable
ALTER TABLE "asset_event" ADD COLUMN     "client_ip_address" TEXT,
ADD COLUMN     "device_id" TEXT,
ADD COLUMN     "language_code" TEXT,
ADD COLUMN     "notes_internal" TEXT,
ADD COLUMN     "session_id" TEXT,
ADD COLUMN     "timezone_offset" TEXT;

-- AlterTable
ALTER TABLE "client_event" ADD COLUMN     "client_ip_address" TEXT,
ADD COLUMN     "device_id" TEXT,
ADD COLUMN     "language_code" TEXT,
ADD COLUMN     "notes_internal" TEXT,
ADD COLUMN     "session_id" TEXT,
ADD COLUMN     "timezone_offset" TEXT;

-- AlterTable
ALTER TABLE "operational_event" ADD COLUMN     "client_ip_address" TEXT,
ADD COLUMN     "device_id" TEXT,
ADD COLUMN     "language_code" TEXT,
ADD COLUMN     "notes_internal" TEXT,
ADD COLUMN     "session_id" TEXT,
ADD COLUMN     "timezone_offset" TEXT;

-- AlterTable
ALTER TABLE "project_event" ADD COLUMN     "client_ip_address" TEXT,
ADD COLUMN     "device_id" TEXT,
ADD COLUMN     "language_code" TEXT,
ADD COLUMN     "notes_internal" TEXT,
ADD COLUMN     "session_id" TEXT,
ADD COLUMN     "timezone_offset" TEXT;

-- AlterTable
ALTER TABLE "site_event" ADD COLUMN     "client_ip_address" TEXT,
ADD COLUMN     "device_id" TEXT,
ADD COLUMN     "language_code" TEXT,
ADD COLUMN     "notes_internal" TEXT,
ADD COLUMN     "session_id" TEXT,
ADD COLUMN     "timezone_offset" TEXT;
