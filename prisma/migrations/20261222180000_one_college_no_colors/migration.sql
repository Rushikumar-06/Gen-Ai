DROP INDEX "Branch_college_name_key";

ALTER TABLE "Branch" DROP COLUMN "college",
DROP COLUMN "color";

ALTER TABLE "Category" DROP COLUMN "color";

CREATE UNIQUE INDEX "Branch_name_key" ON "Branch"("name");
