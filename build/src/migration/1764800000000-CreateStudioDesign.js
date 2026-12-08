"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateStudioDesign1764800000000 = void 0;
class CreateStudioDesign1764800000000 {
    constructor() {
        this.name = "CreateStudioDesign1764800000000";
    }
    async up(queryRunner) {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "studio_design" (
                "id" SERIAL PRIMARY KEY,
                "name" varchar(200) NOT NULL,
                "owner_id" integer NOT NULL,
                "schema_version" integer NOT NULL DEFAULT 1,
                "document" jsonb NOT NULL,
                "revision" integer NOT NULL DEFAULT 1,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_studio_design_owner" FOREIGN KEY ("owner_id") REFERENCES "users"("user_id") ON DELETE CASCADE
            )
        `);
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "studio_design_version" (
                "id" SERIAL PRIMARY KEY,
                "design_id" integer NOT NULL,
                "revision" integer NOT NULL,
                "name" varchar(200) NOT NULL,
                "document" jsonb NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_studio_design_version_design" FOREIGN KEY ("design_id") REFERENCES "studio_design"("id") ON DELETE CASCADE
            )
        `);
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_studio_design_owner_updated"
            ON "studio_design" ("owner_id", "updated_at" DESC)
        `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "studio_design_version"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "studio_design"`);
    }
}
exports.CreateStudioDesign1764800000000 = CreateStudioDesign1764800000000;
//# sourceMappingURL=1764800000000-CreateStudioDesign.js.map