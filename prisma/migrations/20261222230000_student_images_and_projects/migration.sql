ALTER TABLE "Image" ADD COLUMN "uploadedById" TEXT;

ALTER TABLE "Project" ADD COLUMN "reviewNote" TEXT,
ADD COLUMN "submittedAt" TIMESTAMP(3),
ADD COLUMN "submittedById" TEXT;

CREATE INDEX "Image_uploadedById_idx" ON "Image"("uploadedById");

CREATE INDEX "Project_submittedById_idx" ON "Project"("submittedById");

ALTER TABLE "Image" ADD CONSTRAINT "Image_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Project" ADD CONSTRAINT "Project_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;
