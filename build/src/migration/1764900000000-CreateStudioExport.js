"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateStudioExport1764900000000 = void 0;
class CreateStudioExport1764900000000 {
    constructor() {
        this.name = "CreateStudioExport1764900000000";
    }
    async up(queryRunner) {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "studio_export" (
                "id" SERIAL PRIMARY KEY,
                "design_id" integer NOT NULL,
                "owner_id" integer NOT NULL,
                "status" varchar(20) NOT NULL DEFAULT 'queued',
                "page_count" integer NOT NULL DEFAULT 0,
                "s3_key" varchar NULL,
                "error" text NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_studio_export_design" FOREIGN KEY ("design_id") REFERENCES "studio_design"("id") ON DELETE CASCADE,
                CONSTRAINT "fk_studio_export_owner" FOREIGN KEY ("owner_id") REFERENCES "users"("user_id") ON DELETE CASCADE
            )
        `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "studio_export"`);
    }
}
exports.CreateStudioExport1764900000000 = CreateStudioExport1764900000000;
//# sourceMappingURL=1764900000000-CreateStudioExport.js.map