ALTER TYPE "Role" RENAME VALUE 'OWNER' TO 'SUPER_ADMIN';
ALTER TYPE "Role" RENAME VALUE 'EDITOR' TO 'CONTENT_MANAGER';
ALTER TYPE "Role" ADD VALUE 'BRANCH_PRESIDENT' BEFORE 'CONTENT_MANAGER';
ALTER TYPE "Role" ADD VALUE 'STUDENT';

ALTER TABLE "Admin" RENAME TO "Person";
ALTER TABLE "Person" RENAME CONSTRAINT "Admin_pkey" TO "Person_pkey";
ALTER INDEX "Admin_email_key" RENAME TO "Person_email_key";
ALTER TABLE "Person" ALTER COLUMN "role" DROP DEFAULT,
ADD COLUMN     "branchId" TEXT,
ADD COLUMN     "canInvite" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "suspendedAt" TIMESTAMP(3);

ALTER TABLE "AdminLink" RENAME TO "AccessLink";
ALTER TABLE "AccessLink" RENAME CONSTRAINT "AdminLink_pkey" TO "AccessLink_pkey";
ALTER INDEX "AdminLink_tokenHash_key" RENAME TO "AccessLink_tokenHash_key";
ALTER TABLE "AccessLink" RENAME COLUMN "adminId" TO "personId";
ALTER TABLE "AccessLink" RENAME CONSTRAINT "AdminLink_adminId_fkey" TO "AccessLink_personId_fkey";
ALTER TABLE "AccessLink" ADD COLUMN     "branchId" TEXT;

-- AlterEnum
ALTER TYPE "Status" ADD VALUE 'SUBMITTED';
ALTER TYPE "Status" ADD VALUE 'CHANGES';
ALTER TYPE "Status" ADD VALUE 'REJECTED';

-- CreateTable
CREATE TABLE "Branch" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "college" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Branch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Profile" (
    "personId" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "headline" TEXT,
    "bio" TEXT,
    "skills" TEXT[],
    "githubUrl" TEXT,
    "linkedinUrl" TEXT,
    "websiteUrl" TEXT,
    "entries" JSONB NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("personId")
);

-- CreateTable
CREATE TABLE "Thread" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "authorId" TEXT,
    "branchId" TEXT,
    "articleId" TEXT,
    "eventId" TEXT,
    "updateId" TEXT,
    "hiddenAt" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),
    "lastPostAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Thread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reply" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "authorId" TEXT,
    "branchId" TEXT,
    "body" TEXT NOT NULL,
    "hiddenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Reply_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL,
    "threadId" TEXT,
    "replyId" TEXT,
    "reporterId" TEXT,
    "reason" TEXT NOT NULL,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Article" ADD COLUMN     "branchId" TEXT,
ADD COLUMN     "reviewNote" TEXT,
ADD COLUMN     "submittedAt" TIMESTAMP(3),
ADD COLUMN     "submittedById" TEXT;

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "branchId" TEXT;

-- AlterTable
ALTER TABLE "Member" ADD COLUMN     "branchId" TEXT;

-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "branchId" TEXT;

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "branchId" TEXT;

-- AlterTable
ALTER TABLE "Registration" ADD COLUMN     "branchId" TEXT,
ADD COLUMN     "personId" TEXT;

-- AlterTable
ALTER TABLE "Update" ADD COLUMN     "branchId" TEXT,
ADD COLUMN     "reviewNote" TEXT,
ADD COLUMN     "submittedAt" TIMESTAMP(3),
ADD COLUMN     "submittedById" TEXT,
ALTER COLUMN "source" DROP NOT NULL,
ALTER COLUMN "externalUrl" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Branch_slug_key" ON "Branch"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Branch_college_name_key" ON "Branch"("college", "name");

-- CreateIndex
CREATE INDEX "Person_branchId_role_idx" ON "Person"("branchId", "role");

-- CreateIndex
CREATE UNIQUE INDEX "Profile_handle_key" ON "Profile"("handle");

-- CreateIndex
CREATE INDEX "Profile_isPublic_updatedAt_idx" ON "Profile"("isPublic", "updatedAt");

-- CreateIndex
CREATE INDEX "Thread_hiddenAt_lastPostAt_idx" ON "Thread"("hiddenAt", "lastPostAt");

-- CreateIndex
CREATE INDEX "Thread_articleId_idx" ON "Thread"("articleId");

-- CreateIndex
CREATE INDEX "Thread_eventId_idx" ON "Thread"("eventId");

-- CreateIndex
CREATE INDEX "Thread_updateId_idx" ON "Thread"("updateId");

-- CreateIndex
CREATE INDEX "Thread_authorId_idx" ON "Thread"("authorId");

-- CreateIndex
CREATE INDEX "Reply_threadId_createdAt_idx" ON "Reply"("threadId", "createdAt");

-- CreateIndex
CREATE INDEX "Reply_authorId_idx" ON "Reply"("authorId");

-- CreateIndex
CREATE INDEX "Report_resolvedAt_createdAt_idx" ON "Report"("resolvedAt", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Report_threadId_reporterId_key" ON "Report"("threadId", "reporterId");

-- CreateIndex
CREATE UNIQUE INDEX "Report_replyId_reporterId_key" ON "Report"("replyId", "reporterId");

-- CreateIndex
CREATE INDEX "Article_submittedById_idx" ON "Article"("submittedById");

-- CreateIndex
CREATE INDEX "Registration_personId_idx" ON "Registration"("personId");

-- CreateIndex
CREATE INDEX "Update_submittedById_idx" ON "Update"("submittedById");

-- AddForeignKey
ALTER TABLE "Person" ADD CONSTRAINT "Person_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccessLink" ADD CONSTRAINT "AccessLink_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Member" ADD CONSTRAINT "Member_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Article" ADD CONSTRAINT "Article_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Article" ADD CONSTRAINT "Article_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Update" ADD CONSTRAINT "Update_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Update" ADD CONSTRAINT "Update_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Thread" ADD CONSTRAINT "Thread_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Thread" ADD CONSTRAINT "Thread_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Thread" ADD CONSTRAINT "Thread_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Thread" ADD CONSTRAINT "Thread_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Thread" ADD CONSTRAINT "Thread_updateId_fkey" FOREIGN KEY ("updateId") REFERENCES "Update"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reply" ADD CONSTRAINT "Reply_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "Thread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reply" ADD CONSTRAINT "Reply_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reply" ADD CONSTRAINT "Reply_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "Thread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_replyId_fkey" FOREIGN KEY ("replyId") REFERENCES "Reply"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "Category" ("id", "kind", "slug", "name", "color", "position")
SELECT 'update-announcement', 'UPDATE', 'announcement', 'Announcements', 'gray', COALESCE(MAX("position"), -1) + 1
FROM "Category" WHERE "kind" = 'UPDATE'
ON CONFLICT DO NOTHING;
INSERT INTO "Category" ("id", "kind", "slug", "name", "color", "position")
SELECT 'article-research', 'ARTICLE', 'research', 'Research', 'orange', COALESCE(MAX("position"), -1) + 1
FROM "Category" WHERE "kind" = 'ARTICLE'
ON CONFLICT DO NOTHING;

UPDATE "Settings"
SET "data" = jsonb_set("data", '{menu}', ("data"->'menu') || '[
    {"label": "Discussions", "href": "/discussions", "visible": true},
    {"label": "Students", "href": "/students", "visible": true},
    {"label": "Branches", "href": "/branches", "visible": true}
]'::jsonb)
WHERE jsonb_typeof("data"->'menu') = 'array';
