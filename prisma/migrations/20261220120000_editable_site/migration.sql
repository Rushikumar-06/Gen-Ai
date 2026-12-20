-- CreateEnum
CREATE TYPE "Role" AS ENUM ('OWNER', 'EDITOR');

-- CreateEnum
CREATE TYPE "CategoryKind" AS ENUM ('ARTICLE', 'UPDATE', 'EVENT');

-- CreateEnum
CREATE TYPE "RegMode" AS ENUM ('NONE', 'SITE', 'LINK');

-- CreateEnum
CREATE TYPE "Attendance" AS ENUM ('CONFIRMED', 'WAITLISTED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Admin" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'EDITOR',
ADD COLUMN     "sessionVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "capacity" INTEGER,
ADD COLUMN     "regMode" "RegMode" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "regQuestion" TEXT,
ADD COLUMN     "waitlist" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "AdminLink" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "adminId" TEXT,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "adminId" TEXT,
    "adminName" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Image" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Image_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "kind" "CategoryKind" NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Member" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "bio" TEXT,
    "photoUrl" TEXT,
    "githubUrl" TEXT,
    "linkedinUrl" TEXT,
    "websiteUrl" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "status" "Status" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "body" TEXT,
    "builders" TEXT NOT NULL,
    "coverUrl" TEXT,
    "repoUrl" TEXT,
    "demoUrl" TEXT,
    "status" "Status" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Registration" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "course" TEXT,
    "answer" TEXT,
    "status" "Attendance" NOT NULL,
    "attendedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Registration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminLink_tokenHash_key" ON "AdminLink"("tokenHash");

-- CreateIndex
CREATE INDEX "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Image_url_key" ON "Image"("url");

-- CreateIndex
CREATE INDEX "Image_createdAt_idx" ON "Image"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Category_kind_slug_key" ON "Category"("kind", "slug");

-- CreateIndex
CREATE INDEX "Member_status_position_idx" ON "Member"("status", "position");

-- CreateIndex
CREATE UNIQUE INDEX "Project_slug_key" ON "Project"("slug");

-- CreateIndex
CREATE INDEX "Project_status_publishedAt_idx" ON "Project"("status", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_code_key" ON "Registration"("code");

-- CreateIndex
CREATE INDEX "Registration_eventId_status_createdAt_idx" ON "Registration"("eventId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_eventId_email_key" ON "Registration"("eventId", "email");

-- CreateIndex
CREATE INDEX "Message_createdAt_idx" ON "Message"("createdAt");

-- Existing admins keep full access
UPDATE "Admin" SET "role" = 'OWNER';

-- Existing events keep their registration links
UPDATE "Event" SET "regMode" = 'LINK' WHERE "registrationUrl" IS NOT NULL;

-- Starting categories
INSERT INTO "Category" ("id", "kind", "slug", "name", "color", "position") VALUES
    ('article-ai-ml', 'ARTICLE', 'ai-ml', 'AI/ML', 'blue', 0),
    ('article-web-dev', 'ARTICLE', 'web-dev', 'Web Dev', 'green', 1),
    ('article-cybersecurity', 'ARTICLE', 'cybersecurity', 'Cybersecurity', 'red', 2),
    ('article-other', 'ARTICLE', 'other', 'Other', 'gray', 3),
    ('update-hackathon', 'UPDATE', 'hackathon', 'Hackathons', 'orange', 0),
    ('update-competition', 'UPDATE', 'competition', 'Competitions', 'red', 1),
    ('update-genai', 'UPDATE', 'genai', 'GenAI', 'blue', 2),
    ('update-news', 'UPDATE', 'news', 'News', 'green', 3),
    ('update-opportunity', 'UPDATE', 'opportunity', 'Opportunities', 'yellow', 4),
    ('event-hackathon', 'EVENT', 'hackathon', 'Hackathon', 'orange', 0),
    ('event-workshop', 'EVENT', 'workshop', 'Workshop', 'blue', 1),
    ('event-seminar', 'EVENT', 'seminar', 'Seminar', 'green', 2),
    ('event-other', 'EVENT', 'other', 'Other', 'gray', 3);

-- Move content onto category rows; anything unrecognised goes to the general category
ALTER TABLE "Article" ADD COLUMN "categoryId" TEXT;
UPDATE "Article" SET "categoryId" = COALESCE(
    (SELECT "id" FROM "Category" WHERE "id" = 'article-' || REPLACE(LOWER("Article"."category"), '_', '-')),
    'article-other');
ALTER TABLE "Article" ALTER COLUMN "categoryId" SET NOT NULL, DROP COLUMN "category";

ALTER TABLE "Update" ADD COLUMN "categoryId" TEXT;
UPDATE "Update" SET "categoryId" = COALESCE(
    (SELECT "id" FROM "Category" WHERE "id" = 'update-' || REPLACE(LOWER("Update"."category"), '_', '-')),
    'update-news');
ALTER TABLE "Update" ALTER COLUMN "categoryId" SET NOT NULL, DROP COLUMN "category";

ALTER TABLE "Event" ADD COLUMN "categoryId" TEXT;
UPDATE "Event" SET "categoryId" = COALESCE(
    (SELECT "id" FROM "Category" WHERE "id" = 'event-' || REPLACE(LOWER("Event"."type"), '_', '-')),
    'event-other');
ALTER TABLE "Event" ALTER COLUMN "categoryId" SET NOT NULL, DROP COLUMN "type";

-- AddForeignKey
ALTER TABLE "AdminLink" ADD CONSTRAINT "AdminLink_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Article" ADD CONSTRAINT "Article_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Update" ADD CONSTRAINT "Update_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

