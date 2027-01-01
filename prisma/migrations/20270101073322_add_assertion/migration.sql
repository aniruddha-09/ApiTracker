-- CreateEnum
CREATE TYPE "AssertionType" AS ENUM ('STATUS', 'RESPONSE_TIME', 'JSON_EQUALS', 'JSON_EXISTS', 'JSON_TYPE', 'JSON_REGEX', 'JSON_ARRAY_LENGTH');

-- CreateTable
CREATE TABLE "Assertion" (
    "id" TEXT NOT NULL,
    "monitorId" TEXT NOT NULL,
    "type" "AssertionType" NOT NULL,
    "path" TEXT,
    "expected" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Assertion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Assertion_monitorId_idx" ON "Assertion"("monitorId");

-- AddForeignKey
ALTER TABLE "Assertion" ADD CONSTRAINT "Assertion_monitorId_fkey" FOREIGN KEY ("monitorId") REFERENCES "Monitor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
